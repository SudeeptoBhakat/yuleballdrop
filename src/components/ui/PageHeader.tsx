import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/cn';

export function PageHeader({
  backTo,
  backLabel = 'Back',
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  backTo?: string;
  backLabel?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-8', className)}>
      {backTo ? (
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 rounded-full text-[13px] font-medium text-silver transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {backLabel}
        </Link>
      ) : null}
      <div className={cn('flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between', backTo && 'mt-4')}>
        <div className="min-w-0">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1
            className={cn(
              'font-display text-3xl font-semibold leading-tight tracking-[-0.01em] text-snow sm:text-[2.35rem]',
              eyebrow && 'mt-3.5',
            )}
          >
            {title}
          </h1>
          {description ? (
            <div className="mt-3 max-w-2xl text-sm leading-relaxed text-silver sm:text-[15px]">{description}</div>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>
    </div>
  );
}
