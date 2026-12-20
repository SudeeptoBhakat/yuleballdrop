import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Bell,
  BookHeart,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  Gift,
  Info,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  PartyPopper,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useIsMounted } from '@/hooks/useIsMounted';
import { cn } from '@/lib/cn';
import { DEFAULT_NOTIFICATIONS } from '@/lib/constants';
import { formatDate, firstName } from '@/lib/format';
import {
  isStrongPassword,
  normalizeEmail,
  passwordChecks,
  validateEmail,
  validateName,
  type FieldErrors,
} from '@/lib/validation';
import { usersApi } from '@/services/api/usersApi';
import { getApiError } from '@/services/http';
import type { NotificationPreferences, User } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Input } from '@/components/ui/FormFields';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageTransition } from '@/components/ui/PageTransition';
import { Switch } from '@/components/ui/Switch';

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                             */
/* -------------------------------------------------------------------------- */

type NotificationKey = keyof NotificationPreferences;

const NOTIFICATION_ROWS: Array<{
  key: NotificationKey;
  icon: typeof Bell;
  title: string;
  description: string;
}> = [
  {
    key: 'wishlistReminders',
    icon: BookHeart,
    title: 'Wishlist reminders',
    description: 'A gentle nudge when wishlists are about to close and you haven’t tucked away a wish yet.',
  },
  {
    key: 'drawAnnouncements',
    icon: Gift,
    title: 'Draw announcements',
    description: 'Be first to know when your host seals the names — and when they’re quietly resealed after a change.',
  },
  {
    key: 'exchangeUpdates',
    icon: Users,
    title: 'Exchange updates',
    description: 'Invitations, new guests joining your circle, and dropout recovery notices for exchanges you’re part of.',
  },
  {
    key: 'seasonalLetters',
    icon: Sparkles,
    title: 'Seasonal letters',
    description: 'The occasional festive idea, gift guide or YuleBallDrop news. Never more than once a season.',
  },
];

function Banner({
  tone,
  children,
  className,
}: {
  tone: 'error' | 'success' | 'info';
  children: ReactNode;
  className?: string;
}) {
  const styles =
    tone === 'error'
      ? 'border-cranberry-400/35 bg-cranberry-500/[0.1] text-[#F5B5C0]'
      : tone === 'success'
        ? 'border-emerald-300/30 bg-emerald-400/[0.08] text-emerald-100'
        : 'border-ice-200/20 bg-ice-400/[0.05] text-silver';
  return (
    <div
      className={cn('flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed', styles, className)}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {tone === 'error' ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : tone === 'success' ? (
        <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
      )}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Profile form                                                              */
/* -------------------------------------------------------------------------- */

function ProfileCard({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const { toast } = useToast();
  const mounted = useIsMounted();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Keep the form in step if the account is refreshed elsewhere.
  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setErrors({});
    setFormError(null);
  }, [user.id, user.name, user.email]);

  const dirty = name.trim() !== user.name || email.trim().toLowerCase() !== user.email;

  const clearError = (field: 'name' | 'email') => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const handleReset = () => {
    setName(user.name);
    setEmail(user.email);
    setErrors({});
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const nextErrors: FieldErrors = {};
    const nameError = validateName(name);
    const emailError = validateEmail(email);
    if (nameError) nextErrors.name = nameError;
    if (emailError) nextErrors.email = emailError;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setFormError(null);
    try {
      const updated = await usersApi.updateProfile({ name: name.trim(), email: normalizeEmail(email) });
      if (!mounted.current) return;
      updateUser(updated);
      setName(updated.name);
      setEmail(updated.email);
      toast({
        title: 'Your details are saved',
        description: 'Your name and email are updated everywhere you appear in a circle.',
        variant: 'success',
      });
    } catch (err) {
      if (!mounted.current) return;
      const apiError = getApiError(err, 'We couldn’t save your details just now. Please try again.');
      if (Object.keys(apiError.fieldErrors).length > 0) {
        setErrors(apiError.fieldErrors);
      } else {
        setFormError(apiError.message);
      }
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  return (
    <section className="glass p-5 sm:p-6" aria-labelledby="profile-heading">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200">
          <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="profile-heading" className="font-display text-lg font-semibold leading-tight text-snow sm:text-[1.2rem]">
            Your name at the table
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-silver/80">
            This is how you appear to your host and fellow guests in every circle. Your email is only shown to
            organizers of exchanges you join.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {formError ? <Banner tone="error">{formError}</Banner> : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Display name"
            name="name"
            icon={UserRound}
            autoComplete="name"
            placeholder="e.g. Maya Chen"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearError('name');
            }}
            onBlur={() => {
              if (name.trim() && !errors.name) {
                const message = validateName(name);
                if (message) setErrors((current) => ({ ...current, name: message }));
              }
            }}
            error={errors.name}
            disabled={saving}
            maxLength={60}
          />
          <Input
            label="Email address"
            name="email"
            type="email"
            icon={Mail}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError('email');
            }}
            onBlur={() => {
              if (email.trim() && !errors.email) {
                const message = validateEmail(email);
                if (message) setErrors((current) => ({ ...current, email: message }));
              }
            }}
            error={errors.email}
            hint="Used for invitations and wishlist nudges."
            disabled={saving}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
          <p className="text-[12px] text-silver/65">
            {dirty ? 'You have unsaved changes.' : 'Everything here is up to date.'}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {dirty ? (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleReset}
                disabled={saving}
              >
                Undo changes
              </Button>
            ) : null}
            <Button
              type="submit"
              loading={saving}
              disabled={!dirty || saving}
              leftIcon={saving ? undefined : <Save className="h-4 w-4" />}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Notifications card                                                        */
/* -------------------------------------------------------------------------- */

function NotificationsCard({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const { toast } = useToast();
  const mounted = useIsMounted();

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    ...DEFAULT_NOTIFICATIONS,
    ...(user.notifications ?? {}),
  });
  const [savingKey, setSavingKey] = useState<NotificationKey | null>(null);
  const [savedKey, setSavedKey] = useState<NotificationKey | null>(null);
  const savedTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    },
    [],
  );

  const handleToggle = async (key: NotificationKey, value: boolean) => {
    if (savingKey) return;
    const previous = preferences;
    const next: NotificationPreferences = { ...preferences, [key]: value };
    setPreferences(next);
    setSavingKey(key);
    setSavedKey(null);
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
    try {
      const updated = await usersApi.updateNotifications(next);
      if (!mounted.current) return;
      setPreferences({ ...DEFAULT_NOTIFICATIONS, ...(updated.notifications ?? next) });
      updateUser(updated);
      setSavedKey(key);
      savedTimer.current = window.setTimeout(() => {
        if (mounted.current) setSavedKey(null);
      }, 2600);
    } catch (err) {
      if (!mounted.current) return;
      setPreferences(previous);
      toast({
        title: 'That preference didn’t save',
        description: getApiError(err, 'Please try flipping the switch again in a moment.').message,
        variant: 'error',
      });
    } finally {
      if (mounted.current) setSavingKey(null);
    }
  };

  return (
    <section className="glass p-5 sm:p-6" aria-labelledby="notifications-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ice-300/30 bg-ice-400/[0.08] text-ice-200">
            <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="notifications-heading" className="font-display text-lg font-semibold leading-tight text-snow sm:text-[1.2rem]">
              Owls &amp; notifications
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-silver/80">
              Choose which whispers reach you. Changes save automatically.
            </p>
          </div>
        </div>
        <Badge variant="muted" className="shrink-0">
          {savingKey ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            <>
              <Check className="h-3 w-3 text-ice-300" aria-hidden="true" />
              Auto-saved
            </>
          )}
        </Badge>
      </div>

      <ul className="mt-6 divide-y divide-white/[0.07]">
        {NOTIFICATION_ROWS.map((row) => {
          const Icon = row.icon;
          const checked = preferences[row.key];
          const saving = savingKey === row.key;
          const justSaved = savedKey === row.key;
          return (
            <li key={row.key} className="flex items-start gap-3.5 py-4 first:pt-0 last:pb-0">
              <span
                className={cn(
                  'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition',
                  checked
                    ? 'border-gold-300/30 bg-gold-400/[0.08] text-gold-200'
                    : 'border-white/10 bg-white/[0.03] text-silver/60',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor={`notify-${row.key}`}
                  className="flex cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 font-display text-[15px] font-semibold text-snow"
                >
                  {row.title}
                  <AnimatePresence initial={false}>
                    {justSaved ? (
                      <motion.span
                        key="saved"
                        initial={{ opacity: 0, y: -3 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-emerald-200"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Saved
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </label>
                <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-silver/80">{row.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
                {saving ? (
                  <span className="hidden items-center gap-1.5 text-[11px] text-silver/65 sm:inline-flex">
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Saving
                  </span>
                ) : null}
                <Switch
                  id={`notify-${row.key}`}
                  checked={Boolean(checked)}
                  onChange={(value) => void handleToggle(row.key, value)}
                  disabled={savingKey !== null}
                  label={row.title}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-5 flex items-start gap-2 border-t border-white/[0.07] pt-4 text-[11.5px] leading-relaxed text-silver/60">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
        We only send the whispers you ask for. Wishlist nudges never reveal who asked. You can change these at
        any time.
      </p>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Change password modal                                                     */
/* -------------------------------------------------------------------------- */

function PasswordChecklist({ password }: { password: string }) {
  const checks = passwordChecks(password);
  const items = [
    { ok: checks.length, label: 'At least 8 characters' },
    { ok: checks.upper, label: 'One uppercase letter' },
    { ok: checks.number, label: 'One number' },
  ];
  return (
    <ul className="grid gap-1.5 sm:grid-cols-3" aria-label="Password requirements">
      {items.map((item) => (
        <li
          key={item.label}
          className={cn(
            'flex items-center gap-1.5 text-[11.5px] transition-colors',
            item.ok ? 'text-emerald-200' : 'text-silver/55',
          )}
        >
          <span
            className={cn(
              'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition',
              item.ok ? 'border-emerald-300/50 bg-emerald-400/15' : 'border-white/15 bg-white/[0.03]',
            )}
            aria-hidden="true"
          >
            {item.ok ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
          </span>
          {item.label}
          <span className="sr-only">{item.ok ? ' — met' : ' — not met yet'}</span>
        </li>
      ))}
    </ul>
  );
}

function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { changePassword } = useAuth();
  const { toast } = useToast();
  const mounted = useIsMounted();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Start fresh each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open]);

  const clearError = (field: string) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (submitting) return;

    const nextErrors: FieldErrors = {};
    if (!currentPassword) nextErrors.currentPassword = 'Enter your current password.';
    if (!newPassword) nextErrors.newPassword = 'Choose a new password.';
    else if (!isStrongPassword(newPassword)) {
      nextErrors.newPassword = 'Use 8+ characters with an uppercase letter and a number.';
    } else if (newPassword === currentPassword) {
      nextErrors.newPassword = 'Choose a password you haven’t used here before.';
    }
    if (!confirmPassword) nextErrors.confirmPassword = 'Type your new password once more.';
    else if (confirmPassword !== newPassword) nextErrors.confirmPassword = 'Those passwords don’t match yet.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await changePassword(currentPassword, newPassword);
      if (!mounted.current) return;
      toast({
        title: 'Password changed',
        description: 'Your account is sealed a little tighter. Use your new password next time you sign in.',
        variant: 'success',
      });
      onClose();
    } catch (err) {
      if (!mounted.current) return;
      const apiError = getApiError(err, 'We couldn’t change your password just now. Please try again.');
      if (Object.keys(apiError.fieldErrors).length > 0) setErrors(apiError.fieldErrors);
      else setFormError(apiError.message);
    } finally {
      if (mounted.current) setSubmitting(false);
    }
  };

  const currentValid = Boolean(currentPassword) && isStrongPassword(newPassword) && newPassword !== currentPassword && confirmPassword === newPassword;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Change your password"
      description="Choose something strong and memorable. If you signed in with a social or demo seat, this still works for your account here."
      size="md"
      icon={
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </span>
      }
      preventClose={submitting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="change-password-form"
            loading={submitting}
            disabled={!currentValid || submitting}
            leftIcon={submitting ? undefined : <LockKeyhole className="h-4 w-4" />}
          >
            {submitting ? 'Updating…' : 'Update password'}
          </Button>
        </>
      }
    >
      <AnimatePresence initial={false}>
        {formError ? (
          <motion.div
            key="pw-error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mb-4"
          >
            <Banner tone="error">{formError}</Banner>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <form id="change-password-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Current password"
          name="currentPassword"
          type={showCurrent ? 'text' : 'password'}
          icon={LockKeyhole}
          autoComplete="current-password"
          placeholder="Your current password"
          value={currentPassword}
          onChange={(event) => {
            setCurrentPassword(event.target.value);
            clearError('currentPassword');
          }}
          error={errors.currentPassword}
          disabled={submitting}
          trailing={
            <button
              type="button"
              onClick={() => setShowCurrent((shown) => !shown)}
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-silver/70 transition hover:bg-white/[0.07] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <div>
          <Input
            label="New password"
            name="newPassword"
            type={showNew ? 'text' : 'password'}
            icon={KeyRound}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              clearError('newPassword');
            }}
            error={errors.newPassword}
            disabled={submitting}
            trailing={
              <button
                type="button"
                onClick={() => setShowNew((shown) => !shown)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-silver/70 transition hover:bg-white/[0.07] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
          <div className="mt-2.5">
            <PasswordChecklist password={newPassword} />
          </div>
        </div>

        <Input
          label="Confirm new password"
          name="confirmPassword"
          type={showNew ? 'text' : 'password'}
          icon={ShieldCheck}
          autoComplete="new-password"
          placeholder="Type your new password again"
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            clearError('confirmPassword');
          }}
          error={errors.confirmPassword}
          disabled={submitting}
        />
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page content                                                              */
/* -------------------------------------------------------------------------- */

function SettingsContent({ user }: { user: User }) {
  const { logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const mounted = useIsMounted();

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      toast({
        title: 'Until next time',
        description: 'You’ve stepped back out into the snow. Your circle will be here when you return.',
        variant: 'info',
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (!mounted.current) return;
      toast({
        title: 'We couldn’t sign you out',
        description: getApiError(err, 'Please try again in a moment.').message,
        variant: 'error',
      });
      setSigningOut(false);
    }
  };

  return (
    <PageTransition>
      <div className="section-shell py-9 sm:py-12">
        <PageHeader
          backTo="/dashboard"
          backLabel="My circle"
          eyebrow="Your chambers"
          title={
            <>
              Profile &amp; <span className="gold-text">settings</span>
            </>
          }
          description="Tend your name, choose which whispers reach you and keep your account sealed tight."
        />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ------------------------------- LEFT ------------------------------- */}
          <div className="min-w-0 space-y-6">
            <ProfileCard user={user} />
            <NotificationsCard user={user} />
          </div>

          {/* ------------------------------- RIGHT ------------------------------ */}
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
            {/* Account card */}
            <section className="card-gold-accent glass relative overflow-hidden p-5 sm:p-6" aria-labelledby="account-heading">
              <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-gold-400/[0.1] blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-col items-center text-center">
                <div className="relative">
                  <Avatar name={user.name} color="#E6C16E" size="xl" className="ring-4 ring-gold-400/15" />
                  <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-gold-300/45 bg-midnight-900 text-gold-200 shadow-gold-sm">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <h2 id="account-heading" className="mt-4 font-display text-xl font-semibold leading-tight text-snow">
                  {user.name}
                </h2>
                <p className="mt-1 max-w-full truncate text-[12.5px] text-silver">{user.email}</p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <Badge variant="gold">Ball guest</Badge>
                  <Badge variant="ice">Secret keeper</Badge>
                </div>

                <dl className="mt-5 w-full space-y-2.5 rounded-2xl border border-white/[0.07] bg-midnight-950/30 p-4 text-left text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-1.5 text-silver/75">
                      <UserRound className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                      Display name
                    </dt>
                    <dd className="truncate font-medium text-snow">{firstName(user.name)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-1.5 text-silver/75">
                      <CalendarDays className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
                      Member since
                    </dt>
                    <dd className="font-medium text-snow">
                      {formatDate(user.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-1.5 text-silver/75">
                      <ShieldCheck className="h-3.5 w-3.5 text-ice-300" aria-hidden="true" />
                      Seat
                    </dt>
                    <dd className="font-medium text-snow">Free forever</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Security card */}
            <section className="glass p-5 sm:p-6" aria-labelledby="security-heading">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ice-300/25 bg-ice-400/[0.07] text-ice-200">
                  <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 id="security-heading" className="font-display text-base font-semibold text-snow">
                    Security
                  </h2>
                  <p className="mt-0.5 text-[12px] text-silver/75">Keep your seat sealed.</p>
                </div>
              </div>
              <p className="mt-4 text-[12.5px] leading-relaxed text-silver">
                Change your password whenever you like. You’ll stay signed in on this device.
              </p>
              <Button
                variant="secondary"
                className="mt-4 w-full"
                leftIcon={<LockKeyhole className="h-4 w-4" />}
                onClick={() => setPasswordOpen(true)}
              >
                Change password
              </Button>
              <p className="mt-3.5 flex items-start gap-2 text-[11.5px] leading-relaxed text-silver/60">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-300" aria-hidden="true" />
                Passwords are managed securely by your identity provider and never stored by YuleBallDrop.
              </p>
            </section>

            {/* Sign out card */}
            <section className="glass p-5" aria-labelledby="session-heading">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-silver">
                  <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 id="session-heading" className="font-display text-base font-semibold text-snow">
                    Leaving so soon?
                  </h2>
                  <p className="mt-0.5 text-[12px] text-silver/75">Sign out on this device.</p>
                </div>
              </div>
              <Button
                variant="ghost"
                className="mt-4 w-full justify-start border border-white/[0.08]"
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={() => setSignOutOpen(true)}
              >
                Sign out
              </Button>
              <p className="mt-3 text-[11.5px] leading-relaxed text-silver/60">
                Your wishlists, circles and sealed names wait safely for your return.
              </p>
            </section>
          </aside>
        </div>
      </div>

      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />

      <ConfirmModal
        open={signOutOpen}
        onClose={() => {
          if (!signingOut) setSignOutOpen(false);
        }}
        onConfirm={() => void handleSignOut()}
        title="Sign out of YuleBallDrop?"
        description={
          <>
            You’ll step back into the snow, {user ? firstName(user.name) : 'friend'}. Anything you’ve saved is
            waiting for you when you sign back in.
          </>
        }
        confirmLabel={signingOut ? 'Signing out…' : 'Sign out'}
        cancelLabel="Stay a little longer"
        loading={signingOut}
        icon={
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200">
            <PartyPopper className="h-5 w-5" aria-hidden="true" />
          </span>
        }
      >
        <p className="flex items-start gap-2.5 rounded-2xl border border-ice-200/15 bg-ice-400/[0.045] px-4 py-3 text-[13px] leading-relaxed text-silver">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-ice-300" aria-hidden="true" />
          <span>
            Secret Santa names are never stored on this device — you’ll open your sealed gift again next time
            you sign in.
          </span>
        </p>
      </ConfirmModal>
    </PageTransition>
  );
}

export default function SettingsPage() {
  useDocumentTitle('Profile & settings');
  const { user } = useAuth();
  if (!user) return null;
  return <SettingsContent user={user} />;
}
