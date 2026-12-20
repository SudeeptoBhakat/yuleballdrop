import { describe, expect, it } from 'vitest';
import {
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
  passwordChecks,
  validateEmail,
  validateExchangeBasics,
  validateExchangeBudgetDates,
  validateInviteCode,
  validateInvitees,
  validateLogin,
  validateName,
  validateRestrictedPairs,
  validateSignup,
  validateWishlistItem,
} from './validation';

const NOW = new Date('2026-11-01T12:00:00.000Z');

function futureIso(days: number) {
  return new Date(NOW.getTime() + days * 86_400_000).toISOString();
}

describe('email and name validators', () => {
  it('normalizes and validates emails', () => {
    expect(normalizeEmail('  Maya@Example.COM ')).toBe('maya@example.com');
    expect(isValidEmail('maya@example.com')).toBe(true);
    expect(isValidEmail('maya@example')).toBe(false);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(validateEmail('')).toMatch(/required/i);
    expect(validateEmail('bad')).toMatch(/valid email/i);
    expect(validateEmail('good@example.com')).toBe('');
  });

  it('validates names', () => {
    expect(validateName('M')).toMatch(/at least 2/i);
    expect(validateName('Maya Chen')).toBe('');
    expect(validateName('x'.repeat(61))).toMatch(/under 60/i);
  });

  it('validates login input', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Email is required.',
      password: 'Enter your password.',
    });
    expect(validateLogin({ email: 'maya@example.com', password: 'secret' })).toEqual({});
  });
});

describe('password rules', () => {
  it('checks length, uppercase, lowercase, number and symbol separately', () => {
    expect(passwordChecks('short')).toEqual({ length: false, upper: false, lower: true, number: false, symbol: false });
    expect(passwordChecks('Snowball!26')).toEqual({ length: true, upper: true, lower: true, number: true, symbol: true });
    expect(passwordChecks('alllowercase1')).toEqual({ length: true, upper: false, lower: true, number: true, symbol: false });
    expect(passwordChecks('NoNumbersHere')).toEqual({ length: true, upper: true, lower: true, number: false, symbol: false });
  });

  it('requires all five rules for strength', () => {
    expect(isStrongPassword('Snowball!26')).toBe(true);
    expect(isStrongPassword('snowball!26')).toBe(false);
    expect(isStrongPassword('SNOWBALL!26')).toBe(false);
    expect(isStrongPassword('Snowball!!')).toBe(false);
    expect(isStrongPassword('Snowball26')).toBe(false);
    expect(isStrongPassword('Sn0w!')).toBe(false);
  });
});

describe('validateSignup', () => {
  const valid = {
    name: 'Elara Vane',
    email: 'elara@example.com',
    password: 'Snowball!26',
    confirmPassword: 'Snowball!26',
    acceptedTerms: true,
  };

  it('accepts a complete signup', () => {
    expect(validateSignup(valid)).toEqual({});
  });

  it('reports each invalid field', () => {
    const errors = validateSignup({
      name: 'E',
      email: 'nope',
      password: 'weak',
      confirmPassword: 'different',
      acceptedTerms: false,
    });
    expect(Object.keys(errors).sort()).toEqual(
      ['acceptedTerms', 'confirmPassword', 'email', 'name', 'password'].sort(),
    );
  });
});

describe('exchange validators', () => {
  it('validates exchange basics', () => {
    expect(validateExchangeBasics({ name: '', description: '' }).name).toMatch(/name/i);
    expect(validateExchangeBasics({ name: 'Hi', description: '' }).name).toMatch(/at least 3/i);
    expect(validateExchangeBasics({ name: 'x'.repeat(71), description: '' }).name).toMatch(/under 70/i);
    expect(validateExchangeBasics({ name: 'Yule Dinner', description: 'x'.repeat(481) }).description).toMatch(
      /under 480/i,
    );
    expect(validateExchangeBasics({ name: 'Yule Dinner', description: 'Cosy evening.' })).toEqual({});
  });

  it('accepts a sensible budget and date window', () => {
    const errors = validateExchangeBudgetDates(
      {
        budgetMin: '20',
        budgetMax: '40',
        currency: 'USD',
        exchangeDate: futureIso(30),
        wishlistDeadline: futureIso(20),
      },
      NOW,
    );
    expect(errors).toEqual({});
  });

  it('rejects missing, negative and inverted budgets', () => {
    const base = {
      budgetMin: '20',
      budgetMax: '40',
      currency: 'USD',
      exchangeDate: futureIso(30),
      wishlistDeadline: futureIso(20),
    };
    expect(validateExchangeBudgetDates({ ...base, budgetMin: '' }, NOW).budgetMin).toBeDefined();
    expect(validateExchangeBudgetDates({ ...base, budgetMin: '0' }, NOW).budgetMin).toMatch(/at least 1/i);
    expect(validateExchangeBudgetDates({ ...base, budgetMax: '10' }, NOW).budgetMax).toMatch(/at least the minimum/i);
    expect(validateExchangeBudgetDates({ ...base, budgetMax: '100001' }, NOW).budgetMax).toMatch(/under 100,000/i);
    expect(validateExchangeBudgetDates({ ...base, currency: 'XYZ' }, NOW).currency).toBeDefined();
  });

  it('rejects past dates and deadlines after the exchange', () => {
    const base = {
      budgetMin: '20',
      budgetMax: '40',
      currency: 'USD',
      exchangeDate: futureIso(30),
      wishlistDeadline: futureIso(20),
    };
    expect(
      validateExchangeBudgetDates({ ...base, exchangeDate: futureIso(-1) }, NOW).exchangeDate,
    ).toMatch(/future/i);
    expect(
      validateExchangeBudgetDates({ ...base, wishlistDeadline: futureIso(-2) }, NOW).wishlistDeadline,
    ).toMatch(/future/i);
    expect(
      validateExchangeBudgetDates({ ...base, wishlistDeadline: futureIso(30) }, NOW).wishlistDeadline,
    ).toMatch(/close before/i);
    expect(
      validateExchangeBudgetDates({ ...base, wishlistDeadline: futureIso(31) }, NOW).wishlistDeadline,
    ).toMatch(/close before/i);
    expect(
      validateExchangeBudgetDates({ ...base, exchangeDate: 'not-a-date' }, NOW).exchangeDate,
    ).toBeDefined();
  });

  it('validates invitees against duplicates, bad emails and the organizer', () => {
    expect(validateInvitees([])).toEqual({});
    expect(validateInvitees([{ email: 'nope' }]).invitees).toMatch(/valid email/i);
    expect(
      validateInvitees([{ email: 'maya@example.com' }], 'maya@example.com').invitees,
    ).toMatch(/invite yourself/i);
    expect(
      validateInvitees([{ email: 'leo@example.com' }, { email: 'LEO@example.com ' }]).invitees,
    ).toMatch(/twice/i);
    expect(validateInvitees([{ email: 'leo@example.com' }, { email: 'elara@example.com' }])).toEqual({});
  });

  it('validates restricted pairs', () => {
    const known = ['maya@example.com', 'leo@example.com', 'elara@example.com'];
    expect(
      validateRestrictedPairs([{ giverEmail: 'maya@example.com', receiverEmail: 'leo@example.com' }], known),
    ).toEqual({});
    expect(
      validateRestrictedPairs([{ giverEmail: '', receiverEmail: 'leo@example.com' }], known).restrictedPairs,
    ).toBeDefined();
    expect(
      validateRestrictedPairs([{ giverEmail: 'maya@example.com', receiverEmail: 'maya@example.com' }], known)
        .restrictedPairs,
    ).toMatch(/themselves/i);
    expect(
      validateRestrictedPairs([{ giverEmail: 'maya@example.com', receiverEmail: 'stranger@example.com' }], known)
        .restrictedPairs,
    ).toMatch(/people in this exchange/i);
    expect(
      validateRestrictedPairs(
        [
          { giverEmail: 'maya@example.com', receiverEmail: 'leo@example.com' },
          { giverEmail: 'MAYA@example.com', receiverEmail: 'leo@example.com' },
        ],
        known,
      ).restrictedPairs,
    ).toMatch(/already listed/i);
  });
});

describe('validateInviteCode', () => {
  it('accepts well-formed codes in any case', () => {
    expect(validateInviteCode('YULE-HALL')).toBe('');
    expect(validateInviteCode('  yule-7k2m ')).toBe('');
    expect(validateInviteCode('ABCD')).toBe('');
  });

  it('rejects empty and malformed codes', () => {
    expect(validateInviteCode('')).toMatch(/enter the invitation code/i);
    expect(validateInviteCode('abc')).toMatch(/look like/i);
    expect(validateInviteCode('has space')).toMatch(/look like/i);
    expect(validateInviteCode('YULE-HALL-EXTRA')).toMatch(/look like/i);
  });
});

describe('validateWishlistItem', () => {
  const base = { name: 'Wool scarf', description: '', url: '', imageUrl: '', price: '' };

  it('accepts a minimal wish', () => {
    expect(validateWishlistItem(base)).toEqual({});
  });

  it('accepts a fully populated wish', () => {
    expect(
      validateWishlistItem({
        name: 'Wool scarf',
        description: 'Soft and warm, any colour.',
        url: 'https://example.com/scarf',
        imageUrl: 'images.example.com/scarf.jpg',
        price: '24.50',
      }),
    ).toEqual({});
  });

  it('rejects bad names, links and prices', () => {
    expect(validateWishlistItem({ ...base, name: '' }).name).toBeDefined();
    expect(validateWishlistItem({ ...base, name: 'A' }).name).toBeDefined();
    expect(validateWishlistItem({ ...base, name: 'x'.repeat(81) }).name).toBeDefined();
    expect(validateWishlistItem({ ...base, description: 'x'.repeat(401) }).description).toBeDefined();
    expect(validateWishlistItem({ ...base, url: 'ftp://example.com/file' }).url).toBeDefined();
    expect(validateWishlistItem({ ...base, imageUrl: 'javascript:alert(1)' }).imageUrl).toBeDefined();
    expect(validateWishlistItem({ ...base, price: '-1' }).price).toBeDefined();
    expect(validateWishlistItem({ ...base, price: 'abc' }).price).toBeDefined();
    expect(validateWishlistItem({ ...base, price: '1000001' }).price).toBeDefined();
  });
});
