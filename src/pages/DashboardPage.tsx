import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  CheckCircle2,
  Clock3,
  Gift,
  LockKeyhole,
  Plus,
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
import {
  formatBudgetRange,
  formatCountdownShort,
  formatDate,
  formatDateTime,
  firstName,
  greetingForNow,
  pluralize,
} from '@/lib/format';
import { cn } from '@/lib/cn';
import { exchangesApi } from '@/services/api/exchangesApi';
import { wishlistApi } from '@/services/api/wishlistApi';
import { getApiError } from '@/services/http';
import type { ExchangeDetail, ExchangeSummary, Participant, WishlistItem } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CountdownCells } from '@/components/ui/Countdown';
import { ErrorState } from '@/components/ui/Feedback';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton, SkeletonCard, SkeletonText } from '@/components/ui/Skeleton';
import { Ornament, StarField } from '@/components/brand/Decor';
import { CrystalGiftMark } from '@/components/brand/CrystalGiftMark';
import { ExchangeStatusBadge, RoleBadge } from '@/components/exchanges/StatusBadges';
import { WishThumb } from '@/components/exchanges/WishThumb';

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

function DashboardSkeleton() {
  return (
    <div className="section-shell py-10 sm:py-12" aria-label="Loading your circle" role="status">
      <div className="space-y-3">
        <Skeleton className="h-3.5 w-40 rounded-md" />
        <Skeleton className="h-10 w-72 max-w-full rounded-xl" />
        <Skeleton className="h-4 w-[30rem] max-w-full rounded-md" />
      </div>
      <Skeleton className="mt-8 h-[184px] w-full rounded-[1.75rem]" />
      <div className="mt-8 flex gap-2">
        <Skeleton className="h-9 w-28 rounded-full" />
        <Skeleton className="h-9 w-48 rounded-full" />
        <Skeleton className="h-9 w-44 rounded-full" />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <SkeletonCard className="min-h-[380px]" />
        <SkeletonCard className="min-h-[380px]" />
        <SkeletonCard className="min-h-[380px]" />
      </div>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Next celebration banner                                                   */
/* -------------------------------------------------------------------------- */

function NextCelebration({ exchange }: { exchange: ExchangeSummary }) {
  const deadlinePassed = new Date(exchange.wishlistDeadline).getTime() <= Date.now();
  return (
    <div className="card-gold-accent glass relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold-400/[0.13] blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-ice-400/[0.09] blur-3xl" />
        <StarField className="opacity-70" />
      </div>

      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="gold">
              <Sparkles className="mr-0.5 h-3 w-3" aria-hidden="true" />
              Next at the Ball
            </Badge>
            <ExchangeStatusBadge status={exchange.status} isPast={exchange.isPast} />
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold leading-tight text-snow sm:text-[1.85rem]">
            {exchange.name}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-silver">
            <span className="inline-flex items-center gap-1.5">
              <CalendarHeart className="h-4 w-4 text-gold-300" aria-hidden="true" />
              {formatDateTime(exchange.exchangeDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-ice-300" aria-hidden="true" />
              {formatBudgetRange(exchange.budgetMin, exchange.budgetMax, exchange.currency)} per gift
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-ice-300" aria-hidden="true" />
              {pluralize(exchange.joinedCount, 'guest')} gathered
            </span>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-silver/85">
            {exchange.status === 'drawn'
              ? 'The names are sealed. Whenever you’re ready, your own secret name is waiting to be opened.'
              : deadlinePassed
                ? 'Wishlists have closed. The organizer can seal the draw whenever the circle is ready.'
                : `Wishlists close in ${formatCountdownShort(exchange.wishlistDeadline).toLowerCase()} — a lovely moment to add one more wish.`}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <ButtonLink
              to={`/exchanges/${exchange.id}`}
              size="sm"
              variant={exchange.assignmentReady ? 'primary' : 'secondary'}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Open this circle
            </ButtonLink>
            {exchange.assignmentReady ? (
              <ButtonLink
                to={`/exchanges/${exchange.id}/reveal`}
                size="sm"
                variant="outline"
                leftIcon={<Gift className="h-3.5 w-3.5" />}
              >
                Whose name is yours?
              </ButtonLink>
            ) : (
              <ButtonLink
                to={`/exchanges/${exchange.id}/wishlist`}
                size="sm"
                variant="ghost"
                leftIcon={<BookHeart className="h-3.5 w-3.5" />}
              >
                Tend your wishlist
              </ButtonLink>
            )}
          </div>
        </div>

        <div className="shrink-0 lg:text-right">
          <p className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-silver/65">
            {exchange.status === 'drawn' ? 'Celebration begins in' : 'The candles are lit in'}
          </p>
          <CountdownCells
            targetIso={exchange.exchangeDate}
            showSeconds
            size="lg"
            tone="gold"
            pastLabel="The celebration has begun"
            className="justify-start lg:justify-end"
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Three-column Great Hall panel                                             */
/* -------------------------------------------------------------------------- */

function ColumnHeading({
  icon,
  kicker,
  title,
  aside,
}: {
  icon: ReactNode;
  kicker: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300/85">{kicker}</p>
          <p className="truncate font-display text-lg font-semibold leading-tight text-snow">{title}</p>
        </div>
      </div>
      {aside}
    </div>
  );
}

function AssignmentColumn({ exchange, detail }: { exchange: ExchangeSummary; detail: ExchangeDetail | null }) {
  const sealed = exchange.status === 'drawn' && exchange.assignmentReady;
  const isInvited = detail?.participants.find((p) => p.isYou)?.status === 'invited';

  return (
    <section className="card-gold-accent glass flex h-full flex-col overflow-hidden p-5 sm:p-6" aria-label="Your assignment">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
            <Gift className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300/85">Your Assignment</p>
            <p className="truncate font-display text-lg font-semibold leading-tight text-snow">
              {sealed ? 'Sealed for the Ball' : 'Not drawn yet'}
            </p>
          </div>
        </div>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[8.5px] font-semibold uppercase tracking-[0.08em]',
            sealed
              ? 'border-cranberry-400/50 bg-gradient-to-br from-cranberry-400/85 to-cranberry-600 text-gold-100 shadow-[0_6px_18px_-6px_rgba(184,50,74,0.9)]'
              : 'border-ice-200/20 bg-white/[0.04] text-silver',
          )}
          aria-hidden="true"
        >
          {sealed ? 'Wax' : 'Open'}
        </span>
      </div>

      <div className="my-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-gold-300/25 bg-midnight-950/30 px-4 py-7 text-center">
        {exchange.status === 'drawn' && exchange.assignmentReady ? (
          <>
            <span className="pulse-ring relative flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/40 bg-gold-400/[0.09] text-gold-200">
              <LockKeyhole className="h-7 w-7" aria-hidden="true" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-ice-300 shadow-[0_0_10px_2px_rgba(143,211,255,0.55)]" />
            </span>
            <p className="mt-5 font-serif text-[1.45rem] italic leading-snug text-snow">A name is waiting.</p>
            <p className="mt-2 max-w-[240px] text-[12.5px] leading-relaxed text-silver">
              One of your circle is yours to spoil. No one else at the table can open this seal.
            </p>
          </>
        ) : exchange.status === 'drawn' && isInvited ? (
          <>
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-ice-300/30 bg-ice-400/[0.07] text-ice-200">
              <Ticket className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-5 font-display text-xl font-semibold text-snow">Join to unlock your name</p>
            <p className="mt-2 max-w-[240px] text-[12.5px] leading-relaxed text-silver">
              Accept your invitation and your Secret Santa recipient will be waiting here.
            </p>
          </>
        ) : (
          <>
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.06] text-ice-200">
              <Clock3 className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-5 font-display text-xl font-semibold text-snow">Patience, mulled wine first.</p>
            <p className="mt-2 max-w-[250px] text-[12.5px] leading-relaxed text-silver">
              {exchange.isPast
                ? 'This celebration has passed without a draw.'
                : exchange.role === 'organizer'
                  ? 'Once enough guests have joined, seal the draw from the exchange page. Your own name will appear right here.'
                  : 'Your host hasn’t drawn names yet. When they do, your secret recipient will be waiting here — only for you.'}
            </p>
          </>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        {exchange.assignmentReady ? (
          <ButtonLink
            to={`/exchanges/${exchange.id}/reveal`}
            className="w-full"
            leftIcon={<Sparkles className="h-4 w-4" />}
          >
            Break the seal
          </ButtonLink>
        ) : (
          <ButtonLink
            to={`/exchanges/${exchange.id}`}
            variant="secondary"
            className="w-full"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {exchange.role === 'organizer' && exchange.status === 'open' ? 'Review & draw names' : 'View exchange'}
          </ButtonLink>
        )}
        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-silver/70">
          <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
          Private to your account. Organizers never see this.
        </p>
      </div>
    </section>
  );
}

function WishlistColumn({
  exchange,
  detail,
  wishlist,
  loading,
  onWishAdded,
}: {
  exchange: ExchangeSummary;
  detail: ExchangeDetail | null;
  wishlist: WishlistItem[];
  loading: boolean;
  onWishAdded: (wasEmpty: boolean) => void;
}) {
  const { toast } = useToast();
  const mounted = useIsMounted();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<WishlistItem[]>(wishlist);

  useEffect(() => {
    setItems(wishlist);
  }, [wishlist]);

  const me = detail?.participants.find((p) => p.isYou);
  const canEdit = me?.status === 'joined';

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Give your wish a name (at least 2 characters).');
      return;
    }
    let priceValue: number | null = null;
    if (price.trim()) {
      const parsed = Number(price);
      if (Number.isNaN(parsed) || parsed < 0) {
        setError('Enter a price of 0 or more, or leave it blank.');
        return;
      }
      priceValue = Math.round(parsed * 100) / 100;
    }
    setSaving(true);
    setError(null);
    const wasEmpty = items.length === 0;
    try {
      const created = await wishlistApi.create(exchange.id, { name: trimmed, price: priceValue });
      if (!mounted.current) return;
      setItems((current) => [created, ...current]);
      onWishAdded(wasEmpty);
      setName('');
      setPrice('');
      toast({
        title: 'A wish, tucked away',
        description: `“${created.name}” is now in your private vault — visible only to your Secret Santa.`,
        variant: 'success',
      });
    } catch (err) {
      if (mounted.current) setError(getApiError(err, 'We couldn’t add that wish just now. Please try again.').message);
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  return (
    <section className="glass flex h-full flex-col p-5 sm:p-6" aria-label="Wishlist and gift vault">
      <ColumnHeading
        icon={<BookHeart className="h-[18px] w-[18px]" aria-hidden="true" />}
        kicker="Wishlist & Gift Vault"
        title="Little wonders"
        aside={
          <Badge variant="neutral" className="shrink-0">
            {pluralize(items.length + Math.max(0, exchange.myWishlistCount - items.length), 'wish', 'wishes')}
          </Badge>
        }
      />

      <div className="mt-4 flex-1">
        {loading && items.length === 0 ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex items-center gap-3 rounded-xl border border-white/[0.06] px-3 py-2.5">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4 rounded-md" />
                  <Skeleton className="h-2.5 w-1/2 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-ice-200/20 bg-midnight-950/25 px-4 py-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
              <BookHeart className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-serif text-lg italic text-snow">An empty page, full of possibility.</p>
            <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-silver">
              Add a few things you’d truly love. Only your Secret Santa will ever read this list.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.slice(0, 4).map((item) => (
              <li key={item.id}>
                <Link
                  to={`/exchanges/${exchange.id}/wishlist`}
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 transition hover:border-ice-200/30 hover:bg-white/[0.055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/60"
                >
                  <WishThumb name={item.name} imageUrl={item.imageUrl} className="h-11 w-11" rounded="rounded-lg" iconClassName="text-base" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-snow">{item.name}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-silver/75">
                      {item.description || 'A little mystery — no notes yet'}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-gold-200">
                    {item.price !== null ? formatBudgetRange(item.price, item.price, exchange.currency) : '—'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {items.length > 4 ? (
          <Link
            to={`/exchanges/${exchange.id}/wishlist`}
            className="mt-3 inline-flex items-center gap-1.5 rounded text-xs font-medium text-ice-200 transition hover:text-ice-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/60"
          >
            View all {items.length} wishes
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="mt-5 border-t border-white/[0.07] pt-4">
        {canEdit ? (
          <form onSubmit={handleAdd} noValidate>
            <label htmlFor="inline-wish-name" className="sr-only">
              Add Magical Wish
            </label>
            <div className="flex items-center gap-2 rounded-full border border-ice-200/15 bg-midnight-950/45 p-1.5 pl-4 transition focus-within:border-ice-300/55 focus-within:shadow-[0_0_0_4px_rgba(143,211,255,0.08)]">
              <Plus className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
              <input
                id="inline-wish-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Add Magical Wish…"
                maxLength={80}
                disabled={saving}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[13px] text-snow placeholder:text-silver/55 focus:outline-none disabled:opacity-60"
              />
              <label htmlFor="inline-wish-price" className="sr-only">
                Price (optional)
              </label>
              <input
                id="inline-wish-price"
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value.replace(/[^\d.]/g, ''));
                  if (error) setError(null);
                }}
                inputMode="decimal"
                placeholder="Price"
                disabled={saving}
                className="w-[62px] rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-center text-xs text-snow placeholder:text-silver/45 focus:border-ice-300/50 focus:outline-none disabled:opacity-60"
              />
              <Button type="submit" size="icon-sm" loading={saving} aria-label="Add wish to your vault" className="shrink-0">
                {saving ? null : <Plus className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>
            {error ? (
              <p className="field-error" role="alert">
                {error}
              </p>
            ) : (
              <p className="mt-2 px-1 text-[11px] text-silver/60">
                Press Enter to save. Visible only to you and your Secret Santa.
              </p>
            )}
          </form>
        ) : (
          <p className="rounded-xl border border-ice-200/15 bg-ice-400/[0.05] px-3.5 py-3 text-xs leading-relaxed text-silver">
            Accept your invitation to start your private wishlist for this circle.
          </p>
        )}
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] text-silver/65">Budget {formatBudgetRange(exchange.budgetMin, exchange.budgetMax, exchange.currency)}</span>
          <Link
            to={`/exchanges/${exchange.id}/wishlist`}
            className="inline-flex items-center gap-1 rounded text-[11.5px] font-medium text-gold-200/90 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/60"
          >
            Open vault
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function CircleColumn({
  exchange,
  detail,
  loading,
}: {
  exchange: ExchangeSummary;
  detail: ExchangeDetail | null;
  loading: boolean;
}) {
  const participants = detail?.participants ?? [];
  const joined = participants.filter((p) => p.status === 'joined');
  const invited = participants.filter((p) => p.status === 'invited');
  const readyCount = joined.filter((p) => p.hasWishlist).length;
  const nextMoment =
    exchange.status === 'drawn' || new Date(exchange.wishlistDeadline).getTime() <= Date.now()
      ? { label: 'The celebration begins in', iso: exchange.exchangeDate, short: 'to the Ball' }
      : { label: 'Wishlists close in', iso: exchange.wishlistDeadline, short: 'to wishlists' };

  return (
    <section className="glass flex h-full flex-col p-5 sm:p-6" aria-label="Yule Ball circle">
      <ColumnHeading
        icon={<Users className="h-[18px] w-[18px]" aria-hidden="true" />}
        kicker="Yule Ball Circle"
        title={`${pluralize(exchange.joinedCount, 'guest')} at the table`}
        aside={
          <Badge variant="ice" className="shrink-0">
            {readyCount}/{exchange.joinedCount} ready
          </Badge>
        }
      />

      <div className="mt-4 flex-1">
        {loading && !detail ? (
          <div className="space-y-2.5">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="flex items-center gap-3 px-1.5 py-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-1/2 rounded-md" />
                  <Skeleton className="h-2.5 w-1/3 rounded-md" />
                </div>
                <Skeleton className="h-4 w-4 rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <ul className="space-y-0.5">
              {joined.slice(0, 6).map((member) => (
                <CircleRow key={member.id} member={member} />
              ))}
            </ul>
            {joined.length > 6 ? (
              <p className="mt-2 px-1.5 text-[11.5px] text-silver/65">
                + {joined.length - 6} more guests at the table
              </p>
            ) : null}
            {invited.length > 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-ice-200/20 bg-midnight-950/25 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-silver/60">
                  Awaiting reply · {invited.length}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {invited.map((member) => (
                    <span
                      key={member.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-2.5 text-[11.5px] text-silver"
                    >
                      <Avatar name={member.name} color={member.color} size="xs" />
                      {member.name}
                      {member.isYou ? ' (you)' : ''}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            {joined.length < 3 ? (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-gold-300/20 bg-gold-400/[0.05] px-3 py-2.5 text-[11.5px] leading-relaxed text-gold-100/85">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                At least 3 joined guests are needed before names can be drawn.
              </p>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
        <span className="inline-flex items-center gap-2 text-xs text-silver">
          <Clock3 className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
          {nextMoment.label}
        </span>
        <span
          className="text-right font-mono text-[12.5px] font-medium tracking-wide text-gold-100"
          title={formatDateTime(nextMoment.iso)}
        >
          {formatCountdownShort(nextMoment.iso, Date.now())}
          <span className="ml-1.5 font-sans text-[10.5px] font-normal text-silver/60">{nextMoment.short}</span>
        </span>
      </div>
    </section>
  );
}

function CircleRow({ member }: { member: Participant }) {
  const subtitle = member.isYou
    ? member.role === 'organizer'
      ? 'You · Host'
      : 'You'
    : member.role === 'organizer'
      ? 'Host'
      : member.hasWishlist
        ? `${pluralize(member.wishlistItemCount, 'wish', 'wishes')} ready`
        : 'Still dreaming up wishes';

  return (
    <li className="flex items-center gap-3 rounded-xl px-1.5 py-2 transition hover:bg-white/[0.035]">
      <Avatar name={member.name} color={member.color} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-snow">
          {member.name}
          {member.isYou ? <span className="ml-1.5 text-[11px] font-normal text-silver/65">(you)</span> : null}
        </p>
        <p className="truncate text-[11px] text-silver/70">{subtitle}</p>
      </div>
      {member.hasWishlist ? (
        <span title="Wishlist ready" className="inline-flex items-center gap-1 text-[10.5px] text-ice-200/85">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Wishlist ready</span>
        </span>
      ) : (
        <span
          title="No wishlist yet"
          className="h-4 w-4 rounded-full border border-dashed border-silver/40"
          aria-label="No wishlist yet"
        />
      )}
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Circle card (all exchanges)                                               */
/* -------------------------------------------------------------------------- */

function ExchangeCard({ exchange }: { exchange: ExchangeSummary }) {
  const progress = exchange.joinedCount > 0 ? Math.min(100, Math.round((exchange.wishlistReadyCount / exchange.joinedCount) * 100)) : 0;
  const deadlinePassed = new Date(exchange.wishlistDeadline).getTime() <= Date.now();

  return (
    <article className="glass glass-hover relative flex flex-col overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <ExchangeStatusBadge status={exchange.status} isPast={exchange.isPast} />
        <RoleBadge role={exchange.role} />
      </div>

      <h3 className="mt-4 font-display text-[1.2rem] font-semibold leading-snug text-snow">
        <Link
          to={`/exchanges/${exchange.id}`}
          className="rounded transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
        >
          {exchange.name}
        </Link>
      </h3>
      <p className="mt-1 text-[11.5px] text-silver/70">
        {exchange.role === 'organizer' ? 'You’re hosting' : `Hosted by ${exchange.organizerName}`}
      </p>
      <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-silver">
        {exchange.description || 'A cosy circle, a fair draw and a little winter magic.'}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-2.5 text-[12px]">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.028] px-3 py-2.5">
          <dt className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-silver/60">
            <CalendarHeart className="h-3 w-3 text-gold-300" aria-hidden="true" />
            Celebration
          </dt>
          <dd className="mt-1 font-medium text-snow">
            {formatDate(exchange.exchangeDate, { month: 'short', day: 'numeric' })}
            <span className="ml-1.5 font-normal text-silver/70">
              {formatDate(exchange.exchangeDate, { hour: 'numeric', minute: '2-digit' })}
            </span>
          </dd>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.028] px-3 py-2.5">
          <dt className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-silver/60">
            <Wallet className="h-3 w-3 text-ice-300" aria-hidden="true" />
            Budget
          </dt>
          <dd className="mt-1 truncate font-medium text-snow">
            {formatBudgetRange(exchange.budgetMin, exchange.budgetMax, exchange.currency)}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <div className="flex items-center justify-between text-[11.5px] text-silver">
          <span>
            <Users className="mr-1 inline h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
            {pluralize(exchange.joinedCount, 'guest')} joined
            {exchange.invitedCount > 0 ? ` · ${exchange.invitedCount} invited` : ''}
          </span>
          <span className={cn(exchange.wishlistReadyCount === exchange.joinedCount ? 'text-ice-200' : 'text-gold-200/90')}>
            {exchange.wishlistReadyCount}/{exchange.joinedCount} wishlists
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden="true">
          <div
            className="h-full rounded-full bg-gradient-to-r from-ice-400 via-ice-300 to-gold-300 transition-[width] duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-silver/60">
          {exchange.status === 'open'
            ? deadlinePassed
              ? 'Wishlists closed — ready for the draw'
              : `Wishlists close ${formatDate(exchange.wishlistDeadline, { month: 'short', day: 'numeric' })}`
            : exchange.reassignedAt
              ? 'Quietly resealed after a guest stepped away'
              : 'Names are drawn and sealed'}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
        <Link
          to={`/exchanges/${exchange.id}`}
          className="group inline-flex items-center gap-1.5 rounded-full text-[13px] font-semibold text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
        >
          Open circle
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
        <Link
          to={exchange.assignmentReady ? `/exchanges/${exchange.id}/reveal` : `/exchanges/${exchange.id}/wishlist`}
          className="rounded-full text-xs font-medium text-silver transition hover:text-ice-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
        >
          {exchange.assignmentReady ? 'Reveal my match' : 'My wishlist'}
        </Link>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Empty dashboard                                                           */
/* -------------------------------------------------------------------------- */

function EmptyDashboard() {
  const { user } = useAuth();
  return (
    <div className="glass-strong relative overflow-hidden px-6 py-10 text-center sm:px-10 sm:py-14">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 rounded-full bg-ice-400/10 blur-3xl" />
        <StarField />
      </div>
      <div className="relative mx-auto flex max-w-2xl flex-col items-center">
        <div className="h-28 w-28 animate-float-slow">
          <CrystalGiftMark />
        </div>
        <Ornament className="mt-3">A seat by the fire</Ornament>
        <h2 className="mt-5 font-display text-3xl font-semibold leading-tight text-snow sm:text-4xl">
          Your circle is still just you, {firstName(user?.name ?? 'friend')}.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-silver sm:text-[15px]">
          Gather your favourite people, set a budget everyone loves and let YuleBallDrop handle the
          names. Or slip in with an invitation code from a friend.
        </p>
        <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <ButtonLink to="/exchanges/new" size="lg" leftIcon={<Plus className="h-4 w-4" />}>
            Create Your Exchange
          </ButtonLink>
          <ButtonLink to="/join" size="lg" variant="outline" leftIcon={<Ticket className="h-4 w-4" />}>
            Join an Exchange
          </ButtonLink>
        </div>

        <div className="mt-10 grid w-full gap-3 text-left sm:grid-cols-3">
          {[
            { step: '01', title: 'Gather', text: 'Invite by email or share one little code.' },
            { step: '02', title: 'Wish', text: 'Everyone tucks wishes into a private vault.' },
            { step: '03', title: 'Reveal', text: 'One fair draw. One secret name, just for you.' },
          ].map((item) => (
            <div key={item.step} className="glass-soft p-4">
              <span className="font-display text-[11px] tracking-[0.2em] text-gold-300/80">{item.step}</span>
              <p className="mt-1.5 font-display text-base font-semibold text-snow">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-silver">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function DashboardPage() {
  useDocumentTitle('My Circle');
  const { user } = useAuth();
  const [exchanges, setExchanges] = useState<ExchangeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExchangeDetail | null>(null);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [panelLoading, setPanelLoading] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelTick, setPanelTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    exchangesApi
      .list()
      .then((data) => {
        if (cancelled) return;
        setExchanges(data);
        setSelectedId((current) => {
          if (current && data.some((exchange) => exchange.id === current)) return current;
          const preferred = data.find((exchange) => exchange.assignmentReady) ?? data[0];
          return preferred?.id ?? null;
        });
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'We couldn’t open your circles just now. Please try again.').message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setWishlist([]);
      setPanelError(null);
      return;
    }
    let cancelled = false;
    setPanelLoading(true);
    setPanelError(null);
    Promise.all([
      exchangesApi.get(selectedId),
      wishlistApi.list(selectedId).catch(() => [] as WishlistItem[]),
    ])
      .then(([nextDetail, nextWishlist]) => {
        if (cancelled) return;
        setDetail(nextDetail);
        setWishlist(nextWishlist);
      })
      .catch((err) => {
        if (!cancelled) {
          setPanelError(getApiError(err, 'We couldn’t load this circle’s details just now.').message);
        }
      })
      .finally(() => {
        if (!cancelled) setPanelLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, panelTick]);

  const retryAll = useCallback(() => setReloadKey((key) => key + 1), []);

  const upcoming = useMemo(() => exchanges.find((exchange) => !exchange.isPast) ?? exchanges[exchanges.length - 1] ?? null, [exchanges]);
  const selected = useMemo(() => exchanges.find((exchange) => exchange.id === selectedId) ?? null, [exchanges, selectedId]);

  // Keep the selected card in sync after an inline wishlist addition.
  const handleWishlistChanged = useCallback((exchangeId: string, wasEmpty: boolean) => {
    const stamp = { myWishlistCount: 1, wishlistReadyCount: wasEmpty ? 1 : 0 };
    setExchanges((current) =>
      current.map((exchange) =>
        exchange.id === exchangeId
          ? {
              ...exchange,
              myWishlistCount: exchange.myWishlistCount + stamp.myWishlistCount,
              wishlistReadyCount: exchange.wishlistReadyCount + stamp.wishlistReadyCount,
            }
          : exchange,
      ),
    );
    setDetail((current) => {
      if (!current || current.id !== exchangeId) return current;
      return {
        ...current,
        myWishlistCount: current.myWishlistCount + 1,
        wishlistReadyCount: current.wishlistReadyCount + (wasEmpty ? 1 : 0),
        participants: current.participants.map((p) =>
          p.isYou ? { ...p, hasWishlist: true, wishlistItemCount: p.wishlistItemCount + 1 } : p,
        ),
      };
    });
  }, []);

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title="The Hall is a little dark just now."
          message={error}
          onRetry={retryAll}
          action={
            <ButtonLink to="/join" variant="ghost" size="md">
              Join with a code instead
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="section-shell py-9 sm:py-12">
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">
              The Great Hall · {formatDate(new Date().toISOString(), { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.01em] text-snow sm:text-[2.5rem]">
              {greetingForNow()}, <span className="gold-text">{firstName(user?.name ?? 'friend')}</span>.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver sm:text-[15px]">
              {exchanges.length > 0
                ? 'The candles are lit and your circles are gathered. Your wishlist is private, every name is sealed, and all is well at the table.'
                : 'The Hall is warm, the candles are lit, and your first circle is only a few clicks away.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <ButtonLink to="/exchanges/new" leftIcon={<Plus className="h-4 w-4" />}>
              New exchange
            </ButtonLink>
            <ButtonLink to="/join" variant="outline" leftIcon={<Ticket className="h-4 w-4" />}>
              Join with a code
            </ButtonLink>
          </div>
        </header>

        {exchanges.length === 0 || !upcoming ? (
          <div className="mt-9">
            <EmptyDashboard />
          </div>
        ) : (
          <>
            <div className="mt-8">
              <NextCelebration exchange={upcoming} />
            </div>

            <section className="mt-9" aria-labelledby="hall-view-heading">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 id="hall-view-heading" className="font-display text-xl font-semibold text-snow sm:text-[1.4rem]">
                    At the table right now
                  </h2>
                  <p className="mt-1 text-[13px] text-silver">
                    One circle at a time — pick which evening to look in on.
                  </p>
                </div>
                {selected ? (
                  <Link
                    to={`/exchanges/${selected.id}`}
                    className="inline-flex w-fit items-center gap-1.5 rounded-full text-[13px] font-medium text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                  >
                    Open {selected.name}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Choose an exchange to view">
                {exchanges.map((exchange) => {
                  const active = exchange.id === selectedId;
                  return (
                    <button
                      key={exchange.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedId(exchange.id)}
                      className={cn(
                        'inline-flex max-w-full items-center gap-2 rounded-full border px-3.5 py-2 text-[12.5px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70',
                        active
                          ? 'border-gold-300/55 bg-gold-400/[0.12] text-gold-100 shadow-[0_6px_20px_-10px_rgba(230,193,110,0.6)]'
                          : 'border-white/10 bg-white/[0.035] text-silver hover:border-ice-200/30 hover:bg-white/[0.06] hover:text-snow',
                      )}
                    >
                      {exchange.assignmentReady ? (
                        <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{exchange.name}</span>
                    </button>
                  );
                })}
              </div>

              {panelError ? (
                <div className="glass mt-5 flex flex-col items-start justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center" role="alert">
                  <p className="text-sm text-[#F5B5C0]">{panelError}</p>
                  <Button variant="secondary" size="sm" onClick={() => setPanelTick((tick) => tick + 1)}>
                    Try again
                  </Button>
                </div>
              ) : null}

              {selected ? (
                <div className="mt-5 grid items-stretch gap-5 lg:grid-cols-3" role="tabpanel" aria-label={selected.name}>
                  <AssignmentColumn exchange={selected} detail={panelLoading && detail?.id !== selected.id ? null : detail?.id === selected.id ? detail : null} />
                  <WishlistColumn
                    key={`wish-${selected.id}`}
                    exchange={selected}
                    detail={detail?.id === selected.id ? detail : null}
                    wishlist={wishlist}
                    loading={panelLoading}
                    onWishAdded={(wasEmpty) => handleWishlistChanged(selected.id, wasEmpty)}
                  />
                  <CircleColumn
                    exchange={selected}
                    detail={detail?.id === selected.id ? detail : null}
                    loading={panelLoading}
                  />
                </div>
              ) : (
                <SkeletonText lines={2} className="mt-6" />
              )}
            </section>

            <section className="mt-12" aria-labelledby="all-circles-heading">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">Your circles</p>
                  <h2 id="all-circles-heading" className="mt-3 font-display text-2xl font-semibold text-snow sm:text-[1.7rem]">
                    Every evening on your calendar
                  </h2>
                </div>
                <span className="hidden shrink-0 items-center gap-1.5 text-xs text-silver/70 sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                  You only ever see your own circles
                </span>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {exchanges.map((exchange) => (
                  <ExchangeCard key={exchange.id} exchange={exchange} />
                ))}
                <Link
                  to="/exchanges/new"
                  className="group flex min-h-[220px] flex-col items-center justify-center rounded-[1.25rem] border border-dashed border-ice-200/25 bg-white/[0.02] p-6 text-center transition hover:border-gold-300/45 hover:bg-gold-400/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200 transition group-hover:scale-105">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="mt-4 font-display text-lg font-semibold text-snow">Host another evening</span>
                  <span className="mt-1.5 max-w-[240px] text-[12.5px] leading-relaxed text-silver">
                    Set a budget, invite your favourite people and let the names fall fairly.
                  </span>
                </Link>
              </div>
            </section>
          </>
        )}
      </div>
    </PageTransition>
  );
}
