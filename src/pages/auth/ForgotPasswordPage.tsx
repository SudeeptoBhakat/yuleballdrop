import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, LockKeyhole, Mail, MailCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { withRedirect } from '@/lib/format';
import { isSafeInternalPath } from '@/lib/format';
import {
  isStrongPassword,
  validateEmail,
  type FieldErrors,
} from '@/lib/validation';
import { getApiError } from '@/services/http';
import { AuthErrorBanner, AuthLayout } from '@/components/layout/AuthLayout';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormFields';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

type Step = 'request' | 'sent' | 'reset' | 'done';

export default function ForgotPasswordPage() {
  useDocumentTitle('Reset password');
  const { requestPasswordReset, confirmPasswordReset } = useAuth();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  const redirect = isSafeInternalPath(rawRedirect) ? rawRedirect : null;

  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deliveredEmail, setDeliveredEmail] = useState('');

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextEmailError = validateEmail(email);
    setEmailError(nextEmailError);
    if (nextEmailError) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const result = await requestPasswordReset(email.trim());
      setDeliveredEmail(result.email || email.trim());
      setStep(result.requiresCode ? 'reset' : 'sent');
    } catch (error) {
      setFormError(getApiError(error, 'We couldn’t send reset instructions just now. Please try again.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!/^\d{6}$/.test(code.trim())) nextErrors.code = 'Enter the 6-digit code from your email.';
    if (!isStrongPassword(newPassword)) {
      nextErrors.newPassword = 'Use 8+ characters with an uppercase letter and a number.';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Those passwords don’t match yet.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await confirmPasswordReset(deliveredEmail, code.trim(), newPassword);
      setStep('done');
    } catch (error) {
      const apiError = getApiError(error, 'We couldn’t reset your password just now. Please try again.');
      setFormError(apiError.message);
      if (Object.keys(apiError.fieldErrors).length > 0) setErrors(apiError.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const loginHref = withRedirect('/login', redirect);

  return (
    <AuthLayout
      asideKicker="Everyone forgets a password"
      asideTitle="Even the cleverest witches and wizards misplace a word or two."
      asideText="No fuss, no lectures. We’ll have you back inside your circle before the candles burn down."
    >
      {step === 'request' ? (
        <>
          <div className="mb-7">
            <p className="eyebrow">Password help</p>
            <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.15rem]">
              Lost your way in?
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-silver">
              Tell us the email you use for YuleBallDrop and we’ll send a lantern — a link or code to
              help you choose a new password.
            </p>
          </div>

          <form onSubmit={handleRequest} noValidate className="space-y-5">
            {formError ? <AuthErrorBanner message={formError} /> : null}
            <Input
              label="Email address"
              type="email"
              name="email"
              icon={Mail}
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError('');
                setFormError(null);
              }}
              error={emailError}
              disabled={submitting}
              autoFocus
            />
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Send reset instructions
            </Button>
          </form>

          <div className="mt-7 text-center">
            <Link
              to={loginHref}
              className="inline-flex items-center gap-2 rounded text-sm font-medium text-gold-200 underline-offset-4 transition hover:text-gold-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        </>
      ) : null}

      {step === 'sent' ? (
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200 shadow-gold-sm">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="eyebrow eyebrow-center mt-7">A lantern is on its way</p>
          <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.15rem]">
            Check your inbox.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-silver">
            If an account exists for <span className="font-medium text-snow">{deliveredEmail}</span>,
            we’ve sent instructions for choosing a new password. It may take a minute or two to
            arrive.
          </p>

          <div className="mt-7 flex flex-col gap-2.5">
            <ButtonLink to={loginHref} size="lg" className="w-full">
              Back to sign in
            </ButtonLink>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setStep('request');
                setFormError(null);
              }}
            >
              Use a different email
            </Button>
          </div>
        </div>
      ) : null}

      {step === 'reset' ? (
        <>
          <div className="mb-7">
            <p className="eyebrow">Almost there</p>
            <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.15rem]">
              Choose a new password.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-silver">
              Enter the 6-digit code we sent to{' '}
              <span className="font-medium text-snow">{deliveredEmail}</span>, then pick a password
              you’ll remember.
            </p>
          </div>

          <form onSubmit={handleReset} noValidate className="space-y-4">
            {formError ? <AuthErrorBanner message={formError} /> : null}
            <Input
              label="Verification code"
              name="code"
              icon={KeyRound}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                setErrors((current) => ({ ...current, code: '' }));
                setFormError(null);
              }}
              error={errors.code || undefined}
              disabled={submitting}
              className="text-center font-mono text-lg tracking-[0.45em]"
            />
            <Input
              label="New password"
              type="password"
              name="newPassword"
              icon={LockKeyhole}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setErrors((current) => ({ ...current, newPassword: '' }));
                setFormError(null);
              }}
              error={errors.newPassword || undefined}
              hint="8+ characters, one uppercase letter and one number."
              disabled={submitting}
            />
            <Input
              label="Confirm new password"
              type="password"
              name="confirmPassword"
              icon={LockKeyhole}
              autoComplete="new-password"
              placeholder="Type it once more"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setErrors((current) => ({ ...current, confirmPassword: '' }));
                setFormError(null);
              }}
              error={errors.confirmPassword || undefined}
              disabled={submitting}
            />
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Reset password
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to={loginHref}
              className="inline-flex items-center gap-2 rounded text-sm font-medium text-gold-200 underline-offset-4 transition hover:text-gold-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        </>
      ) : null}

      {step === 'done' ? (
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold-300/35 bg-gold-400/10 text-gold-200 shadow-gold-sm">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="eyebrow eyebrow-center mt-7">All sorted</p>
          <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.15rem]">
            Your password is reset.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-silver">
            The door is unlocked again. Sign in with your new password and step back into the Hall.
          </p>
          <ButtonLink to={loginHref} size="lg" className="mt-7 w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Sign in with my new password
          </ButtonLink>
        </div>
      ) : null}
    </AuthLayout>
  );
}
