export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';

export interface NotificationPreferences {
  wishlistReminders: boolean;
  drawAnnouncements: boolean;
  exchangeUpdates: boolean;
  seasonalLetters: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  notifications: NotificationPreferences;
}

export interface AuthSession {
  user: User;
  token: string;
}

export type ExchangeStatus = 'open' | 'drawn';
export type ParticipantStatus = 'joined' | 'invited' | 'withdrawn';
export type ParticipantRole = 'organizer' | 'participant';

export interface Participant {
  id: string;
  name: string;
  /** Only returned to the organizer or to the participant themselves. */
  email?: string;
  role: ParticipantRole;
  status: ParticipantStatus;
  hasWishlist: boolean;
  wishlistItemCount: number;
  isYou: boolean;
  joinedAt?: string | null;
  color: string;
}

export interface RestrictionRule {
  giverName: string;
  giverEmail?: string;
  receiverName: string;
  receiverEmail?: string;
}

export interface ExchangeSummary {
  id: string;
  name: string;
  description: string;
  organizerName: string;
  role: ParticipantRole;
  status: ExchangeStatus;
  exchangeDate: string;
  wishlistDeadline: string;
  budgetMin: number;
  budgetMax: number;
  currency: CurrencyCode;
  joinedCount: number;
  invitedCount: number;
  withdrawnCount: number;
  activeCount: number;
  wishlistReadyCount: number;
  myWishlistCount: number;
  /** Present only for the organizer. */
  inviteCode?: string | null;
  createdAt: string;
  drawnAt: string | null;
  reassignedAt: string | null;
  assignmentReady: boolean;
  isPast: boolean;
  myParticipantId: string;
}

export interface ExchangeDetail extends ExchangeSummary {
  organizerId: string;
  participants: Participant[];
  /**
   * True when the event is visible but the participant list was refused by the
   * API (for example a non-member opening the details page before joining).
   */
  participantsRestricted: boolean;
  /** Present only for the organizer. */
  restrictions: RestrictionRule[] | null;
  canDraw: boolean;
  drawBlockedReason: string | null;
}

export interface InviteeInput {
  email: string;
  name?: string;
}

export interface RestrictedPairInput {
  giverEmail: string;
  receiverEmail: string;
}

export interface CreateExchangeInput {
  name: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  currency: CurrencyCode;
  exchangeDate: string;
  wishlistDeadline: string;
  invitees: InviteeInput[];
  restrictedPairs: RestrictedPairInput[];
}

export interface CirclePreviewMember {
  name: string;
  color: string;
  isYou: boolean;
}

export interface InvitePreview {
  code: string;
  exchangeId: string;
  name: string;
  description: string;
  organizerName: string;
  exchangeDate: string;
  wishlistDeadline: string;
  budgetMin: number;
  budgetMax: number;
  currency: CurrencyCode;
  joinedCount: number;
  circlePreview: CirclePreviewMember[];
  isClosed: boolean;
  closedReason: 'drawn' | 'passed' | null;
  alreadyMember: boolean;
  isOrganizer: boolean;
}

export interface WishlistItem {
  id: string;
  name: string;
  description: string;
  url: string | null;
  imageUrl: string | null;
  price: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface WishlistInput {
  name: string;
  description?: string;
  url?: string | null;
  imageUrl?: string | null;
  price?: number | null;
}

export interface Assignment {
  exchange: {
    id: string;
    name: string;
    exchangeDate: string;
    budgetMin: number;
    budgetMax: number;
    currency: CurrencyCode;
  };
  recipient: {
    name: string;
    color: string;
    wishlist: WishlistItem[];
  };
  drawnAt: string | null;
}

export interface WithdrawResult {
  success: true;
  withdrawnParticipantId: string;
  withdrawnName: string;
  activeCount: number;
  reassignedAt: string;
  recalculations: number;
}

export interface SignupInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface SignupResult {
  user: User | null;
  token: string | null;
  needsConfirmation: boolean;
  email: string;
}

export interface PasswordResetRequestResult {
  delivered: boolean;
  requiresCode: boolean;
  email: string;
}
