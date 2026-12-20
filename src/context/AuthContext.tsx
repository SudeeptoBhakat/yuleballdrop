import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '@/services/auth';
import type {
  AuthSession,
  PasswordResetRequestResult,
  SignupInput,
  SignupResult,
  User,
} from '@/types';

interface AuthContextValue {
  user: User | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<AuthSession>;
  signup: (input: SignupInput) => Promise<SignupResult>;
  confirmSignup: (email: string, code: string, password: string) => Promise<AuthSession>;
  requestPasswordReset: (email: string) => Promise<PasswordResetRequestResult>;
  confirmPasswordReset: (email: string, code: string, newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let cancelled = false;
    authService
      .restoreSession()
      .then((restored) => {
        if (!cancelled) setUser(restored);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('yule:unauthorized', onUnauthorized);
    return () => window.removeEventListener('yule:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await authService.login(email, password);
    setUser(session.user);
    return session;
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    const result = await authService.signup(input);
    if (result.user && result.token) setUser(result.user);
    return result;
  }, []);

  const confirmSignup = useCallback(async (email: string, code: string, password: string) => {
    const session = await authService.confirmSignup(email, code, password);
    setUser(session.user);
    return session;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    return authService.requestPasswordReset(email);
  }, []);

  const confirmPasswordReset = useCallback(async (email: string, code: string, newPassword: string) => {
    await authService.confirmPasswordReset(email, code, newPassword);
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await authService.changePassword(currentPassword, newPassword);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const updateUser = useCallback((next: User) => setUser(next), []);

  const refreshUser = useCallback(async () => {
    const restored = await authService.restoreSession();
    setUser(restored);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      login,
      signup,
      confirmSignup,
      requestPasswordReset,
      confirmPasswordReset,
      changePassword,
      logout,
      updateUser,
      refreshUser,
    }),
    [
      user,
      initializing,
      login,
      signup,
      confirmSignup,
      requestPasswordReset,
      confirmPasswordReset,
      changePassword,
      logout,
      updateUser,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}
