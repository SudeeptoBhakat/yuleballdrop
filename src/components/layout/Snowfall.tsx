import type { CSSProperties } from 'react';

type SnowVars = CSSProperties & Record<`--${string}`, string | number>;

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface Flake {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  blur: number;
}

interface Crystal {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  spin: number;
}

function buildSnow() {
  const random = seededRandom(20261225);
  const flakes: Flake[] = Array.from({ length: 48 }, () => {
    const size = 1.6 + random() * 4.2;
    return {
      left: random() * 100,
      size,
      duration: 16 + random() * 20,
      delay: -random() * 34,
      drift: (random() * 2 - 1) * 130,
      opacity: 0.18 + random() * 0.46,
      blur: size > 4.6 ? 1.3 : 0,
    };
  });
  const crystals: Crystal[] = Array.from({ length: 8 }, () => {
    const size = 11 + random() * 13;
    return {
      left: random() * 100,
      size,
      duration: 26 + random() * 22,
      delay: -random() * 44,
      drift: (random() * 2 - 1) * 150,
      opacity: 0.14 + random() * 0.18,
      spin: random() > 0.5 ? 1 : -1,
    };
  });
  return { flakes, crystals };
}

const SNOW = buildSnow();

function CrystalGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
      <path d="M12 1.5v21M3 6.75l18 10.5M3 17.25 21 6.75" />
      <path d="m9.4 3.8 2.6 2 2.6-2M9.4 20.2l2.6-2 2.6 2M4.3 9.2l3.1.8-.8-3.1M19.7 14.8l-3.1-.8.8 3.1M4.3 14.8l3.1-.8-.8 3.1M19.7 9.2l-3.1.8.8-3.1" />
    </svg>
  );
}

/**
 * Subtle CSS snowfall: 48 soft drifting flakes and 8 larger ice crystals.
 * Sits above the backdrop orbs and below page content so text stays crisp.
 */
export function Snowfall() {
  return (
    <div className="snow-layer" aria-hidden="true">
      {SNOW.flakes.map((flake, index) => (
        <span
          key={`f-${index}`}
          className="snow-flake"
          style={
            {
              '--left': `${flake.left}%`,
              '--size': `${flake.size}px`,
              '--duration': `${flake.duration}s`,
              '--delay': `${flake.delay}s`,
              '--drift': `${flake.drift}px`,
              '--opacity': flake.opacity,
              '--blur': `${flake.blur}px`,
            } as SnowVars
          }
        />
      ))}
      {SNOW.crystals.map((crystal, index) => (
        <span
          key={`c-${index}`}
          className="snow-crystal"
          style={
            {
              '--left': `${crystal.left}%`,
              '--size': `${crystal.size}px`,
              '--duration': `${crystal.duration}s`,
              '--delay': `${crystal.delay}s`,
              '--drift': `${crystal.drift}px`,
              '--opacity': crystal.opacity,
              '--spin': crystal.spin,
            } as SnowVars
          }
        >
          <CrystalGlyph />
        </span>
      ))}
    </div>
  );
}
