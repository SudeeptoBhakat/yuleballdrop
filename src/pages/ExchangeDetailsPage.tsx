import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Gift,
  Info,
  Link2,
  LockKeyhole,
  LogOut,
  Mail,
  PartyPopper,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserMinus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useIsMounted } from '@/hooks/useIsMounted';
import { buildInviteLink, copyToClipboard } from '@/lib/clipboard';
import { cn } from '@/lib/cn';
import {
  formatBudgetRange,
  formatDate,
  formatDateTime,
  pluralize,
} from '@/lib/format';
import { getCurrentIdentity, listParticipants, mapApiEventToDetail, type ApiEvent } from '@/services/api';
import { exchangesApi } from '@/services/api/exchangesApi';
import { getApiError } from '@/services/http';
import type { ExchangeDetail, Participant } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { CountdownCells } from '@/components/ui/Countdown';
import { ErrorState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { StarField } from '@/components/brand/Decor';
import { ExchangeStatusBadge, RoleBadge } from '@/components/exchanges/StatusBadges';

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

function DetailsSkeleton() {
  return (
    <div className="section-shell py-10 sm:py-12" role="status" aria-label="Loading exchange">
      <Skeleton className="h-3.5 w-28 rounded-md" />
      <Skeleton className="mt-6 h-10 w-[26rem] max-w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-[30rem] max-w-full rounded-md" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="glass p-6">
            <Skeleton className="h-5 w-40 rounded-md" />
            <SkeletonText lines={2} className="mt-4" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-24 rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="glass p-6">
            <Skeleton className="h-5 w-44 rounded-md" />
            <div className="mt-5 space-y-4">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-1/3 rounded-md" />
                    <Skeleton className="h-3 w-1/4 rounded-md" />
                  </div>
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <Skeleton className="h-80 rounded-[1.5rem]" />
          <Skeleton className="h-44 rounded-[1.5rem]" />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

function SectionTitle({
  icon,
  title,
  subtitle,
  aside,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold leading-tight text-snow sm:text-[1.2rem]">{title}</h2>
          {subtitle ? <p className="mt-1 text-[12.5px] leading-relaxed text-silver/80">{subtitle}</p> : null}
        </div>
      </div>
      {aside}
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  note,
  tone = 'ice',
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  note?: ReactNode;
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
/*  Participant row                                                           */
/* -------------------------------------------------------------------------- */

function ParticipantRow({ participant, isOrganizerView }: { participant: Participant; isOrganizerView: boolean }) {
  const withdrawn = participant.status === 'withdrawn';
  const invited = participant.status === 'invited';
  const joined = participant.status === 'joined';

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-2xl border px-3.5 py-3 transition sm:flex-row sm:items-center',
        withdrawn
          ? 'border-white/[0.05] bg-white/[0.015] opacity-75'
          : 'border-white/[0.07] bg-white/[0.03] hover:border-ice-200/25 hover:bg-white/[0.05]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={participant.name} color={participant.color} size="md" className={withdrawn ? 'grayscale' : undefined} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className={cn('truncate text-[14px] font-semibold', withdrawn ? 'text-silver line-through' : 'text-snow')}>
              {participant.name}
            </p>
            {participant.isYou ? (
              <span className="text-[11px] font-normal text-silver/65">(you)</span>
            ) : null}
            {participant.role === 'organizer' ? <RoleBadge role="organizer" /> : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-silver/70">
            {participant.email && (isOrganizerView || participant.isYou) ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                <Mail className="h-3 w-3 shrink-0 text-ice-300/70" aria-hidden="true" />
                <span className="truncate">{participant.email}</span>
              </span>
            ) : null}
            {joined && participant.joinedAt ? (
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3 w-3 shrink-0 text-gold-300/70" aria-hidden="true" />
                Joined {formatDate(participant.joinedAt, { month: 'short', day: 'numeric' })}
              </span>
            ) : null}
            {withdrawn ? <span>No longer in the circle</span> : null}
            {invited ? <span>Invitation sent — waiting to accept</span> : null}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 pl-[52px] sm:justify-end sm:pl-0">
        {joined && participant.hasWishlist ? (
          <Badge variant="ice">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Wishlist ready · {participant.wishlistItemCount}
          </Badge>
        ) : null}
        {joined && !participant.hasWishlist ? <Badge variant="muted">No wishes yet</Badge> : null}
        {invited ? (
          <Badge variant="gold" dot>
            Invited
          </Badge>
        ) : null}
        {withdrawn ? (
          <Badge variant="danger" dot>
            Withdrawn
          </Badge>
        ) : null}
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function ExchangeDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const location = useLocation();
  const createdEventFromState = (location.state as { createdEvent?: ApiEvent } | null)?.createdEvent;
  const [searchParams, setSearchParams] = useSearchParams();
  const justCreated = searchParams.get('created') === '1';
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const mounted = useIsMounted();

  const [detail, setDetail] = useState<ExchangeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; status: number | null } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [drawOpen, setDrawOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [justDrawn, setJustDrawn] = useState(false);

  const [joining, setJoining] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const [reminding, setReminding] = useState(false);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const copyTimer = useRef<number | null>(null);

  useDocumentTitle(detail ? `${detail.name}` : 'Exchange');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    exchangesApi
      .get(id)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch(async (err) => {
        if (cancelled) return;
        if (createdEventFromState && createdEventFromState.eventId === id) {
          try {
            const [participantsRes, identity] = await Promise.all([
              listParticipants(id).catch(() => ({ participants: [] })),
              getCurrentIdentity(),
            ]);
            if (!cancelled) {
              setDetail(mapApiEventToDetail(createdEventFromState, participantsRes.participants, identity));
              return;
            }
          } catch {
            // Fall through to normal error handling.
          }
        }
        const apiError = getApiError(err, 'We couldn’t open this circle just now. Please try again.');
        setError({ message: apiError.message, status: apiError.status });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  const handleCopy = async (value: string, kind: 'code' | 'link') => {
    const ok = await copyToClipboard(value);
    if (!ok) {
      toast({
        title: 'We couldn’t copy that automatically',
        description: 'Select the text and copy it by hand instead.',
        variant: 'error',
      });
      return;
    }
    setCopied(kind);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 2200);
    toast({
      title: kind === 'code' ? 'Invitation code copied' : 'Invitation link copied',
      description: kind === 'code' ? 'Share it with your guests — they’ll enter it on the Join page.' : 'Anyone with the link can preview the circle and ask to join.',
      variant: 'success',
      duration: 2800,
    });
  };

  const handleRemind = async () => {
    if (!detail || reminding) return;
    setReminding(true);
    try {
      const result = await exchangesApi.sendWishlistReminder(detail.id);
      if (!mounted.current) return;
      if (result.sentTo > 0) {
        toast({
          title: 'Gentle reminders sent',
          description: `We nudged ${pluralize(result.sentTo, 'guest')} who ${result.sentTo === 1 ? 'hasn’t' : 'haven’t'} added a wish yet.`,
          variant: 'success',
        });
      } else {
        toast({
          title: 'Every wishlist is ready',
          description: 'There’s no one to nudge — all joined guests have at least one wish.',
          variant: 'info',
        });
      }
    } catch (err) {
      if (!mounted.current) return;
      toast({
        title: 'The reminders didn’t go out',
        description: getApiError(err, 'Please try again in a moment.').message,
        variant: 'error',
      });
    } finally {
      if (mounted.current) setReminding(false);
    }
  };

  const handleDraw = async () => {
    if (!detail || drawing) return;
    setDrawing(true);
    setDrawError(null);
    try {
      const updated = await exchangesApi.draw(detail.id);
      if (!mounted.current) return;
      setDetail(updated);
      setDrawOpen(false);
      setDrawing(false);
      setJustDrawn(true);
      toast({
        title: 'The names are sealed',
        description: 'Every guest can now open their own secret name — including you. Nobody else will ever see it.',
        variant: 'success',
      });
    } catch (err) {
      if (!mounted.current) return;
      setDrawError(getApiError(err, 'We couldn’t seal the draw just now. Please try again.').message);
      setDrawing(false);
    }
  };

  const handleJoin = async () => {
    if (!detail || joining) return;
    setJoining(true);
    try {
      const result = await exchangesApi.joinByCode(detail.id);
      if (!mounted.current) return;
      toast({
        title: result.alreadyMember ? `You’re already part of ${detail.name}` : `Welcome to ${detail.name}`,
        description: result.alreadyMember
          ? 'Your seat was already saved — refreshing the circle.'
          : 'Your seat is saved. Add a wish or two before the draw.',
        variant: 'success',
      });
      setReloadKey((key) => key + 1);
    } catch (err) {
      if (!mounted.current) return;
      toast({
        title: 'We couldn’t add you to the circle',
        description: getApiError(err, 'Please try again in a moment.').message,
        variant: 'error',
      });
    } finally {
      if (mounted.current) setJoining(false);
    }
  };

  const handleLeave = async () => {
    if (!detail || leaving) return;
    setLeaving(true);
    setLeaveError(null);
    try {
      await exchangesApi.leave(detail.id);
      if (!mounted.current) return;
      toast({
        title: 'You left the exchange',
        description: `Your seat and wishlist have been removed from “${detail.name}”.`,
        variant: 'info',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (!mounted.current) return;
      setLeaveError(getApiError(err, 'We couldn’t remove you from this exchange. Please try again.').message);
      setLeaving(false);
    }
  };

  if (loading) return <DetailsSkeleton />;

  if (error || !detail) {
    const forbidden = error?.status === 403 || error?.status === 404;
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title={forbidden ? 'This circle isn’t yours to open.' : 'The Hall is a little dark just now.'}
          message={error?.message ?? 'We couldn’t open this circle just now. Please try again.'}
          onRetry={forbidden ? undefined : retry}
          action={
            <ButtonLink to="/dashboard" variant="secondary">
              Back to my circle
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const isOrganizer = detail.role === 'organizer';
  const me = detail.participants.find((participant) => participant.isYou) ?? null;
  const joined = detail.participants.filter((participant) => participant.status === 'joined');
  const invited = detail.participants.filter((participant) => participant.status === 'invited');
  const withdrawn = detail.participants.filter((participant) => participant.status === 'withdrawn');
  const eligibleGuests = joined.filter((participant) => participant.role !== 'organizer');
  const deadlinePassed = new Date(detail.wishlistDeadline).getTime() <= Date.now();
  const missingWishlists = Math.max(0, detail.joinedCount - detail.wishlistReadyCount);
  const readyPct = detail.joinedCount > 0 ? Math.round((detail.wishlistReadyCount / detail.joinedCount) * 100) : 0;
  const inviteCode = detail.inviteCode ?? '';
  const inviteLink = inviteCode ? buildInviteLink(inviteCode) : '';
  const displayName = user?.name ?? me?.name ?? 'Guest';

  return (
    <PageTransition>
      <div className="section-shell py-9 sm:py-12">
        <PageHeader
          backTo="/dashboard"
          backLabel="My circle"
          eyebrow={isOrganizer ? 'You’re hosting this evening' : `Hosted by ${detail.organizerName}`}
          title={detail.name}
          description={
            <>
              <span className="mb-3 flex flex-wrap items-center gap-2">
                <ExchangeStatusBadge status={detail.status} isPast={detail.isPast} />
                <RoleBadge role={detail.role} />
                {detail.assignmentReady ? (
                  <Badge variant="gold">
                    <Gift className="h-3 w-3" aria-hidden="true" />
                    Your secret name is waiting
                  </Badge>
                ) : null}
                {detail.reassignedAt ? (
                  <Badge variant="muted">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Quietly resealed {formatDate(detail.reassignedAt, { month: 'short', day: 'numeric' })}
                  </Badge>
                ) : null}
              </span>
              {detail.description || 'A cosy circle, a fair draw and a little winter magic.'}
            </>
          }
          actions={
            <>
              {detail.assignmentReady ? (
                <ButtonLink to={`/exchanges/${detail.id}/reveal`} leftIcon={<Gift className="h-4 w-4" />}>
                  Reveal my Secret Santa
                </ButtonLink>
              ) : null}
              {!me && detail.status === 'open' ? (
                <Button onClick={handleJoin} loading={joining} disabled={joining} leftIcon={<PartyPopper className="h-4 w-4" />}>
                  Join this exchange
                </Button>
              ) : null}
              {me?.status === 'joined' ? (
                <ButtonLink
                  to={`/exchanges/${detail.id}/wishlist`}
                  variant={detail.assignmentReady ? 'secondary' : 'primary'}
                  leftIcon={<BookHeart className="h-4 w-4" />}
                >
                  My wishlist
                </ButtonLink>
              ) : null}
            </>
          }
        />

        {/* ---------------------------- Just created ---------------------------- */}
        {isOrganizer && justCreated && inviteCode ? (
          <section className="glass-strong card-gold-accent relative mb-6 overflow-hidden p-6 sm:p-7" aria-labelledby="created-heading">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold-400/[0.14] blur-3xl" />
              <StarField className="opacity-70" />
            </div>
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              aria-label="Dismiss welcome message"
              className="absolute right-4 top-4 rounded-full p-2 text-silver/70 transition hover:bg-white/10 hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <Badge variant="gold">
                  <PartyPopper className="h-3 w-3" aria-hidden="true" />
                  Your exchange is open
                </Badge>
                <h2 id="created-heading" className="mt-4 font-display text-2xl font-semibold leading-snug text-snow">
                  Invite your favourite people to the table.
                </h2>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-silver">
                  Share the invitation code or link below. Guests can preview the circle before signing in, and
                  any emails you added will be matched automatically when they join. You’ll need at least three
                  joined guests — including you — before you can seal the draw.
                </p>
              </div>
              <div className="w-full max-w-md shrink-0 rounded-2xl border border-gold-300/25 bg-midnight-950/45 p-4 sm:p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-silver/60">Invitation code</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <code className="font-mono text-[1.45rem] font-semibold tracking-[0.16em] text-gold-100">{inviteCode}</code>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={copied === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    onClick={() => handleCopy(inviteCode, 'code')}
                  >
                    {copied === 'code' ? 'Copied' : 'Copy code'}
                  </Button>
                </div>
                <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                  <Link2 className="h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-silver">{inviteLink}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(inviteLink, 'link')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-medium text-ice-200 transition hover:bg-ice-400/10 hover:text-ice-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                  >
                    {copied === 'link' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                    {copied === 'link' ? 'Copied' : 'Copy link'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* ---------------------------- Just drawn ---------------------------- */}
        {justDrawn && detail.status === 'drawn' ? (
          <section className="glass-strong card-gold-accent relative mb-6 overflow-hidden p-6" aria-live="polite">
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-ice-400/[0.14] blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold-300/40 bg-gold-400/[0.12] text-gold-200">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-snow">The draw is sealed.</h2>
                  <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-silver">
                    Every name has been written in candlelight and tucked away. Open your own gift to see who
                    you’re spoiling — nobody else, not even you as host, can see anyone else’s match.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <ButtonLink to={`/exchanges/${detail.id}/reveal`} leftIcon={<Gift className="h-4 w-4" />}>
                  Open my name
                </ButtonLink>
              </div>
            </div>
          </section>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* ============================== LEFT ============================== */}
          <div className="min-w-0 space-y-6">
            {/* The evening */}
            <section className="glass p-5 sm:p-6" aria-labelledby="evening-heading">
              <SectionTitle
                icon={<Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />}
                title="The evening"
                subtitle={`Hosted by ${detail.organizerName}`}
                aside={
                  <Badge variant="neutral">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    {pluralize(detail.joinedCount, 'guest')} joined
                  </Badge>
                }
              />
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <StatTile
                  tone="gold"
                  icon={<CalendarHeart className="h-3.5 w-3.5" aria-hidden="true" />}
                  label="The celebration"
                  value={formatDateTime(detail.exchangeDate)}
                  note="Gifts are opened and the candles are lit."
                />
                <StatTile
                  icon={<Clock3 className="h-3.5 w-3.5" aria-hidden="true" />}
                  label="Wishlists close"
                  value={formatDateTime(detail.wishlistDeadline)}
                  note={
                    deadlinePassed
                      ? 'Wishlists have closed. Guests can still add a wish after the draw.'
                      : 'A little before the celebration, so Santas have time to shop.'
                  }
                />
                <StatTile
                  tone="gold"
                  icon={<Wallet className="h-3.5 w-3.5" aria-hidden="true" />}
                  label="Gift budget"
                  value={formatBudgetRange(detail.budgetMin, detail.budgetMax, detail.currency)}
                  note="A comfortable range per gift — wishlist prices show whether they fit."
                />
                {detail.participantsRestricted ? (
                  <div className="glass-soft p-4">
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
                      <BookHeart className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                      Wishlists ready
                    </div>
                    <div className="mt-2.5 font-display text-[15px] font-semibold text-snow">Members only</div>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-silver/70">
                      Join this circle to see who has tucked away a wishlist.
                    </p>
                  </div>
                ) : (
                  <div className="glass-soft p-4">
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
                      <BookHeart className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                      Wishlists ready
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="font-display text-[15px] font-semibold text-snow">
                        {detail.wishlistReadyCount} of {detail.joinedCount}
                      </span>
                      <span className="text-[11.5px] text-silver/65">guests</span>
                    </div>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-ice-400 via-ice-300 to-gold-300 transition-[width] duration-700"
                        style={{ width: `${readyPct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-silver/70">
                      {detail.joinedCount === 0
                        ? 'No one has joined yet.'
                        : missingWishlists === 0
                          ? 'Every joined guest has tucked away at least one wish.'
                          : `${pluralize(missingWishlists, 'guest')} still dreaming up ${missingWishlists === 1 ? 'a wish' : 'wishes'}.`}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Participants */}
            <section className="glass p-5 sm:p-6" aria-labelledby="participants-heading">
              <SectionTitle
                icon={<Users className="h-[18px] w-[18px]" aria-hidden="true" />}
                title="Around the table"
                subtitle={
                  detail.participantsRestricted
                    ? 'The guest list is protected. Preview the evening above, then join to see who’s gathered.'
                    : isOrganizer
                      ? 'Everyone in this circle and whether their wishlist is ready. Invited guests join the draw only once they accept.'
                      : 'Everyone in this circle. You can see whether wishlists are ready — never what’s on them.'
                }
                aside={
                  detail.participantsRestricted ? undefined : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="ice">{pluralize(joined.length, 'joined guest')}</Badge>
                      {invited.length > 0 ? <Badge variant="gold">{invited.length} invited</Badge> : null}
                      {withdrawn.length > 0 && isOrganizer ? (
                        <Badge variant="muted">{withdrawn.length} withdrawn</Badge>
                      ) : null}
                    </div>
                  )
                }
              />

              {detail.participantsRestricted ? (
                <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-ice-200/20 bg-midnight-950/25 px-4 py-7 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                    <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-display text-base font-semibold text-snow">
                    Only members can see the guest list
                  </h3>
                  <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-silver">
                    {detail.status === 'open'
                      ? 'Take a seat in this circle to see who’s around the table and which wishlists are ready.'
                      : 'Invitations for this circle are closed, so the guest list stays with its members.'}
                  </p>
                  {!me && detail.status === 'open' ? (
                    <Button
                      className="mt-4"
                      onClick={handleJoin}
                      loading={joining}
                      disabled={joining}
                      leftIcon={<PartyPopper className="h-4 w-4" />}
                    >
                      Join this exchange
                    </Button>
                  ) : null}
                </div>
              ) : (
                <>
                  <ul className="mt-5 space-y-2.5">
                    {detail.participants
                      .filter((participant) => participant.status !== 'withdrawn' || isOrganizer)
                      .map((participant) => (
                        <ParticipantRow key={participant.id} participant={participant} isOrganizerView={isOrganizer} />
                      ))}
                  </ul>

                  {!isOrganizer ? (
                    <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-silver/60">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                      Guest emails and wishlists are private. Only your host can see contact details, and only your
                      Secret Santa can read your wishlist after the draw.
                    </p>
                  ) : null}
                </>
              )}
            </section>

            {/* Organizer desk */}
            {isOrganizer ? (
              <section className="card-gold-accent glass relative overflow-hidden p-5 sm:p-6" aria-labelledby="host-desk-heading">
                <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-gold-400/[0.08] blur-3xl" aria-hidden="true" />
                <div className="relative">
                  <SectionTitle
                    icon={<LockKeyhole className="h-[18px] w-[18px]" aria-hidden="true" />}
                    title="The host’s desk"
                    subtitle="Invite guests, nudge late wishlists, seal the draw and keep the circle whole. Names stay secret from you too."
                  />

                  {/* Invitation */}
                  <div className="mt-6 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Ticket className="h-4 w-4 text-gold-300" aria-hidden="true" />
                        <h3 id="host-desk-heading" className="font-display text-base font-semibold text-snow">
                          Invitation code
                        </h3>
                      </div>
                      <Badge variant={detail.status === 'open' && !detail.isPast ? 'gold' : 'muted'} dot>
                        {detail.status === 'open' && !detail.isPast ? 'Open for new guests' : 'Invitations closed'}
                      </Badge>
                    </div>
                    {inviteCode ? (
                      <>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-gold-300/25 bg-gold-400/[0.06] px-4 py-3">
                            <code className="font-mono text-xl font-semibold tracking-[0.18em] text-gold-100">{inviteCode}</code>
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={false}
                              leftIcon={copied === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              onClick={() => handleCopy(inviteCode, 'code')}
                            >
                              {copied === 'code' ? 'Copied' : 'Copy code'}
                            </Button>
                          </div>
                          <Button
                            variant="outline"
                            leftIcon={copied === 'link' ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                            onClick={() => handleCopy(inviteLink, 'link')}
                            className="sm:shrink-0"
                          >
                            {copied === 'link' ? 'Link copied' : 'Copy invite link'}
                          </Button>
                        </div>
                        <p className="mt-3 text-[12px] leading-relaxed text-silver/70">
                          Guests enter this code on the <Link to="/join" className="rounded font-medium text-ice-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70">Join an exchange</Link> page, or open your invite link directly. {invited.length > 0 ? `${pluralize(invited.length, 'invited guest')} will be matched by email the moment ${invited.length === 1 ? 'they join' : 'they join'}.` : ''}
                        </p>
                      </>
                    ) : (
                      <p className="mt-3 text-[13px] text-silver">Invitation code unavailable — refresh the page to try again.</p>
                    )}
                  </div>

                  {/* Reminders */}
                  <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/30 bg-ice-400/[0.08] text-ice-200">
                        <Send className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-semibold text-snow">Wishlist reminders</h3>
                        <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-silver">
                          {missingWishlists === 0
                            ? 'Every joined guest has at least one wish in their private vault. Nothing to nudge.'
                            : `${pluralize(missingWishlists, 'joined guest')} ${missingWishlists === 1 ? 'hasn’t' : 'haven’t'} added a wish yet. Send a gentle nudge so their Secret Santa has something to work with.`}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="shrink-0 self-start sm:self-auto"
                      loading={reminding}
                      disabled={missingWishlists === 0}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                      onClick={handleRemind}
                    >
                      {reminding ? 'Sending…' : missingWishlists === 0 ? 'All set' : 'Send reminders'}
                    </Button>
                  </div>

                  {/* Draw */}
                  {detail.status === 'open' ? (
                    <div className="mt-4 rounded-2xl border border-gold-300/25 bg-gradient-to-br from-gold-400/[0.07] to-transparent p-4 sm:p-5">
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200">
                            <Gift className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="font-display text-base font-semibold text-snow">Seal the draw</h3>
                            {detail.canDraw ? (
                              <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-silver">
                                {pluralize(detail.joinedCount, 'joined guest')} will each be matched with someone
                                else in the circle — never themselves, and never across your restricted pairs.
                                Every name is sealed privately the moment you draw.
                              </p>
                            ) : (
                              <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-gold-100/85">
                                {detail.drawBlockedReason ?? 'The draw isn’t available just yet.'}
                              </p>
                            )}
                            {detail.invitedCount > 0 ? (
                              <p className="mt-1.5 text-[11.5px] leading-relaxed text-silver/65">
                                {pluralize(detail.invitedCount, 'invited guest')} {detail.invitedCount === 1 ? 'hasn’t' : 'haven’t'} accepted yet and won’t be included unless {detail.invitedCount === 1 ? 'they join' : 'they join'} first.
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <Button
                          className="shrink-0 self-start sm:self-auto"
                          disabled={!detail.canDraw}
                          leftIcon={<LockKeyhole className="h-4 w-4" />}
                          onClick={() => {
                            setDrawError(null);
                            setDrawOpen(true);
                          }}
                        >
                          Seal the draw
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-ice-300/25 bg-ice-400/[0.05] p-4 sm:p-5">
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/35 bg-ice-400/10 text-ice-200">
                            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="font-display text-base font-semibold text-snow">Names are drawn and sealed</h3>
                            <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-silver">
                              {detail.drawnAt ? `Sealed ${formatDateTime(detail.drawnAt)}. ` : ''}
                              {detail.reassignedAt
                                ? `Quietly recalculated ${formatDate(detail.reassignedAt, { weekday: 'short', month: 'short', day: 'numeric' })} after a guest stepped away — everyone’s new name is waiting in their own gift. `
                                : ''}
                              Open your own gift to see who you’re spoiling. You’ll never see anyone else’s name from this page.
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2.5 self-start sm:self-auto">
                          <ButtonLink to={`/exchanges/${detail.id}/reveal`} size="sm" leftIcon={<Gift className="h-3.5 w-3.5" />}>
                            Open my name
                          </ButtonLink>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Dropout recovery */}
                  <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cranberry-400/30 bg-cranberry-500/[0.08] text-[#F3A7B4]">
                        <UserMinus className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-semibold text-snow">Dropout recovery</h3>
                        <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-silver">
                          {detail.status === 'drawn'
                            ? 'If a joined guest can no longer take part, withdraw them here. A fair replacement draw is sealed automatically for everyone remaining — without showing you any old or new pairings.'
                            : 'If a guest can no longer take part before the draw, withdraw them here to release their seat. Nothing is recalculated until names are drawn.'}
                        </p>
                      </div>
                    </div>
                    <ButtonLink
                      to={`/exchanges/${detail.id}/recovery`}
                      variant="secondary"
                      size="sm"
                      className="shrink-0 self-start sm:self-auto"
                      leftIcon={<UserMinus className="h-3.5 w-3.5" />}
                    >
                      {eligibleGuests.length > 0 ? 'Manage dropouts' : 'Open recovery'}
                    </ButtonLink>
                  </div>

                  {/* Secrecy pledge */}
                  <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-silver/60">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                    As host you can see who has joined, who has a wishlist ready and who has withdrawn — never
                    any Secret Santa assignment, including before and after a dropout recovery. You’ll only
                    ever see your own recipient inside your own sealed gift.
                  </p>
                </div>
              </section>
            ) : null}

            {/* Restrictions (organizer only) */}
            {isOrganizer && detail.restrictions !== null ? (
              <section className="glass p-5 sm:p-6" aria-labelledby="rules-heading">
                <SectionTitle
                  icon={<ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />}
                  title="House rules for the draw"
                  subtitle="These pairs will never draw each other. Restrictions are locked in when the exchange opens and respected on every redraw."
                  aside={<Badge variant={detail.restrictions.length > 0 ? 'gold' : 'muted'}>{pluralize(detail.restrictions.length, 'restriction')}</Badge>}
                />
                {detail.restrictions.length === 0 ? (
                  <p id="rules-heading" className="mt-4 rounded-2xl border border-dashed border-ice-200/20 bg-midnight-950/25 px-4 py-5 text-center text-[13px] leading-relaxed text-silver">
                    No restricted pairs — every joined guest can draw any other joined guest.
                  </p>
                ) : (
                  <ul className="mt-5 space-y-2.5">
                    {detail.restrictions.map((rule, index) => (
                      <li
                        key={`${rule.giverName}-${rule.receiverName}-${index}`}
                        className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3 text-[13px]"
                      >
                        <span className="font-medium text-snow">{rule.giverName}</span>
                        <span className="rounded-full border border-gold-300/25 bg-gold-400/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-200">
                          must not draw
                        </span>
                        <span className="font-medium text-snow">{rule.receiverName}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-silver/60">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                  Only you can see this list. If the rules ever make a fair draw impossible, YuleBallDrop will
                  decline to draw rather than break them.
                </p>
              </section>
            ) : null}

            {!isOrganizer ? (
              <section className="glass relative overflow-hidden p-5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ice-300/30 bg-ice-400/[0.08] text-ice-200">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-snow">A fair draw, quietly sealed</h2>
                    <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-silver">
                      The draw never matches anyone with themselves and always respects the host’s house rules.
                      Your recipient is shown only to you, only inside your own sealed gift. {detail.organizerName}{' '}
                      can’t see it — and neither can anyone else at the table.
                    </p>
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          {/* ============================== RIGHT ============================== */}
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
            {/* Your seat */}
            <section className="card-gold-accent glass relative overflow-hidden p-5 sm:p-6" aria-labelledby="your-seat-heading">
              <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-gold-400/[0.1] blur-3xl" aria-hidden="true" />
              <div className="relative">
                <p className="eyebrow">Your seat</p>
                <div className="mt-4 flex items-center gap-3.5">
                  <Avatar name={displayName} color={me?.color ?? '#E6C16E'} size="lg" />
                  <div className="min-w-0">
                    <h2 id="your-seat-heading" className="truncate font-display text-lg font-semibold text-snow">
                      {displayName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <RoleBadge role={detail.role} />
                      {me?.status === 'joined' ? <Badge variant="success" dot>Joined</Badge> : null}
                    </div>
                  </div>
                </div>

                <dl className="mt-5 space-y-2.5 rounded-2xl border border-white/[0.07] bg-midnight-950/30 p-4 text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-silver/75">Your wishlist</dt>
                    <dd className="font-medium text-snow">
                      {me?.hasWishlist ? `${pluralize(me.wishlistItemCount, 'wish', 'wishes')} ready` : 'No wishes yet'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-silver/75">Your secret name</dt>
                    <dd className="font-medium text-snow">
                      {detail.assignmentReady ? (
                        <span className="text-gold-200">Sealed &amp; waiting</span>
                      ) : detail.status === 'drawn' ? (
                        'Being resealed'
                      ) : (
                        'Not drawn yet'
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-silver/75">Budget</dt>
                    <dd className="font-medium text-snow">
                      {formatBudgetRange(detail.budgetMin, detail.budgetMax, detail.currency)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 space-y-2.5">
                  {detail.assignmentReady ? (
                    <ButtonLink
                      to={`/exchanges/${detail.id}/reveal`}
                      className="w-full"
                      leftIcon={<Gift className="h-4 w-4" />}
                    >
                      Reveal my Secret Santa
                    </ButtonLink>
                  ) : null}
                  {!me && detail.status === 'open' ? (
                <Button onClick={handleJoin} loading={joining} disabled={joining} leftIcon={<PartyPopper className="h-4 w-4" />}>
                  Join this exchange
                </Button>
              ) : null}
              {me?.status === 'joined' ? (
                    <ButtonLink
                      to={`/exchanges/${detail.id}/wishlist`}
                      variant={detail.assignmentReady ? 'secondary' : 'primary'}
                      className="w-full"
                      leftIcon={me.hasWishlist ? <BookHeart className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    >
                      {me.hasWishlist ? 'Open my private wishlist' : 'Add your first wish'}
                    </ButtonLink>
                  ) : null}
                  {detail.assignmentReady ? (
                    <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-silver/60">
                      <LockKeyhole className="mt-0.5 h-3 w-3 shrink-0 text-gold-300" aria-hidden="true" />
                      Your recipient is fetched privately, only when you open your gift. It’s never shown to
                      your host or stored anywhere else.
                    </p>
                  ) : detail.status === 'drawn' && isOrganizer ? (
                    <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-silver/60">
                      <LockKeyhole className="mt-0.5 h-3 w-3 shrink-0 text-gold-300" aria-hidden="true" />
                      Your own recipient is sealed and waiting even as host — open your gift to see who you’re
                      spoiling.
                    </p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Countdown */}
            <section className="glass p-5 sm:p-6" aria-labelledby="countdown-heading">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-silver/60">
                {detail.status === 'open' && !deadlinePassed ? 'Wishlists close in' : 'The celebration begins in'}
              </p>
              <h2 id="countdown-heading" className="sr-only">
                Countdown
              </h2>
              <div className="mt-3">
                <CountdownCells
                  targetIso={detail.status === 'open' && !deadlinePassed ? detail.wishlistDeadline : detail.exchangeDate}
                  showSeconds
                  size="sm"
                  tone="gold"
                  pastLabel={detail.isPast ? 'The celebration has passed' : 'The moment has arrived'}
                />
              </div>
              <div className="mt-4 flex items-center gap-2.5 border-t border-white/[0.07] pt-4 text-[12px] text-silver">
                <CalendarHeart className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>{formatDateTime(detail.exchangeDate)}</span>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-silver/60">
                {detail.status === 'drawn'
                  ? 'Names are sealed. Bring your wrapped gift to the celebration — and keep your secret!'
                  : deadlinePassed
                    ? 'Wishlists have closed. Your host can seal the draw whenever the circle is ready.'
                    : 'Add wishes before the deadline so your Secret Santa has plenty of lovely hints.'}
              </p>
            </section>

            {/* Quick links */}
            <section className="glass p-5" aria-label="Quick links">
              <div className="space-y-1">
                <Link
                  to={`/exchanges/${detail.id}/wishlist`}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px] text-snow/90 transition hover:bg-white/[0.055] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <BookHeart className="h-4 w-4 text-ice-300" aria-hidden="true" />
                    My private wishlist
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-silver/60" aria-hidden="true" />
                </Link>
                {detail.assignmentReady ? (
                  <Link
                    to={`/exchanges/${detail.id}/reveal`}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px] text-snow/90 transition hover:bg-white/[0.055] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Gift className="h-4 w-4 text-gold-300" aria-hidden="true" />
                      Reveal my Secret Santa
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-silver/60" aria-hidden="true" />
                  </Link>
                ) : null}
                {isOrganizer ? (
                  <Link
                    to={`/exchanges/${detail.id}/recovery`}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px] text-snow/90 transition hover:bg-white/[0.055] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <UserMinus className="h-4 w-4 text-[#F3A7B4]" aria-hidden="true" />
                      Dropout recovery
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-silver/60" aria-hidden="true" />
                  </Link>
                ) : null}
                <Link
                  to="/wishlists"
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px] text-snow/90 transition hover:bg-white/[0.055] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Ticket className="h-4 w-4 text-ice-300" aria-hidden="true" />
                    All my wishlists
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-silver/60" aria-hidden="true" />
                </Link>
                {!isOrganizer && me?.status === 'joined' ? (
                  <button
                    type="button"
                    disabled={detail.status === 'drawn' || leaving}
                    onClick={() => {
                      setLeaveError(null);
                      setLeaveOpen(true);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-[#F3A7B4] transition hover:bg-cranberry-500/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 disabled:cursor-not-allowed disabled:opacity-45"
                    title={detail.status === 'drawn' ? 'You cannot leave after names have been drawn.' : undefined}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Leave exchange
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </section>
          </aside>
        </div>
      </div>

      {/* Draw confirmation */}
      <ConfirmModal
        open={drawOpen}
        onClose={() => {
          if (!drawing) {
            setDrawOpen(false);
            setDrawError(null);
          }
        }}
        onConfirm={handleDraw}
        title="Seal the draw?"
        description={
          <>
            {pluralize(detail.joinedCount, 'joined guest')} will be matched fairly. Once names are sealed, new
            guests can’t join this circle, and nobody can change the pairings by hand.
          </>
        }
        confirmLabel={drawing ? 'Sealing names…' : 'Seal the draw'}
        cancelLabel="Not yet"
        loading={drawing}
        error={drawError}
        icon={
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
            <LockKeyhole className="h-5 w-5" aria-hidden="true" />
          </span>
        }
      >
        <ul className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-midnight-950/30 p-4 text-[13px] leading-relaxed text-silver">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
            <span>Everyone draws someone else, and every guest receives exactly one gift.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
            <span>Your restricted pairs are respected. Invited guests who haven’t joined are not included.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
            <span>
              Each guest — including you — sees only their own recipient inside their own sealed gift. You will
              never see anyone else’s assignment.
            </span>
          </li>
        </ul>
      </ConfirmModal>

      {/* Leave exchange confirmation */}
      <ConfirmModal
        open={leaveOpen}
        onClose={() => {
          if (!leaving) {
            setLeaveOpen(false);
            setLeaveError(null);
          }
        }}
        onConfirm={handleLeave}
        title="Leave this exchange?"
        description="This will remove your participant seat and your wishlist from this exchange. You can only leave before names are drawn."
        confirmLabel={leaving ? 'Leaving…' : 'Leave exchange'}
        cancelLabel="Stay in circle"
        variant="danger"
        loading={leaving}
        error={leaveError}
      />
    </PageTransition>
  );
}
