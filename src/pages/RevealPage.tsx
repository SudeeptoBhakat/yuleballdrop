import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookHeart,
  CalendarHeart,
  CheckCircle2,
  Clock3,
  EyeOff,
  Gift,
  Heart,
  LockKeyhole,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useIsMounted } from '@/hooks/useIsMounted';
import { cn } from '@/lib/cn';
import {
  formatBudgetRange,
  formatCurrency,
  formatDateTime,
  formatLongDate,
  pluralize,
} from '@/lib/format';
import { assignmentsApi } from '@/services/api/assignmentsApi';
import { exchangesApi } from '@/services/api/exchangesApi';
import { getApiError } from '@/services/http';
import type { Assignment, ExchangeDetail, WishlistItem } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CountdownCells } from '@/components/ui/Countdown';
import { ErrorState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton } from '@/components/ui/Skeleton';
import { StarField } from '@/components/brand/Decor';
import { WishThumb } from '@/components/exchanges/WishThumb';

/* -------------------------------------------------------------------------- */
/*  Gift stage helpers                                                        */
/* -------------------------------------------------------------------------- */

type Stage = 'sealed' | 'opening' | 'opened';

const CONFETTI_COLORS = ['#E6C16E', '#F7E4B5', '#8FD3FF', '#BCE7FF', '#F4F7FC', '#E58AA0', '#9BE0C0', '#C6A8F5'];

interface ConfettiPiece {
  id: number;
  tx: number;
  ty: number;
  rot: number;
  delay: number;
  width: number;
  height: number;
  color: string;
  radius: string;
}

function buildConfetti(count = 38): ConfettiPiece[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + (index % 4) * 0.22;
    const distance = 150 + ((index * 53) % 190);
    return {
      id: index,
      tx: Math.round(Math.cos(angle) * distance),
      ty: Math.round(Math.sin(angle) * distance * 0.72 - 36),
      rot: ((index * 97) % 720) - 360,
      delay: ((index * 37) % 260) / 1000,
      width: 6 + ((index * 13) % 6),
      height: 9 + ((index * 7) % 9),
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      radius: index % 5 === 0 ? '9999px' : index % 3 === 0 ? '1px' : '2px',
    };
  });
}

function GiftConsole({ stage, reduceMotion }: { stage: Stage; reduceMotion: boolean | null }) {
  const opened = stage === 'opened';
  return (
    <div
      className={cn(
        'relative',
        opened && 'scale-[0.82]',
        reduceMotion && '!animate-none',
      )}
    >
      <div className={cn('gift-console', stage === 'opening' && 'opening', opened && 'opened')} aria-hidden="true">
        <div className="gift-bow">
          <span className="gift-bow-loop left" />
          <span className="gift-bow-loop right" />
          <span className="gift-bow-knot" />
        </div>
        <div className="gift-lid" />
        <div className="gift-base">
          <span className="gift-facet" />
        </div>
        <div className="gift-shadow" />
      </div>
    </div>
  );
}

function RevealSkeleton() {
  return (
    <div className="section-shell py-10 sm:py-12" role="status" aria-label="Loading your sealed gift">
      <Skeleton className="h-3.5 w-32 rounded-md" />
      <Skeleton className="mt-6 h-10 w-80 max-w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-[30rem] max-w-full rounded-md" />
      <div className="glass-strong mt-8 flex flex-col items-center px-6 py-14">
        <Skeleton className="h-48 w-52 rounded-[2rem]" />
        <Skeleton className="mt-8 h-4 w-36 rounded-md" />
        <Skeleton className="mt-4 h-7 w-72 max-w-full rounded-lg" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full rounded-md" />
        <Skeleton className="mt-7 h-12 w-48 rounded-full" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Wishlist helpers                                                          */
/* -------------------------------------------------------------------------- */

function budgetFit(price: number | null, min: number, max: number): { label: string; variant: BadgeVariant } {
  if (price === null) return { label: 'No price', variant: 'muted' };
  if (price > max) return { label: 'Above range', variant: 'gold' };
  if (price < min) return { label: 'Below range', variant: 'ice' };
  return { label: 'Within budget', variant: 'success' };
}

function RecipientWishlist({
  items,
  assignment,
  hintSent,
  hintBusy,
  onHint,
}: {
  items: WishlistItem[];
  assignment: Assignment;
  hintSent: boolean;
  hintBusy: boolean;
  onHint: () => void;
}) {
  const { budgetMin, budgetMax, currency } = assignment.exchange;
  const priced = items.filter((item) => item.price !== null);
  const within = priced.filter((item) => (item.price as number) >= budgetMin && (item.price as number) <= budgetMax).length;

  return (
    <section className="glass p-5 sm:p-6" aria-labelledby="recipient-wishlist-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/30 bg-ice-400/[0.08] text-ice-200">
            <BookHeart className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="recipient-wishlist-heading" className="font-display text-lg font-semibold leading-tight text-snow sm:text-[1.2rem]">
              {assignment.recipient.name.split(' ')[0]}’s wishlist
            </h2>
            <p className="mt-1 text-[12.5px] text-silver/80">
              {items.length === 0
                ? 'Nothing tucked away yet'
                : `${pluralize(items.length, 'wish', 'wishes')} · ${priced.length === 0 ? 'no prices yet' : `${within} of ${priced.length} priced inside budget`}`}
            </p>
          </div>
        </div>
        <Badge variant="ice">
          <EyeOff className="h-3 w-3" aria-hidden="true" />
          Only you can see this
        </Badge>
      </div>

      <div className="mt-4 rounded-xl border border-ice-200/15 bg-ice-400/[0.045] px-3.5 py-2.5 text-[12px] leading-relaxed text-silver">
        This vault was shared with you and only you, because you’re {assignment.recipient.name.split(' ')[0]}’s
        Secret Santa. The host and other guests can’t read it.
      </div>

      {items.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-ice-200/25 bg-midnight-950/25 px-5 py-9 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
            <Gift className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-xl font-semibold text-snow">
            {assignment.recipient.name.split(' ')[0]}’s wishlist is still empty.
          </h3>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-silver">
            No hints yet — which leaves plenty of room for thoughtfulness. Send a gentle, anonymous nudge and
            they’ll be invited to add a few wishes without ever knowing who asked.
          </p>
          <Button
            className="mt-5"
            variant={hintSent ? 'secondary' : 'primary'}
            loading={hintBusy}
            disabled={hintSent}
            leftIcon={hintSent ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            onClick={onHint}
          >
            {hintSent ? 'Nudge sent quietly' : 'Send an anonymous nudge'}
          </Button>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {items.map((item, index) => {
            const fit = budgetFit(item.price, budgetMin, budgetMax);
            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.62 + Math.min(index, 6) * 0.05 }}
                className="group flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition hover:border-ice-200/25 hover:bg-white/[0.05] sm:flex-row"
              >
                <WishThumb
                  name={item.name}
                  imageUrl={item.imageUrl}
                  className="h-28 w-full sm:h-24 sm:w-24"
                  rounded="rounded-xl"
                  iconClassName="text-3xl"
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
                    <h3 className="font-display text-[1.05rem] font-semibold leading-snug text-snow">{item.name}</h3>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={fit.variant}>{fit.label}</Badge>
                      <span className="text-sm font-semibold text-gold-200">
                        {item.price !== null ? formatCurrency(item.price, currency) : '—'}
                      </span>
                    </div>
                  </div>
                  {item.description ? (
                    <p className="mt-2 text-[13px] leading-relaxed text-silver">{item.description}</p>
                  ) : (
                    <p className="mt-2 text-[13px] italic leading-relaxed text-silver/55">
                      No notes — a little mystery to interpret.
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <span className="text-[11.5px] text-silver/55">
                      {item.price !== null && item.price > budgetMax
                        ? `A little above the ${formatCurrency(budgetMax, currency)} ceiling — a similar idea within budget would be lovely.`
                        : item.price !== null && item.price < budgetMin
                          ? 'Below the range — pair it with something small, or use it as inspiration.'
                          : 'Fits comfortably within your circle’s budget.'}
                    </span>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-ice-200/25 bg-ice-400/[0.07] px-3 py-1.5 text-[12px] font-medium text-ice-100 transition hover:border-ice-200/50 hover:bg-ice-400/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                      >
                        View gift
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      {items.length > 0 ? (
        <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-silver/60">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden="true" />
          A wishlist is a set of hints, not a contract. Anything thoughtful within the budget — or a little
          creative on the same theme — makes a lovely gift.
        </p>
      ) : null}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function RevealPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { toast } = useToast();
  const mounted = useIsMounted();
  const reduceMotion = useReducedMotion();
  useDocumentTitle('Whose name is yours?');

  const [detail, setDetail] = useState<ExchangeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; status: number | null } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  /**
   * The assignment lives ONLY here, in local component state. It is fetched on
   * explicit reveal through the self-scoped endpoint, is never written to
   * storage, and is never put in auth/exchange context or any global store.
   * Leaving the page discards it.
   */
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [stage, setStage] = useState<Stage>('sealed');
  const [revealError, setRevealError] = useState<{ message: string; status: number | null } | null>(null);

  const [hintBusy, setHintBusy] = useState(false);
  const [hintSent, setHintSent] = useState(false);

  const confetti = useMemo(() => buildConfetti(), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    exchangesApi
      .get(id)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (cancelled) return;
        const apiError = getApiError(err, 'We couldn’t open this circle just now. Please try again.');
        setLoadError({ message: apiError.message, status: apiError.status });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const handleReveal = async () => {
    if (stage === 'opening') return;
    setRevealError(null);
    setStage('opening');
    try {
      const data = await assignmentsApi.getMine(id, detail ?? undefined);
      if (!mounted.current) return;
      setAssignment(data);
      setStage('opened');
    } catch (err) {
      if (!mounted.current) return;
      const apiError = getApiError(err, 'We couldn’t open your gift just now. Please try again.');
      setStage('sealed');
      setRevealError({ message: apiError.message, status: apiError.status });
    }
  };

  const handleSealAgain = () => {
    setAssignment(null);
    setStage('sealed');
    setRevealError(null);
    setHintSent(false);
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const handleHint = async () => {
    if (!assignment || hintBusy || hintSent) return;
    setHintBusy(true);
    try {
      await assignmentsApi.sendAnonymousHint(id);
      if (!mounted.current) return;
      setHintSent(true);
      toast({
        title: 'A whisper on the wind',
        description: `We’ll gently nudge ${assignment.recipient.name} to add a wish or two — without mentioning who asked.`,
        variant: 'success',
      });
    } catch (err) {
      if (!mounted.current) return;
      toast({
        title: 'The whisper didn’t reach them',
        description: getApiError(err, 'Please try again in a moment.').message,
        variant: 'error',
      });
    } finally {
      if (mounted.current) setHintBusy(false);
    }
  };

  if (loading) return <RevealSkeleton />;

  if (loadError || !detail) {
    const forbidden = loadError?.status === 403 || loadError?.status === 404;
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title={forbidden ? 'This gift isn’t yours to open.' : 'The Hall is a little dark just now.'}
          message={loadError?.message ?? 'We couldn’t open this circle just now. Please try again.'}
          onRetry={forbidden ? undefined : () => setReloadKey((key) => key + 1)}
          action={
            <ButtonLink to="/dashboard" variant="secondary">
              Back to my circle
            </ButtonLink>
          }
        />
      </div>
    );
  }

  /* ----------------------------- Not ready yet ----------------------------- */

  if (!detail.assignmentReady) {
    const notDrawn = detail.status !== 'drawn';
    return (
      <PageTransition>
        <div className="section-shell py-9 sm:py-12">
          <PageHeader
            backTo={`/exchanges/${detail.id}`}
            backLabel={detail.name}
            eyebrow="Your sealed gift"
            title={
              <>
                Whose name is <span className="gold-text">yours?</span>
              </>
            }
          />
          <div className="glass-strong relative mx-auto max-w-2xl overflow-hidden px-6 py-12 text-center sm:px-10">
            <div className="pointer-events-none absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 rounded-full bg-ice-400/10 blur-3xl" aria-hidden="true" />
            <StarField />
            <div className="relative flex flex-col items-center">
              <span className="pulse-ring flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/[0.09] text-gold-200">
                {notDrawn ? <Clock3 className="h-7 w-7" aria-hidden="true" /> : <LockKeyhole className="h-7 w-7" aria-hidden="true" />}
              </span>
              <h2 className="mt-6 font-display text-2xl font-semibold text-snow sm:text-[1.8rem]">
                {notDrawn ? 'The candles are lit, but the names aren’t drawn yet.' : 'Your gift is still being sealed.'}
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-silver">
                {notDrawn
                  ? detail.role === 'organizer'
                    ? 'Once at least three guests have joined, seal the draw from the exchange page. The moment you do, your own secret recipient will be waiting right here — visible only to you.'
                    : `Your host, ${detail.organizerName}, hasn’t sealed the draw yet. The moment they do, your secret recipient will be waiting right here — visible only to you.`
                  : 'Names are being quietly resealed after a change in the circle. Come back in a moment and your gift will be ready to open.'}
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <ButtonLink to={`/exchanges/${detail.id}`} rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {notDrawn && detail.role === 'organizer' ? 'Go to the host’s desk' : 'Back to the exchange'}
                </ButtonLink>
                {notDrawn ? (
                  <ButtonLink to={`/exchanges/${detail.id}/wishlist`} variant="secondary" leftIcon={<BookHeart className="h-4 w-4" />}>
                    Tend my wishlist
                  </ButtonLink>
                ) : null}
              </div>
              {notDrawn ? (
                <p className="mt-7 flex items-center gap-2 text-[11.5px] text-silver/60">
                  <CalendarHeart className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                  Celebration · {formatDateTime(detail.exchangeDate)}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  const revealed = Boolean(assignment) && stage === 'opened';
  const recipientFirstName = assignment ? assignment.recipient.name.split(' ')[0] : '';

  return (
    <PageTransition>
      <div className="section-shell py-9 sm:py-12">
        <PageHeader
          backTo={`/exchanges/${detail.id}`}
          backLabel={detail.name}
          eyebrow={revealed ? 'Your secret is out' : 'Your sealed gift'}
          title={
            revealed && assignment ? (
              <>
                You’re Secret Santa to <span className="gold-text">{assignment.recipient.name}.</span>
              </>
            ) : (
              <>
                Whose name is <span className="gold-text">yours?</span>
              </>
            )
          }
          description={
            revealed && assignment
              ? `Keep this name close — it’s yours alone. Study ${recipientFirstName}’s wishlist, choose something thoughtful within budget, and bring it wrapped to the celebration.`
              : 'Behind the ribbon is one name, and it belongs only to you. Your host can’t see it, the other guests can’t see it, and it isn’t stored anywhere after you leave this page.'
          }
          actions={
            revealed ? (
              <Button variant="secondary" leftIcon={<LockKeyhole className="h-4 w-4" />} onClick={handleSealAgain}>
                Seal it again
              </Button>
            ) : undefined
          }
        />

        {/* ------------------------------ Gift stage ------------------------------ */}
        <section
          className="glass-strong relative overflow-hidden"
          aria-label="Sealed Secret Santa gift"
        >
          <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-ice-400/[0.08] blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-gold-400/[0.09] blur-3xl" aria-hidden="true" />
          <StarField className="opacity-60" />

          <div className="relative px-5 pb-8 pt-4 sm:px-8 sm:pb-10">
            <div
              className={cn(
                'reveal-stage w-full',
                revealed ? '!min-h-[240px] sm:!min-h-[280px]' : '!min-h-[330px] sm:!min-h-[380px]',
              )}
            >
              <div className={cn('reveal-glow', revealed && 'opacity-90')} aria-hidden="true" />
              {revealed
                ? confetti.map((piece) => (
                    <span
                      key={piece.id}
                      className="confetti-piece"
                      aria-hidden="true"
                      style={
                        {
                          '--tx': `${piece.tx}px`,
                          '--ty': `${piece.ty}px`,
                          '--rot': `${piece.rot}deg`,
                          '--delay': `${piece.delay}s`,
                          width: piece.width,
                          height: piece.height,
                          borderRadius: piece.radius,
                          background: piece.color,
                        } as CSSProperties
                      }
                    />
                  ))
                : null}
              <motion.div
                animate={revealed ? { scale: 0.92, y: 0 } : { scale: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <GiftConsole stage={stage} reduceMotion={reduceMotion} />
              </motion.div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {revealed && assignment ? (
                <motion.div
                  key="opened-caption"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4, delay: 0.35 }}
                  className="mt-2 flex flex-col items-center text-center"
                >
                  <p className="eyebrow eyebrow-center">The ribbon is broken</p>
                  <p className="mt-3 max-w-xl font-serif text-xl italic leading-snug text-snow sm:text-2xl">
                    One name, wrapped just for you — guard it well, and spoil them wonderfully.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="sealed-caption"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col items-center text-center"
                >
                  <p className="eyebrow eyebrow-center">For your eyes only</p>
                  <h2 className="mt-4 max-w-xl font-serif text-2xl italic leading-snug text-snow sm:text-[1.8rem]">
                    A name is tucked beneath the ribbon.
                  </h2>
                  <p className="mt-2.5 max-w-md text-sm leading-relaxed text-silver">
                    Take a breath, break the wax seal, and meet the person you get to spoil this year. No one
                    is watching — and no one else will ever see what’s inside.
                  </p>

                  {revealError ? (
                    <div
                      className="mt-6 flex w-full max-w-lg items-start gap-2.5 rounded-2xl border border-cranberry-400/35 bg-cranberry-500/[0.12] px-4 py-3.5 text-left text-[13px] leading-relaxed text-[#F5B5C0]"
                      role="alert"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p>{revealError.message}</p>
                        <p className="mt-1 text-[12px] text-[#F5B5C0]/75">
                          If someone recently left the circle, names may be resealing for a moment. Try again in
                          a few seconds.
                        </p>
                      </div>
                    </div>
                  ) : null}

                  <Button
                    size="lg"
                    className="mt-7"
                    loading={stage === 'opening'}
                    leftIcon={
                      stage === 'opening' ? undefined : revealError ? (
                        <RefreshCw className="h-4 w-4" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )
                    }
                    onClick={handleReveal}
                  >
                    {stage === 'opening' ? 'Breaking the seal…' : revealError ? 'Try opening again' : 'Break the seal'}
                  </Button>

                  <p className="mt-5 flex max-w-md items-start justify-center gap-2 text-[11.5px] leading-relaxed text-silver/60">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                    Your name is fetched privately only when you open the gift, kept in this page’s memory, and
                    never shown to your host or stored anywhere else.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* ------------------------------ Recipient ------------------------------ */}
        <AnimatePresence>
          {revealed && assignment ? (
            <motion.div
              key="recipient"
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12, transition: { duration: 0.2 } }}
              transition={{ duration: 0.55, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,350px)_minmax(0,1fr)]"
            >
              {/* Recipient card */}
              <section className="card-gold-accent glass relative overflow-hidden p-6 text-center sm:p-7" aria-labelledby="recipient-name">
                <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-gold-400/[0.13] blur-3xl" aria-hidden="true" />
                <div className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-ice-400/[0.1] blur-3xl" aria-hidden="true" />
                <StarField className="opacity-60" />

                <div className="relative">
                  <p className="eyebrow eyebrow-center">Your secret recipient</p>
                  <div className="relative mx-auto mt-5 w-fit">
                    <Avatar
                      name={assignment.recipient.name}
                      color={assignment.recipient.color}
                      size="2xl"
                      className="ring-4 ring-gold-400/20"
                    />
                    <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-gold-300/50 bg-midnight-900 text-gold-200 shadow-gold-sm">
                      <Gift className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h2 id="recipient-name" className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow">
                    {assignment.recipient.name}
                  </h2>
                  <p className="mt-1.5 font-serif text-lg italic text-silver">
                    is the one you get to spoil this year.
                  </p>

                  <div className="mt-5 rounded-2xl border border-gold-300/25 bg-gold-400/[0.06] px-4 py-3.5">
                    <p className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-silver/65">
                      <Wallet className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                      Comfortable gift budget
                    </p>
                    <p className="mt-1.5 font-display text-xl font-semibold text-gold-100">
                      {formatBudgetRange(assignment.exchange.budgetMin, assignment.exchange.budgetMax, assignment.exchange.currency)}
                    </p>
                    <p className="mt-1.5 text-[11.5px] text-silver/70">Per gift, in {assignment.exchange.currency}</p>
                  </div>

                  <div className="mt-5 flex flex-col gap-2.5">
                    <Button
                      variant={hintSent ? 'secondary' : 'outline'}
                      loading={hintBusy}
                      disabled={hintSent}
                      leftIcon={hintSent ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                      onClick={handleHint}
                    >
                      {hintSent ? 'Anonymous nudge sent' : 'Send an anonymous nudge'}
                    </Button>
                    <ButtonLink
                      to={`/exchanges/${detail.id}/wishlist`}
                      variant="ghost"
                      size="sm"
                      leftIcon={<BookHeart className="h-4 w-4" />}
                    >
                      Tend my own wishlist
                    </ButtonLink>
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-silver/60">
                    {hintSent
                      ? `We’ve asked ${recipientFirstName} to add a wish or two — without saying who asked.`
                      : `We’ll gently ask ${recipientFirstName} for a few more hints, without ever revealing who asked.`}
                  </p>
                </div>
              </section>

              {/* Wishlist */}
              <div className="min-w-0 space-y-6">
                <RecipientWishlist
                  items={assignment.recipient.wishlist}
                  assignment={assignment}
                  hintSent={hintSent}
                  hintBusy={hintBusy}
                  onHint={handleHint}
                />

                <section className="glass p-5 sm:p-6" aria-labelledby="celebration-heading">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="eyebrow">The celebration</p>
                      <h2 id="celebration-heading" className="mt-3 font-display text-xl font-semibold text-snow">
                        {assignment.exchange.name}
                      </h2>
                      <p className="mt-1.5 flex items-center gap-2 text-[13px] text-silver">
                        <CalendarHeart className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                        {formatLongDate(assignment.exchange.exchangeDate)}
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-[12px] text-silver/70">
                        <Clock3 className="h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                        Wishlists close {formatDateTime(detail.wishlistDeadline)}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-silver/60 sm:text-right">
                        Gifts are opened in
                      </p>
                      <CountdownCells targetIso={assignment.exchange.exchangeDate} size="sm" tone="gold" pastLabel="The celebration has arrived" />
                    </div>
                  </div>
                </section>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* ------------------------------ Next steps ------------------------------ */}
        {revealed && assignment ? (
          <>
            <section className="mt-8" aria-labelledby="next-steps-heading">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow">From name to gift</p>
                  <h2 id="next-steps-heading" className="mt-3 font-display text-2xl font-semibold text-snow">
                    Three little vows before you shop
                  </h2>
                </div>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {[
                  {
                    icon: Heart,
                    step: '01',
                    title: 'Start from their list',
                    text: `Pick something from ${recipientFirstName}’s wishlist, or use it as a compass for a thoughtful surprise within budget.`,
                  },
                  {
                    icon: EyeOff,
                    step: '02',
                    title: 'Keep the secret',
                    text: 'Don’t hint, don’t peek and don’t tell. The fun of Secret Santa is the surprise on the night — and the secrecy is yours to keep.',
                  },
                  {
                    icon: RefreshCw,
                    step: '03',
                    title: 'Check again before buying',
                    text: 'If someone leaves the circle, every name is quietly resealed. Come back and open your gift again before you buy anything.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.step} className="glass p-5">
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
                          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                        </span>
                        <span className="font-display text-[11px] tracking-[0.22em] text-gold-300/70">{item.step}</span>
                      </div>
                      <h3 className="mt-4 font-display text-base font-semibold text-snow">{item.title}</h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-silver">{item.text}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-4">
              <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-silver">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
                When you leave this page, the name is forgotten here. You can always open your gift again — it
                will be the same name unless the circle changes.
              </p>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <ButtonLink to={`/exchanges/${detail.id}`} variant="secondary" size="sm" leftIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Back to the exchange
                </ButtonLink>
                <Link
                  to={`/exchanges/${detail.id}/wishlist`}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12.5px] font-medium text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                >
                  My wishlist
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: LockKeyhole,
                title: 'Private by design',
                text: 'The reveal calls a self-scoped endpoint. Only your signed-in account can fetch your own recipient.',
              },
              {
                icon: ShieldCheck,
                title: 'Hidden from the host',
                text: 'Organizers can invite, draw and handle dropouts — but they never see anyone else’s assignment.',
              },
              {
                icon: RefreshCw,
                title: 'Resealed if things change',
                text: 'If a guest leaves and the circle is redrawn, your new name simply replaces this one — quietly.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="glass-soft p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-display text-[15px] font-semibold text-snow">{item.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-silver">{item.text}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
