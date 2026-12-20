import type {
  AuthSession,
  PasswordResetRequestResult,
  SignupInput,
  SignupResult,
  User,
} from '@/types';

export type AuthProviderId = 'cognito';

export interface AuthService {
  readonly provider: AuthProviderId;
  login(email: string, password: string): Promise<AuthSession>;
  signup(input: SignupInput): Promise<SignupResult>;
  confirmSignup(email: string, code: string, password: string): Promise<AuthSession>;
  requestPasswordReset(email: string): Promise<PasswordResetRequestResult>;
  confirmPasswordReset(email: string, code: string, newPassword: string): Promise<void>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  logout(): Promise<void>;
  restoreSession(): Promise<User | null>;
}
