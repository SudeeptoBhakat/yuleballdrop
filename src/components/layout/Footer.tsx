import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { CastleSkyline } from '@/components/brand/Decor';
import { Logo } from '@/components/brand/Logo';

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex w-fit items-center text-sm text-silver/80 transition-colors duration-300 hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 rounded"
    >
      {children}
    </Link>
  );
}

export function Footer({ variant = 'slim' }: { variant?: 'full' | 'slim' }) {
  const { user } = useAuth();

  if (variant === 'slim') {
    return (
      <footer className="relative z-10 mt-4 border-t border-white/[0.06]">
        <div className="section-shell flex flex-col items-center justify-between gap-3 py-6 text-center text-xs text-silver/70 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} YuleBallDrop · Secret Santa, Sorted.</p>
          <div className="flex items-center gap-5">
            <Link to="/#how-it-works" className="transition hover:text-gold-200">
              How it works
            </Link>
            <Link to="/join" className="transition hover:text-gold-200">
              Join a circle
            </Link>
            <span className="hidden sm:inline">Private by design</span>
          </div>
        </div>
      </footer>
    );
  }

  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-12 overflow-hidden border-t border-white/[0.07]">
      <div className="relative">
        <div className="relative z-10 section-shell pt-16 sm:pt-20">
          <div className="grid gap-10 pb-10 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-5">
              <Logo subtitle />
              <p className="mt-5 max-w-sm font-serif text-xl italic leading-relaxed text-silver">
                “Make gifting magical, even miles apart.”
              </p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-silver/75">
                Fair draws, private wishlists and quiet dropout recovery — wrapped in a little Great Hall magic.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {['Private wishlists', 'One name per guest', 'No organizer peeking'].map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-ice-200/15 bg-white/[0.035] px-3 py-1.5 text-[11px] tracking-wide text-silver"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">
                Explore
              </h3>
              <ul className="mt-4 space-y-3">
                <li>
                  <FooterLink to="/#how-it-works">How it works</FooterLink>
                </li>
                <li>
                  <FooterLink to="/#features">Why YuleBallDrop</FooterLink>
                </li>
                <li>
                  <FooterLink to={user ? '/exchanges/new' : '/signup?redirect=%2Fexchanges%2Fnew'}>
                    Create an exchange
                  </FooterLink>
                </li>
                <li>
                  <FooterLink to="/join">Join with a code</FooterLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">
                The Magic
              </h3>
              <ul className="mt-4 space-y-3">
                <li>
                  <FooterLink to="/#features">Private wishlists</FooterLink>
                </li>
                <li>
                  <FooterLink to="/#how-it-works">Fair, restricted draws</FooterLink>
                </li>
                <li>
                  <FooterLink to="/#features">Budget control</FooterLink>
                </li>
                <li>
                  <FooterLink to="/#features">Dropout recovery</FooterLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">
                Your Seat
              </h3>
              <ul className="mt-4 space-y-3">
                {user ? (
                  <>
                    <li>
                      <FooterLink to="/dashboard">My circle</FooterLink>
                    </li>
                    <li>
                      <FooterLink to="/wishlists">Wishlist vault</FooterLink>
                    </li>
                    <li>
                      <FooterLink to="/settings">Profile &amp; settings</FooterLink>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <FooterLink to="/login">Sign in</FooterLink>
                    </li>
                    <li>
                      <FooterLink to="/signup">Create an account</FooterLink>
                    </li>
                    <li>
                      <FooterLink to="/forgot-password">Forgot password</FooterLink>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="relative">
          <CastleSkyline className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[150px] opacity-90 sm:h-[190px]" />
          <div
            className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-midnight-950/10 via-midnight-950/25 to-midnight-950/70"
            aria-hidden="true"
          />
          <div className="section-shell relative z-10 flex flex-col items-center justify-between gap-2 pb-7 pt-[112px] text-center text-[11px] leading-relaxed text-silver/65 sm:flex-row sm:items-end sm:pb-9 sm:pt-[140px] sm:text-left">
            <p>© {year} YuleBallDrop. Made with a little magic, mulled wine and careful secrets.</p>
            <p className="max-w-md sm:text-right">
              Heraldic vectors by Lorc via{' '}
              <a
                href="https://game-icons.net"
                target="_blank"
                rel="noreferrer noopener"
                className="text-silver/85 underline decoration-silver/30 underline-offset-4 transition hover:text-gold-200"
              >
                game-icons.net
              </a>{' '}
              (CC BY 3.0). All other artwork is original.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
