import { cn } from '@/lib/cn';
import { initialsOf } from '@/lib/format';

const SIZES = {
  xs: 'h-6 w-6 text-[9px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-20 w-20 text-xl',
  '2xl': 'h-24 w-24 text-2xl',
} as const;

export type AvatarSize = keyof typeof SIZES;

export function Avatar({
  name,
  color = '#8FD3FF',
  size = 'md',
  className,
  ring = false,
}: {
  name: string;
  color?: string;
  size?: AvatarSize;
  className?: string;
  ring?: boolean;
}) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full border font-display font-semibold uppercase leading-none tracking-wide',
        SIZES[size],
        ring && 'ring-2 ring-midnight-900',
        className,
      )}
      style={{
        color,
        borderColor: `${color}80`,
        background: `radial-gradient(circle at 30% 25%, ${color}3D, ${color}14 58%, rgba(7, 13, 24, 0.5) 100%)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.16), 0 6px 18px -8px ${color}66`,
      }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}
