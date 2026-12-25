import { fetchAuthSession, fetchUserAttributes } from 'aws-amplify/auth';
import { AVATAR_COLORS } from '@/lib/constants';
import { friendlyApiMessage } from './http';
import type {
  Assignment,
  CurrencyCode,
  ExchangeDetail,
  ExchangeSummary,
  Participant,
  WishlistItem,
} from '@/types';

const DIRECT_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)
  ?.trim()
  .replace(/\/+$/, '');

export const API_BASE_URL = import.meta.env.DEV ? '/aws-api' : DIRECT_API_BASE_URL ?? '';

/* -------------------------------------------------------------------------- */
/*  Backend Request & Response Types                                          */
/* -------------------------------------------------------------------------- */

export interface CreateEventRequest {
  eventName: string;
  budgetMin: number;
  budgetMax: number;
  exchangeDate: string;
}

export interface ApiEvent {
  eventId: string;
  eventName: string;
  organizerId: string;
  budgetMin: number;
  budgetMax: number;
  exchangeDate: string;
  status: string;
  createdAt: string;
  drawnAt?: string | null;
  role?: string;
  participantCount?: number;
  joinedCount?: number;
  wishlistCompleted?: boolean;
  description?: string;
  currency?: CurrencyCode;
  wishlistDeadline?: string;
  /** Some deployments include the participant list with event details. */
  participants?: ApiParticipant[];
}

export interface CreateEventResponse {
  message: string;
  event: ApiEvent;
}

export interface ListEventsResponse {
  message: string;
  count: number;
  events: ApiEvent[];
}

export interface GetEventResponse {
  message?: string;
  event?: ApiEvent;
}

export interface ApiParticipant {
  userId: string;
  role: string;
  status: string;
  wishlistCompleted: boolean;
  joinedAt?: string | null;
}

export interface ListParticipantsResponse {
  message: string;
  count: number;
  participants: ApiParticipant[];
}

export interface JoinEventResponse {
  message: string;
  participant?: ApiParticipant;
}

export interface ApiWishlistData {
  items: string[];
  notes?: string;
  updatedAt?: string;
}

export interface GetWishlistResponse {
  message?: string;
  items?: string[];
  notes?: string;
  wishlist?: ApiWishlistData;
}

export interface SaveWishlistRequest {
  items: string[];
  notes?: string;
}

export interface SaveWishlistResponse {
  message: string;
  wishlist?: ApiWishlistData;
  items?: string[];
  notes?: string;
}

export interface DrawRequest {
  restrictedPairs: Array<{ giverId?: string; receiverId?: string; giverEmail?: string; receiverEmail?: string }>;
}

export interface DrawResponse {
  message: string;
  status?: string;
  participantCount?: number;
  event?: ApiEvent;
}

export interface GetAssignmentResponse {
  message?: string;
  receiverId?: string;
  assignment?: {
    eventId?: string;
    giverId?: string;
    receiverId: string;
    drawnAt?: string | null;
    items?: string[];
    notes?: string;
  };
  items?: string[];
  notes?: string;
  drawnAt?: string | null;
}

export interface LeaveEventResponse {
  message: string;
}

/* -------------------------------------------------------------------------- */
/*  Error Handling & Auth Token Retrieval                                     */
/* -------------------------------------------------------------------------- */

export class ApiServiceError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'ApiServiceError';
    this.status = status;
  }
}

interface CurrentIdentity {
  sub: string;
  name: string;
  email: string;
  idToken: string;
}

async function getCurrentIdentity(): Promise<CurrentIdentity> {
  const session = await fetchAuthSession();
  const idToken = session.tokens?.idToken?.toString();
  if (!idToken) {
    throw new ApiServiceError('Your session has expired. Please sign in again.', 401);
  }
  const payload = (session.tokens?.idToken?.payload ?? {}) as Record<string, unknown>;
  let sub = typeof payload.sub === 'string' ? payload.sub : '';
  let name = typeof payload.name === 'string' ? payload.name : '';
  let email = typeof payload.email === 'string' ? payload.email : '';

  if (!sub || !name) {
    const attrs = await fetchUserAttributes().catch(() => ({} as Record<string, string | undefined>));
    if (!sub && attrs.sub) sub = attrs.sub;
    if (!name && attrs.name) name = attrs.name;
    if (!email && attrs.email) email = attrs.email;
  }

  return { sub, name: name || 'You', email, idToken };
}

/**
 * API Gateway answers requests for routes/methods it doesn't expose with a
 * raw SigV4 parser error ("Invalid key=value pair (missing equal-sign) in
 * Authorization header..."). friendlyApiMessage swaps that for a readable
 * explanation instead of leaking it to a guest.
 */
function friendlyForbiddenMessage(message: string | undefined): string {
  return friendlyApiMessage(message) || 'You are not authorized to perform this action.';
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiServiceError(
      'The API base URL is not configured. Set VITE_API_BASE_URL in your .env file and restart the app.',
      null,
    );
  }

  const { idToken } = await getCurrentIdentity();
  const method = options.method ?? 'GET';

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
        ...options.headers,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiServiceError(
      'We couldn’t reach the server. Please check your connection and try again.',
      null,
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const body = data as { message?: string; error?: string } | null;
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('yule:unauthorized'));
      }
      throw new ApiServiceError(
        body?.message || 'Your session has expired. Please sign in again.',
        401,
      );
    }
    if (response.status === 403) {
      throw new ApiServiceError(friendlyForbiddenMessage(body?.message), 403);
    }
    throw new ApiServiceError(
      body?.message || body?.error || `Request failed (HTTP ${response.status}).`,
      response.status,
    );
  }

  return data as T;
}

/* -------------------------------------------------------------------------- */
/*  Endpoint Functions                                                        */
/* -------------------------------------------------------------------------- */

const CREATED_EVENTS_STORAGE_PREFIX = 'yuleballdrop.created_events.v1:';

function safeStorage(get: () => Storage): Storage | null {
  try {
    return get();
  } catch {
    return null;
  }
}

function readEventsFromStorage(storage: Storage | null, key: string): ApiEvent[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as ApiEvent[]).filter(
      (item): item is ApiEvent => Boolean(item) && typeof item === 'object' && typeof item.eventId === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Reads events created by this browser. `localStorage` is the primary store so
 * a circle survives new tabs and reloads (sessionStorage was too fragile);
 * legacy entries in `sessionStorage` are still picked up and migrated on write.
 */
function readUserCreatedEvents(sub: string): ApiEvent[] {
  if (typeof window === 'undefined' || !sub) return [];
  const key = `${CREATED_EVENTS_STORAGE_PREFIX}${sub}`;
  const merged = new Map<string, ApiEvent>();
  for (const storage of [safeStorage(() => window.sessionStorage), safeStorage(() => window.localStorage)]) {
    for (const event of readEventsFromStorage(storage, key)) {
      merged.set(event.eventId, event);
    }
  }
  return Array.from(merged.values());
}

function writeUserCreatedEvents(sub: string, events: ApiEvent[]): void {
  if (typeof window === 'undefined' || !sub) return;
  const key = `${CREATED_EVENTS_STORAGE_PREFIX}${sub}`;
  const local = safeStorage(() => window.localStorage);
  const session = safeStorage(() => window.sessionStorage);
  try {
    local?.setItem(key, JSON.stringify(events));
  } catch {
    // Fall back to session storage if localStorage is unavailable or full.
    try {
      session?.setItem(key, JSON.stringify(events));
    } catch {
      // Ignore storage errors.
    }
  }
  try {
    session?.removeItem(key);
  } catch {
    // Ignore storage errors.
  }
}

export function saveUserCreatedEvent(sub: string, event: ApiEvent): void {
  if (!sub || !event?.eventId) return;
  const existing = readUserCreatedEvents(sub).filter((item) => item.eventId !== event.eventId);
  writeUserCreatedEvents(sub, [event, ...existing]);
}

export function removeUserCreatedEvent(sub: string, eventId: string): void {
  if (!sub) return;
  const existing = readUserCreatedEvents(sub).filter((item) => item.eventId !== eventId);
  writeUserCreatedEvents(sub, existing);
}

export function getUserCreatedEvents(sub: string): ApiEvent[] {
  return readUserCreatedEvents(sub);
}

function normalizeApiEvent(raw: Partial<ApiEvent> & { id?: string; name?: string }): ApiEvent | null {
  const eventId = raw?.eventId ?? raw?.id;
  if (!eventId) return null;
  return {
    ...(raw as ApiEvent),
    eventId,
    eventName: raw.eventName ?? raw.name ?? 'Untitled Exchange',
  };
}

export async function createEvent(payload: CreateEventRequest): Promise<CreateEventResponse> {
  const parsed = await apiRequest<Partial<CreateEventResponse>>('/events', {
    method: 'POST',
    body: {
      eventName: payload.eventName,
      budgetMin: Number(payload.budgetMin),
      budgetMax: Number(payload.budgetMax),
      exchangeDate: payload.exchangeDate,
    },
  });
  if (!parsed?.event?.eventId) {
    throw new ApiServiceError('Unexpected response from the Create Event API.');
  }
  const identity = await getCurrentIdentity().catch(() => null);
  if (identity?.sub) {
    saveUserCreatedEvent(identity.sub, parsed.event);
  }
  return parsed as CreateEventResponse;
}

export async function listEvents(): Promise<ListEventsResponse> {
  const data = await apiRequest<Record<string, unknown> | ApiEvent[]>('/events', { method: 'GET' });
  const rawList = Array.isArray(data)
    ? data
    : ((data?.events ?? data?.items ?? data?.data ?? []) as Array<
        Partial<ApiEvent> & { id?: string; name?: string }
      >);
  const events = rawList
    .map((item) => normalizeApiEvent(item))
    .filter((item): item is ApiEvent => item !== null);
  return {
    message: !Array.isArray(data) && typeof data?.message === 'string' ? data.message : 'Events retrieved successfully',
    count: events.length,
    events,
  };
}

export async function getEvent(eventId: string): Promise<ApiEvent> {
  let remoteError: unknown = null;
  try {
    const data = await apiRequest<Record<string, unknown>>(
      `/events/${encodeURIComponent(eventId)}`,
      { method: 'GET' },
    );
    const candidate = (data?.event ?? data?.data ?? data?.item ?? data) as
      | (Partial<ApiEvent> & { id?: string; name?: string })
      | null;
    const normalized = candidate ? normalizeApiEvent(candidate) : null;
    if (normalized) {
      return normalized;
    }
  } catch (error) {
    // Remember the failure, but still try the list and local caches below:
    // a misconfigured/missing GET route must not hide a circle we already know.
    remoteError = error;
  }

  // Fallback 1: check GET /events in case GET /events/{eventId} failed or returned an unexpected shape.
  const list = await listEvents().catch(() => null);
  const match = list?.events.find((item) => item.eventId === eventId);
  if (match) {
    return match;
  }

  // Fallback 2: check events created in this browser by the authenticated user.
  const identity = await getCurrentIdentity().catch(() => null);
  if (identity?.sub) {
    const cached = readUserCreatedEvents(identity.sub).find((item) => item.eventId === eventId);
    if (cached) return cached;
  }

  if (remoteError instanceof ApiServiceError) throw remoteError;
  throw new ApiServiceError('Event not found.', 404);
}

export async function listParticipants(eventId: string): Promise<ListParticipantsResponse> {
  const data = await apiRequest<ListParticipantsResponse>(
    `/events/${encodeURIComponent(eventId)}/participants`,
    { method: 'GET' },
  );
  return {
    message: data.message ?? 'Participants retrieved successfully',
    count: typeof data.count === 'number' ? data.count : (data.participants?.length ?? 0),
    participants: Array.isArray(data.participants) ? data.participants : [],
  };
}

/**
 * A join POST can answer 409/400 when the caller is already a participant
 * (for example after a double-click or returning to an invite link).
 */
export function isAlreadyParticipantError(error: unknown): boolean {
  if (!(error instanceof ApiServiceError)) return false;
  if (error.status !== 400 && error.status !== 403 && error.status !== 409 && error.status !== 422) {
    return false;
  }
  return /\balready\b.*\b(?:participants?|members?|joined|(?:in|part\s+of)\s+(?:this|the)\s+(?:event|exchange|circle))\b|\bparticipants?\s+already\s+exists?\b/i.test(
    error.message,
  );
}

function isMissingJoinRouteError(error: unknown): boolean {
  if (!(error instanceof ApiServiceError)) return false;
  if (error.status === 405) return true;
  // API Gateway answers an unexposed route/method with a raw SigV4 403, which
  // apiRequest converts to this friendly message.
  if (error.status === 403 && /enabled on the server/i.test(error.message)) {
    return true;
  }
  // Only fall back on a 404 when it explicitly describes a missing route, not
  // when the event itself is missing.
  return (
    error.status === 404 &&
    /\b(?:route|method|endpoint|resource)\b.*\b(?:not found|does not exist|missing)\b/i.test(
      error.message,
    )
  );
}

export async function joinEvent(eventId: string): Promise<JoinEventResponse> {
  const id = eventId.trim();
  if (!id) {
    throw new ApiServiceError('Enter an event ID or invitation code.', 400);
  }

  try {
    // Primary route: POST /events/{eventId}/participants (membership is checked
    // server-side by the participant authorization on this resource).
    return await apiRequest<JoinEventResponse>(
      `/events/${encodeURIComponent(id)}/participants`,
      { method: 'POST' },
    );
  } catch (error) {
    // Compatibility fallback for older deployments that only expose /events/join.
    // Genuine authorization 403s are surfaced instead of being retried elsewhere.
    if (isMissingJoinRouteError(error)) {
      return apiRequest<JoinEventResponse>('/events/join', {
        method: 'POST',
        body: { eventId: id, code: id },
      });
    }
    throw error;
  }
}

export async function getWishlist(eventId: string): Promise<ApiWishlistData> {
  try {
    const data = await apiRequest<GetWishlistResponse>(
      `/events/${encodeURIComponent(eventId)}/wishlist`,
      { method: 'GET' },
    );
    const items = data.wishlist?.items ?? data.items ?? [];
    const notes = data.wishlist?.notes ?? data.notes ?? '';
    return {
      items: Array.isArray(items) ? items : [],
      notes: typeof notes === 'string' ? notes : '',
      updatedAt: data.wishlist?.updatedAt,
    };
  } catch (error) {
    if (error instanceof ApiServiceError && error.status === 404) {
      return { items: [], notes: '' };
    }
    throw error;
  }
}

export async function saveWishlist(
  eventId: string,
  payload: SaveWishlistRequest,
): Promise<SaveWishlistResponse> {
  return apiRequest<SaveWishlistResponse>(
    `/events/${encodeURIComponent(eventId)}/wishlist`,
    {
      method: 'POST',
      body: {
        items: payload.items,
        ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
      },
    },
  );
}

export async function drawEvent(
  eventId: string,
  payload: DrawRequest = { restrictedPairs: [] },
): Promise<DrawResponse> {
  return apiRequest<DrawResponse>(
    `/events/${encodeURIComponent(eventId)}/draw`,
    {
      method: 'POST',
      body: payload,
    },
  );
}

export async function getAssignment(eventId: string): Promise<GetAssignmentResponse> {
  return apiRequest<GetAssignmentResponse>(
    `/events/${encodeURIComponent(eventId)}/assignment`,
    {
      method: 'GET',
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

export async function leaveEvent(eventId: string): Promise<LeaveEventResponse> {
  return apiRequest<LeaveEventResponse>(
    `/events/${encodeURIComponent(eventId)}/leave`,
    { method: 'POST' },
  );
}

/* -------------------------------------------------------------------------- */
/*  Mappers to Existing Frontend Domain Models                                */
/* -------------------------------------------------------------------------- */

function shortUserLabel(userId: string, index: number): string {
  const compact = userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
  return compact ? `Participant #${index + 1} (${compact})` : `Participant #${index + 1}`;
}

export function mapParticipants(
  apiParticipants: ApiParticipant[],
  currentUser: { sub: string; name: string; email: string },
): Participant[] {
  return apiParticipants.map((p, index) => {
    const isYou = Boolean(currentUser.sub) && p.userId === currentUser.sub;
    const role = p.role?.toUpperCase() === 'ORGANIZER' ? 'organizer' : 'participant';
    const upperStatus = p.status?.toUpperCase() ?? 'JOINED';
    const status =
      upperStatus === 'WITHDRAWN' ? 'withdrawn' : upperStatus === 'INVITED' ? 'invited' : 'joined';

    return {
      id: p.userId,
      name: isYou ? currentUser.name : shortUserLabel(p.userId, index),
      email: isYou ? currentUser.email : undefined,
      role,
      status,
      hasWishlist: Boolean(p.wishlistCompleted),
      wishlistItemCount: p.wishlistCompleted ? 1 : 0,
      isYou,
      joinedAt: p.joinedAt ?? null,
      color: AVATAR_COLORS[index % AVATAR_COLORS.length],
    };
  });
}

export function mapApiEventToSummary(
  event: ApiEvent,
  currentUserSub: string,
): ExchangeSummary {
  const status = event.status?.toUpperCase() === 'DRAWN' ? 'drawn' : 'open';
  const isOrganizer =
    event.role?.toUpperCase() === 'ORGANIZER' ||
    (Boolean(currentUserSub) && event.organizerId === currentUserSub);
  const joinedCount = event.joinedCount ?? event.participantCount ?? 1;
  const exchangeDateMs = new Date(event.exchangeDate).getTime();
  const isPast = !Number.isNaN(exchangeDateMs) && exchangeDateMs < Date.now();

  return {
    id: event.eventId,
    name: event.eventName,
    description: event.description ?? '',
    organizerName: isOrganizer ? 'You' : 'Event Organizer',
    role: isOrganizer ? 'organizer' : 'participant',
    status,
    exchangeDate: event.exchangeDate,
    wishlistDeadline: event.wishlistDeadline || event.exchangeDate,
    budgetMin: Number(event.budgetMin),
    budgetMax: Number(event.budgetMax),
    currency: event.currency ?? 'INR',
    joinedCount,
    invitedCount: 0,
    withdrawnCount: 0,
    activeCount: joinedCount,
    wishlistReadyCount: event.wishlistCompleted ? 1 : 0,
    myWishlistCount: event.wishlistCompleted ? 1 : 0,
    inviteCode: event.eventId,
    createdAt: event.createdAt,
    drawnAt: event.drawnAt ?? null,
    reassignedAt: null,
    assignmentReady: status === 'drawn',
    isPast,
    myParticipantId: currentUserSub,
  };
}

export function mapApiEventToDetail(
  event: ApiEvent,
  apiParticipants: ApiParticipant[],
  currentUser: { sub: string; name: string; email: string },
  options: { participantsRestricted?: boolean } = {},
): ExchangeDetail {
  const participantsRestricted = Boolean(options.participantsRestricted);
  const participants = mapParticipants(apiParticipants, currentUser);
  const joined = participants.filter((p) => p.status === 'joined');
  const withdrawn = participants.filter((p) => p.status === 'withdrawn');
  const wishlistReadyCount = joined.filter((p) => p.hasWishlist).length;
  const me = participants.find((p) => p.isYou);

  const status = event.status?.toUpperCase() === 'DRAWN' ? 'drawn' : 'open';
  const isOrganizer =
    event.role?.toUpperCase() === 'ORGANIZER' ||
    me?.role === 'organizer' ||
    (Boolean(currentUser.sub) && event.organizerId === currentUser.sub);

  const exchangeDateMs = new Date(event.exchangeDate).getTime();
  const isPast = !Number.isNaN(exchangeDateMs) && exchangeDateMs < Date.now();
  const canDraw = isOrganizer && status === 'open' && joined.length >= 3;
  const drawBlockedReason = !isOrganizer
    ? null
    : status === 'drawn'
      ? 'Names have already been drawn.'
      : joined.length < 3
        ? 'Gather at least 3 joined guests before drawing names.'
        : null;
  // When the participant list is protected (403 for non-members), fall back to
  // the public count on the event so the page does not claim nobody has joined.
  // Once the list is authorized, its joined rows are authoritative.
  const eventJoinedCount = event.joinedCount ?? event.participantCount;
  const joinedCount = participantsRestricted ? (eventJoinedCount ?? 0) : joined.length;

  return {
    id: event.eventId,
    name: event.eventName,
    description: event.description ?? '',
    organizerName: isOrganizer ? currentUser.name : 'Event Organizer',
    organizerId: event.organizerId,
    role: isOrganizer ? 'organizer' : 'participant',
    status,
    exchangeDate: event.exchangeDate,
    wishlistDeadline: event.wishlistDeadline || event.exchangeDate,
    budgetMin: Number(event.budgetMin),
    budgetMax: Number(event.budgetMax),
    currency: event.currency ?? 'INR',
    joinedCount,
    invitedCount: 0,
    withdrawnCount: withdrawn.length,
    activeCount: joinedCount,
    wishlistReadyCount,
    myWishlistCount: me?.hasWishlist ? 1 : 0,
    inviteCode: event.eventId,
    createdAt: event.createdAt,
    drawnAt: event.drawnAt ?? null,
    reassignedAt: null,
    assignmentReady: status === 'drawn' && Boolean(me && me.status === 'joined'),
    isPast,
    myParticipantId: currentUser.sub,
    participants,
    participantsRestricted,
    restrictions: isOrganizer ? [] : null,
    canDraw,
    drawBlockedReason,
  };
}

export function mapWishlistStringsToItems(
  items: string[],
  updatedAt?: string,
): WishlistItem[] {
  const stamp = updatedAt || new Date().toISOString();
  return items.map((name, index) => ({
    id: `wish-${index}`,
    name,
    description: '',
    url: null,
    imageUrl: null,
    price: null,
    createdAt: stamp,
    updatedAt: stamp,
  }));
}

export async function buildAssignmentFromResponse(
  eventId: string,
  response: GetAssignmentResponse,
  detail: ExchangeDetail,
): Promise<Assignment> {
  const identity = await getCurrentIdentity();
  const receiverId = response.assignment?.receiverId ?? response.receiverId ?? '';
  if (!receiverId) {
    throw new ApiServiceError('No assignment found for your account yet.', 404);
  }
  if (identity.sub && receiverId === identity.sub) {
    throw new ApiServiceError('Invalid assignment returned by the server.', 500);
  }

  const shortId = receiverId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  const recipientName = shortId ? `Recipient (${shortId})` : 'Your Secret Recipient';
  const rawItems = response.assignment?.items ?? response.items ?? [];
  const notes = response.assignment?.notes ?? response.notes ?? '';
  const wishlist = mapWishlistStringsToItems(rawItems);
  if (notes && wishlist.length > 0) {
    wishlist[0] = { ...wishlist[0], description: notes };
  }

  return {
    exchange: {
      id: eventId,
      name: detail.name,
      exchangeDate: detail.exchangeDate,
      budgetMin: detail.budgetMin,
      budgetMax: detail.budgetMax,
      currency: detail.currency,
    },
    recipient: {
      name: recipientName,
      color: AVATAR_COLORS[1],
      wishlist,
    },
    drawnAt: response.assignment?.drawnAt ?? response.drawnAt ?? detail.drawnAt,
  };
}

export { getCurrentIdentity };
