import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { CrystalGiftMark } from './CrystalGiftMark';

export function Logo({
  to = '/',
  className,
  compact = false,
  markClassName,
  subtitle = false,
}: {
  to?: string;
  className?: string;
  compact?: boolean;
  markClassName?: string;
  subtitle?: boolean;
}) {
  return (
    <Link
      to={to}
      aria-label="YuleBallDrop — home"
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/70 focus-visible:ring-offset-4 focus-visible:ring-offset-midnight-900',
        className,
      )}
    >
      <span
        className={cn(
          'shrink-0 drop-shadow-[0_0_14px_rgba(143,211,255,0.35)] transition-transform duration-500 group-hover:rotate-[-4deg] group-hover:scale-105',
          compact ? 'h-9 w-9' : 'h-11 w-11',
          markClassName,
        )}
      >
        <CrystalGiftMark />
      </span>
      <span className="flex flex-col">
        <span
          className={cn(
            'gold-text whitespace-nowrap font-display font-bold leading-none tracking-[0.015em] drop-shadow-[0_2px_12px_rgba(230,193,110,0.22)]',
            compact ? 'text-[1.12rem]' : 'text-[1.3rem] sm:text-[1.38rem]',
          )}
        >
          YuleBallDrop
        </span>
        {subtitle ? (
          <span className="mt-1.5 text-[9px] font-medium uppercase tracking-[0.3em] text-silver/80">
            Secret Santa, Sorted.
          </span>
        ) : null}
      </span>
    </Link>
  );
}
