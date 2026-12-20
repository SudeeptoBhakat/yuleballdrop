import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiServiceError } from './api';
import { friendlyApiMessage, getApiError } from './http';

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

const SUB = 'user-sub-123';
const KEY = `yuleballdrop.created_events.v1:${SUB}`;
const event = {
  eventId: 'evt-1',
  eventName: 'The Great Hall Secret Santa',
  organizerId: SUB,
  budgetMin: 25,
  budgetMax: 40,
  exchangeDate: '2026-12-25',
  status: 'OPEN',
  createdAt: '2026-12-20T00:00:00.000Z',
};

describe('created event cache', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('window', { localStorage: createStorage(), sessionStorage: createStorage() });
  });

  it('persists a created event in localStorage', async () => {
    const api = await import('./api');
    api.saveUserCreatedEvent(SUB, event);

    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '[]')).toEqual([event]);
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
    expect(api.getUserCreatedEvents(SUB)).toEqual([event]);
  });

  it('replaces an existing event with the same id instead of duplicating it', async () => {
    const api = await import('./api');
    api.saveUserCreatedEvent(SUB, event);
    api.saveUserCreatedEvent(SUB, { ...event, eventName: 'Renamed evening' });

    expect(api.getUserCreatedEvents(SUB)).toHaveLength(1);
    expect(api.getUserCreatedEvents(SUB)[0].eventName).toBe('Renamed evening');
  });

  it('still reads legacy sessionStorage entries and removes them on write', async () => {
    window.sessionStorage.setItem(KEY, JSON.stringify([event]));
    const api = await import('./api');

    expect(api.getUserCreatedEvents(SUB)).toEqual([event]);

    api.saveUserCreatedEvent(SUB, { ...event, eventId: 'evt-2' });
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
    expect(api.getUserCreatedEvents(SUB).map((item) => item.eventId).sort()).toEqual(['evt-1', 'evt-2']);
  });

  it('removes a created event', async () => {
    const api = await import('./api');
    api.saveUserCreatedEvent(SUB, event);
    api.removeUserCreatedEvent(SUB, 'evt-1');

    expect(api.getUserCreatedEvents(SUB)).toEqual([]);
  });
});

describe('getApiError', () => {
  it('keeps the HTTP status from an ApiServiceError', () => {
    const result = getApiError(new ApiServiceError('Event not found.', 404));
    expect(result).toMatchObject({ message: 'Event not found.', status: 404, code: null, fieldErrors: {} });
  });

  it('calibrates unknown errors to the fallback', () => {
    expect(getApiError(new Error('boom'), 'fallback')).toMatchObject({ message: 'boom', status: null });
    expect(getApiError('nope', 'fallback')).toMatchObject({ message: 'fallback', status: null });
  });
});

describe('friendlyApiMessage', () => {
  it('replaces raw API Gateway SigV4 errors with a readable message', () => {
    const raw =
      "Invalid key=value pair (missing equal-sign) in Authorization header (hashed with SHA-256 and encoded with Base64): 'Ru+SvwewGRSQ3597LNMeRr3ajYwlX4+oQpCeXA5Z5ic='.";
    const result = friendlyApiMessage(raw);
    expect(result).toBeTruthy();
    expect(result).not.toContain('Authorization header');
    expect(result).not.toContain('Base64');
  });

  it('keeps normal messages untouched', () => {
    expect(friendlyApiMessage('Event not found.')).toBe('Event not found.');
    expect(friendlyApiMessage(undefined)).toBeUndefined();
  });
});
