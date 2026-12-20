import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Gift, Ticket } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ButtonLink } from '@/components/ui/Button';
import { PageTransition } from '@/components/ui/PageTransition';
import { FloatingCandles, StarField } from '@/components/brand/Decor';
import { CrystalGiftMark } from '@/components/brand/CrystalGiftMark';

const SUGGESTIONS = [
  {
    to: '/',
    icon: Compass,
    title: 'The front gates',
    text: 'Return to the landing page and start again from the Great Hall.',
  },
  {
    to: '/join',
    icon: Ticket,
    title: 'Join an exchange',
    text: 'Have an invitation code? Step straight into your host’s circle.',
  },
] as const;

export default function NotFoundPage() {
  useDocumentTitle('Lost in the snow');
  const { user } = useAuth();

  return (
    <PageTransition>
      <div className="section-shell relative py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <FloatingCandles variant="compact" />
        </div>

        <div className="glass-strong card-gold-accent relative mx-auto max-w-3xl overflow-hidden px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-gold-400/[0.12] blur-3xl" />
            <div className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-ice-400/[0.1] blur-3xl" />
            <StarField className="opacity-70" />
          </div>

          <div className="relative flex flex-col items-center">
            <div className="flex items-center gap-5">
              <CrystalGiftMark className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
              <p className="font-display text-[4.5rem] font-semibold leading-none tracking-tight sm:text-[6rem]">
                <span className="gold-text">404</span>
              </p>
            </div>

            <p className="eyebrow eyebrow-center mt-8">A corridor with no door</p>
            <h1 className="mt-4 max-w-xl font-display text-[1.9rem] font-semibold leading-tight text-snow sm:text-[2.4rem]">
              It seems you’ve wandered into an <span className="ice-text">unlit wing.</span>
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-silver sm:text-[15px]">
              The page you were looking for isn’t here — perhaps the portrait swung shut, or the address was
              misspelled. Let’s get you back to where the candles are lit.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink to={user ? '/dashboard' : '/'} size="lg" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                {user ? 'Back to my circle' : 'Back to the Great Hall'}
              </ButtonLink>
              {user ? (
                <ButtonLink to="/exchanges/new" size="lg" variant="secondary" leftIcon={<Gift className="h-4 w-4" />}>
                  Host an exchange
                </ButtonLink>
              ) : (
                <ButtonLink to="/join" size="lg" variant="secondary" leftIcon={<Ticket className="h-4 w-4" />}>
                  Join an exchange
                </ButtonLink>
              )}
            </div>

            <div className="mt-10 grid w-full gap-3 sm:grid-cols-2">
              {SUGGESTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-ice-200/30 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-400/[0.08] text-gold-200 transition group-hover:border-gold-300/50">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-[15px] font-semibold text-snow">{item.title}</span>
                      <span className="mt-1 block text-[12.5px] leading-relaxed text-silver">{item.text}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
