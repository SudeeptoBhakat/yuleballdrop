import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookHeart,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock3,
  Gift,
  Info,
  Loader2,
  LockKeyhole,
  Mail,
  PartyPopper,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserMinus,
  Users,
  Wallet,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useIsMounted } from '@/hooks/useIsMounted';
import { cn } from '@/lib/cn';
import {
  firstName,
  formatDate,
  formatDateTime,
  pluralize,
} from '@/lib/format';
import { exchangesApi } from '@/services/api/exchangesApi';
import { getApiError } from '@/services/http';
import type { ExchangeDetail, Participant, WithdrawResult } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ErrorState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton } from '@/components/ui/Skeleton';
import { StarField } from '@/components/brand/Decor';

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                           */
/* -------------------------------------------------------------------------- */

type Phase = 'idle' | 'progress' | 'success';

interface WithdrawContext {
  participant: Participant;
  wasDrawn: boolean;
}

interface WithdrawFailure {
  guestName: string;
  title: string;
  message: string;
}

function RecoverySkeleton() {
  return (
    <div className="section-shell max-w-5xl py-10 sm:py-12" role="status" aria-label="Loading dropout recovery">
      <Skeleton className="h-3.5 w-28 rounded-md" />
      <Skeleton className="mt-6 h-10 w-[30rem] max-w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-[34rem] max-w-full rounded-md" />
      <Skeleton className="mt-8 h-24 w-full rounded-3xl" />
      <div className="glass mt-6 p-6">
        <Skeleton className="h-5 w-48 rounded-md" />
        <div className="mt-5 space-y-3">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] p-3.5">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/4 rounded-md" />
                <Skeleton className="h-3 w-1/3 rounded-md" />
              </div>
              <Skeleton className="h-9 w-28 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function getProgressSteps(name: string, wasDrawn: boolean) {
  if (wasDrawn) {
    return [
      {
        title: 'Closing the seat',
        text: `Releasing ${name}’s place at the table.`,
      },
      {
        title: 'Recalculating fair pairings',
        text: 'Matching every remaining guest with someone new — never themselves, never across the house rules.',
      },
      {
        title: 'Sealing every name',
        text: 'Tucking each new recipient into its own private gift, so only that guest can open it.',
      },
    ];
  }
  return [
    {
      title: 'Releasing the seat',
      text: `Removing ${name} from the guest list.`,
    },
    {
      title: 'Tidying the table',
      text: 'Names haven’t been drawn yet, so no reassignment is needed.',
    },
    {
      title: 'Saving the circle',
      text: 'Updating the guest list and wishlist counts.',
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*  Progress panel                                                            */
/* -------------------------------------------------------------------------- */

function ProgressPanel({ context, step }: { context: WithdrawContext; step: number }) {
  const { participant, wasDrawn } = context;
  const steps = getProgressSteps(participant.name, wasDrawn);
  const pct = step >= 3 ? 100 : step === 2 ? 78 : step === 1 ? 48 : 16;

  return (
    <motion.section
      key="progress"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10, transition: { duration: 0.18 } }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-strong card-gold-accent relative mx-auto max-w-2xl overflow-hidden p-6 sm:p-9"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-400/[0.12] blur-3xl" />
        <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-ice-400/[0.1] blur-3xl" />
        <StarField className="opacity-60" />
      </div>

      <div className="relative flex flex-col items-center text-center">
        <span className="pulse-ring flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/40 bg-gold-400/[0.1] text-gold-200">
          <motion.span
            key={step >= 3 ? 'done' : `step-${step}`}
            initial={{ rotate: 0, scale: 0.8 }}
            animate={{ rotate: step >= 3 ? 0 : 360, scale: 1 }}
            transition={
              step >= 3
                ? { duration: 0.3 }
                : { repeat: Infinity, duration: 2.2, ease: 'linear' }
            }
            className="inline-flex"
          >
            {step >= 3 ? <Check className="h-7 w-7" aria-hidden="true" /> : <RefreshCw className="h-7 w-7" aria-hidden="true" />}
          </motion.span>
        </span>
        <p className="eyebrow eyebrow-center mt-6">Dropout recovery</p>
        <h2 className="mt-4 font-display text-2xl font-semibold leading-snug text-snow sm:text-[1.8rem]">
          {wasDrawn ? `Quietly re-sealing the circle without ${firstName(participant.name)}…` : `Releasing ${firstName(participant.name)}’s seat…`}
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-silver">
          {wasDrawn
            ? 'Hold tight — every remaining guest is being matched afresh and each new name is being sealed. This usually takes just a moment.'
            : 'Hold tight — we’re updating the guest list. Nothing needs to be redrawn.'}
        </p>

        <div
          className="mt-6 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/[0.08]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Reassignment progress"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-ice-400 via-ice-300 to-gold-300 transition-[width] duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>

        <ol className="mt-7 w-full space-y-2.5 text-left">
          {steps.map((item, index) => {
            const done = step >= 3 || index < step;
            const active = index === step && step < 3;
            return (
              <li
                key={item.title}
                className={cn(
                  'flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 transition duration-500',
                  done
                    ? 'border-ice-300/30 bg-ice-400/[0.065]'
                    : active
                      ? 'border-gold-300/45 bg-gold-400/[0.08] shadow-[0_10px_30px_-18px_rgba(230,193,110,0.8)]'
                      : 'border-white/[0.07] bg-white/[0.02] opacity-70',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition',
                    done
                      ? 'border-ice-300/50 bg-ice-400/15 text-ice-100'
                      : active
                        ? 'border-gold-300/60 bg-gold-400/15 text-gold-100'
                        : 'border-white/10 bg-white/[0.03] text-silver/60',
                  )}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="min-w-0">
                  <span className={cn('block text-sm font-semibold', done || active ? 'text-snow' : 'text-silver/70')}>
                    {item.title}
                    {done ? <span className="sr-only"> — done</span> : active ? <span className="sr-only"> — in progress</span> : null}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] leading-relaxed text-silver/80">{item.text}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 flex max-w-md items-start justify-center gap-2 text-left text-[11.5px] leading-relaxed text-silver/60">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
          This happens behind the curtain. Neither the old pairings nor the new ones are ever sent to this
          page or shown to you.
        </p>
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Success panel                                                             */
/* -------------------------------------------------------------------------- */

function SuccessPanel({
  result,
  wasDrawn,
  onWithdrawAnother,
  exchangeId,
  assignmentReady,
}: {
  result: WithdrawResult;
  wasDrawn: boolean;
  onWithdrawAnother: () => void;
  exchangeId: string;
  assignmentReady: boolean;
}) {
  return (
    <motion.section
      key="success"
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.16 } }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass-strong card-gold-accent relative mx-auto max-w-3xl overflow-hidden p-6 text-center sm:p-10"
      aria-live="polite"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-gold-400/[0.14] blur-3xl" />
        <div className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-ice-400/[0.11] blur-3xl" />
        <StarField className="opacity-70" />
      </div>

      <div className="relative flex flex-col items-center">
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
          className="flex h-20 w-20 items-center justify-center rounded-full border border-gold-300/50 bg-gold-400/[0.13] text-gold-200 shadow-gold-sm"
        >
          <PartyPopper className="h-9 w-9" aria-hidden="true" />
        </motion.span>

        <p className="eyebrow eyebrow-center mt-6">{wasDrawn ? 'Quietly resealed' : 'Seat released'}</p>
        <h2 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.2rem]">
          {wasDrawn ? 'The circle is whole again.' : 'The guest list is updated.'}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-silver sm:text-[15px]">
          {wasDrawn ? (
            <>
              {result.withdrawnName} has stepped away. Every guest who remains now has a fresh, fair secret
              recipient — sealed privately and visible only to them.
            </>
          ) : (
            <>
              {result.withdrawnName} has been withdrawn before the draw, and their seat is free for someone
              new. Nothing was sealed, so there was nothing to redraw.
            </>
          )}
        </p>

        <dl className="mt-7 grid w-full gap-3 sm:grid-cols-3">
          <div className="glass-soft px-4 py-4">
            <dt className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
              <Users className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
              Guests remaining
            </dt>
            <dd className="mt-2 font-display text-2xl font-semibold text-snow">{result.activeCount}</dd>
            <dd className="mt-1 text-[11.5px] text-silver/65">still gathered at the table</dd>
          </div>
          <div className="glass-soft px-4 py-4">
            <dt className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
              <CalendarHeart className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
              {wasDrawn ? 'Resealed' : 'Seat status'}
            </dt>
            <dd className="mt-2 font-display text-lg font-semibold leading-tight text-snow">
              {wasDrawn ? formatDateTime(result.reassignedAt) : 'Released'}
            </dd>
            <dd className="mt-1 text-[11.5px] text-silver/65">
              {wasDrawn ? 'every name sealed privately' : 'before names were drawn'}
            </dd>
          </div>
          <div className="glass-soft px-4 py-4">
            <dt className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
              {wasDrawn ? (
                <Sparkles className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
              ) : (
                <Clock3 className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
              )}
              {wasDrawn ? 'Redraws completed' : 'Draw status'}
            </dt>
            <dd className="mt-2 font-display text-2xl font-semibold text-snow">
              {wasDrawn ? result.recalculations : 'Open'}
            </dd>
            <dd className="mt-1 text-[11.5px] text-silver/65">
              {wasDrawn ? 'fair recalculations for this circle' : 'names can be drawn when you’re ready'}
            </dd>
          </div>
        </dl>

        <ul className="mt-7 w-full space-y-2.5 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 text-left text-[13px] leading-relaxed text-silver sm:p-5">
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
            <span>
              <span className="font-medium text-snow">Nobody saw the pairings.</span> Old names were discarded
              and new ones sealed without ever being sent to you or any other guest.
            </span>
          </li>
          {wasDrawn ? (
            <>
              <li className="flex items-start gap-2.5">
                <Gift className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">Everyone’s gift now holds a new name.</span> If a guest
                  already opened their gift before today, ask them to open it again before they start shopping.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">You still can’t see anyone else’s assignment.</span>{' '}
                  Your own new recipient is waiting inside your own sealed gift — and nowhere else.
                </span>
              </li>
            </>
          ) : (
            <li className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
              <span>
                <span className="font-medium text-snow">Your invitation code still works.</span> Invite someone
                new from the exchange page, or seal the draw once at least three guests have joined.
              </span>
            </li>
          )}
        </ul>

        <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          <ButtonLink to={`/exchanges/${exchangeId}`} size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Back to the exchange
          </ButtonLink>
          {wasDrawn && assignmentReady ? (
            <ButtonLink
              to={`/exchanges/${exchangeId}/reveal`}
              size="lg"
              variant="outline"
              leftIcon={<Gift className="h-4 w-4" />}
            >
              Open my new name
            </ButtonLink>
          ) : null}
          <Button size="lg" variant="ghost" leftIcon={<UserMinus className="h-4 w-4" />} onClick={onWithdrawAnother}>
            Withdraw another guest
          </Button>
        </div>
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function RecoveryPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { toast } = useToast();
  const mounted = useIsMounted();
  const reduceMotion = useReducedMotion();
  useDocumentTitle('Dropout recovery');

  const topRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const [detail, setDetail] = useState<ExchangeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; status: number | null } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [phase, setPhase] = useState<Phase>('idle');
  const [progressStep, setProgressStep] = useState(0);
  const [context, setContext] = useState<WithdrawContext | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Participant | null>(null);
  const [failure, setFailure] = useState<WithdrawFailure | null>(null);
  const [result, setResult] = useState<WithdrawResult | null>(null);

  const scrollTop = useCallback(() => {
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, 40);
  }, [reduceMotion]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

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

  const runWithdraw = async (participant: Participant, wasDrawn: boolean) => {
    if (!detail) return;
    clearTimers();
    setConfirmTarget(null);
    setFailure(null);
    setResult(null);
    setContext({ participant, wasDrawn });
    setProgressStep(0);
    setPhase('progress');
    scrollTop();

    // Coordinated progress beats while the API recalculates and reseals.
    timers.current.push(
      window.setTimeout(
        () => {
          if (mounted.current) setProgressStep((step) => Math.max(step, 1));
        },
        wasDrawn ? 640 : 420,
      ),
    );
    timers.current.push(
      window.setTimeout(
        () => {
          if (mounted.current) setProgressStep((step) => Math.max(step, 2));
        },
        wasDrawn ? 1260 : 760,
      ),
    );

    const minimumDisplay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, wasDrawn ? 1950 : 1150);
    });

    try {
      const [apiResult] = await Promise.all([
        exchangesApi.withdrawParticipant(detail.id, participant.id),
        minimumDisplay,
      ]);
      if (!mounted.current) return;
      clearTimers();
      setProgressStep(3);
      setResult(apiResult);

      // Let the completed checklist register before revealing the success panel.
      timers.current.push(
        window.setTimeout(() => {
          if (!mounted.current) return;
          setPhase('success');
          scrollTop();
          toast({
            title: wasDrawn ? 'Names quietly resealed' : 'Guest withdrawn',
            description: wasDrawn
              ? `${apiResult.withdrawnName} has stepped away. Everyone remaining has a fresh, fair secret name — and nobody was shown anyone else’s.`
              : `${apiResult.withdrawnName} has been withdrawn before the draw. Their seat is free for someone new.`,
            variant: 'success',
            duration: 6500,
          });
          // Refresh the circle in the background so the list and history stay accurate.
          exchangesApi
            .get(id)
            .then((fresh) => {
              if (mounted.current) setDetail(fresh);
            })
            .catch(() => {
              // The success state already carries everything essential.
            });
        }, 560),
      );
    } catch (err) {
      if (!mounted.current) return;
      clearTimers();
      const apiError = getApiError(err, 'We couldn’t withdraw that guest just now. Please try again.');
      setPhase('idle');
      setContext(null);
      setProgressStep(0);
      setFailure({
        guestName: participant.name,
        title: `We couldn’t withdraw ${participant.name}`,
        message: apiError.message,
      });
      scrollTop();
      // Keep local state honest with the server after a rejected withdrawal.
      exchangesApi
        .get(id)
        .then((fresh) => {
          if (mounted.current) setDetail(fresh);
        })
        .catch(() => {
          // Keep the existing detail; the guest remains active in it.
        });
    }
  };

  /* ------------------------------ Loading / error ------------------------------ */

  if (loading) return <RecoverySkeleton />;

  if (loadError || !detail) {
    const forbidden = loadError?.status === 403 || loadError?.status === 404;
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title={forbidden ? 'This circle isn’t yours to manage.' : 'The Hall is a little dark just now.'}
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

  if (detail.role !== 'organizer') {
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title="Only the host can open this door."
          message="Dropout recovery is managed by the organizer of this exchange. If someone can no longer take part, let your host know and they’ll handle it quietly."
          action={
            <ButtonLink to={`/exchanges/${detail.id}`} variant="secondary">
              Back to the exchange
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const isDrawn = detail.status === 'drawn';
  const eligible = detail.participants.filter(
    (participant) => participant.role !== 'organizer' && participant.status === 'joined',
  );
  const withdrawn = detail.participants.filter((participant) => participant.status === 'withdrawn');
  const assignmentReady = detail.assignmentReady;

  return (
    <PageTransition>
      <div ref={topRef} className="section-shell max-w-5xl scroll-mt-24 py-9 sm:py-12">
        <PageHeader
          backTo={`/exchanges/${detail.id}`}
          backLabel={detail.name}
          eyebrow="Host’s desk · Dropout recovery"
          title={
            <>
              When someone steps away, the <span className="gold-text">circle stays whole.</span>
            </>
          }
          description="Withdraw a guest who can no longer take part. If names are already drawn, YuleBallDrop quietly recalculates a fair draw for everyone remaining — and shows you none of it."
          actions={
            phase === 'idle' ? (
              <ButtonLink to={`/exchanges/${detail.id}`} variant="secondary" leftIcon={<ArrowRight className="h-4 w-4" />}>
                Back to exchange
              </ButtonLink>
            ) : undefined
          }
        />

        <AnimatePresence mode="wait" initial={false}>
          {/* ============================== PROGRESS ============================== */}
          {phase === 'progress' && context ? (
            <ProgressPanel key="progress" context={context} step={progressStep} />
          ) : null}

          {/* ============================== SUCCESS ============================== */}
          {phase === 'success' && result && context ? (
            <div key="success-wrap" className="space-y-6">
              <SuccessPanel
                result={result}
                wasDrawn={context.wasDrawn}
                exchangeId={detail.id}
                assignmentReady={assignmentReady}
                onWithdrawAnother={() => {
                  setResult(null);
                  setContext(null);
                  setProgressStep(0);
                  setFailure(null);
                  setPhase('idle');
                  scrollTop();
                }}
              />

              {withdrawn.length > 0 ? (
                <section className="glass mx-auto max-w-3xl p-5 sm:p-6" aria-labelledby="withdrawn-history-success">
                  <h2 id="withdrawn-history-success" className="font-display text-base font-semibold text-snow">
                    Guests who have stepped away
                  </h2>
                  <ul className="mt-4 space-y-2.5">
                    {withdrawn.map((participant) => (
                      <li
                        key={participant.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar name={participant.name} color={participant.color} size="sm" className="grayscale" />
                          <span className="min-w-0">
                            <span className="block truncate text-[13.5px] font-medium text-silver line-through">
                              {participant.name}
                            </span>
                            <span className="block truncate text-[11.5px] text-silver/60">
                              {participant.email ?? 'Guest'}
                            </span>
                          </span>
                        </span>
                        <Badge variant="danger" dot>
                          Withdrawn
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : null}

          {/* ============================== IDLE ============================== */}
          {phase === 'idle' ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.16 } }}
              transition={{ duration: 0.35 }}
              className="space-y-6"
            >
              {/* Failure alert */}
              {failure ? (
                <div
                  className="glass flex flex-col gap-4 border-cranberry-400/35 bg-cranberry-500/[0.08] p-5 sm:flex-row sm:items-start sm:justify-between"
                  role="alert"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-cranberry-400/35 bg-cranberry-500/15 text-[#F3A7B4]">
                      <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-semibold text-snow">{failure.title}</h2>
                      <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-[#F5B5C0]">{failure.message}</p>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-silver/75">
                        No changes were made — {failure.guestName} is still in the circle.
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="shrink-0 self-start" onClick={() => setFailure(null)}>
                    Dismiss
                  </Button>
                </div>
              ) : null}

              {/* Context banner */}
              <div className="glass relative overflow-hidden p-5 sm:p-6">
                <div
                  className={cn(
                    'pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full blur-3xl',
                    isDrawn ? 'bg-gold-400/[0.1]' : 'bg-ice-400/[0.1]',
                  )}
                  aria-hidden="true"
                />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <span
                      className={cn(
                        'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border',
                        isDrawn
                          ? 'border-gold-300/35 bg-gold-400/10 text-gold-200'
                          : 'border-ice-300/35 bg-ice-400/10 text-ice-200',
                      )}
                    >
                      {isDrawn ? <LockKeyhole className="h-5 w-5" aria-hidden="true" /> : <Clock3 className="h-5 w-5" aria-hidden="true" />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-semibold text-snow">
                          {isDrawn ? 'Names are drawn and sealed' : 'Names haven’t been drawn yet'}
                        </h2>
                        <Badge variant={isDrawn ? 'ice' : 'gold'} dot>
                          {isDrawn
                            ? detail.reassignedAt
                              ? `Resealed ${formatDate(detail.reassignedAt, { month: 'short', day: 'numeric' })}`
                              : 'Draw sealed'
                            : 'Gathering guests'}
                        </Badge>
                      </div>
                      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-silver">
                        {isDrawn
                          ? `If a joined guest can no longer take part, withdrawing them discards the current pairings and recalculates a fair draw from scratch for everyone who remains. If fewer than 3 guests would remain — or the house rules leave no fair draw — nothing changes and they stay in the circle.`
                          : 'Withdrawing a guest now simply frees their seat before the draw. No names are recalculated, and you can invite someone new or seal the draw whenever at least three guests have joined.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secrecy pledge */}
              <div className="rounded-2xl border border-ice-200/15 bg-ice-400/[0.045] px-4 py-3.5 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-silver">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
                    <span>
                      <span className="font-medium text-ice-100">Secret even from you.</span> You can see who has
                      joined and who has stepped away, but never the old pairings or the new ones — before,
                      during or after a recalculation.
                    </span>
                  </p>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Badge variant="neutral">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {pluralize(detail.joinedCount, 'joined guest')}
                    </Badge>
                    <Badge variant="neutral">
                      <Wallet className="h-3 w-3" aria-hidden="true" />
                      {formatBudgetLabel(detail)}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Eligible guests */}
              <section className="glass p-5 sm:p-6" aria-labelledby="eligible-heading">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                      <Users className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="eligible-heading" className="font-display text-lg font-semibold leading-tight text-snow sm:text-[1.2rem]">
                        Guests who can be withdrawn
                      </h2>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-silver/80">
                        Only guests who have joined can be withdrawn. As the host, you always keep your own seat.
                      </p>
                    </div>
                  </div>
                  <Badge variant={eligible.length > 0 ? 'neutral' : 'muted'}>
                    {pluralize(eligible.length, 'eligible guest')}
                  </Badge>
                </div>

                {eligible.length === 0 ? (
                  <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-ice-200/20 bg-midnight-950/25 px-5 py-9 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                      <Users className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 font-display text-lg font-semibold text-snow">No guests to withdraw right now.</h3>
                    <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-silver">
                      {isDrawn
                        ? 'Everyone who joined is still in the circle. If that changes, come back here and we’ll quietly reseal the draw.'
                        : 'Invited guests who haven’t accepted yet don’t need to be withdrawn — simply share your code with the people you’d like to join.'}
                    </p>
                  </div>
                ) : (
                  <ul className="mt-5 space-y-2.5">
                    {eligible.map((participant) => (
                      <li
                        key={participant.id}
                        className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3.5 transition hover:border-ice-200/25 hover:bg-white/[0.05] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={participant.name} color={participant.color} size="md" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <p className="truncate text-[14px] font-semibold text-snow">{participant.name}</p>
                              {participant.isYou ? (
                                <span className="text-[11px] font-normal text-silver/65">(you)</span>
                              ) : null}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-silver/70">
                              {participant.email ? (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <Mail className="h-3 w-3 shrink-0 text-ice-300/70" aria-hidden="true" />
                                  <span className="truncate">{participant.email}</span>
                                </span>
                              ) : null}
                              {participant.joinedAt ? (
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 className="h-3 w-3 shrink-0 text-gold-300/70" aria-hidden="true" />
                                  Joined {formatDate(participant.joinedAt, { month: 'short', day: 'numeric' })}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2 pl-[52px] sm:justify-end sm:pl-0">
                          {participant.hasWishlist ? (
                            <Badge variant="ice">
                              <BookHeart className="h-3 w-3" aria-hidden="true" />
                              {pluralize(participant.wishlistItemCount, 'wish', 'wishes')}
                            </Badge>
                          ) : (
                            <Badge variant="muted">No wishes yet</Badge>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<UserMinus className="h-3.5 w-3.5" />}
                            className="border-cranberry-400/40 text-[#F3A7B4] hover:border-cranberry-400/70 hover:bg-cranberry-500/15 hover:text-[#FFD5DC]"
                            onClick={() => {
                              setFailure(null);
                              setConfirmTarget(participant);
                            }}
                          >
                            Withdraw
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {detail.status === 'drawn' && eligible.length > 0 && eligible.length <= 2 ? (
                  <p className="mt-4 flex items-start gap-2 rounded-xl border border-gold-300/25 bg-gold-400/[0.06] px-3.5 py-3 text-[12.5px] leading-relaxed text-gold-100/85">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden="true" />
                    Only {eligible.length + 1} joined {eligible.length === 0 ? 'guest is' : 'guests are'} in the circle
                    right now. With {eligible.length} eligible {eligible.length === 1 ? 'guest' : 'guests'}, a withdrawal
                    would leave fewer than 3 people, so YuleBallDrop won’t be able to reseal the draw.
                  </p>
                ) : null}
              </section>

              {/* Withdrawn history */}
              {withdrawn.length > 0 ? (
                <section className="glass p-5 sm:p-6" aria-labelledby="withdrawn-history">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 id="withdrawn-history" className="font-display text-lg font-semibold text-snow">
                        Guests who have stepped away
                      </h2>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-silver/80">
                        Kept here for your records only. Their past seat never reveals who drew whom.
                      </p>
                    </div>
                    <Badge variant="muted">{pluralize(withdrawn.length, 'withdrawn guest')}</Badge>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {withdrawn.map((participant) => (
                      <li
                        key={participant.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar name={participant.name} color={participant.color} size="sm" className="grayscale" />
                          <span className="min-w-0">
                            <span className="block truncate text-[13.5px] font-medium text-silver line-through">
                              {participant.name}
                            </span>
                            <span className="block truncate text-[11.5px] text-silver/60">
                              {participant.email ?? 'Guest'}
                            </span>
                          </span>
                        </span>
                        <Badge variant="danger" dot>
                          Withdrawn
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* How a recalculation works */}
              <section className="glass p-5 sm:p-6" aria-labelledby="how-recovery-works">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
                    <RefreshCw className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="how-recovery-works" className="font-display text-lg font-semibold leading-tight text-snow">
                      What happens when you withdraw someone
                    </h2>
                    <p className="mt-1 text-[12.5px] text-silver/80">
                      {isDrawn ? 'A quiet, fair recalculation — with no peeking.' : 'A simple update before the draw.'}
                    </p>
                  </div>
                </div>
                <ol className="mt-5 grid gap-3 md:grid-cols-3">
                  {getProgressSteps('your guest', isDrawn).map((item, index) => (
                    <li key={item.title} className="glass-soft p-4">
                      <span className="font-display text-[11px] tracking-[0.22em] text-gold-300/75">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="mt-1.5 font-display text-[15px] font-semibold text-snow">{item.title}</h3>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-silver">{item.text}</p>
                    </li>
                  ))}
                </ol>
                {isDrawn ? (
                  <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-silver/60">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                    Every new pairing is generated fresh — never by simply swapping two people — so nobody can
                    infer who drew whom from the change.
                  </p>
                ) : null}
              </section>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Confirmation modal */}
      <ConfirmModal
        open={confirmTarget !== null}
        onClose={() => {
          setConfirmTarget(null);
        }}
        onConfirm={() => {
          if (confirmTarget) void runWithdraw(confirmTarget, isDrawn);
        }}
        title={confirmTarget ? `Withdraw ${confirmTarget.name}?` : 'Withdraw this guest?'}
        description={
          confirmTarget ? (
            isDrawn ? (
              <>
                <span className="font-medium text-snow">{confirmTarget.name}</span> will be removed from the
                circle. Because names are already drawn, the draw will be recalculated fairly for everyone who
                remains and every new name resealed.
              </>
            ) : (
              <>
                <span className="font-medium text-snow">{confirmTarget.name}</span> will be removed from the
                guest list and can’t take part in the draw unless the host invites them again.
              </>
            )
          ) : undefined
        }
        confirmLabel={isDrawn ? 'Withdraw & reseal' : 'Withdraw guest'}
        cancelLabel="Keep them in the circle"
        variant="danger"
        icon={
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-cranberry-400/35 bg-cranberry-500/15 text-[#F3A7B4]">
            <UserMinus className="h-5 w-5" aria-hidden="true" />
          </span>
        }
      >
        <ul className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 text-[13px] leading-relaxed text-silver">
          {isDrawn ? (
            <>
              <li className="flex items-start gap-2.5">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">You won’t see the pairings.</span> The current names are
                  discarded and the new ones are sealed privately — never shown to you or any other guest.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Gift className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">Everyone’s recipient may change.</span> Guests who already
                  opened their gift will need to open it again to see their new name.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F3A7B4]" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">This can’t be undone.</span> {confirmTarget?.name} would
                  need a fresh invitation from you to rejoin. If fewer than 3 guests would remain, nothing will
                  change and they’ll stay in the circle.
                </span>
              </li>
            </>
          ) : (
            <>
              <li className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">Nothing is redrawn.</span> Names haven’t been drawn yet,
                  so this only releases their seat.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F3A7B4]" aria-hidden="true" />
                <span>
                  <span className="font-medium text-snow">This can’t be undone.</span> {confirmTarget?.name} would
                  need a fresh invitation from you to rejoin.
                </span>
              </li>
            </>
          )}
        </ul>

        {confirmTarget?.email ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
            <Avatar name={confirmTarget.name} color={confirmTarget.color} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-snow">{confirmTarget.name}</p>
              <p className="truncate text-[11.5px] text-silver/65">{confirmTarget.email}</p>
            </div>
          </div>
        ) : null}
      </ConfirmModal>
    </PageTransition>
  );
}

/* Budget label helper kept tiny and local to this page. */
function formatBudgetLabel(detail: ExchangeDetail) {
  const fmt = (value: number) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: detail.currency,
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      return `${detail.currency} ${value}`;
    }
  };
  return detail.budgetMin === detail.budgetMax ? fmt(detail.budgetMin) : `${fmt(detail.budgetMin)} – ${fmt(detail.budgetMax)}`;
}
