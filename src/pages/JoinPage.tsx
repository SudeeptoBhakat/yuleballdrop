import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BookHeart,
  CalendarHeart,
  CheckCircle2,
  Clock3,
  Gift,
  KeyRound,
  LockKeyhole,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useIsMounted } from '@/hooks/useIsMounted';
import { cn } from '@/lib/cn';
import {
  formatBudgetRange,
  formatDateTime,
  formatLongDate,
  firstName,
  pluralize,
} from '@/lib/format';
import { exchangesApi } from '@/services/api/exchangesApi';
import { getApiError } from '@/services/http';
import type { InvitePreview } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormFields';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { Ornament, StarField } from '@/components/brand/Decor';
import { CrystalGiftMark } from '@/components/brand/CrystalGiftMark';

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

interface LookupError {
  message: string;
  status: number | null;
}

interface JoinedState {
  exchangeId: string;
  name: string;
  organizerName: string;
  exchangeDate: string;
  wishlistDeadline: string;
  budgetMin: number;
  budgetMax: number;
  currency: InvitePreview['currency'];
}

const STEPS = [
  {
    icon: KeyRound,
    title: 'Enter the code',
    text: 'Your host shares a short invitation code — or a link that fills it in for you.',
  },
  {
    icon: Sparkles,
    title: 'Peek at the circle',
    text: 'Preview the evening, the budget and who’s already gathered before you commit.',
  },
  {
    icon: BookHeart,
    title: 'Join & whisper wishes',
    text: 'Take your seat, tuck away a few wishes and wait for the draw to be sealed.',
  },
] as const;

/* -------------------------------------------------------------------------- */
/*  Preview skeleton                                                          */
/* -------------------------------------------------------------------------- */

function PreviewSkeleton() {
  return (
    <div className="glass-strong mt-8 p-6 sm:p-8" role="status" aria-label="Looking up your invitation">
      <div className="flex items-center gap-3">
        <Skeleton className="h-11 w-11 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-28 rounded-md" />
          <Skeleton className="h-3.5 w-44 rounded-md" />
        </div>
      </div>
      <Skeleton className="mt-6 h-7 w-72 max-w-full rounded-lg" />
      <SkeletonText lines={2} className="mt-4" />
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-6 h-12 w-full rounded-full" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Info tile                                                                 */
/* -------------------------------------------------------------------------- */

function InfoTile({
  icon,
  label,
  value,
  note,
  tone = 'ice',
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  note?: string;
  tone?: 'ice' | 'gold';
}) {
  return (
    <div className="glass-soft p-4">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
        <span className={tone === 'gold' ? 'text-gold-300' : 'text-ice-300'}>{icon}</span>
        {label}
      </div>
      <div className="mt-2.5 font-display text-[15px] font-semibold leading-snug text-snow">{value}</div>
      {note ? <div className="mt-1.5 text-[11.5px] leading-relaxed text-silver/70">{note}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function JoinPage() {
  const { code: codeParam } = useParams<{ code?: string }>();
  const normalizedParam = (codeParam ?? '').trim();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const mounted = useIsMounted();
  useDocumentTitle(normalizedParam ? `Join with ${normalizedParam}` : 'Join an exchange');

  const requestSeq = useRef(0);
  const [input, setInput] = useState(normalizedParam);
  const [fieldError, setFieldError] = useState('');
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(Boolean(normalizedParam));
  const [error, setError] = useState<LookupError | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joined, setJoined] = useState<JoinedState | null>(null);

  const loadPreview = useCallback(async (rawCode: string) => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    setJoinError(null);
    try {
      const data = await exchangesApi.previewInvite(rawCode);
      if (seq !== requestSeq.current) return;
      setPreview(data);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      const apiError = getApiError(err, 'We couldn’t look up that invitation just now. Please try again.');
      setPreview(null);
      setError({ message: apiError.message, status: apiError.status });
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  // Look up the code in the URL (and re-check membership whenever the signed-in user changes).
  useEffect(() => {
    if (!normalizedParam) {
      requestSeq.current += 1;
      setPreview(null);
      setError(null);
      setJoinError(null);
      setLoading(false);
      return;
    }
    setInput(normalizedParam);
    setFieldError('');
    setJoinError(null);
    void loadPreview(normalizedParam);
  }, [normalizedParam, user?.id, loadPreview]);

  const handleLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    const nextError = trimmed ? '' : 'Enter the event ID or invitation code from your host.';
    setFieldError(nextError);
    if (nextError) return;

    setInput(trimmed);
    setJoined(null);
    if (trimmed === normalizedParam) {
      void loadPreview(trimmed);
    } else {
      navigate(`/join/${encodeURIComponent(trimmed)}`);
    }
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    if (fieldError) setFieldError('');
    if (error) setError(null);
    if (joinError) setJoinError(null);
    // Don't leave a stale preview from a different code on screen.
    if (preview && value.trim() !== preview.code) {
      requestSeq.current += 1;
      setPreview(null);
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!preview || joining) return;
    setJoining(true);
    setJoinError(null);
    try {
      const result = await exchangesApi.joinByCode(preview.code);
      if (!mounted.current) return;
      setJoined({
        exchangeId: result.exchangeId,
        name: preview.name,
        organizerName: preview.organizerName,
        exchangeDate: preview.exchangeDate,
        wishlistDeadline: preview.wishlistDeadline,
        budgetMin: preview.budgetMin,
        budgetMax: preview.budgetMax,
        currency: preview.currency,
      });
      toast({
        title: result.alreadyMember
          ? `You’re already part of ${preview.name}`
          : `Welcome to ${preview.name}`,
        description: result.alreadyMember
          ? 'Your seat was already saved — opening the circle.'
          : `Your seat is saved${user ? `, ${firstName(user.name)}` : ''}. Add a wish or two before the draw.`,
        variant: 'success',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (!mounted.current) return;
      const apiError = getApiError(err, 'We couldn’t add you to the circle just now. Please try again.');
      setJoinError(apiError.message);
      // If the invitation closed or membership changed underneath us, refresh the preview.
      if (apiError.status === 409 || apiError.status === 410) {
        void loadPreview(preview.code);
      }
    } finally {
      if (mounted.current) setJoining(false);
    }
  };

  const redirectTarget = normalizedParam ? `/join/${encodeURIComponent(normalizedParam)}` : '/join';

  /* ------------------------------- Joined! -------------------------------- */

  if (joined) {
    return (
      <PageTransition>
        <div className="section-shell py-10 sm:py-16">
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong card-gold-accent relative mx-auto max-w-2xl overflow-hidden p-6 text-center sm:p-10"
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
                transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.12 }}
                className="flex h-20 w-20 items-center justify-center rounded-full border border-gold-300/50 bg-gold-400/[0.13] text-gold-200 shadow-gold-sm"
              >
                <PartyPopper className="h-9 w-9" aria-hidden="true" />
              </motion.span>

              <p className="eyebrow eyebrow-center mt-6">Seat taken</p>
              <h1 className="mt-4 font-display text-[1.95rem] font-semibold leading-tight text-snow sm:text-[2.3rem]">
                You’re part of <span className="gold-text">{joined.name}.</span>
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-silver sm:text-[15px]">
                {joined.organizerName} has saved you a seat at the table
                {user ? `, ${firstName(user.name)}` : ''}. Tuck away a few wishes so your Secret Santa has
                something lovely to work from — only they will ever read your list after the draw.
              </p>

              <dl className="mt-7 grid w-full gap-3 sm:grid-cols-3">
                <div className="glass-soft px-4 py-3.5">
                  <dt className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
                    <CalendarHeart className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                    The evening
                  </dt>
                  <dd className="mt-2 font-display text-[14.5px] font-semibold leading-snug text-snow">
                    {formatLongDate(joined.exchangeDate)}
                  </dd>
                </div>
                <div className="glass-soft px-4 py-3.5">
                  <dt className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
                    <Wallet className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                    Gift budget
                  </dt>
                  <dd className="mt-2 font-display text-[14.5px] font-semibold leading-snug text-snow">
                    {formatBudgetRange(joined.budgetMin, joined.budgetMax, joined.currency)}
                  </dd>
                </div>
                <div className="glass-soft px-4 py-3.5">
                  <dt className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
                    <Clock3 className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                    Wishlists close
                  </dt>
                  <dd className="mt-2 font-display text-[14.5px] font-semibold leading-snug text-snow">
                    {formatDateTime(joined.wishlistDeadline)}
                  </dd>
                </div>
              </dl>

              <ul className="mt-7 w-full space-y-2.5 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 text-left text-[13px] leading-relaxed text-silver sm:p-5">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
                  <span>
                    <span className="font-medium text-snow">You’re in the draw.</span> When the host seals the
                    names, your own secret recipient will be waiting inside your sealed gift.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
                  <span>
                    <span className="font-medium text-snow">Your wishlist stays private.</span> You can see
                    whether other guests have wishes ready, but never what’s on their lists — and they can’t see
                    yours.
                  </span>
                </li>
              </ul>

              <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
                <ButtonLink
                  to={`/exchanges/${joined.exchangeId}/wishlist`}
                  size="lg"
                  leftIcon={<BookHeart className="h-4 w-4" />}
                >
                  Add my first wish
                </ButtonLink>
                <ButtonLink
                  to={`/exchanges/${joined.exchangeId}`}
                  size="lg"
                  variant="secondary"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Go to the exchange
                </ButtonLink>
              </div>
              <Link
                to="/dashboard"
                className="mt-5 rounded text-[12.5px] font-medium text-silver underline-offset-4 transition hover:text-gold-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
              >
                Back to my circle
              </Link>
            </div>
          </motion.section>
        </div>
      </PageTransition>
    );
  }

  /* --------------------------------- Main --------------------------------- */

  const closedDrawn = preview?.isClosed && preview.closedReason === 'drawn';
  const closedPassed = preview?.isClosed && preview.closedReason === 'passed';
  const signInTo = `/login?redirect=${encodeURIComponent(redirectTarget)}`;
  const signUpTo = `/signup?redirect=${encodeURIComponent(redirectTarget)}`;

  return (
    <PageTransition>
      <div className="section-shell py-10 sm:py-14">
        {/* Heading */}
        <div className="relative mx-auto max-w-2xl text-center">
          <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-56 w-[36rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-400/[0.07] blur-3xl" aria-hidden="true" />
          <p className="eyebrow eyebrow-center">An invitation awaits</p>
          <h1 className="mt-5 font-display text-[2.1rem] font-semibold leading-tight tracking-[-0.01em] text-snow sm:text-[2.75rem]">
            Step into the <span className="gold-text">circle.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-silver sm:text-[15px]">
            Enter the invitation code your host shared to preview the exchange. You’ll see the evening, the
            budget and who’s already coming — before you take your seat.
          </p>
        </div>

        {/* Code entry */}
        <form
          onSubmit={handleLookup}
          noValidate
          className="glass-strong card-gold-accent relative mx-auto mt-8 max-w-2xl overflow-hidden p-5 sm:p-7"
        >
          <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" aria-hidden="true" />
          <label htmlFor="invite-code" className="flex items-center justify-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-silver/65">
            <Ticket className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
            Invitation code
          </label>
          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <Input
                id="invite-code"
                name="inviteCode"
                icon={KeyRound}
                placeholder="Paste event ID or invitation code"
                autoComplete="off"
                spellCheck={false}
                maxLength={64}
                value={input}
                onChange={(event) => handleInputChange(event.target.value)}
                error={fieldError || undefined}
                className="h-[52px] pl-11 text-center font-mono text-[15px] font-semibold tracking-[0.06em] placeholder:font-normal placeholder:tracking-normal sm:text-left"
                aria-label="Invitation code"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              loading={loading && Boolean(normalizedParam)}
              leftIcon={<Sparkles className="h-4 w-4" />}
              className="shrink-0"
            >
              {loading && normalizedParam ? 'Looking…' : 'Find my circle'}
            </Button>
          </div>
          <p className="mt-3 flex items-start justify-center gap-2 text-center text-[12px] leading-relaxed text-silver/65 sm:items-center">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300 sm:mt-0" aria-hidden="true" />
            Codes aren’t case-sensitive. Yours is in the message your host sent you.
          </p>
        </form>

        {/* Result area */}
        <div className="mx-auto max-w-2xl">
          <AnimatePresence mode="wait" initial={false}>
            {loading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <PreviewSkeleton />
              </motion.div>
            ) : error ? (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3 }}
                className="glass mt-8 flex flex-col items-center px-6 py-9 text-center"
                role="alert"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-cranberry-400/35 bg-cranberry-500/[0.12] text-[#F3A7B4]">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold text-snow">
                  {error.status === 404 ? 'No invitation with that code.' : 'We couldn’t open that invitation.'}
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-silver">{error.message}</p>
                <p className="mt-3 text-[12.5px] leading-relaxed text-silver/65">
                  Double-check the event ID with your host, or try joining directly below if preview is restricted.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {user && normalizedParam ? (
                    <Button
                      onClick={async () => {
                        if (joining) return;
                        setJoining(true);
                        setJoinError(null);
                        try {
                          const result = await exchangesApi.joinByCode(normalizedParam);
                          if (!mounted.current) return;
                          toast({
                            title: result.alreadyMember
                              ? 'You’re already in this circle'
                              : 'You joined the exchange!',
                            description: result.alreadyMember
                              ? 'Your seat was already saved — opening the exchange.'
                              : 'Your seat is saved. Add a wish or two before the draw.',
                            variant: 'success',
                          });
                          navigate(`/exchanges/${encodeURIComponent(result.exchangeId)}`);
                        } catch (err) {
                          if (!mounted.current) return;
                          setJoinError(
                            getApiError(err, 'We couldn’t add you to that event. Please check the ID and try again.')
                              .message,
                          );
                        } finally {
                          if (mounted.current) setJoining(false);
                        }
                      }}
                      loading={joining}
                      disabled={joining}
                    >
                      Join with this ID
                    </Button>
                  ) : null}
                  {!user ? <ButtonLink to={signInTo}>Sign in to join</ButtonLink> : null}
                  <Button variant="secondary" onClick={() => void loadPreview(normalizedParam)}>
                    Try again
                  </Button>
                </div>
                {joinError ? (
                  <p className="mt-4 text-sm text-[#F5B5C0]" role="alert">
                    {joinError}
                  </p>
                ) : null}
              </motion.div>
            ) : preview ? (
              <motion.section
                key={`preview-${preview.code}-${user?.id ?? 'guest'}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'relative mt-8 overflow-hidden p-5 sm:p-7',
                  preview.isClosed ? 'glass' : 'glass-strong card-gold-accent',
                )}
                aria-live="polite"
              >
                {!preview.isClosed ? (
                  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                    <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-gold-400/[0.11] blur-3xl" />
                    <div className="absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-ice-400/[0.09] blur-3xl" />
                    <StarField className="opacity-50" />
                  </div>
                ) : null}

                <div className="relative">
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <CrystalGiftMark className="h-11 w-11 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-silver/60">
                          You’re invited
                        </p>
                        <p className="mt-1 truncate text-[13px] text-silver">
                          Hosted by <span className="font-medium text-snow">{preview.organizerName}</span>
                        </p>
                      </div>
                    </div>
                    {closedDrawn ? (
                      <Badge variant="muted" dot>
                        <LockKeyhole className="mr-0.5 h-3 w-3" aria-hidden="true" />
                        Invitations closed
                      </Badge>
                    ) : closedPassed ? (
                      <Badge variant="muted" dot>
                        <Clock3 className="mr-0.5 h-3 w-3" aria-hidden="true" />
                        Celebration passed
                      </Badge>
                    ) : (
                      <Badge variant="gold" dot>
                        Invitations open
                      </Badge>
                    )}
                  </div>

                  <h2 className="mt-5 font-display text-2xl font-semibold leading-tight text-snow sm:text-[1.9rem]">
                    {preview.name}
                  </h2>
                  {preview.description ? (
                    <p className="mt-2.5 text-sm leading-relaxed text-silver">{preview.description}</p>
                  ) : (
                    <p className="mt-2.5 text-sm italic leading-relaxed text-silver/70">
                      A cosy circle, a fair draw and a little winter magic.
                    </p>
                  )}

                  {/* Facts */}
                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    <InfoTile
                      tone="gold"
                      icon={<CalendarHeart className="h-3.5 w-3.5" aria-hidden="true" />}
                      label="The evening"
                      value={formatLongDate(preview.exchangeDate)}
                      note={formatDateTime(preview.exchangeDate)}
                    />
                    <InfoTile
                      icon={<Wallet className="h-3.5 w-3.5" aria-hidden="true" />}
                      label="Gift budget"
                      value={formatBudgetRange(preview.budgetMin, preview.budgetMax, preview.currency)}
                      note="A comfortable range per gift."
                    />
                    <InfoTile
                      tone="gold"
                      icon={<Clock3 className="h-3.5 w-3.5" aria-hidden="true" />}
                      label="Wishlists close"
                      value={formatDateTime(preview.wishlistDeadline)}
                      note={
                        new Date(preview.wishlistDeadline).getTime() <= Date.now()
                          ? 'Wishlists have closed.'
                          : 'Before the celebration, so Santas can shop.'
                      }
                    />
                  </div>

                  {/* Circle */}
                  <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      {preview.circlePreview.length > 0 ? (
                        <div className="flex shrink-0 -space-x-2.5">
                          {preview.circlePreview.map((member, index) => (
                            <Avatar
                              key={`${member.name}-${index}`}
                              name={member.name}
                              color={member.color}
                              size="md"
                              ring
                              className={index >= 4 ? 'hidden sm:inline-flex' : undefined}
                            />
                          ))}
                        </div>
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                          <Users className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-snow">
                          {pluralize(preview.joinedCount, 'guest')} already gathered
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-silver/70">
                          {preview.circlePreview.length > 0
                            ? preview.circlePreview
                                .slice(0, 4)
                                .map((member) => (member.isYou ? `${firstName(member.name)} (you)` : firstName(member.name)))
                                .join(', ') + (preview.joinedCount > 4 ? ` and ${preview.joinedCount - 4} more` : '')
                            : preview.joinedCount > 0
                              ? 'Join the circle to see who’s already around the table.'
                              : 'Be the first to pull up a chair.'}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[12px] text-silver/75">
                      <Users className="h-4 w-4 text-ice-300" aria-hidden="true" />
                      {preview.joinedCount < 3
                        ? `${3 - preview.joinedCount} more needed before the draw`
                        : 'Enough guests to seal the draw'}
                    </div>
                  </div>

                  {/* Action zone */}
                  <div className="mt-6">
                    {preview.isClosed ? (
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                        <div className="flex items-start gap-3.5">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                            {closedDrawn ? (
                              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <Clock3 className="h-5 w-5" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-display text-lg font-semibold text-snow">
                              {closedDrawn
                                ? 'The names for this circle are already drawn.'
                                : 'This celebration has already passed.'}
                            </h3>
                            <p className="mt-1.5 text-[13px] leading-relaxed text-silver">
                              {closedDrawn
                                ? `Invitations close the moment names are sealed, so no new guests can join ${preview.name}. Ask ${preview.organizerName} to host another evening — or start one of your own.`
                                : `This evening’s date has come and gone, so invitations for ${preview.name} are closed. There’s always room for another celebration, though.`}
                            </p>
                            {preview.alreadyMember ? (
                              <div className="mt-4">
                                <ButtonLink
                                  to={`/exchanges/${preview.exchangeId}`}
                                  variant="secondary"
                                  leftIcon={<Gift className="h-4 w-4" />}
                                >
                                  {preview.isOrganizer ? 'Open my hosted exchange' : 'Open the exchange'}
                                </ButtonLink>
                              </div>
                            ) : (
                              <div className="mt-4">
                                <ButtonLink to="/exchanges/new" leftIcon={<Sparkles className="h-4 w-4" />}>
                                  Host your own exchange
                                </ButtonLink>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : preview.alreadyMember ? (
                      <div className="rounded-2xl border border-gold-300/25 bg-gold-400/[0.06] p-4 sm:p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3.5">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200">
                              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                              <h3 className="font-display text-lg font-semibold text-snow">
                                {preview.isOrganizer
                                  ? 'You’re hosting this evening.'
                                  : 'You’re already part of this circle.'}
                              </h3>
                              <p className="mt-1 text-[13px] leading-relaxed text-silver">
                                {preview.isOrganizer
                                  ? 'Your seat is at the head of the table. Share the code with your guests, nudge their wishlists and seal the draw when everyone’s ready.'
                                  : `Your seat is saved. Head to the exchange to tend your wishlist or see what’s waiting.`}
                              </p>
                            </div>
                          </div>
                          <ButtonLink
                            to={`/exchanges/${preview.exchangeId}`}
                            className="shrink-0 self-start sm:self-auto"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                          >
                            Open exchange
                          </ButtonLink>
                        </div>
                      </div>
                    ) : user ? (
                      <div>
                        {joinError ? (
                          <div
                            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-cranberry-400/35 bg-cranberry-500/[0.1] px-4 py-3.5 text-[13px] leading-relaxed text-[#F5B5C0]"
                            role="alert"
                          >
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{joinError}</span>
                          </div>
                        ) : null}
                        <Button
                          size="lg"
                          className="w-full"
                          loading={joining}
                          leftIcon={joining ? undefined : <PartyPopper className="h-4 w-4" />}
                          onClick={handleJoin}
                        >
                          {joining ? 'Saving your seat…' : `Join ${preview.name}`}
                        </Button>
                        <p className="mt-3 text-center text-[12px] leading-relaxed text-silver/65">
                          Joining as <span className="font-medium text-snow">{user.name}</span> ({user.email}). By
                          joining you agree to keep every Secret Santa name a secret.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex flex-col gap-2.5 sm:flex-row">
                          <ButtonLink
                            to={signInTo}
                            size="lg"
                            className="flex-1"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                          >
                            Sign in to join
                          </ButtonLink>
                          <ButtonLink to={signUpTo} size="lg" variant="secondary" className="flex-1">
                            Create an account
                          </ButtonLink>
                        </div>
                        <p className="mt-3 flex items-start justify-center gap-2 text-center text-[12px] leading-relaxed text-silver/65">
                          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                          We’ll bring you right back to this invitation after you sign in. Joining is free — and
                          your wishlist stays private.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.section>
            ) : null}
          </AnimatePresence>
        </div>

        {/* How it works / demo hints */}
        <div className="mx-auto mt-12 max-w-3xl">
          <Ornament className="text-silver/60">How joining works</Ornament>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="glass-soft p-4 text-center sm:text-left">
                  <div className="flex items-center justify-center gap-2.5 sm:justify-start">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-[11px] tracking-[0.22em] text-gold-300/75">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-[15px] font-semibold text-snow">{step.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-silver">{step.text}</p>
                </li>
              );
            })}
          </ol>
          {!normalizedParam ? (
            <p className="mt-6 text-center text-[12px] leading-relaxed text-silver/60">
              Just exploring? Try the demo code{' '}
              <button
                type="button"
                onClick={() => handleInputChange('YULE-HALL')}
                className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11.5px] text-gold-100 transition hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
              >
                YULE-HALL
              </button>{' '}
              — an open circle hosted by Maya Chen. You’ll be asked to sign in before joining.
            </p>
          ) : null}
        </div>
      </div>
    </PageTransition>
  );
}
