import { useId, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { GameIcon, type GameIconName } from './GameIcon';

type CssVars = CSSProperties & Record<`--${string}`, string | number>;

/* -------------------------------------------------------------------------- */
/*  Floating candles                                                          */
/* -------------------------------------------------------------------------- */

export function FloatingCandle({
  className,
  style,
  width = 34,
}: {
  className?: string;
  style?: CSSProperties;
  width?: number;
}) {
  const vars: CssVars = { ...(style as CssVars), '--w': `${width}px` };
  return (
    <span className={cn('candle', className)} style={vars} aria-hidden="true">
      <span className="candle-flame" />
      <span className="candle-wick" />
      <span className="candle-wax" />
    </span>
  );
}

const HERO_CANDLES: Array<{ className: string; width: number; dur: number; delay: number; opacity?: string }> = [
  { className: 'left-[5%] top-[17%] sm:left-[8%]', width: 30, dur: 7.5, delay: 0.2, opacity: 'opacity-90' },
  { className: 'left-[15%] top-[48%]', width: 24, dur: 8.5, delay: -2.4, opacity: 'opacity-80' },
  { className: 'left-[36%] top-[5%] hidden sm:flex', width: 22, dur: 9, delay: -4, opacity: 'opacity-70' },
  { className: 'right-[6%] top-[9%] sm:right-[9%]', width: 38, dur: 8, delay: -1.2 },
  { className: 'right-[13%] top-[47%]', width: 26, dur: 6.8, delay: -3.2, opacity: 'opacity-90' },
  { className: 'right-[36%] bottom-[10%] hidden md:flex', width: 22, dur: 9.5, delay: -5, opacity: 'opacity-70' },
];

export function FloatingCandles({ variant = 'hero' }: { variant?: 'hero' | 'auth' | 'compact' }) {
  const candles =
    variant === 'hero'
      ? HERO_CANDLES
      : variant === 'auth'
        ? [
            { className: 'left-[10%] top-[12%]', width: 30, dur: 8, delay: -1 },
            { className: 'right-[12%] top-[16%]', width: 34, dur: 7.2, delay: -3 },
            { className: 'left-[22%] bottom-[14%]', width: 24, dur: 9, delay: -4.5, opacity: 'opacity-80' },
            { className: 'right-[20%] bottom-[20%]', width: 22, dur: 7.8, delay: -2, opacity: 'opacity-80' },
          ]
        : [
            { className: 'left-[6%] top-[8%]', width: 20, dur: 7, delay: -1, opacity: 'opacity-80' },
            { className: 'right-[7%] top-[12%]', width: 22, dur: 8, delay: -3, opacity: 'opacity-80' },
          ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {candles.map((candle, index) => (
        <FloatingCandle
          key={index}
          className={cn(candle.className, candle.opacity)}
          width={candle.width}
          style={{ '--dur': `${candle.dur}s`, '--delay': `${candle.delay}s` } as CSSProperties}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Gothic hall window                                                        */
/* -------------------------------------------------------------------------- */

export function GreatHallWindow({ className }: { className?: string }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 440 640"
      className={cn('pointer-events-none select-none', className)}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id('glass')} x1="220" y1="40" x2="220" y2="600" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3DCA4" stopOpacity="0.3" />
          <stop offset="28%" stopColor="#8FD3FF" stopOpacity="0.16" />
          <stop offset="66%" stopColor="#3A78AD" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0B1220" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('stone')} x1="60" y1="40" x2="390" y2="600" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6C16E" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#BCE7FF" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#8FD3FF" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id={id('rose')} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#FBE7B8" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#8FD3FF" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0B1220" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer stone arch */}
      <path
        d="M26 618V262C26 150 116 60 220 18c104 42 194 132 194 244v356"
        stroke={`url(#${id('stone')})`}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M58 618V272c0-93 72-171 162-214 90 43 162 121 162 214v346"
        fill={`url(#${id('glass')})`}
        stroke="#BCE7FF"
        strokeOpacity="0.3"
        strokeWidth="2"
      />
      <path
        d="M74 618V276c0-84 63-155 146-198 83 43 146 114 146 198v342"
        stroke="#E6C16E"
        strokeOpacity="0.25"
        strokeWidth="1.4"
      />

      {/* Tracery: central mullion and transoms */}
      <g stroke="#BCE7FF" strokeOpacity="0.4" strokeWidth="2.2" strokeLinecap="round">
        <path d="M220 120V618" />
        <path d="M220 360H74M220 360H366" />
        <path d="M220 474H74M220 474H366" strokeOpacity="0.28" />
        <path d="M147 330V618M293 330V618" strokeOpacity="0.26" />
      </g>

      {/* Pointed lancet tracery */}
      <g stroke="#BCE7FF" strokeOpacity="0.32" strokeWidth="1.7" strokeLinecap="round">
        <path d="M147 330c0-48 28-82 73-118 45 36 73 70 73 118" />
        <path d="M110 618V392c0-58 42-104 110-152 68 48 110 94 110 152v226" strokeOpacity="0.18" />
      </g>

      {/* Rose window */}
      <circle cx="220" cy="214" r="76" fill={`url(#${id('rose')})`} stroke="#BCE7FF" strokeOpacity="0.42" strokeWidth="2" />
      <circle cx="220" cy="214" r="48" stroke="#E6C16E" strokeOpacity="0.45" strokeWidth="1.6" />
      <circle cx="220" cy="214" r="15" stroke="#F3DCA4" strokeOpacity="0.65" strokeWidth="1.6" />
      <g stroke="#BCE7FF" strokeOpacity="0.34" strokeWidth="1.5" strokeLinecap="round">
        <path d="M220 138V166M220 262V290M144 214H172M268 214H296" />
        <path d="M166 160l20 20M274 160l-20 20M166 268l20-20M274 268l-20-20" />
      </g>
      <g fill="#F3DCA4">
        <circle cx="220" cy="214" r="4.5" opacity="0.8" />
        <circle cx="220" cy="138" r="2.4" opacity="0.65" />
        <circle cx="220" cy="290" r="2.4" opacity="0.65" />
        <circle cx="144" cy="214" r="2.4" opacity="0.65" />
        <circle cx="296" cy="214" r="2.4" opacity="0.65" />
      </g>

      {/* Stained-glass glints */}
      <g fill="#F3DCA4" opacity="0.55">
        <path d="M111 428l8 14-8 14-8-14z" />
        <path d="M329 428l8 14-8 14-8-14z" />
        <path d="M111 530l6 11-6 11-6-11z" opacity="0.7" />
        <path d="M329 530l6 11-6 11-6-11z" opacity="0.7" />
      </g>
      <g fill="#BCE7FF" opacity="0.5">
        <circle cx="175" cy="424" r="2.5" />
        <circle cx="266" cy="424" r="2.5" />
        <circle cx="175" cy="528" r="2.2" />
        <circle cx="266" cy="528" r="2.2" />
        <circle cx="220" cy="414" r="3" />
        <path d="M220 496l7 12-7 12-7-12z" />
      </g>

      {/* Pinnacles */}
      <path d="M26 262l-18-38 18-32 18 32-18 38zM414 262l-18-38 18-32 18 32-18 38z" stroke="#E6C16E" strokeOpacity="0.45" strokeWidth="1.8" />
      <path d="M8 262h36M396 262h36" stroke="#E6C16E" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  House banners                                                             */
/* -------------------------------------------------------------------------- */

export function HouseBanner({
  tone = 'cranberry',
  icon = 'crown',
  className,
  style,
}: {
  tone?: 'cranberry' | 'evergreen';
  icon?: GameIconName;
  className?: string;
  style?: CSSProperties;
}) {
  const vars: CssVars = { ...(style as CssVars) };
  return (
    <div
      className={cn('banner flex flex-col items-center gap-2', className)}
      style={{
        background:
          tone === 'cranberry'
            ? 'linear-gradient(180deg, #6f1f30 0%, #461321 55%, #260b14 100%)'
            : 'linear-gradient(180deg, #1c4a3e 0%, #123329 55%, #0a1d18 100%)',
        ...vars,
      }}
      aria-hidden="true"
    >
      <span className="mt-0.5 h-1 w-1 rotate-45 bg-gold-300/80" />
      <GameIcon name={icon} className="h-8 w-8 text-gold-200/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]" />
      <span className="h-px w-5 bg-gold-300/45" />
      <span className="h-1 w-1 rotate-45 bg-gold-300/60" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Twinkling stars                                                           */
/* -------------------------------------------------------------------------- */

const STARS = [
  { left: '6%', top: '18%', size: 14, delay: 0 },
  { left: '18%', top: '9%', size: 9, delay: 1.4 },
  { left: '32%', top: '28%', size: 7, delay: 2.2 },
  { left: '58%', top: '8%', size: 10, delay: 0.8 },
  { left: '76%', top: '20%', size: 15, delay: 1.9 },
  { left: '90%', top: '10%', size: 8, delay: 2.8 },
  { left: '12%', top: '70%', size: 8, delay: 1.1 },
  { left: '86%', top: '66%', size: 11, delay: 0.4 },
  { left: '48%', top: '86%', size: 7, delay: 2.5 },
  { left: '66%', top: '78%', size: 6, delay: 1.6 },
];

export function StarField({ className }: { className?: string }) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden="true">
      {STARS.map((star, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          className="twinkle-star"
          style={
            {
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              '--dur': `${3 + (index % 4) * 0.7}s`,
              '--delay': `${star.delay}s`,
            } as CSSProperties
          }
        >
          <path
            d="M12 1c.7 6.6 4.4 10.3 11 11-6.6.7-10.3 4.4-11 11-.7-6.6-4.4-10.3-11-11 6.6-.7 10.3-4.4 11-11Z"
            fill="currentColor"
          />
        </svg>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Snowy castle skyline for the footer                                       */
/* -------------------------------------------------------------------------- */

function Pine({ x, y, scale = 1, opacity = 0.9 }: { x: number; y: number; scale?: number; opacity?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <path d="M0-74 22-34H11L30 0H-30L-11-34H-22Z" fill="#0A1A2A" />
      <path d="M0-74 12-50H5L15-20H6L18-4H8L0 2 -2-20 -10-34H-2Z" fill="#C7E4F8" opacity="0.28" />
      <rect x="-3" y="0" width="6" height="13" rx="1.5" fill="#07121F" />
    </g>
  );
}

export function CastleSkyline({ className }: { className?: string }) {
  return (
    <div className={cn('pointer-events-none w-full overflow-hidden', className)} aria-hidden="true">
      <svg viewBox="0 0 1440 200" className="block h-auto w-full" preserveAspectRatio="xMidYMax slice" fill="none">
        <defs>
          <linearGradient id="skyline-hill" x1="720" y1="80" x2="720" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#132D49" />
            <stop offset="100%" stopColor="#081324" />
          </linearGradient>
          <linearGradient id="skyline-far" x1="720" y1="90" x2="720" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F243D" />
            <stop offset="100%" stopColor="#0A1628" />
          </linearGradient>
        </defs>

        {/* Far ridge and towers */}
        <path d="M0 158c140-36 250-16 398-42 162-28 258 10 402-12 176-26 324-8 640 28v68H0Z" fill="url(#skyline-far)" opacity="0.85" />
        <g fill="#0D2037">
          <rect x="220" y="108" width="34" height="78" />
          <path d="M218 110 237 72l19 38Z" />
          <rect x="264" y="128" width="52" height="58" />
          <path d="M262 130l26-32 26 32Z" />
          <rect x="330" y="118" width="24" height="68" />
          <path d="M328 120l14-32 14 32Z" />
          <rect x="1108" y="112" width="28" height="74" />
          <path d="M1106 114l16-36 16 36Z" />
          <rect x="1146" y="128" width="58" height="58" />
          <rect x="1160" y="106" width="10" height="22" />
          <rect x="1180" y="106" width="10" height="22" />
          <rect x="1220" y="122" width="22" height="64" />
          <path d="M1218 124l13-34 13 34Z" />
        </g>
        <g fill="#E6C16E" opacity="0.6">
          <rect x="233" y="130" width="5" height="8" rx="2.5" />
          <rect x="282" y="148" width="5" height="8" rx="2.5" />
          <rect x="300" y="148" width="5" height="8" rx="2.5" />
          <rect x="1120" y="136" width="5" height="8" rx="2.5" />
          <rect x="1166" y="148" width="5" height="8" rx="2.5" />
          <rect x="1186" y="148" width="5" height="8" rx="2.5" />
          <rect x="1228" y="140" width="5" height="8" rx="2.5" />
        </g>

        {/* Main keep silhouette */}
        <g fill="#0B1C31">
          <rect x="620" y="96" width="64" height="102" />
          <path d="M614 100 652 44l38 56Z" />
          <rect x="684" y="120" width="92" height="80" />
          <rect x="700" y="102" width="12" height="20" />
          <rect x="724" y="102" width="12" height="20" />
          <rect x="748" y="102" width="12" height="20" />
          <rect x="776" y="88" width="44" height="112" />
          <path d="M772 92 798 40l26 52Z" />
          <path d="M798 40v-18" stroke="#BCE7FF" strokeOpacity="0.5" strokeWidth="2" />
          <rect x="840" y="134" width="32" height="66" />
          <path d="M838 136l16-34 16 34Z" />
        </g>
        <g fill="#F3DCA4" opacity="0.75">
          <rect x="640" y="126" width="6" height="11" rx="3" />
          <rect x="660" y="126" width="6" height="11" rx="3" />
          <rect x="648" y="160" width="6" height="11" rx="3" />
          <rect x="706" y="140" width="7" height="12" rx="3.5" />
          <rect x="738" y="140" width="7" height="12" rx="3.5" />
          <rect x="722" y="166" width="12" height="20" rx="6" />
          <rect x="790" y="126" width="6" height="11" rx="3" />
          <rect x="812" y="126" width="6" height="11" rx="3" />
          <rect x="852" y="158" width="6" height="10" rx="3" />
        </g>
        <path d="M652 62 652 92 M798 58 798 88 M620 102 652 94 686 102 M776 96 798 88 822 96" stroke="#D7EEFF" strokeOpacity="0.4" strokeWidth="2.5" strokeLinecap="round" />

        {/* Near snow hills */}
        <path d="M0 172c170-38 330-12 486 6 194 22 300-28 478-12 176 16 326 32 476 2v32H0Z" fill="url(#skyline-hill)" />
        <path d="M0 172c170-38 330-12 486 6 194 22 300-28 478-12 176 16 326 32 476 2" stroke="#BCE7FF" strokeOpacity="0.25" strokeWidth="1.5" />

        {/* Pines */}
        <Pine x={104} y={168} scale={0.95} />
        <Pine x={150} y={178} scale={0.65} opacity={0.8} />
        <Pine x={470} y={176} scale={0.8} />
        <Pine x={520} y={168} scale={1.05} />
        <Pine x={560} y={180} scale={0.6} opacity={0.75} />
        <Pine x={950} y={172} scale={1} />
        <Pine x={1000} y={182} scale={0.66} opacity={0.8} />
        <Pine x={1285} y={166} scale={1.05} />
        <Pine x={1340} y={176} scale={0.78} />
        <Pine x={1390} y={170} scale={0.92} />
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Ornamental divider / helpers                                              */
/* -------------------------------------------------------------------------- */

export function Ornament({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn('ornament-rule text-[11px] font-medium uppercase tracking-[0.3em]', className)}>
      <span className="flex items-center gap-3">
        <span className="h-1.5 w-1.5 rotate-45 bg-gold-300/80" aria-hidden="true" />
        {children}
        <span className="h-1.5 w-1.5 rotate-45 bg-gold-300/80" aria-hidden="true" />
      </span>
    </div>
  );
}
