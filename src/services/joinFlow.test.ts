import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiServiceError, isAlreadyParticipantError, joinEvent } from './api';
import { exchangesApi } from './api/exchangesApi';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn(async () => ({
    tokens: {
      idToken: {
        toString: () => 'test-id-token',
        payload: { sub: 'user-1', name: 'Harry', email: 'harry@example.com' },
      },
    },
  })),
  fetchUserAttributes: vi.fn(async () => ({})),
}));

const USER_ID = 'user-1';
const EVENT_ID = 'evt-1';

const event = {
  eventId: EVENT_ID,
  eventName: 'Winter Circle',
  organizerId: 'organizer-1',
  budgetMin: 10,
  budgetMax: 25,
  exchangeDate: '2027-01-10T18:00:00.000Z',
  status: 'OPEN',
  createdAt: '2026-12-01T00:00:00.000Z',
  participantCount: 3,
};

const participants = [
  { userId: 'organizer-1', role: 'ORGANIZER', status: 'JOINED', wishlistCompleted: true },
  { userId: USER_ID, role: 'PARTICIPANT', status: 'JOINED', wishlistCompleted: false },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

interface RecordedRequest {
  url: string;
  method: string;
  body: unknown;
}

function recordFetch(responses: Array<() => Response>) {
  const requests: RecordedRequest[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    const next = responses.shift();
    if (!next) throw new Error(`Unexpected fetch call: ${String(input)}`);
    return next();
  });
  vi.stubGlobal('fetch', fetchMock);
  return { requests, fetchMock };
}

function createStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => (map.has(key) ? (map.get(key) ?? null) : null),
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => void map.delete(key),
    setItem: (key: string, value: string) => void map.set(key, String(value)),
  };
}

describe('invite preview and join sequence', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      localStorage: createStorage(),
      sessionStorage: createStorage(),
    });
  });

  it('previews an invite with only GET /events/{eventId} and never requests participants', async () => {
    const { requests } = recordFetch([() => jsonResponse({ event })]);

    const preview = await exchangesApi.previewInvite(EVENT_ID);

    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ method: 'GET' });
    expect(requests[0].url).toMatch(/\/events\/evt-1$/);
    expect(requests.some((request) => request.url.includes('/participants'))).toBe(false);
    expect(preview).toMatchObject({
      exchangeId: EVENT_ID,
      name: 'Winter Circle',
      joinedCount: 3,
      alreadyMember: false,
      isOrganizer: false,
      circlePreview: [],
    });
  });

  it('recognises a member from the event role without reading the participant list', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ event: { ...event, role: 'PARTICIPANT' } }),
    ]);

    const preview = await exchangesApi.previewInvite(EVENT_ID);

    expect(requests).toHaveLength(1);
    expect(requests[0].url).not.toContain('/participants');
    expect(preview.alreadyMember).toBe(true);
  });

  it('joins with POST /events/{eventId}/participants and then lists participants with GET', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ message: 'Joined event successfully.' }, 200),
      () => jsonResponse({ message: 'Participants retrieved successfully', count: 2, participants }),
    ]);

    const result = await exchangesApi.joinByCode(EVENT_ID);

    expect(requests.map((request) => request.method)).toEqual(['POST', 'GET']);
    expect(requests[0].url).toMatch(/\/events\/evt-1\/participants$/);
    expect(requests[1].url).toMatch(/\/events\/evt-1\/participants$/);
    expect(result).toMatchObject({
      exchangeId: EVENT_ID,
      joined: true,
      alreadyMember: false,
    });
    expect(result.participants).toHaveLength(2);
  });

  it('treats an already-participant POST response as membership, then lists participants', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ message: 'You are already a participant in this event.' }, 409),
      () => jsonResponse({ message: 'Participants retrieved successfully', count: 2, participants }),
    ]);

    const result = await exchangesApi.joinByCode(EVENT_ID);

    expect(requests.map((request) => request.method)).toEqual(['POST', 'GET']);
    expect(result).toMatchObject({
      exchangeId: EVENT_ID,
      joined: false,
      alreadyMember: true,
    });
    expect(result.participants).toHaveLength(2);
  });

  it('does not request participants when the join POST is rejected', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ message: 'Invitations are closed for this event.' }, 403),
    ]);

    await expect(exchangesApi.joinByCode(EVENT_ID)).rejects.toMatchObject({
      status: 403,
      message: 'Invitations are closed for this event.',
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('POST');
  });

  it('keeps a successful join successful if the immediate participant read is not visible yet', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ message: 'Joined event successfully.' }, 200),
      () => jsonResponse({ message: 'Forbidden' }, 403),
    ]);

    const result = await exchangesApi.joinByCode(EVENT_ID);

    expect(requests).toHaveLength(2);
    expect(result).toMatchObject({ joined: true, alreadyMember: false, participants: [] });
  });
});

describe('exchange details participant authorization', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      localStorage: createStorage(),
      sessionStorage: createStorage(),
    });
  });

  it('returns public event details with no participant data when GET participants is forbidden', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ event }),
      () => jsonResponse({ message: 'Only members can view participants.' }, 403),
    ]);

    const detail = await exchangesApi.get(EVENT_ID);

    expect(requests.map((request) => request.method)).toEqual(['GET', 'GET']);
    expect(requests[0].url).toMatch(/\/events\/evt-1$/);
    expect(requests[1].url).toMatch(/\/events\/evt-1\/participants$/);
    expect(detail.participantsRestricted).toBe(true);
    expect(detail.participants).toEqual([]);
    expect(detail.joinedCount).toBe(3);
    expect(detail.role).toBe('participant');
  });

  it('loads participants for an authorized member after GET event', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ event }),
      () => jsonResponse({ message: 'Participants retrieved successfully', count: 2, participants }),
    ]);

    const detail = await exchangesApi.get(EVENT_ID);

    expect(requests).toHaveLength(2);
    expect(detail.participantsRestricted).toBe(false);
    expect(detail.participants).toHaveLength(2);
    expect(detail.participants.filter((participant) => participant.status === 'joined')).toHaveLength(2);
    expect(detail.joinedCount).toBe(2);
    expect(detail.participants.find((participant) => participant.isYou)).toBeTruthy();
  });

  it('does not hide a non-authorization participant-list failure', async () => {
    recordFetch([
      () => jsonResponse({ event }),
      () => jsonResponse({ message: 'Server exploded' }, 500),
    ]);

    await expect(exchangesApi.get(EVENT_ID)).rejects.toMatchObject({ status: 500 });
  });
});

describe('joinEvent route handling', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      localStorage: createStorage(),
      sessionStorage: createStorage(),
    });
  });

  it('uses POST /events/{eventId}/participants as the primary route', async () => {
    const { requests } = recordFetch([() => jsonResponse({ message: 'Joined' }, 200)]);

    await joinEvent(EVENT_ID);

    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('POST');
    expect(requests[0].url).toMatch(/\/events\/evt-1\/participants$/);
  });

  it('falls back to POST /events/join only when the participants route is unavailable', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ message: 'Missing Authentication Token' }, 403),
      () => jsonResponse({ message: 'Joined' }, 200),
    ]);

    await joinEvent(EVENT_ID);

    expect(requests).toHaveLength(2);
    expect(requests[0].method).toBe('POST');
    expect(requests[0].url).toMatch(/\/events\/evt-1\/participants$/);
    expect(requests[1].method).toBe('POST');
    expect(requests[1].url).toMatch(/\/events\/join$/);
    expect(requests[1].body).toEqual({ eventId: EVENT_ID, code: EVENT_ID });
  });

  it('surfaces a genuine authorization 403 without retrying another route', async () => {
    const { requests } = recordFetch([
      () => jsonResponse({ message: 'You are not allowed to join this event.' }, 403),
    ]);

    await expect(joinEvent(EVENT_ID)).rejects.toMatchObject({
      status: 403,
      message: 'You are not allowed to join this event.',
    });
    expect(requests).toHaveLength(1);
  });

  it('recognises common already-member conflict messages', () => {
    expect(isAlreadyParticipantError(new ApiServiceError('Already joined this event', 409))).toBe(true);
    expect(isAlreadyParticipantError(new ApiServiceError('User is already a member of this circle', 400))).toBe(true);
    expect(isAlreadyParticipantError(new ApiServiceError('User already exists in participants', 400))).toBe(true);
    expect(isAlreadyParticipantError(new ApiServiceError('Participant already exists', 409))).toBe(true);
    expect(isAlreadyParticipantError(new ApiServiceError('Invitations are closed', 403))).toBe(false);
  });
});
