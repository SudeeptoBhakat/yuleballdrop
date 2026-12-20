import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Eye, EyeOff, KeyRound, LockKeyhole, Mail, Phone, UserRound, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { firstName, isSafeInternalPath, withRedirect } from '@/lib/format';
import {
  normalizePhone,
  passwordChecks,
  validateEmail,
  validateName,
  validatePhone,
  validateSignup,
  type FieldErrors,
} from '@/lib/validation';
import { getApiError } from '@/services/http';
import { AuthErrorBanner, AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormFields';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

function PasswordRequirement({ met, children }: { met: boolean; children: string }) {
  return (
    <li className={cn('flex items-center gap-1.5 text-[11.5px] transition-colors', met ? 'text-ice-200' : 'text-silver/60')}>
      {met ? (
        <Check className="h-3 w-3 text-ice-300" aria-hidden="true" />
      ) : (
        <X className="h-3 w-3 text-silver/45" aria-hidden="true" />
      )}
      {children}
    </li>
  );
}

export default function SignupPage() {
  useDocumentTitle('Create an account');
  const { signup, confirmSignup } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateFrom = (location.state as { from?: string } | null)?.from;
  const rawRedirect = searchParams.get('redirect') ?? stateFrom ?? null;
  const redirect = isSafeInternalPath(rawRedirect) ? rawRedirect : null;
  const target = redirect ?? '/dashboard';

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const checks = passwordChecks(values.password);
  const busy = submitting || verifying;

  const setField = <K extends keyof typeof values>(field: K, value: (typeof values)[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field as string]) return current;
      const next = { ...current };
      delete next[field as string];
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateSignup(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const result = await signup({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: normalizePhone(values.phone),
        password: values.password,
      });

      if (result.needsConfirmation) {
        setVerificationEmail(result.email);
        setVerificationCode('');
        setVerificationError(null);
        toast({
          title: 'One last little charm',
          description: 'Enter the verification code we sent to your email.',
          variant: 'info',
        });
        return;
      }

      toast({
        title: `Welcome to the Hall, ${firstName(values.name)}`,
        description: 'Your seat is saved. Let’s gather your first circle.',
        variant: 'success',
      });
      navigate(target, { replace: true });
    } catch (error) {
      const apiError = getApiError(error, 'We couldn’t create your account just now. Please try again.');
      setFormError(apiError.message);
      if (Object.keys(apiError.fieldErrors).length > 0) setErrors(apiError.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!verificationEmail) return;
    if (!/^\d{6}$/.test(verificationCode.trim())) {
      setVerificationError('Enter the 6-digit code from your email.');
      return;
    }
    setVerifying(true);
    setVerificationError(null);
    try {
      const session = await confirmSignup(verificationEmail, verificationCode.trim(), values.password);
      toast({
        title: `Welcome to the Hall, ${firstName(session.user.name)}`,
        description: 'Your seat is confirmed. Let’s gather your first circle.',
        variant: 'success',
      });
      navigate(target, { replace: true });
    } catch (error) {
      setVerificationError(getApiError(error, 'That code didn’t work. Please try again.').message);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthLayout
      asideKicker="A seat by the fire"
      asideTitle="Every great evening starts with a name."
      asideText="Create your account, gather your favourite people and let YuleBallDrop handle the names, the budgets and the carefully kept secrets."
    >
      {verificationEmail ? (
        <>
          <div className="mb-7">
            <p className="eyebrow">One last charm</p>
            <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.15rem]">
              Check your inbox.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-silver">
              We sent a 6-digit verification code to{' '}
              <span className="font-medium text-snow">{verificationEmail}</span>. Enter it below to
              confirm your seat.
            </p>
          </div>
          <form onSubmit={handleVerify} noValidate className="space-y-5">
            {verificationError ? <AuthErrorBanner message={verificationError} /> : null}
            <Input
              label="Verification code"
              name="code"
              icon={KeyRound}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={verificationCode}
              onChange={(event) => {
                setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                setVerificationError(null);
              }}
              error={verificationError ?? undefined}
              disabled={busy}
              className="text-center font-mono text-lg tracking-[0.45em]"
            />
            <Button type="submit" size="lg" loading={verifying} disabled={busy} className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Confirm my seat
            </Button>
            <button
              type="button"
              onClick={() => {
                setVerificationEmail(null);
                setVerificationError(null);
              }}
              className="mx-auto block rounded text-[13px] font-medium text-silver transition hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              Use a different email
            </button>
          </form>
        </>
      ) : (
        <>
          <div className="mb-7">
            <p className="eyebrow">Take your seat</p>
            <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.15rem]">
              Your seat is waiting.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-silver">
              Create an account to host an exchange, join a friend’s circle and keep your wishes in
              one lovely place.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError ? <AuthErrorBanner message={formError} /> : null}

            <Input
              label="Your name"
              name="name"
              icon={UserRound}
              autoComplete="name"
              placeholder="Maya Chen"
              value={values.name}
              onChange={(event) => setField('name', event.target.value)}
              onBlur={() => {
                if (values.name) {
                  const message = validateName(values.name);
                  if (message) setErrors((current) => ({ ...current, name: message }));
                }
              }}
              error={errors.name}
              disabled={busy}
            />

            <Input
              label="Email address"
              type="email"
              name="email"
              icon={Mail}
              autoComplete="email"
              placeholder="you@example.com"
              value={values.email}
              onChange={(event) => setField('email', event.target.value)}
              onBlur={() => {
                if (values.email) {
                  const message = validateEmail(values.email);
                  if (message) setErrors((current) => ({ ...current, email: message }));
                }
              }}
              error={errors.email}
              disabled={busy}
            />

            <Input
              label="Mobile number"
              type="tel"
              name="phone"
              icon={Phone}
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={values.phone}
              onChange={(event) => setField('phone', event.target.value)}
              onBlur={() => {
                if (values.phone) {
                  const message = validatePhone(values.phone);
                  if (message) setErrors((current) => ({ ...current, phone: message }));
                }
              }}
              error={errors.phone}
              disabled={busy}
            />

            <div>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                icon={LockKeyhole}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={values.password}
                onChange={(event) => setField('password', event.target.value)}
                error={errors.password}
                disabled={busy}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-silver/70 transition hover:bg-white/[0.07] hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />
              <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Password requirements">
                <PasswordRequirement met={checks.length}>8+ characters</PasswordRequirement>
                <PasswordRequirement met={checks.upper}>One uppercase</PasswordRequirement>
                <PasswordRequirement met={checks.lower}>One lowercase</PasswordRequirement>
                <PasswordRequirement met={checks.number}>One number</PasswordRequirement>
                <PasswordRequirement met={checks.symbol}>One symbol</PasswordRequirement>
              </ul>
            </div>

            <Input
              label="Confirm password"
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              icon={LockKeyhole}
              autoComplete="new-password"
              placeholder="Type it once more"
              value={values.confirmPassword}
              onChange={(event) => setField('confirmPassword', event.target.value)}
              error={errors.confirmPassword}
              disabled={busy}
            />

            <div className="pt-0.5">
              <label htmlFor="house-rules" className="group flex cursor-pointer items-start gap-3 text-[12.5px] leading-relaxed text-silver">
                <input
                  id="house-rules"
                  type="checkbox"
                  className="peer sr-only"
                  checked={values.acceptedTerms}
                  onChange={(event) => setField('acceptedTerms', event.target.checked)}
                  disabled={busy}
                  aria-invalid={errors.acceptedTerms ? true : undefined}
                />
                <span
                  className={cn(
                    'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] border transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ice-300/70 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-midnight-900',
                    values.acceptedTerms
                      ? 'border-gold-300 bg-gold-gradient text-midnight-950'
                      : errors.acceptedTerms
                        ? 'border-cranberry-400/70 bg-midnight-950/40'
                        : 'border-ice-200/30 bg-midnight-950/40 group-hover:border-ice-200/55',
                  )}
                >
                  {values.acceptedTerms ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> : null}
                </span>
                <span>
                  I’ll keep the magic kind: no peeking at the draw, no secret-sharing, and a little
                  patience for late wishlists.
                </span>
              </label>
              {errors.acceptedTerms ? (
                <p className="field-error" role="alert">
                  {errors.acceptedTerms}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={busy}
              className="mt-1 w-full"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Create my account
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-silver">
            Already have a seat?{' '}
            <Link
              to={withRedirect('/login', redirect)}
              className="rounded font-medium text-gold-200 underline-offset-4 transition hover:text-gold-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
