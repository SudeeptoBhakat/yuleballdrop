import { useId } from 'react';
import { cn } from '@/lib/cn';

function sparkle(cx: number, cy: number, s: number) {
  const c = s * 0.16;
  return `M${cx} ${cy - s} Q${cx + c} ${cy - c} ${cx + s} ${cy} Q${cx + c} ${cy + c} ${cx} ${cy + s} Q${cx - c} ${cy + c} ${cx - s} ${cy} Q${cx - c} ${cy - c} ${cx} ${cy - s}Z`;
}

function SnowflakeGlyph({
  cx,
  cy,
  r,
  opacity = 0.7,
  width = 2.2,
}: {
  cx: number;
  cy: number;
  r: number;
  opacity?: number;
  width?: number;
}) {
  const arms = [0, 60, 120];
  return (
    <g transform={`translate(${cx} ${cy})`} stroke="#DDF4FF" strokeOpacity={opacity} strokeWidth={width} strokeLinecap="round" fill="none">
      {arms.map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <line x1="0" y1={-r} x2="0" y2={r} />
          <path d={`M0 ${-r * 0.58} L${-r * 0.26} ${-r * 0.82} M0 ${-r * 0.58} L${r * 0.26} ${-r * 0.82} M0 ${r * 0.58} L${-r * 0.26} ${r * 0.82} M0 ${r * 0.58} L${r * 0.26} ${r * 0.82}`} />
        </g>
      ))}
      <circle r={r * 0.13} fill="#F4FBFF" stroke="none" />
    </g>
  );
}

/**
 * YuleBallDrop crystal-gift mark, drawn as original scalable vector art:
 * an icy faceted gift with a candle-gold bow adrift in a winter halo.
 */
export function CrystalGiftMark({ className }: { className?: string }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;

  return (
    <svg
      viewBox="0 0 420 420"
      className={cn('block h-full w-full overflow-visible', className)}
      role="img"
      aria-label="YuleBallDrop crystal gift emblem"
    >
      <defs>
        <radialGradient id={id('halo')} cx="50%" cy="47%" r="52%">
          <stop offset="0%" stopColor="#BDEBFF" stopOpacity="0.85" />
          <stop offset="30%" stopColor="#6BBCEB" stopOpacity="0.48" />
          <stop offset="62%" stopColor="#2F7FB8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0B1220" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('orb')} cx="42%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#E1F4FF" stopOpacity="0.6" />
          <stop offset="45%" stopColor="#8FD3FF" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#1B4A78" stopOpacity="0.05" />
        </radialGradient>
        <linearGradient id={id('ring')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C16E" stopOpacity="0.5" />
          <stop offset="50%" stopColor="#8FD3FF" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#E6C16E" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={id('left')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D9F3FF" />
          <stop offset="38%" stopColor="#94D5F8" />
          <stop offset="76%" stopColor="#589FD3" />
          <stop offset="100%" stopColor="#3A78AD" />
        </linearGradient>
        <linearGradient id={id('right')} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B6E4FF" />
          <stop offset="40%" stopColor="#6DB6E4" />
          <stop offset="80%" stopColor="#3578AE" />
          <stop offset="100%" stopColor="#215585" />
        </linearGradient>
        <linearGradient id={id('top')} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FAFEFF" />
          <stop offset="45%" stopColor="#CDEEFF" />
          <stop offset="100%" stopColor="#83C7EF" />
        </linearGradient>
        <linearGradient id={id('lid')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D4F1FF" />
          <stop offset="55%" stopColor="#7FC4ED" />
          <stop offset="100%" stopColor="#4B8FC4" />
        </linearGradient>
        <linearGradient id={id('ribbon')} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#FFFBEE" />
          <stop offset="32%" stopColor="#F5DFA5" />
          <stop offset="66%" stopColor="#E6C16E" />
          <stop offset="100%" stopColor="#B58A42" />
        </linearGradient>
        <linearGradient id={id('ribbonCool')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#EAF8FF" />
          <stop offset="42%" stopColor="#A9DAF7" />
          <stop offset="100%" stopColor="#E6F6FF" />
        </linearGradient>
        <linearGradient id={id('icicle')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F4FBFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#9EDAFB" stopOpacity="0.55" />
        </linearGradient>
        <filter id={id('blur')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={id('glow')} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Halo and orbit */}
      <circle cx="210" cy="200" r="199" fill={url('halo')} />
      <circle cx="210" cy="196" r="145" fill={url('orb')} />
      <circle cx="210" cy="200" r="158" stroke={url('ring')} strokeWidth="1.4" fill="none" />
      <circle cx="210" cy="200" r="184" stroke="#BCE7FF" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="1.5 10" strokeLinecap="round" fill="none" />

      {/* Sky ornaments behind the box */}
      <SnowflakeGlyph cx={110} cy={98} r={15} opacity={0.62} />
      <SnowflakeGlyph cx={304} cy={92} r={19} opacity={0.7} />
      <SnowflakeGlyph cx={358} cy={248} r={12} opacity={0.48} width={1.8} />
      <SnowflakeGlyph cx={70} cy={154} r={10} opacity={0.42} width={1.7} />
      <g fill="#F6E4B5" filter={url('glow')}>
        <path d={sparkle(84, 118, 7)} opacity="0.95" />
        <path d={sparkle(334, 132, 9)} opacity="0.95" />
        <path d={sparkle(286, 58, 5)} opacity="0.75" />
        <path d={sparkle(146, 56, 4.5)} opacity="0.8" />
      </g>
      <g fill="#DDF4FF">
        <path d={sparkle(62, 230, 5)} opacity="0.8" />
        <path d={sparkle(356, 178, 4.5)} opacity="0.75" />
        <path d={sparkle(132, 44, 3.2)} opacity="0.7" />
      </g>
      <g fill="#E6C16E" opacity="0.7">
        <circle cx="100" cy="330" r="2.2" />
        <circle cx="318" cy="332" r="2.2" />
        <circle cx="352" cy="96" r="1.8" />
        <circle cx="62" cy="196" r="1.8" />
      </g>

      {/* Grounding shadow */}
      <ellipse cx="210" cy="364" rx="114" ry="15" fill="#020814" opacity="0.7" filter={url('blur')} />

      {/* Crystal base */}
      <path d="M96 212 L210 250 L210 356 L96 314 Z" fill={url('left')} stroke="#12365D" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M324 212 L210 250 L210 356 L324 314 Z" fill={url('right')} stroke="#12365D" strokeWidth="3.6" strokeLinejoin="round" />

      {/* Facets */}
      <path d="M96 212 L148 229 L118 290 Z" fill="#FFFFFF" opacity="0.3" />
      <path d="M96 314 L148 300 L160 340 L122 322 Z" fill="#D8F3FF" opacity="0.24" />
      <path d="M148 259 L174 268 L174 342 L156 332 Z" fill="#1B4F82" opacity="0.25" />
      <path d="M324 212 L274 229 L300 288 Z" fill="#0C2B4D" opacity="0.24" />
      <path d="M324 314 L270 299 L266 323 L286 332 Z" fill="#D8F3FF" opacity="0.2" />
      <path d="M270 264 L246 270 L246 342 L268 332 Z" fill="#B7E6FF" opacity="0.16" />
      <g stroke="#E7F7FF" strokeOpacity="0.42" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <path d="M96 212 L148 229 L148 259 L118 290 L148 300 L148 330" />
        <path d="M324 212 L274 229 L274 262 L300 288 L274 300 L270 324" />
        <path d="M160 237 L160 342 M260 237 L260 342" strokeOpacity="0.25" />
      </g>

      {/* Cool-toned ribbons wrapping the faces near the front corner */}
      <path d="M174 238 L200 246.5 L200 352.3 L174 342.7 Z" fill={url('ribbonCool')} stroke="#1D4E7E" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M220 246.5 L246 238 L246 342.7 L220 352.3 Z" fill={url('ribbonCool')} stroke="#1D4E7E" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M174 276 L200 284.5 M220 284.5 L246 276" stroke="#F6FCFF" strokeOpacity="0.75" strokeWidth="1.4" />

      {/* Corner edge highlight */}
      <path d="M210 252 L210 354" stroke="#ECFAFF" strokeOpacity="0.85" strokeWidth="2.4" strokeLinecap="round" />

      {/* Lid */}
      <path d="M78 184 L210 231 L210 256 L78 209 Z" fill={url('lid')} stroke="#12365D" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M342 184 L210 231 L210 256 L342 209 Z" fill="#4F98CC" stroke="#12365D" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M210 136 L342 184 L210 231 L78 184 Z" fill={url('top')} stroke="#12365D" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M210 136 L78 184 L140 188 Z" fill="#FFFFFF" opacity="0.34" />
      <path d="M210 136 L342 184 L284 188 Z" fill="#FFFFFF" opacity="0.16" />
      <path d="M78 184 L210 136 L210 231 Z" fill="#E8F8FF" opacity="0.16" />
      <path d="M90 186 L210 142 L330 186" stroke="#F6FCFF" strokeOpacity="0.7" strokeWidth="1.3" fill="none" />
      <path d="M110 205 L128 199 M292 200 L310 206" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />

      {/* Icicles under the lid rim */}
      <g fill={url('icicle')} stroke="#2C6CA0" strokeOpacity="0.35" strokeWidth="0.8" strokeLinejoin="round">
        <path d="M98 216 L108 219.5 L103 238 Z" />
        <path d="M126 226 L135 229 L131 247 Z" />
        <path d="M157 237 L166 240 L162 257 Z" />
        <path d="M185 246.5 L193 250 L190 266 Z" />
        <path d="M294 216 L304 212.5 L300 232 Z" />
        <path d="M266 226 L275 223 L271 243 Z" />
        <path d="M236 237 L245 234 L241 253 Z" />
        <path d="M210 246.5 L218 249.5 L214 262 Z" />
      </g>

      {/* Ribbon over the lid + bow */}
      <path d="M197 143 L223 143 L223 224 L210 236 L197 224 Z" fill={url('ribbon')} stroke="#6F5225" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M203 148 L203 224 M217 148 L217 222" stroke="#FFF8E4" strokeOpacity="0.6" strokeWidth="1.2" />

      <g stroke="#173A63" strokeWidth="3" strokeLinejoin="round">
        <path d="M204 158 C184 172 166 183 148 187 L160 208 C181 198 199 180 211 163 Z" fill={url('ribbon')} />
        <path d="M216 158 C236 172 254 183 272 187 L260 208 C239 198 221 180 209 163 Z" fill={url('ribbon')} />
      </g>
      <g stroke="#173A63" strokeWidth="3.2" strokeLinejoin="round">
        <path d="M208 153 C188 154 158 139 145 118 C135 101 143 85 160 85 C181 85 200 110 211 141 Z" fill={url('ribbon')} />
        <path d="M212 153 C232 154 262 139 275 118 C285 101 277 85 260 85 C239 85 220 110 209 141 Z" fill={url('ribbon')} />
      </g>
      <path d="M197 142 C181 134 161 119 155 105 C151 96 156 92 164 94 C178 99 192 121 197 142 Z" fill="#A97D39" opacity="0.72" />
      <path d="M223 142 C239 134 259 119 265 105 C269 96 264 92 256 94 C242 99 228 121 223 142 Z" fill="#A97D39" opacity="0.72" />
      <path d="M152 98 C168 106 188 126 198 147 M268 98 C252 106 232 126 222 147" stroke="#FFF5D8" strokeOpacity="0.75" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse cx="210" cy="152" rx="19" ry="15" fill={url('ribbon')} stroke="#173A63" strokeWidth="3" />
      <path d="M198 148 C204 143 216 143 222 148" stroke="#FFF7E2" strokeOpacity="0.8" strokeWidth="1.6" fill="none" strokeLinecap="round" />

      {/* Inner sparkles on the gift */}
      <g fill="#FFFFFF" filter={url('glow')}>
        <path d={sparkle(124, 274, 7)} opacity="0.95" />
        <path d={sparkle(290, 282, 6)} opacity="0.85" />
        <path d={sparkle(238, 300, 3.5)} opacity="0.8" />
        <path d={sparkle(134, 246, 3)} opacity="0.7" />
      </g>
      <path d="M210 334 L214 344 L210 340 L206 344 Z" fill="#F6E4B5" opacity="0.75" />
    </svg>
  );
}
