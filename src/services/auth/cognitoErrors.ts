export type AuthFlowCode = 'CONFIRM_SIGN_UP' | 'CONFIG';

export class AuthFlowError extends Error {
  readonly code: AuthFlowCode;

  constructor(message: string, code: AuthFlowCode) {
    super(message);
    this.name = 'AuthFlowError';
    this.code = code;
  }
}

export const CLIENT_SECRET_HELP =
  'This Cognito app client was created with a client secret, so sign-up and sign-in are rejected before your email is checked. Paste that secret into VITE_COGNITO_CLIENT_SECRET in .env and restart the app, or create a public app client with no secret and put its client id in VITE_COGNITO_CLIENT_ID.';

export function friendlyCognitoError(
  error: unknown,
  fallback = 'We couldn’t complete that request. Please try again.',
): Error {
  if (error instanceof AuthFlowError) return error;

  const raw = error as { code?: string; name?: string; message?: string } | null;
  const code = raw?.name ?? raw?.code ?? '';
  const rawMessage = raw?.message ?? '';

  if (/SECRET_HASH|configured with secret/i.test(rawMessage)) {
    return new AuthFlowError(CLIENT_SECRET_HELP, 'CONFIG');
  }

  if (code === 'UserNotConfirmedException') {
    return new AuthFlowError('Please confirm your email before signing in.', 'CONFIRM_SIGN_UP');
  }

  const map: Record<string, string> = {
    NotAuthorizedException: 'That email and password don’t match our records.',
    UserNotFoundException: 'That email and password don’t match our records.',
    UsernameExistsException: 'An account already exists for that email. Try signing in instead.',
    InvalidPasswordException: 'Use 8+ characters with upper and lower case letters, a number, and a symbol.',
    CodeMismatchException: 'That verification code doesn’t look right. Check it and try again.',
    ExpiredCodeException: 'That code has expired. Request a fresh one and try again.',
    LimitExceededException: 'Too many attempts. Please wait a moment and try again.',
    TooManyRequestsException: 'Too many attempts. Please wait a moment and try again.',
    InvalidParameterException: rawMessage || fallback,
  };

  const message = map[code] ?? (rawMessage || fallback);
  return new Error(message);
}
