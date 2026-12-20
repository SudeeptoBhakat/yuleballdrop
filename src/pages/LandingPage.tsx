import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock3,
  Gift,
  HeartHandshake,
  KeyRound,
  LockKeyhole,
  Pencil,
  Plus,
  Scale,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { Ornament, FloatingCandles, GreatHallWindow, HouseBanner, StarField } from '@/components/brand/Decor';
import { CrystalGiftMark } from '@/components/brand/CrystalGiftMark';
import { GameIcon, type GameIconName } from '@/components/brand/GameIcon';

const STEPS = [
  {
    number: '01',
    icon: Users,
    title: 'Gather your circle',
    blurb: 'Name the evening, set the budget, and invite friends with one link.',
    detail:
      'Set a comfortable budget range and the dates that matter. Share a single invitation code by message, email or carrier owl (well — a link).',
  },
  {
    number: '02',
    icon: BookHeart,
    title: 'Whisper your wishes',
    blurb: 'Everyone keeps a private gift vault, visible only to their giver.',
    detail:
      'Add the things you’d truly love, with links and little notes. No one else at the table can browse your list — not even the host.',
  },
  {
    number: '03',
    icon: Sparkles,
    title: 'Draw, reveal, celebrate',
    blurb: 'One fair draw, one secret name each, and a reveal worth waiting for.',
    detail:
      'Restricted pairs are respected automatically. When the draw is sealed, every guest privately unlocks their own recipient and wishlist.',
  },
] as const;

const FEATURES: Array<{
  icon: typeof BookHeart;
  title: string;
  description: string;
  note: string;
  iconName: GameIconName;
}> = [
  {
    icon: BookHeart,
    title: 'Private Wishlists',
    description: 'A beautiful gift vault for every guest. Only their Secret Santa ever gets the key.',
    note: 'Seen by you and your giver alone',
    iconName: 'key',
  },
  {
    icon: Scale,
    title: 'Fair Draws',
    description: 'One name each, no self-gifts, and restricted pairs always respected.',
    note: 'The organizer never sees the map',
    iconName: 'crown',
  },
  {
    icon: Wallet,
    title: 'Budget Control',
    description: 'Set a comfortable range so every gift feels generous, never awkward.',
    note: 'From a cosy $15 to a grand $100',
    iconName: 'ribbon',
  },
  {
    icon: HeartHandshake,
    title: 'Dropout Recovery',
    description: 'If someone steps away, the remaining names are quietly and fairly resealed.',
    note: 'No old or new pairs exposed',
    iconName: 'direwolf',
  },
];

function HeroStage() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[600px]">
      <div className="hero-halo" aria-hidden="true" />

      <HouseBanner
        tone="cranberry"
        icon="crown"
        className="left-[15%] top-0 z-30 hidden sm:flex"
        style={{ '--dur': '7s' } as CSSProperties}
      />
      <HouseBanner
        tone="evergreen"
        icon="direwolf"
        className="right-[13%] top-0 z-30 hidden sm:flex"
        style={{ '--dur': '8.4s' } as CSSProperties}
      />

      <GreatHallWindow className="hero-arches absolute left-1/2 top-[1%] z-[1] h-[102%] w-auto -translate-x-1/2 opacity-95" />
      <StarField className="z-[2]" />

      <div className="absolute inset-0 z-20">
        <FloatingCandles variant="hero" />
      </div>

      <motion.div
        className="absolute inset-0 z-10 flex items-center justify-center"
        animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
        transition={{ duration: 7, ease: 'easeInOut', repeat: Infinity }}
      >
        <div className="relative mt-[2%] aspect-square w-[70%] max-w-[418px] sm:w-[68%]">
          <CrystalGiftMark className="drop-shadow-[0_30px_50px_rgba(2,8,23,0.65)]" />
        </div>
      </motion.div>

      <motion.div
        className="glass absolute bottom-[8%] left-0 z-30 flex max-w-[210px] items-center gap-3 px-3.5 py-3 sm:bottom-[11%] sm:left-[1%] sm:px-4"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
          <Gift className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-[12.5px] font-semibold leading-tight text-snow">One name each</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-silver">Only yours to reveal</span>
        </span>
      </motion.div>

      <motion.div
        className="glass absolute right-0 top-[56%] z-30 flex max-w-[216px] items-center gap-3 px-3.5 py-3 sm:right-[1%] sm:top-[52%] sm:px-4"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ice-400/35 bg-ice-400/10 text-ice-200">
          <BookHeart className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-[12.5px] font-semibold leading-tight text-snow">Wishes kept private</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-silver">Shared only with your giver</span>
        </span>
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  How it works visuals                                                      */
/* -------------------------------------------------------------------------- */

function GatherVisual() {
  const guests = [
    { name: 'Maya Chen', color: '#E6C16E' },
    { name: 'Leo Whitfield', color: '#8FD3FF' },
    { name: 'Priya Nair', color: '#E58AA0' },
    { name: 'Theo Laurent', color: '#9BE0C0' },
    { name: 'Nora Okafor', color: '#C6A8F5' },
    { name: 'Julian Vale', color: '#F2A56B' },
  ];
  return (
    <div className="relative flex h-full flex-col justify-center">
      <span className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[8.5rem] font-bold leading-none text-white/[0.04]" aria-hidden="true">
        01
      </span>
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ice-300/80">The guest list</p>
      <h3 className="mt-2 font-display text-2xl font-semibold text-snow sm:text-[28px]">A circle, gathered.</h3>
      <div className="glass-soft relative mt-7 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-display text-lg text-snow">The Great Hall Secret Santa</p>
            <p className="mt-1 text-xs text-silver">Hosted by Maya · Christmas Eve</p>
          </div>
          <Badge variant="gold" dot>
            Open
          </Badge>
        </div>
        <div className="mt-6 flex items-center">
          <div className="flex -space-x-2.5">
            {guests.map((guest) => (
              <Avatar key={guest.name} name={guest.name} color={guest.color} size="md" ring />
            ))}
          </div>
          <span className="ml-3 text-xs text-silver">6 seats filled</span>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-lg border border-gold-400/30 bg-midnight-950/50 px-3.5 py-2 font-mono text-[13px] tracking-[0.18em] text-gold-200">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            YULE-7K2M
          </span>
          <span className="rounded-lg border border-ice-200/15 bg-white/[0.035] px-3 py-2 text-xs text-silver">$25 – $40</span>
          <span className="rounded-lg border border-ice-200/15 bg-white/[0.035] px-3 py-2 text-xs text-silver">Dec 24 · 6:30 pm</span>
        </div>
      </div>
      <div className="mt-5 flex items-start gap-3 text-[13px] leading-relaxed text-silver">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400/15 text-gold-200">
          <Check className="h-3 w-3" aria-hidden="true" />
        </span>
        Invite by code or link. Pending invites are never swept into the draw until they join.
      </div>
    </div>
  );
}

function WishlistVisual() {
  const wishes = [
    { title: 'Illustrated Atlas of Imaginary Places', price: '$32', color: '#E6C16E', initial: 'A' },
    { title: 'Cashmere stargazing blanket', price: '$38', color: '#8FD3FF', initial: 'C' },
    { title: 'Artisanal hot chocolate flight', price: '$28', color: '#E58AA0', initial: 'H' },
  ];
  return (
    <div className="relative flex h-full flex-col justify-center">
      <span className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[8.5rem] font-bold leading-none text-white/[0.04]" aria-hidden="true">
        02
      </span>
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ice-300/80">The gift vault</p>
      <h3 className="mt-2 font-display text-2xl font-semibold text-snow sm:text-[28px]">Wishes, kept close.</h3>
      <div className="mt-7 grid grid-cols-3 gap-3">
        {wishes.map((wish, index) => (
          <motion.div
            key={wish.title}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 * index, duration: 0.45 }}
            className="glass-soft flex min-h-[172px] flex-col p-3.5"
          >
            <div
              className="flex h-20 items-center justify-center rounded-xl border border-white/10"
              style={{ background: `radial-gradient(circle at 30% 20%, ${wish.color}33, rgba(11,18,32,0.7))` }}
            >
              <span className="font-display text-2xl text-gold-100/90">{wish.initial}</span>
            </div>
            <p className="mt-3 line-clamp-2 text-[12.5px] font-medium leading-snug text-snow">{wish.title}</p>
            <div className="mt-auto flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-gold-200">{wish.price}</span>
              <LockKeyhole className="h-3.5 w-3.5 text-ice-300/70" aria-hidden="true" />
            </div>
          </motion.div>
        ))}
      </div>
      <div className="mt-5 flex items-start gap-3 rounded-xl border border-ice-200/15 bg-ice-400/[0.05] px-4 py-3 text-[13px] leading-relaxed text-silver">
        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-ice-200" aria-hidden="true" />
        Your list stays private until your Secret Santa unlocks their own assignment.
      </div>
    </div>
  );
}

function DrawVisual() {
  return (
    <div className="relative flex h-full flex-col justify-center">
      <span className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[8.5rem] font-bold leading-none text-white/[0.04]" aria-hidden="true">
        03
      </span>
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ice-300/80">The reveal</p>
      <h3 className="mt-2 font-display text-2xl font-semibold text-snow sm:text-[28px]">A name, just for you.</h3>
      <div className="glass-soft relative mt-7 overflow-hidden p-5 text-center">
        <div className="pointer-events-none absolute inset-x-0 -top-16 mx-auto h-40 w-40 rounded-full bg-ice-400/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto h-28 w-28">
          <CrystalGiftMark />
        </div>
        <p className="mt-1 font-serif text-lg italic text-silver">Your Secret Santa recipient is…</p>
        <div className="mx-auto mt-3 flex max-w-[260px] items-center justify-center gap-3 rounded-full border border-gold-300/35 bg-gold-400/[0.08] px-5 py-2.5">
          <span className="h-2 w-2 rounded-full bg-gold-300" aria-hidden="true" />
          <span className="font-display text-lg font-semibold tracking-[0.06em] text-gold-100">
            Nora Okafor
          </span>
          <span className="h-2 w-2 rounded-full bg-gold-300" aria-hidden="true" />
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {['Fair draw', 'Restrictions respected', 'Only you can see this'].map((label) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-silver">
              <Check className="h-3 w-3 text-gold-300" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const STEP_VISUALS = [GatherVisual, WishlistVisual, DrawVisual];

function HowItWorks() {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const ActiveVisual = STEP_VISUALS[active];

  return (
    <section id="how-it-works" className="landing-section">
      <div className="section-shell">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow eyebrow-center">How it works</p>
          <h2 className="landing-heading mt-5 text-3xl sm:text-4xl lg:text-[2.85rem]">
            Three small acts of <span className="gold-text">magic.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-silver">
            No spreadsheets, no hat full of folded paper, no accidental self-gifts. Just a lovely
            evening, quietly sorted.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:mt-16 lg:grid-cols-[0.86fr_1.14fr] lg:gap-8">
          <div className="flex flex-col gap-3" role="tablist" aria-label="How YuleBallDrop works">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === active;
              return (
                <button
                  key={step.number}
                  type="button"
                  role="tab"
                  id={`step-tab-${index}`}
                  aria-selected={isActive}
                  aria-controls={`step-panel-${index}`}
                  data-active={isActive}
                  onClick={() => setActive(index)}
                  className={cn(
                    'step-tab group flex items-start gap-4 rounded-2xl border p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 sm:p-6',
                    isActive
                      ? 'shadow-[0_20px_50px_-30px_rgba(230,193,110,0.55)]'
                      : 'border-white/[0.08] bg-white/[0.025] hover:-translate-y-0.5 hover:border-ice-200/25 hover:bg-white/[0.045]',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border font-display text-sm font-semibold transition-colors',
                      isActive
                        ? 'border-gold-300/60 bg-gold-400/15 text-gold-100'
                        : 'border-ice-200/20 bg-white/[0.04] text-ice-200/80',
                    )}
                  >
                    {isActive ? <Icon className="h-5 w-5" aria-hidden="true" /> : step.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={cn('font-display text-lg font-semibold transition-colors', isActive ? 'text-snow' : 'text-snow/80')}>
                        {step.title}
                      </span>
                      <span className="font-display text-[11px] tracking-[0.2em] text-gold-300/70">{step.number}</span>
                    </span>
                    <span className="mt-1.5 block text-[13.5px] leading-relaxed text-silver">{step.blurb}</span>
                    <AnimatePresence initial={false}>
                      {isActive ? (
                        <motion.span
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.28 }}
                          className="block overflow-hidden"
                        >
                          <span className="mt-3 block border-t border-white/[0.08] pt-3 text-[13px] leading-relaxed text-silver/85">
                            {step.detail}
                          </span>
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                </button>
              );
            })}
          </div>

          <div
            id={`step-panel-${active}`}
            role="tabpanel"
            aria-labelledby={`step-tab-${active}`}
            className="glass-strong relative min-h-[430px] overflow-hidden p-6 sm:p-8 lg:p-10"
          >
            <div className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-ice-500/[0.08] blur-3xl" aria-hidden="true" />
            <div className="relative hidden" aria-hidden="true">
              <GameIcon name="crystal" className="h-10 w-10 text-ice-300" />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full"
              >
                <ActiveVisual />
              </motion.div>
            </AnimatePresence>
            <div className="relative mt-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {STEPS.map((step, index) => (
                  <button
                    key={step.number}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setActive(index)}
                    className={cn(
                      'h-1.5 rounded-full transition-all duration-300',
                      index === active ? 'w-8 bg-gold-300' : 'w-3 bg-white/15 hover:bg-white/30',
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActive((current) => (current + 1) % STEPS.length)}
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-silver transition hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
              >
                {active === STEPS.length - 1 ? 'Start again' : 'Next step'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Inside the Great Hall preview                                             */
/* -------------------------------------------------------------------------- */

function DashboardPreview() {
  const members = [
    { name: 'Maya Chen', color: '#E6C16E', ready: true, note: 'You · Host' },
    { name: 'Leo Whitfield', color: '#8FD3FF', ready: true, note: 'Wishes ready' },
    { name: 'Priya Nair', color: '#E58AA0', ready: true, note: 'Wishes ready' },
    { name: 'Theo Laurent', color: '#9BE0C0', ready: false, note: 'Still dreaming' },
    { name: 'Nora Okafor', color: '#C6A8F5', ready: true, note: 'Wishes ready' },
  ];
  const wishes = [
    { title: 'Illustrated Atlas of Imaginary Places', price: '$32', color: '#E6C16E', letter: 'A' },
    { title: 'Cashmere stargazing blanket', price: '$38', color: '#8FD3FF', letter: 'C' },
    { title: 'Artisanal hot chocolate flight', price: '$28', color: '#E58AA0', letter: 'H' },
  ];
  const { user } = useAuth();
  const circleHref = user ? '/dashboard' : '/login?redirect=%2Fdashboard';

  return (
    <section id="inside" className="landing-section pt-2 sm:pt-4">
      <div className="section-shell">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="eyebrow">Inside the Great Hall</p>
            <h2 className="landing-heading mt-5 text-3xl sm:text-4xl lg:text-[2.7rem]">
              Your evening, <span className="ice-text">at a glance.</span>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-silver">
              A calm little dashboard for the things that matter: your sealed name, your gift vault
              and the people around the table.
            </p>
          </div>
          <Link
            to={circleHref}
            className="group inline-flex items-center gap-2 rounded-full border border-ice-200/20 bg-white/[0.035] px-4 py-2.5 text-[13px] font-medium text-snow transition hover:-translate-y-0.5 hover:border-ice-200/45 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
          >
            {user ? 'Open your circle' : 'Step inside your circle'}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="glass-strong relative mt-10 overflow-hidden p-3 sm:p-5 lg:mt-12 lg:p-7">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-400/[0.09] blur-3xl" aria-hidden="true" />
          <div className="relative mb-4 flex items-center justify-between gap-3 px-1 sm:mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex gap-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="h-2 w-2 rounded-full bg-gold-300/70" />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-silver/70">
                Product preview · The Great Hall
              </span>
            </div>
            <Badge variant="ice" className="hidden sm:inline-flex">
              <Snowflake className="h-3 w-3" aria-hidden="true" />
              Winter 2026
            </Badge>
          </div>

          <div className="relative grid gap-4 lg:grid-cols-3">
            {/* Assignment preview */}
            <div className="card-gold-accent glass relative flex flex-col overflow-hidden p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
                    <Gift className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300/80">Your Assignment</p>
                    <p className="font-display text-lg font-semibold leading-tight text-snow">Sealed for the Ball</p>
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cranberry-400/45 bg-gradient-to-br from-cranberry-400/80 to-cranberry-600 text-[9px] font-semibold uppercase tracking-[0.08em] text-gold-100 shadow-[0_6px_18px_-6px_rgba(184,50,74,0.8)]">
                  Wax
                </span>
              </div>
              <div className="my-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-gold-300/25 bg-midnight-950/30 px-4 py-6 text-center">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/[0.08] text-gold-200">
                  <LockKeyhole className="h-6 w-6" aria-hidden="true" />
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-ice-300 shadow-[0_0_10px_2px_rgba(143,211,255,0.55)]" />
                </div>
                <p className="mt-4 font-serif text-xl italic leading-snug text-snow">Reveal at the Ball!</p>
                <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-silver">
                  One name waits inside. No one else at the table can open it.
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-gold-gradient px-4 text-[13px] font-semibold text-midnight-950 opacity-90">
                  Break the seal
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="hidden items-center gap-1.5 text-[11px] text-silver sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                  Private
                </span>
              </div>
            </div>

            {/* Wishlist preview */}
            <div className="glass flex flex-col p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-ice-400/30 bg-ice-400/10 text-ice-200">
                    <BookHeart className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ice-300/80">Wishlist &amp; Gift Vault</p>
                    <p className="font-display text-lg font-semibold leading-tight text-snow">Little wonders</p>
                  </div>
                </div>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-silver">3 wishes</span>
              </div>
              <div className="mt-4 space-y-2.5">
                {wishes.map((wish) => (
                  <div
                    key={wish.title}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 transition hover:border-ice-200/25 hover:bg-white/[0.05]"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 font-display text-base"
                      style={{ color: wish.color, background: `linear-gradient(135deg, ${wish.color}2E, rgba(11,18,32,0.5))` }}
                    >
                      {wish.letter}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-snow">{wish.title}</p>
                      <p className="mt-0.5 text-[11px] text-silver">Within your $25 – $40 range</p>
                    </div>
                    <span className="text-xs font-semibold text-gold-200">{wish.price}</span>
                    <Pencil className="h-3.5 w-3.5 text-silver/50" aria-hidden="true" />
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-5">
                <div className="flex h-11 items-center justify-between gap-2 rounded-full border border-ice-200/15 bg-midnight-950/40 pl-4 pr-1.5">
                  <span className="truncate text-[12.5px] text-silver/65">Add Magical Wish…</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-gradient text-midnight-950">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>

            {/* Circle preview */}
            <div className="glass flex flex-col p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-ice-400/30 bg-ice-400/10 text-ice-200">
                    <Users className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ice-300/80">Yule Ball Circle</p>
                    <p className="font-display text-lg font-semibold leading-tight text-snow">Six at the table</p>
                  </div>
                </div>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-silver">5 ready</span>
              </div>
              <div className="mt-4 space-y-1">
                {members.map((member) => (
                  <div key={member.name} className="flex items-center gap-3 rounded-xl px-1.5 py-2 transition hover:bg-white/[0.035]">
                    <Avatar name={member.name} color={member.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-snow">{member.name}</p>
                      <p className="text-[11px] text-silver/75">{member.note}</p>
                    </div>
                    {member.ready ? (
                      <CheckCircle2 className="h-4 w-4 text-ice-300" aria-hidden="true" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-dashed border-silver/40" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4 text-xs text-silver">
                <span className="inline-flex items-center gap-2">
                  <Clock3 className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                  Wishlists close in
                </span>
                <span className="font-mono text-[12px] tracking-wide text-gold-100">2d 14h 22m</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Features                                                                  */
/* -------------------------------------------------------------------------- */

function Features() {
  return (
    <section id="features" className="landing-section pt-2 sm:pt-4">
      <div className="section-shell">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow eyebrow-center">Why YuleBallDrop</p>
          <h2 className="landing-heading mt-5 text-3xl sm:text-4xl lg:text-[2.7rem]">
            Everything sorted. <span className="gold-text">Nothing spoiled.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-silver">
            The fiddly parts of a gift exchange, handled quietly in the background so the only
            surprise is the one inside the wrapping.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-5">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="glass glass-hover group relative flex flex-col overflow-hidden p-6">
                <div className="pointer-events-none absolute -right-3 -top-2 font-display text-[4.4rem] font-bold leading-none text-white/[0.035]" aria-hidden="true">
                  0{index + 1}
                </div>
                <span className="feature-icon-ring relative">
                  <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-[19px] font-semibold leading-snug text-snow">{feature.title}</h3>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-silver">{feature.description}</p>
                <div className="mt-6 flex items-center gap-2.5 border-t border-white/[0.08] pt-4">
                  <GameIcon name={feature.iconName} className="h-4 w-4 text-gold-300/90" />
                  <span className="text-[11.5px] leading-snug text-silver/80">{feature.note}</span>
                </div>
              </article>
            );
          })}
        </div>

        <div className="glass relative mt-5 flex flex-col items-start gap-6 overflow-hidden p-6 sm:p-8 lg:flex-row lg:items-center lg:gap-8">
          <div className="pointer-events-none absolute -left-10 -top-16 h-48 w-48 rounded-full bg-gold-400/10 blur-3xl" aria-hidden="true" />
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-gold-300/30 bg-gradient-to-br from-gold-400/20 to-transparent text-gold-200 shadow-gold-sm">
            <GameIcon name="key" className="h-8 w-8" />
          </div>
          <div className="relative min-w-0 flex-1">
            <h3 className="font-display text-xl font-semibold leading-snug text-snow sm:text-[22px]">
              Secrecy isn’t a setting. It’s the architecture.
            </h3>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-silver">
              Even the organizer never receives the full draw. Assignments live behind the API and
              unlock one guest at a time, matched to the signed-in account — so nobody can peek, and
              nobody can be shown the wrong name.
            </p>
          </div>
          <Badge variant="gold" className="relative shrink-0 px-3 py-1.5 text-xs">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Organizer-proof
          </Badge>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Final call to action                                                      */
/* -------------------------------------------------------------------------- */

function FinalInvitation() {
  const { user } = useAuth();
  const createTo = user ? '/exchanges/new' : '/signup?redirect=%2Fexchanges%2Fnew';

  return (
    <section className="pb-10 pt-4 sm:pb-14">
      <div className="section-shell">
        <div className="relative overflow-hidden rounded-[2rem] border border-gold-300/25 bg-gradient-to-br from-[#1B3558] via-[#13243E] to-[#0C172A] px-6 py-14 text-center shadow-lift sm:px-10 sm:py-16 lg:py-20">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-ice-200/10" />
            <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-300/15" />
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-400/15 blur-3xl" />
            <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-ice-400/10 blur-3xl" />
            <StarField />
          </div>

          <div className="relative mx-auto flex max-w-3xl flex-col items-center">
            <div className="h-20 w-20 sm:h-24 sm:w-24">
              <CrystalGiftMark />
            </div>
            <Ornament className="mt-3">One last thing</Ornament>
            <h2 className="mt-5 font-display text-3xl font-semibold leading-tight text-snow sm:text-4xl lg:text-[2.9rem]">
              The hall is lit. <span className="gold-text">Who’s at your table?</span>
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-silver">
              Gather your favourite people, set a budget you all love, and let the names fall where
              they may. It takes about two minutes to begin.
            </p>
            <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
              <ButtonLink
                to={createTo}
                size="lg"
                leftIcon={<Sparkles className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Create Your Exchange
              </ButtonLink>
              <ButtonLink to="/join" size="lg" variant="outline" leftIcon={<Ticket className="h-4 w-4" />}>
                Join an Exchange
              </ButtonLink>
            </div>
            <p className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-silver/75">
              <span className="inline-flex items-center gap-1.5">
                <CalendarHeart className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                Ready before the first mince pie
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                No peeking, ever
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  useDocumentTitle('');
  const { user } = useAuth();
  return (
    <>
      <section className="relative overflow-hidden pb-16 pt-10 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-16">
        <div className="section-shell">
          <div className="grid items-center gap-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-2.5 rounded-full border border-gold-300/25 bg-gold-400/[0.06] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm">
                <Snowflake className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                Secret Santa, Sorted.
              </div>

              <h1 className="mt-6 font-display font-bold leading-[0.95] tracking-[-0.015em]">
                <span className="gold-text block text-[clamp(2.5rem,12.4vw,5.9rem)] drop-shadow-[0_8px_36px_rgba(230,193,110,0.18)] lg:text-[clamp(3.9rem,6.3vw,5.9rem)]">
                  YuleBallDrop
                </span>
              </h1>

              <p className="mt-4 font-serif text-[clamp(1.55rem,3.2vw,2.05rem)] italic leading-snug text-ice-100">
                Make gifting magical, even miles apart.
              </p>

              <p className="mx-auto mt-5 max-w-xl text-[15px] leading-7 text-silver sm:text-base lg:mx-0">
                <span className="text-snow/90">The Enchanted Winter Gift Exchange.</span> Draw names,
                share wishes, and keep the holiday magic secret — with private wishlists, fair draws
                and a graceful way to handle dropouts.
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
                <ButtonLink
                  to={user ? '/exchanges/new' : '/signup?redirect=%2Fexchanges%2Fnew'}
                  size="lg"
                  leftIcon={<Sparkles className="h-4 w-4" />}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Create Your Exchange
                </ButtonLink>
                <ButtonLink to="/join" size="lg" variant="outline" leftIcon={<Ticket className="h-4 w-4" />}>
                  Join an Exchange
                </ButtonLink>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-[12px] text-silver/80 lg:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                  Private wishlists
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                  Fair, fairer, fairest draws
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HeartHandshake className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                  Quiet dropout recovery
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <HeroStage />
            </motion.div>
          </div>
        </div>
      </section>

      <HowItWorks />
      <DashboardPreview />
      <Features />
      <FinalInvitation />
    </>
  );
}
