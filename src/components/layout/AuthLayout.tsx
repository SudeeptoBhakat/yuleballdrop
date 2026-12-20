import type { CSSProperties, ReactNode } from 'react';
import { Snowflake } from 'lucide-react';
import { FloatingCandles, GreatHallWindow, HouseBanner, StarField } from '@/components/brand/Decor';
import { CrystalGiftMark } from '@/components/brand/CrystalGiftMark';

export function AuthLayout({
  children,
  asideKicker = 'After dark in the Great Hall',
  asideTitle = 'Every name is written in candlelight.',
  asideText = 'A private wishlist, one fair draw, and a little winter theatre. Step in whenever you’re ready.',
}: {
  children: ReactNode;
  asideKicker?: string;
  asideTitle?: string;
  asideText?: string;
}) {
  return (
    <div className="section-shell py-10 sm:py-14 lg:py-16">
      <div className="mx-auto grid max-w-[1160px] grid-cols-1 items-stretch gap-8 lg:grid-cols-[minmax(0,1.02fr)_0.98fr] lg:gap-10">
        <div className="flex min-w-0 items-center">
          <div className="glass-strong relative w-full overflow-hidden p-6 sm:p-9">
            <div
              className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold-400/[0.08] blur-3xl"
              aria-hidden="true"
            />
            <div className="relative">{children}</div>
          </div>
        </div>

        <aside className="relative hidden min-h-[660px] overflow-hidden rounded-[1.75rem] border border-ice-200/15 bg-gradient-to-b from-[#172D4D]/90 via-[#101F37]/80 to-[#091221]/95 shadow-lift lg:flex lg:flex-col">
          <div className="hero-halo !inset-[10%]" aria-hidden="true" />
          <GreatHallWindow className="pointer-events-none absolute left-1/2 top-[46px] h-[86%] w-auto -translate-x-1/2 opacity-80" />
          <StarField />
          <div className="absolute inset-0 z-10">
            <FloatingCandles variant="auth" />
          </div>
          <HouseBanner
            tone="cranberry"
            icon="crown"
            className="left-[11%] z-20 scale-[0.82]"
            style={{ '--dur': '7.5s' } as CSSProperties}
          />
          <HouseBanner
            tone="evergreen"
            icon="direwolf"
            className="right-[11%] z-20 scale-[0.82]"
            style={{ '--dur': '8.5s' } as CSSProperties}
          />

          <div className="relative z-20 flex items-start justify-between gap-3 p-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/25 bg-midnight-950/40 px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-200 backdrop-blur-sm">
              <Snowflake className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
              The Great Hall
            </span>
            <span className="rounded-full border border-ice-200/15 bg-midnight-950/40 px-3.5 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ice-100/80 backdrop-blur-sm">
              Winter 2026
            </span>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center">
            <div className="relative mt-2 aspect-square w-[64%] max-w-[330px] animate-float-slow">
              <CrystalGiftMark className="drop-shadow-[0_28px_44px_rgba(2,8,23,0.65)]" />
            </div>
          </div>

          <div className="relative z-20 mt-auto px-8 pb-8 pt-16">
            <div
              className="pointer-events-none absolute inset-0 -top-10 bg-gradient-to-t from-midnight-950/95 via-midnight-950/70 to-transparent"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="eyebrow">{asideKicker}</p>
              <h2 className="mt-4 font-display text-[26px] font-semibold leading-snug text-snow">
                {asideTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-silver">{asideText}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function AuthErrorBanner({ message }: { message: string }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-xl border border-cranberry-400/35 bg-cranberry-500/[0.12] px-3.5 py-3 text-[13px] leading-relaxed text-[#F5B5C0]"
      role="alert"
    >
      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-cranberry-400" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
