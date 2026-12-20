import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastItem extends Required<Omit<ToastOptions, 'description'>> {
  id: string;
  description?: string;
}

interface ToastContextValue {
  toast: (options: ToastOptions) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<ToastVariant, { icon: typeof CheckCircle2; accent: string; iconWrap: string }> = {
  success: {
    icon: CheckCircle2,
    accent: 'bg-gold-400',
    iconWrap: 'bg-gold-400/15 text-gold-300 border-gold-400/30',
  },
  error: {
    icon: AlertCircle,
    accent: 'bg-cranberry-400',
    iconWrap: 'bg-cranberry-500/20 text-cranberry-400 border-cranberry-400/30',
  },
  info: {
    icon: Info,
    accent: 'bg-ice-400',
    iconWrap: 'bg-ice-400/15 text-ice-300 border-ice-400/30',
  },
};

let toastCounter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, number>());

  const dismissToast = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options: ToastOptions) => {
      toastCounter += 1;
      const id = `toast_${Date.now()}_${toastCounter}`;
      const item: ToastItem = {
        id,
        title: options.title,
        description: options.description,
        variant: options.variant ?? 'success',
        duration: options.duration ?? 4800,
      };
      setToasts((current) => [...current.slice(-3), item]);
      if (item.duration > 0) {
        const timer = window.setTimeout(() => dismissToast(id), item.duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismissToast],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => window.clearTimeout(timer));
      map.clear();
    };
  }, []);

  const value = useMemo(() => ({ toast, dismissToast }), [toast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[130] flex flex-col items-stretch gap-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[390px]"
        aria-live="polite"
        aria-atomic="false"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const style = VARIANT_STYLES[item.variant];
            const Icon = style.icon;
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.18 } }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="pointer-events-auto relative overflow-hidden rounded-2xl border border-ice-200/20 bg-midnight-800/95 p-4 pr-11 shadow-lift backdrop-blur-xl"
                role={item.variant === 'error' ? 'alert' : 'status'}
              >
                <span className={cn('absolute inset-y-0 left-0 w-1', style.accent)} aria-hidden="true" />
                <div className="flex gap-3">
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
                      style.iconWrap,
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-5 text-snow">{item.title}</p>
                    {item.description ? (
                      <p className="mt-1 text-[13px] leading-relaxed text-silver">{item.description}</p>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="absolute right-3 top-3 rounded-full p-1.5 text-silver/70 transition hover:bg-white/10 hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-400/70"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>.');
  return ctx;
}
