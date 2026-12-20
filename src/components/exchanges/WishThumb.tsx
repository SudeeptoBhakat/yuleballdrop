import { useState } from 'react';
import { Gift } from 'lucide-react';
import { cn } from '@/lib/cn';

const TONES = [
  { from: '#E6C16E', to: '#8A6428', text: '#FFF8E4' },
  { from: '#8FD3FF', to: '#2D6EA3', text: '#F0FAFF' },
  { from: '#E58AA0', to: '#8E3149', text: '#FFF1F4' },
  { from: '#9BE0C0', to: '#2C6B58', text: '#F0FFF9' },
  { from: '#C6A8F5', to: '#5B3F94', text: '#F7F2FF' },
  { from: '#F2A56B', to: '#93491F', text: '#FFF6EE' },
] as const;

function hashName(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

/**
 * Square gift thumbnail: shows the wish's image when available and a crafted
 * monogram tile as a graceful fallback (offline, broken link, or no image).
 */
export function WishThumb({
  name,
  imageUrl,
  className,
  iconClassName,
  rounded = 'rounded-xl',
}: {
  name: string;
  imageUrl?: string | null;
  className?: string;
  iconClassName?: string;
  rounded?: string;
}) {
  const [failed, setFailed] = useState(false);
  const tone = TONES[hashName(name) % TONES.length];
  const showImage = Boolean(imageUrl) && !failed;
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <span
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden border border-white/10',
        rounded,
        className,
      )}
      style={{
        background: showImage
          ? undefined
          : `radial-gradient(circle at 28% 20%, ${tone.from}55, transparent 62%), linear-gradient(140deg, ${tone.from}30, ${tone.to}40 65%, rgba(7,13,24,0.75))`,
      }}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={imageUrl ?? undefined}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <Gift className={cn('absolute right-1.5 top-1.5 h-4 w-4 opacity-40', iconClassName)} style={{ color: tone.from }} />
          <span
            className={cn('font-display text-2xl font-semibold leading-none', iconClassName)}
            style={{ color: tone.text }}
          >
            {initial}
          </span>
          <span
            className="pointer-events-none absolute inset-x-2 bottom-1.5 h-px opacity-50"
            style={{ background: `linear-gradient(90deg, transparent, ${tone.from}, transparent)` }}
          />
        </>
      )}
    </span>
  );
}
