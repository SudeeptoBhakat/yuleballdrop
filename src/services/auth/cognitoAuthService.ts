import {
  confirmResetPassword,
  confirmSignUp,
  fetchAuthSession,
  fetchUserAttributes,
  getCurrentUser,
  resetPassword,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from 'aws-amplify/auth';
import { DEFAULT_NOTIFICATIONS } from '@/lib/constants';
import { normalizePhone } from '@/lib/validation';
import type { AuthSession, PasswordResetRequestResult, SignupInput, SignupResult, User } from '@/types';
import { getApiError, http, setAuthTokenGetter } from '../http';
import { friendlyCognitoError } from './cognitoErrors';
import type { AuthService } from './types';

function readCognitoConfig() {
  const env = import.meta.env;
  return {
    userPoolId: (env.VITE_COGNITO_USER_POOL_ID as string | undefined)?.trim() || '',
    clientId: (env.VITE_COGNITO_CLIENT_ID as string | undefined)?.trim() || '',
  };
}

/**
 * Amazon Cognito authentication adapter powered by `aws-amplify/auth`.
 *
 * API calls automatically carry the Cognito access token via the shared Axios
 * interceptor. When `VITE_API_BASE_URL` is configured, the user profile is
 * loaded from `GET /users/me`, falling back to Cognito user attributes if
 * the backend profile endpoint is unavailable.
 */
class CognitoAuthService implements AuthService {
  readonly provider = 'cognito' as const;
  private configError: string | null = null;

  constructor() {
    const config = readCognitoConfig();
    if (!config.userPoolId || !config.clientId) {
      this.configError =
        'Cognito is not configured. Please set VITE_COGNITO_USER_POOL_ID and VITE_COGNITO_CLIENT_ID in .env.';
    }

    setAuthTokenGetter(async () => {
      try {
        const session = await fetchAuthSession();
        return session.tokens?.accessToken?.toString() ?? null;
      } catch {
        return null;
      }
    });
  }

  private assertConfigured() {
    if (this.configError) {
      throw new Error(this.configError);
    }
  }

  private async buildUserFromCognito(fallbackEmail: string): Promise<User> {
    const [session, attributes] = await Promise.all([
      fetchAuthSession(),
      fetchUserAttributes().catch(() => ({} as Record<string, string | undefined>)),
    ]);
    const idPayload = (session.tokens?.idToken?.payload ?? {}) as Record<string, unknown>;
    const email =
      (attributes.email as string | undefined) ??
      (typeof idPayload.email === 'string' ? idPayload.email : undefined) ??
      fallbackEmail;
    const name =
      (attributes.name as string | undefined) ??
      (typeof idPayload.name === 'string' ? idPayload.name : undefined) ??
      email.split('@')[0] ??
      'Guest';
    const sub =
      (attributes.sub as string | undefined) ??
      (typeof idPayload.sub === 'string' ? idPayload.sub : undefined) ??
      email;
    const authTime = typeof idPayload.auth_time === 'number' ? idPayload.auth_time : Math.floor(Date.now() / 1000);

    return {
      id: sub,
      name,
      email,
      createdAt: new Date(authTime * 1000).toISOString(),
      notifications: { ...DEFAULT_NOTIFICATIONS },
    };
  }

  private async loadProfile(fallbackEmail: string): Promise<User> {
    const hasApiBase = Boolean((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim());
    if (hasApiBase) {
      try {
        const { data } = await http.get<User>('/users/me');
        return data;
      } catch (error) {
        const apiError = getApiError(error);
        if (apiError.status === 401) {
          throw new Error(apiError.message);
        }
        // Fall back to Cognito user attributes if `/users/me` isn't provisioned yet.
      }
    }
    return this.buildUserFromCognito(fallbackEmail);
  }

  async login(email: string, password: string): Promise<AuthSession> {
    this.assertConfigured();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const result = await signIn({
        username: normalizedEmail,
        password,
      });

      if (!result.isSignedIn) {
        if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') {
          throw new Error('Please confirm your email before signing in.');
        }
        if (result.nextStep.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
          throw new Error('Your account needs a new password before you can sign in. Please contact your host.');
        }
        throw new Error('Additional sign-in verification is required.');
      }

      const session = await fetchAuthSession();
      const token = session.tokens?.accessToken?.toString() ?? '';
      const user = await this.loadProfile(normalizedEmail);
      return { user, token };
    } catch (error) {
      throw friendlyCognitoError(error);
    }
  }

  async signup(input: SignupInput): Promise<SignupResult> {
    this.assertConfigured();
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.name.trim();
    const normalizedPhone = normalizePhone(input.phone);
    try {
      const result = await signUp({
        username: normalizedEmail,
        password: input.password,
        options: {
          userAttributes: {
            email: normalizedEmail,
            name: trimmedName,
            phone_number: normalizedPhone,
          },
        },
      });

      if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP' || !result.isSignUpComplete) {
        return {
          user: null,
          token: null,
          needsConfirmation: true,
          email: normalizedEmail,
        };
      }

      const session = await this.login(normalizedEmail, input.password);
      return {
        user: session.user,
        token: session.token,
        needsConfirmation: false,
        email: normalizedEmail,
      };
    } catch (error) {
      throw friendlyCognitoError(error);
    }
  }

  async confirmSignup(email: string, code: string, password: string): Promise<AuthSession> {
    this.assertConfigured();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await confirmSignUp({
        username: normalizedEmail,
        confirmationCode: code.trim(),
      });
    } catch (error) {
      throw friendlyCognitoError(error);
    }
    return this.login(normalizedEmail, password);
  }

  async requestPasswordReset(email: string): Promise<PasswordResetRequestResult> {
    this.assertConfigured();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const result = await resetPassword({ username: normalizedEmail });
      return {
        delivered: true,
        requiresCode: result.nextStep.resetPasswordStep === 'CONFIRM_RESET_PASSWORD_WITH_CODE',
        email: normalizedEmail,
      };
    } catch (error) {
      throw friendlyCognitoError(error);
    }
  }

  async confirmPasswordReset(email: string, code: string, newPassword: string): Promise<void> {
    this.assertConfigured();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await confirmResetPassword({
        username: normalizedEmail,
        confirmationCode: code.trim(),
        newPassword,
      });
    } catch (error) {
      throw friendlyCognitoError(error);
    }
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    this.assertConfigured();
    try {
      await updatePassword({
        oldPassword: currentPassword,
        newPassword,
      });
    } catch (error) {
      throw friendlyCognitoError(error, 'Your session may have expired. Please sign in again.');
    }
  }

  async logout(): Promise<void> {
    try {
      await signOut();
    } catch {
      // Ignore sign-out errors if no active session exists.
    }
  }

  async restoreSession(): Promise<User | null> {
    if (this.configError) return null;
    try {
      const currentUser = await getCurrentUser();
      const session = await fetchAuthSession();
      if (!session.tokens?.accessToken) return null;
      const fallbackEmail = currentUser.signInDetails?.loginId ?? currentUser.username;
      return await this.loadProfile(fallbackEmail);
    } catch {
      return null;
    }
  }
}

export { CognitoAuthService };
