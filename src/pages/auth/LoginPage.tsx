import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { firstName, isSafeInternalPath, withRedirect } from '@/lib/format';
import { validateLogin, type FieldErrors } from '@/lib/validation';
import { getApiError } from '@/services/http';
import { AuthErrorBanner, AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormFields';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateFrom = (location.state as { from?: string } | null)?.from;
  const rawRedirect = searchParams.get('redirect') ?? stateFrom ?? null;
  const redirect = isSafeInternalPath(rawRedirect) ? rawRedirect : null;
  const target = redirect ?? '/dashboard';

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const busy = submitting;

  const setField = (field: 'email' | 'password', value: string) => {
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
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const session = await login(values.email.trim(), values.password);
      toast({
        title: `Welcome back, ${firstName(session.user.name)}`,
        description: 'The Hall is warm and your circle is waiting.',
        variant: 'success',
      });
      navigate(target, { replace: true });
    } catch (error) {
      const apiError = getApiError(error, 'We couldn’t sign you in just now. Please try again.');
      setFormError(apiError.message);
      if (Object.keys(apiError.fieldErrors).length > 0) setErrors(apiError.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      asideKicker="The doors are still open"
      asideTitle="The Hall remembers your name."
      asideText="Your circle, your wishlist and one carefully kept secret are exactly where you left them. Come back in from the snow."
    >
      <div className="mb-7">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.2rem]">
          The Hall remembers you.
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-silver">
          Sign in to step back into your circle, tidy your wishlist and see what’s waiting.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <AuthErrorBanner message={formError} /> : null}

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
            if (values.email && !errors.email) {
              const next = validateLogin(values);
              if (next.email) setErrors((current) => ({ ...current, email: next.email as string }));
            }
          }}
          error={errors.email}
          disabled={busy}
        />

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            icon={LockKeyhole}
            autoComplete="current-password"
            placeholder="Your password"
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
          <div className="-mt-1 flex justify-end">
            <Link
              to={withRedirect('/forgot-password', redirect)}
              className="rounded text-[12.5px] font-medium text-gold-200/90 underline-offset-4 transition hover:text-gold-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          loading={submitting}
          disabled={busy}
          className="w-full"
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Sign in
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-silver">
        New to the Ball?{' '}
        <Link
          to={withRedirect('/signup', redirect)}
          className="font-medium text-gold-200 underline-offset-4 transition hover:text-gold-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 rounded"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
