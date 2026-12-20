import { useCountdown } from '@/hooks/useCountdown';
import { cn } from '@/lib/cn';

const pad = (value: number) => String(value).padStart(2, '0');

export function CountdownCells({
  targetIso,
  showSeconds = false,
  size = 'md',
  tone = 'default',
  pastLabel = 'The moment has arrived',
  className,
}: {
  targetIso: string;
  showSeconds?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'default' | 'gold';
  pastLabel?: string;
  className?: string;
}) {
  const countdown = useCountdown(targetIso);

  if (!countdown || countdown.isPast) {
    return (
      <p className={cn('font-serif text-base italic text-silver', className)} role="status">
        {pastLabel}
      </p>
    );
  }

  const units = showSeconds
    ? [
        { label: 'days', value: countdown.days },
        { label: 'hrs', value: countdown.hours },
        { label: 'min', value: countdown.minutes },
        { label: 'sec', value: countdown.seconds },
      ]
    : [
        { label: 'days', value: countdown.days },
        { label: 'hrs', value: countdown.hours },
        { label: 'min', value: countdown.minutes },
      ];

  const valueSize = size === 'lg' ? 'text-2xl sm:text-[1.7rem]' : size === 'sm' ? 'text-base' : 'text-xl';
  const cellPad = size === 'lg' ? 'px-3.5 py-2.5 min-w-[62px] sm:min-w-[72px]' : size === 'sm' ? 'px-2 py-1.5 min-w-[46px]' : 'px-3 py-2 min-w-[56px]';

  return (
    <div
      className={cn('flex items-center gap-2', className)}
      role="timer"
      aria-label={`${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes remaining`}
    >
      {units.map((unit, index) => (
        <div key={unit.label} className="flex items-center gap-2">
          <div
            className={cn(
              'rounded-xl border text-center backdrop-blur-sm',
              tone === 'gold'
                ? 'border-gold-300/30 bg-gold-400/[0.08]'
                : 'border-ice-200/15 bg-midnight-950/40',
              cellPad,
            )}
          >
            <span
              className={cn(
                'block font-mono font-semibold leading-none tabular-nums tracking-tight',
                tone === 'gold' ? 'text-gold-100' : 'text-snow',
                valueSize,
              )}
            >
              {pad(unit.value)}
            </span>
            <span className="mt-1.5 block text-[9px] font-medium uppercase tracking-[0.2em] text-silver/70">
              {unit.label}
            </span>
          </div>
          {index < units.length - 1 ? (
            <span className="pb-3 text-lg font-semibold text-silver/35" aria-hidden="true">
              :
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
