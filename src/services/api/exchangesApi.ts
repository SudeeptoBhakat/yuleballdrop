import type {
  ExchangeDetail,
  ExchangeSummary,
  InvitePreview,
  WithdrawResult,
} from '@/types';
import {
  ApiServiceError,
  drawEvent,
  getCurrentIdentity,
  getEvent,
  getUserCreatedEvents,
  joinEvent,
  leaveEvent,
  listEvents,
  listParticipants,
  mapApiEventToDetail,
  mapApiEventToSummary,
  removeUserCreatedEvent,
} from '../api';

export const exchangesApi = {
  async list(): Promise<ExchangeSummary[]> {
    const identity = await getCurrentIdentity().catch(() => null);
    let remote: ExchangeSummary[] = [];
    let remoteError: unknown = null;

    try {
      const response = await listEvents();
      remote = response.events.map((event) => mapApiEventToSummary(event, identity?.sub ?? ''));
    } catch (error) {
      // A failing/empty remote list must never hide circles created on this device.
      remoteError = error;
    }

    const remoteIds = new Set(remote.map((item) => item.id));
    const local = identity?.sub
      ? getUserCreatedEvents(identity.sub)
          .filter((event) => !remoteIds.has(event.eventId))
          .map((event) => mapApiEventToSummary(event, identity.sub))
      : [];

    if (remoteError && local.length === 0) throw remoteError;
    return [...local, ...remote];
  },

  async get(exchangeId: string): Promise<ExchangeDetail> {
    const [event, participantsRes, identity] = await Promise.all([
      getEvent(exchangeId),
      listParticipants(exchangeId).catch(() => ({ message: '', count: 0, participants: [] })),
      getCurrentIdentity(),
    ]);
    return mapApiEventToDetail(event, participantsRes.participants, identity);
  },

  async draw(exchangeId: string): Promise<ExchangeDetail> {
    await drawEvent(exchangeId, { restrictedPairs: [] });
    return exchangesApi.get(exchangeId);
  },

  async leave(exchangeId: string): Promise<{ message: string }> {
    const res = await leaveEvent(exchangeId);
    const identity = await getCurrentIdentity().catch(() => null);
    if (identity?.sub) {
      removeUserCreatedEvent(identity.sub, exchangeId);
    }
    return res;
  },

  async previewInvite(eventId: string): Promise<InvitePreview> {
    const detail = await exchangesApi.get(eventId.trim());
    const me = detail.participants.find((p) => p.isYou && p.status === 'joined');
    const isClosed = detail.status === 'drawn' || detail.isPast;

    return {
      code: detail.id,
      exchangeId: detail.id,
      name: detail.name,
      description: detail.description,
      organizerName: detail.organizerName,
      exchangeDate: detail.exchangeDate,
      wishlistDeadline: detail.wishlistDeadline,
      budgetMin: detail.budgetMin,
      budgetMax: detail.budgetMax,
      currency: detail.currency,
      joinedCount: detail.joinedCount,
      circlePreview: detail.participants
        .filter((p) => p.status === 'joined')
        .map((p) => ({
          name: p.name,
          color: p.color,
          isYou: p.isYou,
        })),
      isClosed,
      closedReason: detail.status === 'drawn' ? 'drawn' : detail.isPast ? 'passed' : null,
      alreadyMember: Boolean(me),
      isOrganizer: detail.role === 'organizer',
    };
  },

  async joinByCode(eventId: string): Promise<{ exchangeId: string }> {
    const trimmed = eventId.trim();
    await joinEvent(trimmed);
    return { exchangeId: trimmed };
  },

  async sendWishlistReminder(_exchangeId: string): Promise<{ sentTo: number }> {
    throw new ApiServiceError('Wishlist reminders are not enabled on this backend yet.', 501);
  },

  async withdrawParticipant(_exchangeId: string, _participantId: string): Promise<WithdrawResult> {
    throw new ApiServiceError('Organizer dropout recovery is not enabled on this backend yet.', 501);
  },
};
