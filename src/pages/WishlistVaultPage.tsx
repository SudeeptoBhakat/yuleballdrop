import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  EyeOff,
  Heart,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatBudgetRange, formatDate, firstName, pluralize } from '@/lib/format';
import { exchangesApi } from '@/services/api/exchangesApi';
import { wishlistApi } from '@/services/api/wishlistApi';
import { getApiError } from '@/services/http';
import type { ExchangeSummary, WishlistItem } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { ExchangeStatusBadge, RoleBadge } from '@/components/exchanges/StatusBadges';
import { WishThumb } from '@/components/exchanges/WishThumb';

interface VaultEntry {
  exchange: ExchangeSummary;
  items: WishlistItem[];
}

function VaultSkeleton() {
  return (
    <div className="section-shell py-10 sm:py-12" role="status" aria-label="Loading your wishlists">
      <Skeleton className="h-3.5 w-32 rounded-md" />
      <Skeleton className="mt-6 h-10 w-96 max-w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-[30rem] max-w-full rounded-md" />
      <div className="mt-9 grid gap-5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="glass p-6">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-6 w-36 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-6 w-2/3 rounded-lg" />
            <SkeletonText lines={2} className="mt-4" />
            <div className="mt-5 flex gap-3">
              <Skeleton className="h-14 w-14 rounded-xl" />
              <Skeleton className="h-14 w-14 rounded-xl" />
              <Skeleton className="h-14 w-14 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WishlistVaultPage() {
  useDocumentTitle('Wishlists');
  const { user } = useAuth();
  const [vaults, setVaults] = useState<VaultEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    exchangesApi
      .list()
      .then(async (list) => {
        const entries = await Promise.all(
          list.map(async (exchange) => {
            const items = await wishlistApi.list(exchange.id).catch(() => [] as WishlistItem[]);
            return { exchange, items };
          }),
        );
        if (!cancelled) setVaults(entries);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'We couldn’t open your wishlist vault just now. Please try again.').message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const totals = useMemo(() => {
    const wishes = vaults.reduce((sum, entry) => sum + entry.items.length, 0);
    const started = vaults.filter((entry) => entry.items.length > 0).length;
    const within = vaults.reduce((sum, entry) => {
      const { budgetMin, budgetMax } = entry.exchange;
      return (
        sum +
        entry.items.filter(
          (item) => item.price !== null && item.price >= budgetMin && item.price <= budgetMax,
        ).length
      );
    }, 0);
    return { wishes, started, within };
  }, [vaults]);

  if (loading) return <VaultSkeleton />;

  if (error) {
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title="The vault door stuck for a moment."
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
          action={
            <ButtonLink to="/dashboard" variant="secondary">
              Back to my circle
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="section-shell py-9 sm:py-12">
        <PageHeader
          eyebrow="Wishlist vault"
          title={
            <>
              Every wish, in <span className="gold-text">one quiet place.</span>
            </>
          }
          description="Each circle keeps its own private gift vault. Open one to add, polish or rearrange the things you’d love to unwrap."
          actions={
            <>
              <ButtonLink to="/dashboard" variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                My circle
              </ButtonLink>
              <ButtonLink to="/exchanges/new" leftIcon={<Plus className="h-4 w-4" />}>
                New exchange
              </ButtonLink>
            </>
          }
        />

        {vaults.length === 0 ? (
          <div className="glass-strong relative overflow-hidden px-6 py-14 text-center sm:px-10">
            <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 rounded-full bg-ice-400/10 blur-3xl" aria-hidden="true" />
            <div className="relative mx-auto flex max-w-xl flex-col items-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200 shadow-gold-sm">
                <BookHeart className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-display text-2xl font-semibold text-snow sm:text-3xl">
                No wishlists to keep yet, {firstName(user?.name ?? 'friend')}.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-silver">
                Join a friend’s circle with their invitation code, or host your own evening — every circle
                you join gets its own private vault just like this one.
              </p>
              <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <ButtonLink to="/join" size="lg" variant="outline" leftIcon={<Ticket className="h-4 w-4" />}>
                  Join with a code
                </ButtonLink>
                <ButtonLink to="/exchanges/new" size="lg" leftIcon={<Sparkles className="h-4 w-4" />}>
                  Host an exchange
                </ButtonLink>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Wishes tucked away', value: totals.wishes, icon: Heart, tone: 'gold' },
                { label: 'Vaults started', value: `${totals.started} of ${vaults.length}`, icon: BookHeart, tone: 'ice' },
                { label: 'Within budget', value: totals.within, icon: Wallet, tone: 'gold' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="glass flex items-center gap-4 px-5 py-4">
                    <span
                      className={
                        stat.tone === 'gold'
                          ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10 text-gold-200'
                          : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ice-400/30 bg-ice-400/10 text-ice-200'
                      }
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-2xl font-semibold leading-none text-snow">{stat.value}</p>
                      <p className="mt-1.5 text-[12px] text-silver">{stat.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
              {vaults.map(({ exchange, items }) => {
                const within = items.filter(
                  (item) =>
                    item.price !== null && item.price >= exchange.budgetMin && item.price <= exchange.budgetMax,
                ).length;
                return (
                  <article key={exchange.id} className="glass glass-hover group relative flex flex-col overflow-hidden p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <ExchangeStatusBadge status={exchange.status} isPast={exchange.isPast} />
                        <RoleBadge role={exchange.role} />
                      </div>
                      <Badge variant={items.length > 0 ? 'ice' : 'muted'}>
                        {items.length > 0 ? pluralize(items.length, 'wish', 'wishes') : 'No wishes yet'}
                      </Badge>
                    </div>

                    <h2 className="mt-4 font-display text-[1.3rem] font-semibold leading-snug text-snow">
                      <Link
                        to={`/exchanges/${exchange.id}/wishlist`}
                        className="rounded transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                      >
                        {exchange.name}
                      </Link>
                    </h2>
                    <p className="mt-1.5 text-[12px] text-silver/70">
                      {exchange.role === 'organizer' ? 'You’re hosting' : `Hosted by ${exchange.organizerName}`}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-silver">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarHeart className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                        {formatDate(exchange.exchangeDate, { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                        {formatBudgetRange(exchange.budgetMin, exchange.budgetMax, exchange.currency)}
                      </span>
                    </div>

                    <div className="mt-5 flex-1">
                      {items.length > 0 ? (
                        <>
                          <div className="flex items-center gap-2.5">
                            {items.slice(0, 4).map((item) => (
                              <WishThumb
                                key={item.id}
                                name={item.name}
                                imageUrl={item.imageUrl}
                                className="h-14 w-14"
                                iconClassName="text-lg"
                              />
                            ))}
                            {items.length > 4 ? (
                              <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-ice-200/25 text-xs font-medium text-silver">
                                +{items.length - 4}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-3 line-clamp-1 text-[13px] text-silver">
                            {items
                              .slice(0, 3)
                              .map((item) => item.name)
                              .join(' · ')}
                          </p>
                          <p className="mt-1 text-[11.5px] text-silver/60">
                            {items.some((item) => item.price !== null)
                              ? `${within} of ${items.filter((item) => item.price !== null).length} priced ${items.filter((item) => item.price !== null).length === 1 ? 'wish sits' : 'wishes sit'} within budget`
                              : 'No prices added yet — your giver can still take a lovely guess'}
                          </p>
                        </>
                      ) : (
                        <div className="flex items-center gap-3 rounded-xl border border-dashed border-ice-200/20 bg-midnight-950/25 px-4 py-3.5">
                          <BookHeart className="h-5 w-5 shrink-0 text-ice-300/75" aria-hidden="true" />
                          <p className="text-[12.5px] leading-relaxed text-silver">
                            {exchange.status === 'drawn'
                              ? 'No wishes yet — add a few now so your Secret Santa has somewhere to start.'
                              : 'This vault is waiting for its first wish. Start with something small and lovely.'}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                      <ButtonLink
                        to={`/exchanges/${exchange.id}/wishlist`}
                        size="sm"
                        leftIcon={<BookHeart className="h-3.5 w-3.5" />}
                      >
                        {items.length > 0 ? 'Open wishlist' : 'Add your first wish'}
                      </ButtonLink>
                      <Link
                        to={`/exchanges/${exchange.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full text-xs font-medium text-silver transition hover:text-ice-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                      >
                        View circle
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        <section className="glass-strong relative mt-10 overflow-hidden p-6 sm:p-8" aria-labelledby="privacy-heading">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold-400/[0.09] blur-3xl" aria-hidden="true" />
          <div className="relative flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="privacy-heading" className="font-display text-xl font-semibold text-snow sm:text-[1.35rem]">
                Who can see your wishlist?
              </h2>
              <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-silver">
                The vault is deliberately simple: one list per circle, opened only for the two people it
                concerns.
              </p>
            </div>
          </div>

          <div className="relative mt-6 grid gap-3 md:grid-cols-3">
            {[
              {
                icon: Heart,
                title: 'You',
                text: 'Always. Add, edit and rearrange your wishes whenever you like — even after names are drawn.',
                badge: 'Full access',
                tone: 'gold' as const,
              },
              {
                icon: LockKeyhole,
                title: 'Your Secret Santa',
                text: 'Only after the draw, and only the one guest whose sealed name is yours. They see every wish and link.',
                badge: 'After the draw',
                tone: 'ice' as const,
              },
              {
                icon: EyeOff,
                title: 'Everyone else',
                text: 'Never. Your host and the other guests only see a small tick that says your wishlist is ready.',
                badge: 'No access',
                tone: 'neutral' as const,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="glass-soft p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={
                        item.tone === 'gold'
                          ? 'flex h-9 w-9 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10 text-gold-200'
                          : item.tone === 'ice'
                            ? 'flex h-9 w-9 items-center justify-center rounded-full border border-ice-400/30 bg-ice-400/10 text-ice-200'
                            : 'flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-silver'
                      }
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <Badge variant={item.tone === 'neutral' ? 'muted' : item.tone}>{item.badge}</Badge>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-snow">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-silver">{item.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
