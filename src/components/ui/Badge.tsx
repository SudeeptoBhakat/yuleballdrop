import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'gold' | 'ice' | 'neutral' | 'success' | 'danger' | 'muted';

const STYLES: Record<BadgeVariant, string> = {
  gold: 'border-gold-400/35 bg-gold-400/10 text-gold-200',
  ice: 'border-ice-400/35 bg-ice-400/10 text-ice-200',
  neutral: 'border-white/15 bg-white/[0.06] text-snow/85',
  success: 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200',
  danger: 'border-cranberry-400/40 bg-cranberry-500/15 text-[#F3A7B4]',
  muted: 'border-white/10 bg-white/[0.035] text-silver',
};

const DOTS: Record<BadgeVariant, string> = {
  gold: 'bg-gold-300',
  ice: 'bg-ice-300',
  neutral: 'bg-snow/80',
  success: 'bg-emerald-300',
  danger: 'bg-cranberry-400',
  muted: 'bg-silver/70',
};

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none tracking-[0.02em]',
        STYLES[variant],
        className,
      )}
    >
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', DOTS[variant])} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
