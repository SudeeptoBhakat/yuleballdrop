import type { ComponentType, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Snowflake } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

export function PageLoader({ label = 'Lighting the candles…', fullScreen = false }: { label?: string; fullScreen?: boolean }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-5 px-6 text-center',
        fullScreen ? 'min-h-screen' : 'min-h-[55vh] py-20',
      )}
      role="status"
      aria-live="polite"
    >
      <div className="relative h-16 w-16">
        <span className="absolute inset-0 rounded-full border border-ice-300/15" aria-hidden="true" />
        <span
          className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-gold-300 border-r-ice-300/50"
          aria-hidden="true"
        />
        <Snowflake className="absolute inset-0 m-auto h-6 w-6 animate-pulse text-ice-200" aria-hidden="true" />
      </div>
      <p className="text-sm tracking-wide text-silver">{label}</p>
    </div>
  );
}

export function ErrorState({
  title = 'A candle guttered out.',
  message = 'We couldn’t load this just now. Please try again.',
  onRetry,
  action,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('glass mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center', className)} role="alert">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-cranberry-400/30 bg-cranberry-500/10 text-[#F3A7B4]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-display text-xl font-semibold text-snow">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-silver">{message}</p>
      {onRetry || action ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onRetry ? (
            <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  children,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('glass flex flex-col items-center px-6 py-12 text-center sm:px-10', className)}>
      {children}
      {Icon ? (
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200 shadow-ice">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      ) : null}
      <h3 className="mt-5 font-display text-xl font-semibold text-snow">{title}</h3>
      {description ? <p className="mt-2 max-w-md text-sm leading-relaxed text-silver">{description}</p> : null}
      {action || secondaryAction ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
