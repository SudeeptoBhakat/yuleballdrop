import { CognitoAuthService } from './cognitoAuthService';
import type { AuthService } from './types';

export const AUTH_PROVIDER = 'cognito' as const;

export const authService: AuthService = new CognitoAuthService();

export type { AuthService };
