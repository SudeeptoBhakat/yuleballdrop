import type {
  ExchangeDetail,
  ExchangeSummary,
  InvitePreview,
  WithdrawResult,
} from '@/types';
import type { ApiParticipant } from '../api';
import {
  ApiServiceError,
  drawEvent,
  getCurrentIdentity,
  getEvent,
  getUserCreatedEvents,
  isAlreadyParticipantError,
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
    // Step 1: GET /events/{eventId}. Event details are readable before joining.
    const id = exchangeId.trim();
    const [event, identity] = await Promise.all([getEvent(id), getCurrentIdentity()]);

    // Step 3: GET /events/{eventId}/participants. The server performs the
    // membership check. A 403 is the expected answer for a non-member, so we
    // return the public event preview without participant data. Any other
    // failure (401/500/network) is real and should not be hidden.
    let participants: ApiParticipant[] = [];
    let participantsRestricted = false;
    try {
      const participantsRes = await listParticipants(id);
      participants = participantsRes.participants;
    } catch (error) {
      if (error instanceof ApiServiceError && error.status === 403) {
        participantsRestricted = true;
      } else {
        throw error;
      }
    }

    return mapApiEventToDetail(event, participants, identity, { participantsRestricted });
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
    // Step 1 only: GET /events/{eventId}. Never request the participant list
    // here — that resource is protected and returns 403 to non-members (the
    // expected, secure behaviour before joining).
    const id = eventId.trim();
    const [event, identity] = await Promise.all([getEvent(id), getCurrentIdentity()]);
    const role = event.role?.toUpperCase();
    const isOrganizer =
      role === 'ORGANIZER' ||
      role === 'HOST' ||
      (Boolean(identity.sub) && event.organizerId === identity.sub);
    const embeddedParticipants = Array.isArray(event.participants) ? event.participants : [];
    const embeddedJoined = embeddedParticipants.filter(
      (participant) => participant.status?.toUpperCase() === 'JOINED',
    );
    const callerEmbedded = embeddedParticipants.find(
      (participant) => participant.userId === identity.sub,
    );
    const isMember =
      isOrganizer ||
      role === 'PARTICIPANT' ||
      role === 'MEMBER' ||
      (Boolean(callerEmbedded) && callerEmbedded?.status?.toUpperCase() === 'JOINED');

    const status = event.status?.toUpperCase() === 'DRAWN' ? 'drawn' : 'open';
    const exchangeDateMs = new Date(event.exchangeDate).getTime();
    const isPast = !Number.isNaN(exchangeDateMs) && exchangeDateMs < Date.now();
    const isClosed = status === 'drawn' || isPast;
    const joinedCount = event.joinedCount ?? event.participantCount ?? Math.max(embeddedJoined.length, 1);

    return {
      code: event.eventId,
      exchangeId: event.eventId,
      name: event.eventName,
      description: event.description ?? '',
      organizerName: isOrganizer ? identity.name : 'Event Organizer',
      exchangeDate: event.exchangeDate,
      wishlistDeadline: event.wishlistDeadline || event.exchangeDate,
      budgetMin: Number(event.budgetMin),
      budgetMax: Number(event.budgetMax),
      currency: event.currency ?? 'INR',
      joinedCount,
      circlePreview: embeddedJoined.map((participant, index) => ({
        name: participant.userId === identity.sub ? identity.name : `Guest #${index + 1}`,
        color: '#E6C16E',
        isYou: participant.userId === identity.sub,
      })),
      isClosed,
      closedReason: status === 'drawn' ? 'drawn' : isPast ? 'passed' : null,
      alreadyMember: isMember,
      isOrganizer,
    };
  },

  async joinByCode(eventId: string): Promise<{
    exchangeId: string;
    joined: boolean;
    alreadyMember: boolean;
    participants: ApiParticipant[];
  }> {
    const trimmed = eventId.trim();
    let alreadyMember = false;

    // Step 2: POST /events/{eventId}/participants. The POST itself is the
    // authoritative membership check: an "already a participant" response
    // means the caller is already a member, not that joining failed.
    try {
      const response = await joinEvent(trimmed);
      if (/\balready\b/i.test(response.message ?? '')) {
        alreadyMember = true;
      }
    } catch (error) {
      if (isAlreadyParticipantError(error)) {
        alreadyMember = true;
      } else {
        throw error;
      }
    }

    // Step 3: GET /events/{eventId}/participants, now that the caller is (or
    // already was) a member. If the immediate read is still refused because
    // the membership write has not propagated yet, the join remains
    // successful and the exchange details page will load the list again.
    let participants: ApiParticipant[] = [];
    try {
      participants = (await listParticipants(trimmed)).participants;
    } catch (error) {
      if (!(error instanceof ApiServiceError)) throw error;
      // A 403 right after joining can mean the membership write is not
      // readable yet. The join itself succeeded, so never report it as a
      // failure; the exchange details page loads the list again once open.
      if (error.status !== 403 && error.status !== 404) throw error;
    }

    return {
      exchangeId: trimmed,
      joined: !alreadyMember,
      alreadyMember,
      participants,
    };
  },

  async sendWishlistReminder(_exchangeId: string): Promise<{ sentTo: number }> {
    throw new ApiServiceError('Wishlist reminders are not enabled on this backend yet.', 501);
  },

  async withdrawParticipant(_exchangeId: string, _participantId: string): Promise<WithdrawResult> {
    throw new ApiServiceError('Organizer dropout recovery is not enabled on this backend yet.', 501);
  },
};
