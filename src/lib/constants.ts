import type { NotificationPreferences } from '@/types';

export const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD — US Dollar' },
  { code: 'EUR', symbol: '€', label: 'EUR — Euro' },
  { code: 'GBP', symbol: '£', label: 'GBP — British Pound' },
  { code: 'INR', symbol: '₹', label: 'INR — Indian Rupee' },
  { code: 'CAD', symbol: 'C$', label: 'CAD — Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', label: 'AUD — Australian Dollar' },
] as const;

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  CAD: 'C$',
  AUD: 'A$',
};

export const AVATAR_COLORS = [
  '#E6C16E',
  '#8FD3FF',
  '#E58AA0',
  '#9BE0C0',
  '#C6A8F5',
  '#F2A56B',
  '#7FC8D8',
  '#E8B6A1',
  '#B9C8E8',
  '#F0CF8E',
];

export const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  wishlistReminders: true,
  drawAnnouncements: true,
  exchangeUpdates: true,
  seasonalLetters: false,
};

export const MIN_PARTICIPANTS_TO_DRAW = 3;
export const MAX_PARTICIPANTS = 30;
export const MAX_INVITEES = 24;

export const INVITE_CODE_PATTERN = /^[A-Z0-9]{4,8}(?:-[A-Z0-9]{3,8})?$/;
