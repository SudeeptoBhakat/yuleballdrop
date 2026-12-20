import type { CurrencyCode, InviteeInput, RestrictedPairInput } from '@/types';
import { CURRENCIES, INVITE_CODE_PATTERN, MAX_INVITEES, MAX_PARTICIPANTS } from './constants';

export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string) {
  return EMAIL_RE.test(value.trim());
}

export function validateEmail(value: string, label = 'Email') {
  const email = value.trim();
  if (!email) return `${label} is required.`;
  if (!isValidEmail(email)) return 'Enter a valid email address, like name@example.com.';
  return '';
}

export function validateLogin(values: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.password) errors.password = 'Enter your password.';
  return errors;
}

export const PASSWORD_RULE_MESSAGE =
  'Use 8+ characters with upper and lower case letters, a number, and a symbol.';

export function passwordChecks(password: string) {
  return {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
}

export function isStrongPassword(password: string) {
  const checks = passwordChecks(password);
  return checks.length && checks.upper && checks.lower && checks.number && checks.symbol;
}

/** Cognito stores phone numbers in E.164. Bare 10-digit numbers are treated as India (+91). */
export function normalizePhone(value: string) {
  const compact = value.trim().replace(/[\s().-]/g, '');
  if (!compact) return '';
  if (compact.startsWith('+')) return `+${compact.slice(1).replace(/\D/g, '')}`;
  if (compact.startsWith('00')) return `+${compact.slice(2).replace(/\D/g, '')}`;
  const digits = compact.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return compact;
}

export function validatePhone(value: string) {
  if (!value.trim()) return 'Enter your mobile number.';
  const phone = normalizePhone(value);
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) return 'Enter a mobile number like +91 98765 43210.';
  return '';
}

export function validateSignup(values: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword?: string;
  acceptedTerms?: boolean;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (name.length < 2) errors.name = 'Tell us what to call you (at least 2 characters).';
  if (name.length > 60) errors.name = 'Keep your name under 60 characters.';
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  if (values.phone !== undefined) {
    const phoneError = validatePhone(values.phone);
    if (phoneError) errors.phone = phoneError;
  }
  if (!values.password) {
    errors.password = 'Choose a password.';
  } else if (!isStrongPassword(values.password)) {
    errors.password = PASSWORD_RULE_MESSAGE;
  }
  if (values.confirmPassword !== undefined && values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Those passwords don’t match yet.';
  }
  if (values.acceptedTerms === false) {
    errors.acceptedTerms = 'Please accept the house rules to continue.';
  }
  return errors;
}

export function validateExchangeBasics(values: { name: string; description: string }): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = 'Give your exchange a name.';
  else if (name.length < 3) errors.name = 'Use at least 3 characters for the name.';
  else if (name.length > 70) errors.name = 'Keep the name under 70 characters.';
  if (values.description.length > 480) errors.description = 'Keep the description under 480 characters.';
  return errors;
}

export function validateExchangeBudgetDates(values: {
  budgetMin: string;
  budgetMax: string;
  currency: string;
  exchangeDate: string;
  wishlistDeadline: string;
}, now: Date = new Date()): FieldErrors {
  const errors: FieldErrors = {};
  const min = Number(values.budgetMin);
  const max = Number(values.budgetMax);
  const minNum = values.budgetMin === '' ? NaN : min;
  const maxNum = values.budgetMax === '' ? NaN : max;

  if (values.budgetMin === '' || Number.isNaN(minNum)) errors.budgetMin = 'Enter a minimum budget.';
  else if (minNum < 1) errors.budgetMin = 'The minimum budget should be at least 1.';
  else if (minNum > 100000) errors.budgetMin = 'That minimum is a little too grand — keep it under 100,000.';

  if (values.budgetMax === '' || Number.isNaN(maxNum)) errors.budgetMax = 'Enter a maximum budget.';
  else if (maxNum < 1) errors.budgetMax = 'The maximum budget should be at least 1.';
  else if (maxNum > 100000) errors.budgetMax = 'Keep the maximum budget under 100,000.';
  else if (!Number.isNaN(minNum) && maxNum < minNum) errors.budgetMax = 'The maximum should be at least the minimum.';

  if (!CURRENCIES.some((c) => c.code === values.currency)) errors.currency = 'Choose a currency.';

  const exchange = new Date(values.exchangeDate);
  const deadline = new Date(values.wishlistDeadline);
  const nowMs = now.getTime();

  if (!values.exchangeDate || Number.isNaN(exchange.getTime())) {
    errors.exchangeDate = 'Choose the date and time of your gift exchange.';
  } else if (exchange.getTime() <= nowMs) {
    errors.exchangeDate = 'The exchange date needs to be in the future.';
  }

  if (!values.wishlistDeadline || Number.isNaN(deadline.getTime())) {
    errors.wishlistDeadline = 'Choose when wishlists close.';
  } else if (deadline.getTime() <= nowMs) {
    errors.wishlistDeadline = 'The wishlist deadline needs to be in the future.';
  } else if (!Number.isNaN(exchange.getTime()) && deadline.getTime() >= exchange.getTime()) {
    errors.wishlistDeadline = 'Wishlists should close before the gift exchange begins.';
  }

  return errors;
}

export function validateInvitees(
  invitees: InviteeInput[],
  organizerEmail?: string,
): FieldErrors {
  const errors: FieldErrors = {};
  if (invitees.length > MAX_INVITEES) {
    errors.invitees = `You can invite up to ${MAX_INVITEES} friends at once.`;
    return errors;
  }
  const seen = new Set<string>();
  for (const invitee of invitees) {
    const email = normalizeEmail(invitee.email);
    if (!isValidEmail(email)) {
      errors.invitees = `“${invitee.email}” doesn’t look like a valid email address.`;
      break;
    }
    if (organizerEmail && email === normalizeEmail(organizerEmail)) {
      errors.invitees = 'You’re already in the circle — no need to invite yourself.';
      break;
    }
    if (seen.has(email)) {
      errors.invitees = `“${email}” is invited twice.`;
      break;
    }
    seen.add(email);
  }
  if (seen.size + 1 > MAX_PARTICIPANTS) {
    errors.invitees = `A circle can hold up to ${MAX_PARTICIPANTS} people, including you.`;
  }
  return errors;
}

export function validateRestrictedPairs(
  pairs: RestrictedPairInput[],
  knownEmails: string[],
): FieldErrors {
  const errors: FieldErrors = {};
  const known = new Set(knownEmails.map(normalizeEmail));
  const seen = new Set<string>();
  for (const pair of pairs) {
    const giver = normalizeEmail(pair.giverEmail);
    const receiver = normalizeEmail(pair.receiverEmail);
    if (!giver || !receiver) {
      errors.restrictedPairs = 'Choose both names for each restricted pair.';
      break;
    }
    if (giver === receiver) {
      errors.restrictedPairs = 'Someone can’t be restricted from drawing themselves — that’s already a house rule.';
      break;
    }
    if (!known.has(giver) || !known.has(receiver)) {
      errors.restrictedPairs = 'Restricted pairs must be people in this exchange.';
      break;
    }
    const key = `${giver}>${receiver}`;
    if (seen.has(key)) {
      errors.restrictedPairs = 'That restricted pair is already listed.';
      break;
    }
    seen.add(key);
  }
  return errors;
}

export function validateInviteCode(value: string) {
  const code = value.trim().toUpperCase();
  if (!code) return 'Enter the invitation code from your host.';
  if (!INVITE_CODE_PATTERN.test(code)) return 'Codes look like YULE-7K2M. Check for typos and try again.';
  return '';
}

export function validateWishlistItem(values: {
  name: string;
  description: string;
  url: string;
  imageUrl: string;
  price: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = 'Give this wish a name.';
  else if (name.length < 2) errors.name = 'Use at least 2 characters.';
  else if (name.length > 80) errors.name = 'Keep the wish name under 80 characters.';
  if (values.description.length > 400) errors.description = 'Keep the description under 400 characters.';

  if (values.url.trim()) {
    try {
      const parsed = new URL(normalizeUrlInput(values.url));
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('bad protocol');
    } catch {
      errors.url = 'Enter a full link, like https://example.com/gift.';
    }
  }
  if (values.imageUrl.trim()) {
    try {
      const parsed = new URL(normalizeUrlInput(values.imageUrl));
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('bad protocol');
    } catch {
      errors.imageUrl = 'Enter a full image link, like https://example.com/photo.jpg.';
    }
  }
  if (values.price.trim()) {
    const price = Number(values.price);
    if (Number.isNaN(price) || price < 0) errors.price = 'Enter a price of 0 or more, or leave it blank.';
    else if (price > 1_000_000) errors.price = 'That price seems too high.';
  }
  return errors;
}

function normalizeUrlInput(value: string) {
  const trimmed = value.trim();
  // Leave explicit schemes alone so non-http(s) links (ftp:, javascript:, …) are rejected below
  // instead of being turned into a malformed https URL.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function validateName(value: string) {
  const name = value.trim();
  if (name.length < 2) return 'Name should be at least 2 characters.';
  if (name.length > 60) return 'Keep your name under 60 characters.';
  return '';
}

export function validateCurrency(value: string): value is CurrencyCode {
  return CURRENCIES.some((c) => c.code === value);
}
