import { cn } from '@/lib/cn';

export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  id,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  id?: string;
}) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-midnight-900 disabled:cursor-not-allowed disabled:opacity-50',
        checked
          ? 'border-gold-300/60 bg-gradient-to-r from-gold-500 to-gold-300 shadow-gold-sm'
          : 'border-ice-200/20 bg-white/[0.07] hover:border-ice-200/40',
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 transform rounded-full shadow-md transition-transform duration-300',
          checked ? 'translate-x-[22px] bg-midnight-950' : 'translate-x-[3px] bg-ice-100/90',
        )}
        aria-hidden="true"
      />
    </button>
  );
}
