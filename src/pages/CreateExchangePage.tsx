import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock3,
  Gift,
  Info,
  LockKeyhole,
  Mail,
  PartyPopper,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useIsMounted } from '@/hooks/useIsMounted';
import { CURRENCIES, CURRENCY_SYMBOLS, MAX_INVITEES } from '@/lib/constants';
import {
  formatBudgetRange,
  formatDateTime,
  fromDateTimeLocalValue,
  nameFromEmail,
  toDateTimeLocalValue,
} from '@/lib/format';
import {
  isValidEmail,
  normalizeEmail,
  validateExchangeBasics,
  validateExchangeBudgetDates,
  validateInvitees,
  validateRestrictedPairs,
  type FieldErrors,
} from '@/lib/validation';
import { createEvent } from '@/services/api';
import { getApiError } from '@/services/http';
import type { CurrencyCode, InviteeInput, RestrictedPairInput } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/FormFields';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { cn } from '@/lib/cn';

/* -------------------------------------------------------------------------- */
/*  Steps                                                                     */
/* -------------------------------------------------------------------------- */

const STEPS = [
  { id: 'basics', short: 'The evening', label: 'Name the evening', icon: Sparkles },
  { id: 'details', short: 'Budget & dates', label: 'Budget & dates', icon: Wallet },
  { id: 'guests', short: 'Guests', label: 'The guest list', icon: Users },
  { id: 'rules', short: 'Rules', label: 'Restricted pairs', icon: ShieldCheck },
  { id: 'review', short: 'Review', label: 'Review & open', icon: PartyPopper },
] as const;

const DAY = 86_400_000;

function defaultSchedule() {
  const now = new Date();
  let exchange = new Date(now.getFullYear(), 11, 25, 18, 30, 0, 0);
  if (exchange.getTime() < now.getTime() + 3 * DAY) {
    exchange = new Date(now.getTime() + 21 * DAY);
    exchange.setHours(18, 30, 0, 0);
  }
  const deadline = new Date(exchange.getTime() - 4 * DAY);
  deadline.setHours(23, 59, 0, 0);
  return {
    exchangeDate: toDateTimeLocalValue(exchange),
    wishlistDeadline: toDateTimeLocalValue(deadline),
  };
}

interface FormState {
  name: string;
  description: string;
  budgetMin: string;
  budgetMax: string;
  currency: CurrencyCode;
  exchangeDate: string;
  wishlistDeadline: string;
  invitees: InviteeInput[];
  restrictedPairs: RestrictedPairInput[];
}

const NAME_IDEAS = ['The Great Hall Secret Santa', 'Cocoa & Candles Club', 'Midwinter Mystery', 'Mistletoe & Mugs'];

const BUDGET_PRESETS = [
  { label: 'Cosy', min: '15', max: '25', note: 'A little treat' },
  { label: 'Classic', min: '25', max: '40', note: 'Most popular' },
  { label: 'Generous', min: '40', max: '70', note: 'Something special' },
  { label: 'Grand', min: '70', max: '120', note: 'A proper splurge' },
];

function stepForField(field: string): number {
  if (field === 'name' || field === 'description') return 0;
  if (['budgetMin', 'budgetMax', 'currency', 'exchangeDate', 'wishlistDeadline'].includes(field)) return 1;
  if (field === 'invitees') return 2;
  if (field === 'restrictedPairs') return 3;
  return 4;
}

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

function FormAlert({ message }: { message: string }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-xl border border-cranberry-400/35 bg-cranberry-500/[0.12] px-3.5 py-3 text-[13px] leading-relaxed text-[#F5B5C0]"
      role="alert"
    >
      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-cranberry-400" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function InfoNote({ children, tone = 'ice' }: { children: ReactNode; tone?: 'ice' | 'gold' }) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-[13px] leading-relaxed',
        tone === 'gold'
          ? 'border-gold-300/25 bg-gold-400/[0.06] text-gold-100/85'
          : 'border-ice-200/15 bg-ice-400/[0.05] text-silver',
      )}
    >
      <Info className={cn('mt-0.5 h-4 w-4 shrink-0', tone === 'gold' ? 'text-gold-300' : 'text-ice-300')} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

function StepIntro({ title, blurb }: { title: string; blurb: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl font-semibold leading-snug text-snow sm:text-[1.7rem]">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-silver">{blurb}</p>
    </div>
  );
}

function ReviewRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-white/[0.06] py-3 last:border-0 last:pb-0 first:pt-0">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.2em] text-silver/55">{label}</dt>
      <dd className="mt-1.5 text-[13.5px] leading-relaxed text-snow">{children}</dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function CreateExchangePage() {
  useDocumentTitle('Create an exchange');
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const mounted = useIsMounted();
  const reduceMotion = useReducedMotion();
  const topRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<FormState>(() => {
    const schedule = defaultSchedule();
    return {
      name: '',
      description: '',
      budgetMin: '25',
      budgetMax: '40',
      currency: 'USD',
      exchangeDate: schedule.exchangeDate,
      wishlistDeadline: schedule.wishlistDeadline,
      invitees: [],
      restrictedPairs: [],
    };
  });

  const symbol = CURRENCY_SYMBOLS[form.currency] ?? '$';

  const people = useMemo(() => {
    const list: Array<{ email: string; name: string }> = [];
    if (user) list.push({ email: normalizeEmail(user.email), name: `${user.name} (you)` });
    for (const invitee of form.invitees) {
      const email = normalizeEmail(invitee.email);
      if (isValidEmail(email) && !list.some((person) => person.email === email)) {
        list.push({ email, name: invitee.name?.trim() || nameFromEmail(email) });
      }
    }
    return list;
  }, [user, form.invitees]);

  const inviteeCount = useMemo(
    () => form.invitees.filter((invitee) => isValidEmail(normalizeEmail(invitee.email))).length,
    [form.invitees],
  );

  const clearError = (field: string) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const patchForm = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  /* ---- validation ------------------------------------------------------- */

  const validateStep = (index: number): FieldErrors => {
    if (index === 0) {
      return validateExchangeBasics({ name: form.name, description: form.description });
    }
    if (index === 1) {
      return validateExchangeBudgetDates({
        budgetMin: form.budgetMin,
        budgetMax: form.budgetMax,
        currency: form.currency,
        exchangeDate: fromDateTimeLocalValue(form.exchangeDate),
        wishlistDeadline: fromDateTimeLocalValue(form.wishlistDeadline),
      });
    }
    if (index === 2) {
      if (form.invitees.some((invitee) => !invitee.email.trim())) {
        return { invitees: 'Enter an email for each guest, or remove the empty row.' };
      }
      return validateInvitees(
        form.invitees.map((invitee) => ({
          email: normalizeEmail(invitee.email),
          name: invitee.name?.trim() || undefined,
        })),
        user?.email,
      );
    }
    if (index === 3) {
      return validateRestrictedPairs(form.restrictedPairs, people.map((person) => person.email));
    }
    return {};
  };

  const goNext = () => {
    const nextErrors = validateStep(step);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError(null);
      return;
    }
    if (step >= STEPS.length - 1) return;
    const next = step + 1;
    setErrors({});
    setFormError(null);
    setStep(next);
    setMaxStep((current) => Math.max(current, next));
    topRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const goTo = (target: number) => {
    if (submitting) return;
    if (target === step) return;
    if (target > maxStep) return;
    setErrors({});
    setFormError(null);
    setStep(target);
  };

  /* ---- invitee handlers -------------------------------------------------- */

  const addInvitee = () => {
    if (form.invitees.length >= MAX_INVITEES) return;
    patchForm('invitees', [...form.invitees, { email: '', name: '' }]);
    clearError('invitees');
  };

  const updateInvitee = (index: number, field: 'email' | 'name', value: string) => {
    setForm((current) => {
      const target = current.invitees[index];
      const invitees = current.invitees.map((invitee, i) => (i === index ? { ...invitee, [field]: value } : invitee));
      let restrictedPairs = current.restrictedPairs;
      if (field === 'email' && target) {
        const oldEmail = normalizeEmail(target.email);
        const newEmail = normalizeEmail(value);
        if (oldEmail) {
          restrictedPairs = restrictedPairs.map((pair) => ({
            giverEmail: normalizeEmail(pair.giverEmail) === oldEmail ? newEmail : pair.giverEmail,
            receiverEmail: normalizeEmail(pair.receiverEmail) === oldEmail ? newEmail : pair.receiverEmail,
          }));
        }
      }
      return { ...current, invitees, restrictedPairs };
    });
    clearError('invitees');
  };

  const removeInvitee = (index: number) => {
    setForm((current) => {
      const target = current.invitees[index];
      const removedEmail = target ? normalizeEmail(target.email) : '';
      const invitees = current.invitees.filter((_, i) => i !== index);
      const restrictedPairs = removedEmail
        ? current.restrictedPairs.filter(
            (pair) =>
              normalizeEmail(pair.giverEmail) !== removedEmail && normalizeEmail(pair.receiverEmail) !== removedEmail,
          )
        : current.restrictedPairs;
      return { ...current, invitees, restrictedPairs };
    });
    clearError('invitees');
  };

  /* ---- restriction handlers ---------------------------------------------- */

  const addPair = () => {
    const giver =
      people.find((person) => !form.restrictedPairs.some((pair) => normalizeEmail(pair.giverEmail) === person.email))
        ?.email ??
      people[0]?.email ??
      '';
    const receiver = people.find((person) => person.email !== giver)?.email ?? '';
    patchForm('restrictedPairs', [...form.restrictedPairs, { giverEmail: giver, receiverEmail: receiver }]);
    clearError('restrictedPairs');
  };

  const updatePair = (index: number, field: 'giverEmail' | 'receiverEmail', value: string) => {
    patchForm(
      'restrictedPairs',
      form.restrictedPairs.map((pair, i) => (i === index ? { ...pair, [field]: value } : pair)),
    );
    clearError('restrictedPairs');
  };

  const removePair = (index: number) => {
    patchForm(
      'restrictedPairs',
      form.restrictedPairs.filter((_, i) => i !== index),
    );
    clearError('restrictedPairs');
  };

  /* ---- submit ------------------------------------------------------------ */

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (step < STEPS.length - 1) {
      goNext();
      return;
    }

    const allErrors: FieldErrors = {
      ...validateStep(0),
      ...validateStep(1),
      ...validateStep(2),
      ...validateStep(3),
    };
    const firstErrorField = Object.keys(allErrors)[0];
    if (firstErrorField) {
      setErrors(allErrors);
      const targetStep = stepForField(firstErrorField);
      setStep(targetStep);
      setMaxStep((current) => Math.max(current, targetStep));
      setFormError(allErrors[firstErrorField]);
      topRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      return;
    }

    const exchangeDateOnly = form.exchangeDate.slice(0, 10);

    setSubmitting(true);
    setFormError(null);
    try {
      const response = await createEvent({
        eventName: form.name.trim(),
        budgetMin: Number(form.budgetMin),
        budgetMax: Number(form.budgetMax),
        exchangeDate: exchangeDateOnly,
      });
      if (!mounted.current) return;

      toast({
        title: response.message || 'Your exchange is open!',
        description: `“${response.event.eventName}” is ready.`,
        variant: 'success',
      });
      navigate(`/exchanges/${response.event.eventId}?created=1`, {
        replace: true,
        state: { createdEvent: response.event },
      });
    } catch (error) {
      if (!mounted.current) return;
      const apiError = getApiError(error, 'We couldn’t open your exchange just now. Please try again.');
      setFormError(apiError.message);
      if (Object.keys(apiError.fieldErrors).length > 0) {
        setErrors(apiError.fieldErrors);
        const firstKey = Object.keys(apiError.fieldErrors)[0];
        const targetStep = stepForField(firstKey);
        if (targetStep !== step) {
          setStep(targetStep);
          setMaxStep((current) => Math.max(current, targetStep));
        }
      }
      setSubmitting(false);
    }
  };

  /* ---- derived display ---------------------------------------------------- */

  const exchangeIso = fromDateTimeLocalValue(form.exchangeDate);
  const deadlineIso = fromDateTimeLocalValue(form.wishlistDeadline);
  const scheduleSummary =
    exchangeIso && deadlineIso && !Number.isNaN(new Date(exchangeIso).getTime()) && !Number.isNaN(new Date(deadlineIso).getTime())
      ? {
          exchange: formatDateTime(exchangeIso),
          deadline: formatDateTime(deadlineIso),
          budget: formatBudgetRange(Number(form.budgetMin) || 0, Number(form.budgetMax) || 0, form.currency),
        }
      : null;

  const stepAnim = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, x: 16 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -12 },
        transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <PageTransition>
      <div ref={topRef} className="section-shell max-w-5xl scroll-mt-24 py-9 sm:py-12">
        <PageHeader
          backTo="/dashboard"
          backLabel="My circle"
          eyebrow="Host an exchange"
          title={
            <>
              Gather your circle, <span className="gold-text">we’ll sort the rest.</span>
            </>
          }
          description="Five short steps: name the evening, set a friendly budget, invite your people and add any house rules. You can share the invitation code once it’s open."
        />

        {/* Stepper */}
        <ol className="glass grid grid-cols-5 gap-1 p-1.5 sm:gap-1.5 sm:p-2" aria-label="Progress">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            const isCurrent = index === step;
            const isDone = index < step;
            const reachable = index <= maxStep && index !== step && !submitting;
            return (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  disabled={!reachable}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`Step ${index + 1}: ${item.label}${isDone ? ' (completed)' : ''}`}
                  className={cn(
                    'flex h-full w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center transition duration-300 sm:flex-row sm:gap-3 sm:px-3 sm:py-3 sm:text-left',
                    isCurrent
                      ? 'bg-gold-400/[0.11] text-gold-100 shadow-[inset_0_0_0_1px_rgba(230,193,110,0.38)]'
                      : reachable
                        ? 'text-snow/85 hover:bg-white/[0.055]'
                        : 'cursor-default text-silver/45',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition sm:h-9 sm:w-9',
                      isCurrent
                        ? 'border-gold-300/60 bg-gold-400/15 text-gold-100'
                        : isDone
                          ? 'border-ice-300/45 bg-ice-400/10 text-ice-200'
                          : 'border-white/10 bg-white/[0.03] text-silver/55',
                    )}
                  >
                    {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[9px] font-medium uppercase tracking-[0.14em] text-silver/45 sm:hidden">
                      {index + 1}/5
                    </span>
                    <span className="block text-[10.5px] font-medium leading-tight sm:hidden">{item.short}</span>
                    <span className="hidden text-[12.5px] font-medium leading-snug sm:block">{item.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <form onSubmit={handleSubmit} noValidate className="glass-strong relative mt-6 overflow-hidden">
          <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/60 to-transparent" aria-hidden="true" />

          <div className="p-6 sm:p-8 lg:p-10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step} {...stepAnim}>
                {/* ----------------------------- Step 0: Basics ----------------------------- */}
                {step === 0 ? (
                  <div>
                    <StepIntro
                      title="What shall we call this evening?"
                      blurb="A lovely name sets the mood on every invitation and dashboard. A sentence or two about the plan helps guests know what to expect."
                    />
                    <div className="space-y-5">
                      <div>
                        <Input
                          label="Exchange name"
                          name="exchangeName"
                          placeholder="The Great Hall Secret Santa"
                          value={form.name}
                          onChange={(event) => {
                            patchForm('name', event.target.value);
                            clearError('name');
                          }}
                          error={errors.name}
                          hint={`${form.name.trim().length}/70 characters`}
                          maxLength={70}
                          disabled={submitting}
                          autoFocus
                        />
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-silver/55">Need a spark?</span>
                          {NAME_IDEAS.map((idea) => (
                            <button
                              key={idea}
                              type="button"
                              onClick={() => {
                                patchForm('name', idea);
                                clearError('name');
                              }}
                              className="rounded-full border border-ice-200/15 bg-white/[0.035] px-3 py-1.5 text-[11.5px] text-silver transition hover:border-gold-300/40 hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                            >
                              {idea}
                            </button>
                          ))}
                        </div>
                      </div>

                      <Textarea
                        label="A note for your guests"
                        optional
                        name="exchangeDescription"
                        rows={4}
                        maxLength={480}
                        placeholder="Our annual supper in the Great Hall — candles overhead, cocoa in hand, and one small, thoughtful gift for every seat at the table."
                        value={form.description}
                        onChange={(event) => {
                          patchForm('description', event.target.value);
                          clearError('description');
                        }}
                        error={errors.description}
                        hint={`${form.description.length}/480 characters · Shown on the invitation and exchange page.`}
                        disabled={submitting}
                      />

                      <InfoNote>
                        <span className="font-medium text-ice-100">You’ll be hosting.</span> As the organizer
                        you can invite guests, nudge late wishlists, seal the draw and handle dropouts — but
                        you’ll never see anyone’s Secret Santa name, including your own until you open your
                        own seal.
                      </InfoNote>
                    </div>
                  </div>
                ) : null}

                {/* ----------------------------- Step 1: Budget & dates ----------------------------- */}
                {step === 1 ? (
                  <div>
                    <StepIntro
                      title="Comfortable budget, perfect timing."
                      blurb="A clear range keeps every gift thoughtful without the awkwardness. Wishlists close a little before the celebration so Secret Santas have time to shop."
                    />

                    <div className="space-y-6">
                      <div className="grid gap-5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                        <Select
                          label="Currency"
                          name="currency"
                          value={form.currency}
                          onChange={(event) => {
                            patchForm('currency', event.target.value as CurrencyCode);
                            clearError('currency');
                          }}
                          error={errors.currency}
                          disabled={submitting}
                        >
                          {CURRENCIES.map((currency) => (
                            <option key={currency.code} value={currency.code}>
                              {currency.label}
                            </option>
                          ))}
                        </Select>

                        <div>
                          <div className="grid grid-cols-2 gap-3">
                            <Input
                              label="Minimum"
                              name="budgetMin"
                              inputMode="decimal"
                              placeholder="25"
                              value={form.budgetMin}
                              onChange={(event) => {
                                patchForm('budgetMin', event.target.value.replace(/[^\d.]/g, ''));
                                clearError('budgetMin');
                                clearError('budgetMax');
                              }}
                              error={errors.budgetMin}
                              disabled={submitting}
                            />
                            <Input
                              label="Maximum"
                              name="budgetMax"
                              inputMode="decimal"
                              placeholder="40"
                              value={form.budgetMax}
                              onChange={(event) => {
                                patchForm('budgetMax', event.target.value.replace(/[^\d.]/g, ''));
                                clearError('budgetMax');
                              }}
                              error={errors.budgetMax}
                              disabled={submitting}
                            />
                          </div>
                          <p className="mt-2 text-[11.5px] text-silver/60">
                            Per gift, in {form.currency}. Wishlist prices show whether they fit.
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-silver/55">
                          Quick picks
                        </p>
                        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                          {BUDGET_PRESETS.map((preset) => {
                            const active = form.budgetMin === preset.min && form.budgetMax === preset.max;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  patchForm('budgetMin', preset.min);
                                  patchForm('budgetMax', preset.max);
                                  clearError('budgetMin');
                                  clearError('budgetMax');
                                }}
                                aria-pressed={active}
                                className={cn(
                                  'rounded-2xl border px-4 py-3 text-left transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70',
                                  active
                                    ? 'border-gold-300/55 bg-gold-400/[0.11] shadow-[0_10px_26px_-16px_rgba(230,193,110,0.7)]'
                                    : 'border-white/10 bg-white/[0.03] hover:border-ice-200/30 hover:bg-white/[0.055]',
                                )}
                              >
                                <span className="flex items-center justify-between gap-2">
                                  <span className={cn('text-[12.5px] font-semibold', active ? 'text-gold-100' : 'text-snow')}>
                                    {preset.label}
                                  </span>
                                  <span className="font-mono text-[11px] text-silver/70">
                                    {symbol}
                                    {preset.min}–{symbol}
                                    {preset.max}
                                  </span>
                                </span>
                                <span className="mt-1 block text-[11px] text-silver/65">{preset.note}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <Input
                          label="When is the celebration?"
                          type="datetime-local"
                          name="exchangeDate"
                          value={form.exchangeDate}
                          onChange={(event) => {
                            patchForm('exchangeDate', event.target.value);
                            clearError('exchangeDate');
                            clearError('wishlistDeadline');
                          }}
                          error={errors.exchangeDate}
                          disabled={submitting}
                        />
                        <Input
                          label="When do wishlists close?"
                          type="datetime-local"
                          name="wishlistDeadline"
                          value={form.wishlistDeadline}
                          onChange={(event) => {
                            patchForm('wishlistDeadline', event.target.value);
                            clearError('wishlistDeadline');
                          }}
                          error={errors.wishlistDeadline}
                          hint="A few days before the exchange gives everyone time to shop."
                          disabled={submitting}
                        />
                      </div>

                      {scheduleSummary ? (
                        <div className="glass-soft flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                          <span className="inline-flex items-center gap-2 text-[13px] text-snow">
                            <CalendarHeart className="h-4 w-4 text-gold-300" aria-hidden="true" />
                            {scheduleSummary.exchange}
                          </span>
                          <span className="inline-flex items-center gap-2 text-[13px] text-silver">
                            <Clock3 className="h-4 w-4 text-ice-300" aria-hidden="true" />
                            Wishlists close {scheduleSummary.deadline}
                          </span>
                          <span className="inline-flex items-center gap-2 text-[13px] text-silver">
                            <Wallet className="h-4 w-4 text-gold-300" aria-hidden="true" />
                            {scheduleSummary.budget} per gift
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {/* ----------------------------- Step 2: Invitees ----------------------------- */}
                {step === 2 ? (
                  <div>
                    <StepIntro
                      title="Who’s coming to the table?"
                      blurb="Add friends by email now and their invitation will be waiting the moment they sign in. You can also skip this and share your invitation code later."
                    />

                    <div className="space-y-4">
                      {form.invitees.length === 0 ? (
                        <div className="flex flex-col items-center rounded-2xl border border-dashed border-ice-200/25 bg-midnight-950/25 px-5 py-9 text-center">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                            <Users className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <p className="mt-3 font-serif text-xl italic text-snow">Just you so far.</p>
                          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-silver">
                            Add a few guests below, or open the exchange and share its code with friends later.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {form.invitees.map((invitee, index) => (
                            <div
                              key={index}
                              className="glass-soft grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)_auto] sm:items-start"
                            >
                              <Input
                                aria-label={`Guest ${index + 1} email`}
                                type="email"
                                name={`invitee-email-${index}`}
                                icon={Mail}
                                inputMode="email"
                                autoComplete="off"
                                placeholder="friend@example.com"
                                value={invitee.email}
                                onChange={(event) => updateInvitee(index, 'email', event.target.value)}
                                disabled={submitting}
                              />
                              <Input
                                aria-label={`Guest ${index + 1} name`}
                                name={`invitee-name-${index}`}
                                icon={UserRound}
                                placeholder="Name (optional)"
                                value={invitee.name ?? ''}
                                onChange={(event) => updateInvitee(index, 'name', event.target.value)}
                                disabled={submitting}
                                maxLength={60}
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeInvitee(index)}
                                disabled={submitting}
                                aria-label={`Remove guest ${index + 1}`}
                                title="Remove guest"
                                className="justify-self-end text-silver/70 hover:bg-cranberry-500/15 hover:text-[#F3A7B4] sm:justify-self-auto"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}

                      {errors.invitees ? <FormAlert message={errors.invitees} /> : null}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          leftIcon={<Plus className="h-4 w-4" />}
                          onClick={addInvitee}
                          disabled={submitting || form.invitees.length >= MAX_INVITEES}
                        >
                          Add a guest
                        </Button>
                        <span className="text-[11.5px] text-silver/60">
                          {inviteeCount === 0
                            ? 'Up to 24 guests by email · more can join with your code'
                            : `${inviteeCount} ${inviteeCount === 1 ? 'guest' : 'guests'} on the list · ${Math.max(0, MAX_INVITEES - form.invitees.length)} more by email`}
                        </span>
                      </div>

                      <InfoNote>
                        <span className="font-medium text-ice-100">Invited isn’t the same as joined.</span> Invited
                        guests stay pending until they accept. Only people who have joined are included when you
                        seal the draw — you’ll need at least three joined guests.
                      </InfoNote>
                    </div>
                  </div>
                ) : null}

                {/* ----------------------------- Step 3: Restrictions ----------------------------- */}
                {step === 3 ? (
                  <div>
                    <StepIntro
                      title="Any pairs who shouldn’t draw each other?"
                      blurb="Partners, siblings, or two friends who always swap anyway — add them here and the draw will quietly keep them apart. This step is optional."
                    />

                    <div className="space-y-4">
                      {people.length < 2 ? (
                        <div className="flex flex-col items-center rounded-2xl border border-dashed border-ice-200/25 bg-midnight-950/25 px-5 py-9 text-center">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <p className="mt-3 font-display text-lg font-semibold text-snow">Only you so far</p>
                          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-silver">
                            Restrictions apply to people in this circle. Go back and add at least one guest by
                            email, or continue — you can leave this step empty.
                          </p>
                        </div>
                      ) : form.restrictedPairs.length === 0 ? (
                        <div className="flex flex-col items-center rounded-2xl border border-dashed border-ice-200/25 bg-midnight-950/25 px-5 py-9 text-center">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                            <HeartHandshakeIcon />
                          </span>
                          <p className="mt-3 font-serif text-xl italic text-snow">No restrictions — anyone can draw anyone.</p>
                          <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-silver">
                            That’s perfectly fine. If a pair shouldn’t be matched, add a rule below and the draw
                            will respect it automatically.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {form.restrictedPairs.map((pair, index) => (
                            <div
                              key={index}
                              className="glass-soft grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:items-center"
                            >
                              <Select
                                aria-label={`Person ${index + 1} who should not draw`}
                                value={pair.giverEmail}
                                onChange={(event) => updatePair(index, 'giverEmail', event.target.value)}
                                disabled={submitting}
                              >
                                {people.map((person) => (
                                  <option key={person.email} value={person.email}>
                                    {person.name}
                                  </option>
                                ))}
                              </Select>
                              <span className="hidden items-center justify-center px-1 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300/80 sm:flex">
                                must not draw
                              </span>
                              <span className="text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300/80 sm:hidden">
                                must not draw
                              </span>
                              <Select
                                aria-label={`Person ${index + 1} who must not be drawn by them`}
                                value={pair.receiverEmail}
                                onChange={(event) => updatePair(index, 'receiverEmail', event.target.value)}
                                disabled={submitting}
                              >
                                {people.map((person) => (
                                  <option key={person.email} value={person.email}>
                                    {person.name}
                                  </option>
                                ))}
                              </Select>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removePair(index)}
                                disabled={submitting}
                                aria-label={`Remove restriction ${index + 1}`}
                                title="Remove restriction"
                                className="justify-self-end text-silver/70 hover:bg-cranberry-500/15 hover:text-[#F3A7B4] sm:justify-self-auto"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}

                      {errors.restrictedPairs ? <FormAlert message={errors.restrictedPairs} /> : null}

                      {people.length >= 2 && form.restrictedPairs.length < people.length * (people.length - 1) ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          leftIcon={<Plus className="h-4 w-4" />}
                          onClick={addPair}
                          disabled={submitting || people.length < 2}
                        >
                          Add a restriction
                        </Button>
                      ) : null}

                      <InfoNote tone="gold">
                        <span className="font-medium text-gold-100">A fair draw, always.</span> The draw never
                        matches anyone with themselves and respects every pair here. If the rules leave no fair
                        way to match everyone, YuleBallDrop will tell you rather than bend them — and you can
                        adjust the guest list before trying again.
                      </InfoNote>
                    </div>
                  </div>
                ) : null}

                {/* ----------------------------- Step 4: Review ----------------------------- */}
                {step === 4 ? (
                  <div>
                    <StepIntro
                      title="One last look before the candles are lit."
                      blurb="Everything below can still be changed now. Once you open the exchange, invitations go out and your guests can start adding wishes."
                    />

                    <div className="grid gap-4 lg:grid-cols-2">
                      <section className="glass-soft p-5">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-snow">
                            <Sparkles className="h-4 w-4 text-gold-300" aria-hidden="true" />
                            The evening
                          </h3>
                          <button
                            type="button"
                            onClick={() => goTo(0)}
                            className="inline-flex items-center gap-1 rounded-full text-xs font-medium text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </div>
                        <dl>
                          <ReviewRow label="Name">{form.name.trim() || '—'}</ReviewRow>
                          <ReviewRow label="Host">
                            {user?.name ?? 'You'} <span className="text-silver/65">· {user?.email}</span>
                          </ReviewRow>
                          <ReviewRow label="Note for guests">
                            {form.description.trim() ? (
                              <span className="text-silver">{form.description.trim()}</span>
                            ) : (
                              <span className="italic text-silver/55">No note — a little mystery is fine.</span>
                            )}
                          </ReviewRow>
                        </dl>
                      </section>

                      <section className="glass-soft p-5">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-snow">
                            <Wallet className="h-4 w-4 text-ice-300" aria-hidden="true" />
                            Budget &amp; dates
                          </h3>
                          <button
                            type="button"
                            onClick={() => goTo(1)}
                            className="inline-flex items-center gap-1 rounded-full text-xs font-medium text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </div>
                        <dl>
                          <ReviewRow label="Gift budget">
                            <span className="inline-flex items-center gap-2">
                              <Badge variant="gold">
                                {formatBudgetRange(Number(form.budgetMin) || 0, Number(form.budgetMax) || 0, form.currency)}
                              </Badge>
                              <span className="text-silver/65">per gift, in {form.currency}</span>
                            </span>
                          </ReviewRow>
                          <ReviewRow label="Celebration">
                            {exchangeIso ? formatDateTime(exchangeIso) : '—'}
                          </ReviewRow>
                          <ReviewRow label="Wishlists close">
                            {deadlineIso ? formatDateTime(deadlineIso) : '—'}
                          </ReviewRow>
                        </dl>
                      </section>

                      <section className="glass-soft p-5">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-snow">
                            <Users className="h-4 w-4 text-ice-300" aria-hidden="true" />
                            The guest list
                          </h3>
                          <button
                            type="button"
                            onClick={() => goTo(2)}
                            className="inline-flex items-center gap-1 rounded-full text-xs font-medium text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {user ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-300/30 bg-gold-400/[0.08] px-3 py-1.5 text-xs text-gold-100">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {user.name} · Host
                            </span>
                          ) : null}
                          {form.invitees.map((invitee, index) => (
                            <span
                              key={`${invitee.email}-${index}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-silver"
                            >
                              <Clock3 className="h-3.5 w-3.5 text-ice-300/80" aria-hidden="true" />
                              {invitee.name?.trim() || nameFromEmail(normalizeEmail(invitee.email))}
                              <span className="text-silver/50">· invited</span>
                            </span>
                          ))}
                        </div>
                        {form.invitees.length === 0 ? (
                          <p className="mt-3 text-[12.5px] leading-relaxed text-silver/70">
                            No emails yet — that’s alright. You’ll get an invitation code and link to share with
                            anyone you like once the exchange is open.
                          </p>
                        ) : (
                          <p className="mt-3 text-[12px] leading-relaxed text-silver/65">
                            {form.invitees.length === 1
                              ? '1 guest will be invited by email. They’ll appear as pending until they accept.'
                              : `${form.invitees.length} guests will be invited by email. They’ll appear as pending until they accept.`}
                          </p>
                        )}
                      </section>

                      <section className="glass-soft p-5">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-snow">
                            <ShieldCheck className="h-4 w-4 text-gold-300" aria-hidden="true" />
                            House rules
                          </h3>
                          <button
                            type="button"
                            onClick={() => goTo(3)}
                            className="inline-flex items-center gap-1 rounded-full text-xs font-medium text-gold-200 transition hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </div>
                        {form.restrictedPairs.length === 0 ? (
                          <p className="text-[13px] leading-relaxed text-silver">
                            No restricted pairs. Every joined guest can draw any other joined guest.
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {form.restrictedPairs.map((pair, index) => {
                              const giver = people.find((person) => person.email === normalizeEmail(pair.giverEmail));
                              const receiver = people.find((person) => person.email === normalizeEmail(pair.receiverEmail));
                              return (
                                <li
                                  key={index}
                                  className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[12.5px] text-snow"
                                >
                                  <span className="font-medium">{giver?.name ?? pair.giverEmail}</span>
                                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300/80">
                                    must not draw
                                  </span>
                                  <span className="font-medium">{receiver?.name ?? pair.receiverEmail}</span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                        <p className="mt-3 text-[12px] leading-relaxed text-silver/65">
                          Restrictions are locked in once the exchange opens. Invited guests become eligible
                          only after they join.
                        </p>
                      </section>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-gold-300/25 bg-gradient-to-br from-gold-400/[0.08] to-transparent px-5 py-4 sm:flex-row sm:items-start">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200">
                        <LockKeyhole className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <div className="text-[13px] leading-relaxed text-silver">
                        <p className="font-display text-base font-semibold text-snow">
                          What happens the moment you open it
                        </p>
                        <p className="mt-1">
                          You’ll get a private invitation code and link to share. Guests join, add wishes to
                          their own private vaults, and once at least three have joined you can seal the draw
                          from the exchange page. Nobody — including you — ever sees anyone else’s name, and
                          your own recipient stays sealed until you open it.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>

            {formError ? (
              <div className="mt-6">
                <FormAlert message={formError} />
              </div>
            ) : null}
          </div>

          <div className="flex flex-col-reverse items-stretch gap-3 border-t border-white/[0.08] bg-midnight-950/35 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
            {step > 0 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => goTo(step - 1)}
                disabled={submitting}
                className="sm:mr-auto"
              >
                Back
              </Button>
            ) : (
              <span className="hidden text-xs text-silver/55 sm:block">Takes about two minutes</span>
            )}

            <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
              <span className="hidden text-xs text-silver/55 sm:block">
                Step {step + 1} of {STEPS.length}
              </span>
              {step < STEPS.length - 1 ? (
                <Button type="submit" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />} className="w-full sm:w-auto">
                  {step === 0 ? 'Set budget & dates' : step === 1 ? 'Invite your guests' : step === 2 ? 'Add house rules' : 'Review everything'}
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="lg"
                  loading={submitting}
                  leftIcon={<Gift className="h-4 w-4" />}
                  className="w-full sm:w-auto"
                >
                  Open my exchange
                </Button>
              )}
            </div>
          </div>
        </form>

        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[11.5px] text-silver/55">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
            Private wishlists, sealed names
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
            Free to host, no peeking
          </span>
        </p>
      </div>
    </PageTransition>
  );
}

/* A tiny duotone heart-in-shield ornament built from lucide primitives. */
function HeartHandshakeIcon() {
  return (
    <span className="relative flex h-6 w-6 items-center justify-center">
      <Users className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}
