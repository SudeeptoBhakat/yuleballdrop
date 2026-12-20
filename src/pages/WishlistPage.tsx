import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowUpRight,
  BookHeart,
  Clock3,
  ExternalLink,
  Gift,
  Image as ImageIcon,
  Link2,
  LockKeyhole,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CURRENCY_SYMBOLS } from '@/lib/constants';
import {
  formatBudgetRange,
  formatCurrency,
  normalizeUrl,
  pluralize,
} from '@/lib/format';
import { validateWishlistItem, type FieldErrors } from '@/lib/validation';
import { exchangesApi } from '@/services/api/exchangesApi';
import { wishlistApi } from '@/services/api/wishlistApi';
import { getApiError } from '@/services/http';
import type { ExchangeDetail, WishlistInput, WishlistItem } from '@/types';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ErrorState } from '@/components/ui/Feedback';
import { Input, Textarea } from '@/components/ui/FormFields';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { Skeleton } from '@/components/ui/Skeleton';
import { WishThumb } from '@/components/exchanges/WishThumb';

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function budgetFit(price: number | null, min: number, max: number): { label: string; variant: BadgeVariant } {
  if (price === null) return { label: 'No price', variant: 'muted' };
  if (price > max) return { label: 'Above range', variant: 'gold' };
  if (price < min) return { label: 'Below range', variant: 'ice' };
  return { label: 'Within budget', variant: 'success' };
}

function WishlistSkeleton() {
  return (
    <div className="section-shell py-10 sm:py-12" role="status" aria-label="Loading your wishlist">
      <Skeleton className="h-3.5 w-28 rounded-md" />
      <Skeleton className="mt-6 h-10 w-80 max-w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-[28rem] max-w-full rounded-md" />
      <Skeleton className="mt-8 h-24 w-full rounded-3xl" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="glass overflow-hidden p-4">
            <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            <Skeleton className="mt-4 h-4 w-3/4 rounded-md" />
            <Skeleton className="mt-2.5 h-3 w-full rounded-md" />
            <Skeleton className="mt-2 h-3 w-4/5 rounded-md" />
            <div className="mt-5 flex justify-between">
              <Skeleton className="h-9 w-24 rounded-full" />
              <Skeleton className="h-9 w-9 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Add / edit wish modal                                                     */
/* -------------------------------------------------------------------------- */

interface WishFormValues {
  name: string;
  price: string;
  url: string;
  imageUrl: string;
  description: string;
}

function WishFormModal({
  editing,
  exchange,
  onClose,
  onSaved,
}: {
  editing: WishlistItem | null;
  exchange: ExchangeDetail;
  onClose: () => void;
  onSaved: (item: WishlistItem, mode: 'create' | 'edit') => void;
}) {
  const [values, setValues] = useState<WishFormValues>(() => ({
    name: editing?.name ?? '',
    price: editing?.price !== null && editing?.price !== undefined ? String(editing.price) : '',
    url: editing?.url ?? '',
    imageUrl: editing?.imageUrl ?? '',
    description: editing?.description ?? '',
  }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setField = (field: keyof WishFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateWishlistItem(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const priceValue = values.price.trim() === '' ? null : Math.round(Number(values.price) * 100) / 100;
    const payload: WishlistInput = {
      name: values.name.trim(),
      description: values.description.trim(),
      url: values.url.trim() ? normalizeUrl(values.url) : null,
      imageUrl: values.imageUrl.trim() ? normalizeUrl(values.imageUrl) : null,
      price: priceValue,
    };

    setSaving(true);
    setFormError(null);
    try {
      const saved = editing
        ? await wishlistApi.update(exchange.id, editing.id, payload)
        : await wishlistApi.create(exchange.id, payload);
      onSaved(saved, editing ? 'edit' : 'create');
    } catch (error) {
      const apiError = getApiError(error, 'We couldn’t save that wish just now. Please try again.');
      setFormError(apiError.message);
      if (Object.keys(apiError.fieldErrors).length > 0) setErrors(apiError.fieldErrors);
      setSaving(false);
    }
  };

  const previewName = values.name.trim() || 'Your next wish';
  const previewImage = values.imageUrl.trim() ? normalizeUrl(values.imageUrl) : null;
  const previewPrice = values.price.trim() !== '' && !Number.isNaN(Number(values.price)) ? Number(values.price) : null;
  const symbol = CURRENCY_SYMBOLS[exchange.currency] ?? '$';

  return (
    <Modal
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      size="lg"
      preventClose={saving}
      title={editing ? 'Polish this wish' : 'Add a magical wish'}
      description={
        editing
          ? 'A little more detail helps your Secret Santa choose something you’ll truly love.'
          : 'Tuck something you’d love into your private vault. Only your Secret Santa will see it.'
      }
      icon={
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
          {editing ? <Pencil className="h-5 w-5" aria-hidden="true" /> : <Gift className="h-5 w-5" aria-hidden="true" />}
        </span>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="wish-form" loading={saving}>
            {editing ? 'Save changes' : 'Add to my vault'}
          </Button>
        </>
      }
    >
      <form id="wish-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <p
            className="flex items-start gap-2 rounded-xl border border-cranberry-400/35 bg-cranberry-500/[0.12] px-3.5 py-3 text-[13px] leading-relaxed text-[#F5B5C0]"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        <div className="glass-soft flex items-center gap-3.5 p-3">
          <WishThumb
            key={previewImage ?? 'none'}
            name={previewName}
            imageUrl={previewImage}
            className="h-14 w-14"
            rounded="rounded-xl"
            iconClassName="text-xl"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ice-300/80">Live preview</p>
            <p className="mt-1 truncate text-sm font-medium text-snow">{previewName}</p>
            <p className="mt-0.5 text-xs text-gold-200">
              {previewPrice !== null ? `${symbol}${previewPrice.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : 'Price not set'}
            </p>
          </div>
        </div>

        <Input
          label="What would make you smile?"
          name="wish-name"
          placeholder="Cashmere stargazing blanket"
          value={values.name}
          onChange={(event) => setField('name', event.target.value)}
          error={errors.name}
          maxLength={80}
          disabled={saving}
          autoFocus
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Price"
            optional
            name="wish-price"
            inputMode="decimal"
            placeholder={`e.g. 32 (${exchange.currency})`}
            value={values.price}
            onChange={(event) => setField('price', event.target.value.replace(/[^\d.]/g, ''))}
            error={errors.price}
            hint={`Your circle’s budget is ${formatBudgetRange(exchange.budgetMin, exchange.budgetMax, exchange.currency)}.`}
            disabled={saving}
          />
          <Input
            label="Link to the gift"
            optional
            name="wish-url"
            icon={Link2}
            inputMode="url"
            placeholder="https://example.com/gift"
            value={values.url}
            onChange={(event) => setField('url', event.target.value)}
            error={errors.url}
            disabled={saving}
          />
        </div>

        <Input
          label="Image link"
          optional
          name="wish-image"
          icon={ImageIcon}
          inputMode="url"
          placeholder="https://example.com/photo.jpg"
          value={values.imageUrl}
          onChange={(event) => setField('imageUrl', event.target.value)}
          error={errors.imageUrl}
          disabled={saving}
        />

        <Textarea
          label="A little note for your Secret Santa"
          optional
          name="wish-description"
          rows={3}
          maxLength={400}
          placeholder="Size, colour, the reason you’d love it — anything that helps."
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
          error={errors.description}
          hint={`${values.description.length}/400 characters`}
          disabled={saving}
        />
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Wish card                                                                 */
/* -------------------------------------------------------------------------- */

function WishCard({
  item,
  exchange,
  onEdit,
  onDelete,
}: {
  item: WishlistItem;
  exchange: ExchangeDetail;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const fit = budgetFit(item.price, exchange.budgetMin, exchange.budgetMax);

  return (
    <article className="glass glass-hover group flex flex-col overflow-hidden p-4">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
        <WishThumb
          name={item.name}
          imageUrl={item.imageUrl}
          className="h-full w-full"
          rounded="rounded-2xl"
          iconClassName="text-5xl"
        />
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" aria-hidden="true" />
        <div className="absolute left-3 top-3">
          <Badge variant={fit.variant} className="shadow-[0_6px_18px_-8px_rgba(2,8,23,0.9)] backdrop-blur-md">
            {fit.label}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[1.08rem] font-semibold leading-snug text-snow">{item.name}</h3>
          <span className="shrink-0 pt-0.5 text-sm font-semibold text-gold-200">
            {item.price !== null ? formatCurrency(item.price, exchange.currency) : '—'}
          </span>
        </div>

        {item.description ? (
          <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-silver">{item.description}</p>
        ) : (
          <p className="mt-2 text-[13px] italic leading-relaxed text-silver/55">No notes yet — a lovely little mystery.</p>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
          {item.url ? (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full text-[12.5px] font-medium text-ice-200 transition hover:text-ice-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              View gift
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-[11.5px] text-silver/55">No link attached</span>
          )}
          <div className="flex items-center gap-1.5">
            <Button variant="subtle" size="icon-sm" onClick={onEdit} aria-label={`Edit ${item.name}`} title="Edit wish">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onDelete}
              aria-label={`Remove ${item.name}`}
              title="Remove wish"
              className="text-silver/75 hover:bg-cranberry-500/15 hover:text-[#F3A7B4]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function WishlistPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [detail, setDetail] = useState<ExchangeDetail | null>(null);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [notes, setNotes] = useState('');
  const [notesSaving, setNotesSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; status: number | null } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WishlistItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WishlistItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useDocumentTitle(detail ? `${detail.name} · Wishlist` : 'Wishlist');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([exchangesApi.get(id), wishlistApi.getFull(id)])
      .then(([nextDetail, wishlistData]) => {
        if (cancelled) return;
        setDetail(nextDetail);
        setItems(wishlistData.items);
        setNotes(wishlistData.notes);
      })
      .catch((err) => {
        if (cancelled) return;
        const apiError = getApiError(err, 'We couldn’t open this wishlist just now. Please try again.');
        setError({ message: apiError.message, status: apiError.status });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const stats = useMemo(() => {
    if (!detail) return { priced: 0, within: 0 };
    const priced = items.filter((item) => item.price !== null);
    const within = priced.filter((item) => (item.price as number) >= detail.budgetMin && (item.price as number) <= detail.budgetMax);
    return { priced: priced.length, within: within.length };
  }, [items, detail]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (item: WishlistItem) => {
    setEditing(item);
    setFormOpen(true);
  };

  const handleSaved = (saved: WishlistItem, mode: 'create' | 'edit') => {
    setItems((current) => (mode === 'create' ? [saved, ...current] : current.map((item) => (item.id === saved.id ? saved : item))));
    setFormOpen(false);
    setEditing(null);
    toast({
      title: mode === 'create' ? 'A wish, tucked away' : 'Wish updated',
      description:
        mode === 'create'
          ? `“${saved.name}” is now in your private vault.`
          : `“${saved.name}” has been polished and saved.`,
      variant: 'success',
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget || !detail) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await wishlistApi.remove(detail.id, deleteTarget.id);
      setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
      toast({
        title: 'Wish removed',
        description: `“${deleteTarget.name}” is no longer in your vault.`,
        variant: 'info',
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(getApiError(err, 'We couldn’t remove that wish just now. Please try again.').message);
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!detail || notesSaving) return;
    if (items.length === 0) {
      toast({
        title: 'Add at least one wish first',
        description: 'Your wishlist needs at least one item before saving notes.',
        variant: 'info',
      });
      return;
    }
    setNotesSaving(true);
    try {
      const saved = await wishlistApi.saveAll(
        detail.id,
        items.map((item) => item.name),
        notes,
      );
      setItems(saved.items);
      setNotes(saved.notes);
      toast({
        title: 'Wishlist notes saved',
        description: 'Your Secret Santa will see these preferences alongside your wishes.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'We couldn’t save your notes',
        description: getApiError(err, 'Please try again in a moment.').message,
        variant: 'error',
      });
    } finally {
      setNotesSaving(false);
    }
  };

  if (loading) return <WishlistSkeleton />;

  if (error || !detail) {
    const forbidden = error?.status === 403 || error?.status === 404;
    return (
      <div className="section-shell py-16 sm:py-24">
        <ErrorState
          title={forbidden ? 'This vault isn’t yours to open.' : 'The vault door stuck for a moment.'}
          message={error?.message ?? 'We couldn’t open this wishlist just now.'}
          onRetry={forbidden ? undefined : () => setReloadKey((key) => key + 1)}
          action={
            <ButtonLink to={forbidden ? `/exchanges/${id}` : '/dashboard'} variant="secondary">
              {forbidden ? 'Back to the exchange' : 'Back to my circle'}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const me = detail.participants.find((participant) => participant.isYou);
  const canEdit = me?.status === 'joined';
  const deadlineMs = new Date(detail.wishlistDeadline).getTime();
  const deadlinePassed = deadlineMs <= Date.now();
  const daysLeft = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 86_400_000));
  const deadlineText = deadlinePassed
    ? 'Wishlists have closed'
    : daysLeft <= 1
      ? 'Wishlists close within a day'
      : `Wishlists close in ${daysLeft} days`;

  return (
    <PageTransition>
      <div className="section-shell py-9 sm:py-12">
        <PageHeader
          backTo={`/exchanges/${detail.id}`}
          backLabel={detail.name}
          eyebrow="Your private gift vault"
          title={
            <>
              Wishes, kept <span className="gold-text">close.</span>
            </>
          }
          description={
            <>
              Your list for <span className="font-medium text-snow">{detail.name}</span>. Add anything you’d
              genuinely love — the more generous the hints, the happier your Secret Santa.
            </>
          }
          actions={
            canEdit ? (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Add a wish
              </Button>
            ) : undefined
          }
        />

        <div className="glass relative flex flex-col gap-4 overflow-hidden p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="pointer-events-none absolute -left-10 -top-16 h-44 w-44 rounded-full bg-gold-400/[0.08] blur-3xl" aria-hidden="true" />
          <div className="relative flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ice-300/30 bg-ice-400/[0.08] text-ice-200">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-semibold text-snow">Private by design</p>
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-silver">
                Only you and the one Secret Santa assigned to you can read this vault. The host and other
                guests can’t browse it — they only see that your wishlist is ready.
              </p>
            </div>
          </div>
          <div className="relative flex shrink-0 flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/25 bg-gold-400/[0.07] px-3.5 py-2 text-xs font-medium text-gold-100">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              {deadlineText}
            </span>
          </div>
        </div>

        {canEdit ? null : (
          <div className="mt-4 rounded-2xl border border-gold-300/25 bg-gold-400/[0.06] px-4 py-3.5 text-[13px] leading-relaxed text-gold-100/90">
            You’re invited to this circle but haven’t joined yet. Join from the exchange page to add wishes of
            your own.
          </div>
        )}

        {items.length === 0 ? (
          <div className="glass mt-6 flex flex-col items-center px-6 py-14 text-center sm:px-10">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200 shadow-gold-sm">
              <BookHeart className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-display text-2xl font-semibold text-snow">Your vault is waiting for its first wish.</h2>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-silver">
              Think of three things you’d be delighted to unwrap: something to read, something to cosy up with,
              something a little indulgent. A price and a link help more than you’d think.
            </p>
            {canEdit ? (
              <Button className="mt-6" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Add your first wish
              </Button>
            ) : null}
            <div className="mt-8 grid w-full max-w-2xl gap-3 text-left sm:grid-cols-3">
              {[
                { title: 'Be a little specific', text: 'Colours, sizes and editions save your giver from guessing.' },
                { title: 'Mix the prices', text: 'A few within budget gives your giver room to choose.' },
                { title: 'Add links', text: 'One click and they know exactly what to wrap.' },
              ].map((tip) => (
                <div key={tip.title} className="glass-soft p-4">
                  <Sparkles className="h-4 w-4 text-gold-300" aria-hidden="true" />
                  <p className="mt-2 text-[13px] font-semibold text-snow">{tip.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-silver">{tip.text}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-snow sm:text-[1.35rem]">
                  {pluralize(items.length, 'wish', 'wishes')} in your vault
                </h2>
                <p className="mt-1 text-[13px] text-silver">
                  {stats.priced === 0
                    ? `Your circle’s budget is ${formatBudgetRange(detail.budgetMin, detail.budgetMax, detail.currency)}.`
                    : `${stats.within} of ${stats.priced} priced ${stats.priced === 1 ? 'wish sits' : 'wishes sit'} inside your circle’s ${formatBudgetRange(detail.budgetMin, detail.budgetMax, detail.currency)} budget.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-silver/75">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
                  Within budget
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-ice-300" aria-hidden="true" />
                  Below range
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-gold-300" aria-hidden="true" />
                  Above range
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <WishCard
                  key={item.id}
                  item={item}
                  exchange={detail}
                  onEdit={() => openEdit(item)}
                  onDelete={() => {
                    setDeleteError(null);
                    setDeleteTarget(item);
                  }}
                />
              ))}
            </div>

            <div className="glass mt-8 flex flex-col items-start gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-base font-semibold text-snow">A wishlist that delights</p>
                  <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-silver">
                    Aim for at least three wishes across a range of prices, and mention sizes or colours when
                    they matter. It gives your Secret Santa freedom to be thoughtful — and a little creative.
                  </p>
                </div>
              </div>
              {canEdit ? (
                <Button variant="secondary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                  Add another
                </Button>
              ) : null}
            </div>
          </>
        )}

        {canEdit && items.length > 0 ? (
          <div className="glass mt-6 p-5 sm:p-6">
            <Textarea
              label="Notes for your Secret Santa"
              optional
              name="wishlist-notes"
              rows={3}
              maxLength={400}
              placeholder="Sizes, favourite colours, hobbies or anything else helpful."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={notesSaving}
            />
            <div className="mt-3 flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                loading={notesSaving}
                disabled={notesSaving}
                onClick={handleSaveNotes}
              >
                Save notes
              </Button>
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex items-center justify-center gap-2 text-[11.5px] text-silver/60">
          <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
          Wishlist data is scoped to your account and fetched separately from the rest of the circle.
        </div>
      </div>

      {formOpen ? (
        <WishFormModal
          editing={editing}
          exchange={detail}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      ) : null}

      <ConfirmModal
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleDelete}
        title={deleteTarget ? `Remove “${deleteTarget.name}”?` : 'Remove this wish?'}
        description="It will disappear from your private vault, and your Secret Santa will no longer see it."
        confirmLabel="Remove wish"
        variant="danger"
        loading={deleting}
        error={deleteError}
      />
    </PageTransition>
  );
}
