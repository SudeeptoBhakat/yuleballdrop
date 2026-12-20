import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { GuestOnly, RequireAuth } from '@/components/routing/Guards';
import { PageLoader } from '@/components/ui/Feedback';
import LandingPage from '@/pages/LandingPage';

// The landing page ships in the initial bundle; every other route is split into its own chunk.
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const SignupPage = lazy(() => import('@/pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const CreateExchangePage = lazy(() => import('@/pages/CreateExchangePage'));
const ExchangeDetailsPage = lazy(() => import('@/pages/ExchangeDetailsPage'));
const WishlistPage = lazy(() => import('@/pages/WishlistPage'));
const WishlistVaultPage = lazy(() => import('@/pages/WishlistVaultPage'));
const RevealPage = lazy(() => import('@/pages/RevealPage'));
const RecoveryPage = lazy(() => import('@/pages/RecoveryPage'));
const JoinPage = lazy(() => import('@/pages/JoinPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<PageLoader fullScreen label="Lighting the candles…" />}>
            <Routes>
              <Route element={<SiteLayout />}>
                {/* Public */}
                <Route index element={<LandingPage />} />
                <Route path="join" element={<JoinPage />} />
                <Route path="join/:code" element={<JoinPage />} />

                {/* Guest-only auth pages */}
                <Route
                  path="login"
                  element={
                    <GuestOnly>
                      <LoginPage />
                    </GuestOnly>
                  }
                />
                <Route
                  path="signup"
                  element={
                    <GuestOnly>
                      <SignupPage />
                    </GuestOnly>
                  }
                />
                <Route
                  path="forgot-password"
                  element={
                    <GuestOnly>
                      <ForgotPasswordPage />
                    </GuestOnly>
                  }
                />

                {/* Signed-in pages */}
                <Route
                  path="dashboard"
                  element={
                    <RequireAuth>
                      <DashboardPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="exchanges/new"
                  element={
                    <RequireAuth>
                      <CreateExchangePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="exchanges/:id"
                  element={
                    <RequireAuth>
                      <ExchangeDetailsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="exchanges/:id/wishlist"
                  element={
                    <RequireAuth>
                      <WishlistPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="exchanges/:id/reveal"
                  element={
                    <RequireAuth>
                      <RevealPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="exchanges/:id/recovery"
                  element={
                    <RequireAuth>
                      <RecoveryPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="wishlists"
                  element={
                    <RequireAuth>
                      <WishlistVaultPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <RequireAuth>
                      <SettingsPage />
                    </RequireAuth>
                  }
                />

                {/* Anything else */}
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
