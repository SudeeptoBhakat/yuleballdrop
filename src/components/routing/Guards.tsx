import type { ReactNode } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { isSafeInternalPath } from '@/lib/format';
import { PageLoader } from '@/components/ui/Feedback';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <PageLoader fullScreen label="Finding your place at the table…" />;
  }

  if (!user) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(next)}`} state={{ from: next }} replace />;
  }

  return <>{children}</>;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const [searchParams] = useSearchParams();

  if (initializing) {
    return <PageLoader fullScreen label="Finding your place at the table…" />;
  }

  if (user) {
    const redirect = searchParams.get('redirect');
    const target = isSafeInternalPath(redirect) ? redirect : '/dashboard';
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}
