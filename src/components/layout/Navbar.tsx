import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookHeart,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/Avatar';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Logo } from '@/components/brand/Logo';

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  active: boolean;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isLanding = location.pathname === '/';
  const solid = scrolled || !isLanding;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userMenuOpen]);

  const path = location.pathname;
  const navItems: NavItem[] = [
    {
      label: 'How It Works',
      to: '/#how-it-works',
      icon: <Sparkles className="h-4 w-4" />,
      active: false,
    },
    {
      label: 'My Circle',
      to: user ? '/dashboard' : '/login?redirect=%2Fdashboard',
      icon: <Users className="h-4 w-4" />,
      active: path === '/dashboard' || path.startsWith('/exchanges'),
    },
    {
      label: 'Wishlists',
      to: user ? '/wishlists' : '/login?redirect=%2Fwishlists',
      icon: <BookHeart className="h-4 w-4" />,
      active: path === '/wishlists' || path.endsWith('/wishlist'),
    },
  ];

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      setMobileOpen(false);
      setUserMenuOpen(false);
      navigate('/');
      toast({
        title: 'You’ve been signed out',
        description: 'The candles will keep burning until you return.',
        variant: 'info',
      });
    } catch {
      toast({
        title: 'We couldn’t sign you out',
        description: 'Please check your connection and try again.',
        variant: 'error',
      });
    } finally {
      setSigningOut(false);
    }
  };

  const desktopLink = (item: NavItem) => (
    <Link
      key={item.label}
      to={item.to}
      aria-current={item.active ? 'page' : undefined}
      className={cn(
        'relative rounded-full px-3.5 py-2 text-[13px] font-medium tracking-[0.01em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70',
        item.active ? 'text-snow' : 'text-silver hover:text-snow',
      )}
    >
      {item.label}
      {item.active ? (
        <span
          className="absolute inset-x-4 -bottom-[3px] h-px bg-gradient-to-r from-transparent via-gold-300 to-transparent"
          aria-hidden="true"
        />
      ) : null}
    </Link>
  );

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-500',
        solid
          ? 'border-b border-white/[0.07] bg-midnight-950/80 backdrop-blur-xl'
          : 'border-b border-transparent bg-midnight-950/10',
      )}
    >
      <div className="section-shell flex h-[72px] items-center justify-between gap-4">
        <Logo compact />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {navItems.map(desktopLink)}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <ButtonLink
                to="/exchanges/new"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                className="hidden sm:inline-flex"
              >
                Draw Names
              </ButtonLink>
              <div className="relative hidden lg:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  aria-label={`Account menu for ${user.name}`}
                  className="flex items-center gap-2 rounded-full border border-ice-200/20 bg-white/[0.045] p-1 pr-2.5 transition hover:border-ice-200/45 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                >
                  <Avatar name={user.name} color="#E6C16E" size="sm" />
                  <ChevronDown
                    className={cn('h-3.5 w-3.5 text-silver transition-transform duration-300', userMenuOpen && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence>
                  {userMenuOpen ? (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97, transition: { duration: 0.14 } }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="glass-strong absolute right-0 top-[calc(100%+12px)] w-64 overflow-hidden p-2"
                    >
                      <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                        <Avatar name={user.name} color="#E6C16E" size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-snow">{user.name}</p>
                          <p className="truncate text-xs text-silver">{user.email}</p>
                        </div>
                      </div>
                      <div className="my-1.5 h-px bg-white/[0.07]" />
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-snow/90 transition hover:bg-white/[0.07] hover:text-snow"
                      >
                        <LayoutDashboard className="h-4 w-4 text-ice-300" aria-hidden="true" />
                        My Circle
                      </Link>
                      <Link
                        to="/wishlists"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-snow/90 transition hover:bg-white/[0.07] hover:text-snow"
                      >
                        <BookHeart className="h-4 w-4 text-ice-300" aria-hidden="true" />
                        Wishlists
                      </Link>
                      <Link
                        to="/settings"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-snow/90 transition hover:bg-white/[0.07] hover:text-snow"
                      >
                        <Settings className="h-4 w-4 text-ice-300" aria-hidden="true" />
                        Profile &amp; settings
                      </Link>
                      <div className="my-1.5 h-px bg-white/[0.07]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-silver transition hover:bg-white/[0.07] hover:text-snow disabled:opacity-50"
                      >
                        <LogOut className="h-4 w-4 text-silver/80" aria-hidden="true" />
                        {signingOut ? 'Signing out…' : 'Sign out'}
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden rounded-full px-3.5 py-2 text-[13px] font-medium text-silver transition hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 sm:inline-flex"
              >
                Sign in
              </Link>
              <ButtonLink
                to="/signup?redirect=%2Fexchanges%2Fnew"
                size="sm"
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                className="hidden sm:inline-flex"
              >
                Draw Names
              </ButtonLink>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ice-200/20 bg-white/[0.045] text-snow transition hover:border-ice-200/45 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              className="fixed inset-x-0 bottom-0 top-[72px] z-40 cursor-default bg-midnight-950/65 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              id="mobile-navigation"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.16 } }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="absolute inset-x-0 top-full z-50 max-h-[calc(100vh-72px)] overflow-y-auto border-b border-ice-200/15 bg-midnight-950/95 shadow-lift backdrop-blur-2xl lg:hidden"
            >
              <div className="section-shell flex flex-col gap-1 py-5">
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    aria-current={item.active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl px-4 py-3.5 text-[15px] font-medium transition',
                      item.active
                        ? 'bg-gold-400/[0.09] text-gold-100'
                        : 'text-snow/85 hover:bg-white/[0.06] hover:text-snow',
                    )}
                  >
                    <span className={cn(item.active ? 'text-gold-300' : 'text-ice-300/80')}>{item.icon}</span>
                    {item.label}
                  </Link>
                ))}

                <div className="my-3 h-px bg-white/[0.07]" />

                {user ? (
                  <>
                    <div className="mb-3 flex items-center gap-3 rounded-2xl border border-ice-200/15 bg-white/[0.04] px-4 py-3">
                      <Avatar name={user.name} color="#E6C16E" size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-snow">{user.name}</p>
                        <p className="truncate text-xs text-silver">{user.email}</p>
                      </div>
                    </div>
                    <ButtonLink
                      to="/exchanges/new"
                      onClick={() => setMobileOpen(false)}
                      leftIcon={<Plus className="h-4 w-4" />}
                      className="w-full"
                    >
                      Draw Names · New Exchange
                    </ButtonLink>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <ButtonLink
                        to="/dashboard"
                        variant="secondary"
                        onClick={() => setMobileOpen(false)}
                        leftIcon={<LayoutDashboard className="h-4 w-4" />}
                      >
                        My Circle
                      </ButtonLink>
                      <ButtonLink
                        to="/settings"
                        variant="secondary"
                        onClick={() => setMobileOpen(false)}
                        leftIcon={<Settings className="h-4 w-4" />}
                      >
                        Settings
                      </ButtonLink>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={handleSignOut}
                      loading={signingOut}
                      leftIcon={<LogOut className="h-4 w-4" />}
                      className="mt-2 w-full justify-start px-4 text-silver"
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <ButtonLink
                      to="/signup?redirect=%2Fexchanges%2Fnew"
                      onClick={() => setMobileOpen(false)}
                      leftIcon={<Sparkles className="h-4 w-4" />}
                      className="w-full"
                    >
                      Draw Names · Create an exchange
                    </ButtonLink>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <ButtonLink to="/login" variant="secondary" onClick={() => setMobileOpen(false)}>
                        Sign in
                      </ButtonLink>
                      <ButtonLink to="/join" variant="secondary" onClick={() => setMobileOpen(false)}>
                        Join a circle
                      </ButtonLink>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
