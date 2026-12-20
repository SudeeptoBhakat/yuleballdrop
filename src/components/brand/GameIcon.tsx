import { useMemo } from 'react';
import castleRaw from '@/assets/vectors/castle.svg?raw';
import candleFlameRaw from '@/assets/vectors/candle-flame.svg?raw';
import crownRaw from '@/assets/vectors/crown.svg?raw';
import crystalShineRaw from '@/assets/vectors/crystal-shine.svg?raw';
import direwolfRaw from '@/assets/vectors/direwolf.svg?raw';
import keyRaw from '@/assets/vectors/key.svg?raw';
import lanternFlameRaw from '@/assets/vectors/lantern-flame.svg?raw';
import owlRaw from '@/assets/vectors/owl.svg?raw';
import pineTreeRaw from '@/assets/vectors/pine-tree.svg?raw';
import ribbonRaw from '@/assets/vectors/ribbon.svg?raw';
import { cn } from '@/lib/cn';

const RAW_ICONS = {
  castle: castleRaw,
  crown: crownRaw,
  direwolf: direwolfRaw,
  pine: pineTreeRaw,
  owl: owlRaw,
  key: keyRaw,
  lantern: lanternFlameRaw,
  ribbon: ribbonRaw,
  crystal: crystalShineRaw,
  candle: candleFlameRaw,
} as const;

export type GameIconName = keyof typeof RAW_ICONS;

function cleanSvg(raw: string) {
  return raw
    .replace(/<path d="M0 0h512v512H0z"\s*\/>/g, '')
    .replace(/fill="#fff"/g, 'fill="currentColor"')
    .replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet" ');
}

const CLEANED: Record<GameIconName, string> = Object.fromEntries(
  Object.entries(RAW_ICONS).map(([name, raw]) => [name, cleanSvg(raw)]),
) as Record<GameIconName, string>;

/**
 * Free fantasy vector icons from Game-icons.net (CC BY 3.0, artist Lorc),
 * used as small heraldic ornaments. Local SVG files keep the app offline-safe.
 */
export function GameIcon({ name, className }: { name: GameIconName; className?: string }) {
  const html = useMemo(() => CLEANED[name], [name]);
  return (
    <span
      className={cn('inline-block shrink-0 leading-none [&>svg]:block [&>svg]:h-full [&>svg]:w-full', className)}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
