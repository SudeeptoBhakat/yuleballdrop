import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
} as const;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof SIZES;
  hideClose?: boolean;
  preventClose?: boolean;
  icon?: ReactNode;
  className?: string;
}

function ModalPanel({
  onClose,
  title,
  description,
  children,
  footer,
  size,
  hideClose,
  preventClose,
  icon,
  className,
}: Omit<ModalProps, 'open'> & { size: keyof typeof SIZES }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const closeRef = useRef(onClose);
  const preventRef = useRef(preventClose);
  closeRef.current = onClose;
  preventRef.current = preventClose;

  useEffect(() => {
    const previousActive = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const focusableSelector =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusTimer = window.setTimeout(() => {
      const focusables = panel?.querySelectorAll<HTMLElement>(focusableSelector);
      const target = focusables && focusables.length > 0 ? focusables[0] : panel;
      target?.focus({ preventScroll: true });
    }, 40);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !preventRef.current) {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus?.({ preventScroll: true });
    };
  }, []);

  const hasHeader = Boolean(title || description || icon);

  return (
    <div className="fixed inset-0 z-[110] overflow-y-auto">
      <motion.div
        className="fixed inset-0 bg-midnight-950/80 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => {
          if (!preventRef.current) closeRef.current();
        }}
        aria-hidden="true"
      />
      <div className="relative flex min-h-full items-center justify-center p-4 py-8 sm:p-6">
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={description ? descriptionId : undefined}
          tabIndex={-1}
          initial={{ opacity: 0, y: 26, scale: 0.965 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.975, transition: { duration: 0.16 } }}
          transition={{ type: 'spring', stiffness: 330, damping: 30 }}
          className={cn(
            'glass-strong relative my-auto w-full overflow-hidden focus:outline-none',
            SIZES[size],
            className,
          )}
        >
          <div
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent"
            aria-hidden="true"
          />
          <div className="p-6 sm:p-7">
            {hasHeader ? (
              <div className="flex items-start gap-4">
                {icon ? <div className="shrink-0">{icon}</div> : null}
                <div className="min-w-0 flex-1">
                  {title ? (
                    <h2 id={titleId} className="font-display text-xl font-semibold leading-snug text-snow sm:text-[22px]">
                      {title}
                    </h2>
                  ) : null}
                  {description ? (
                    <div id={descriptionId} className="mt-2 text-sm leading-relaxed text-silver">
                      {description}
                    </div>
                  ) : null}
                </div>
                {!hideClose ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!preventRef.current) closeRef.current();
                    }}
                    disabled={preventClose}
                    className="-mr-1 -mt-1 rounded-full p-2 text-silver/75 transition hover:bg-white/10 hover:text-snow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-300/70 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Close dialog"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ) : null}
            {children ? <div className={cn(hasHeader && 'mt-5')}>{children}</div> : null}
          </div>
          {footer ? (
            <div className="flex flex-col-reverse gap-3 border-t border-white/[0.08] bg-midnight-950/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
              {footer}
            </div>
          ) : null}
        </motion.div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, size = 'md', ...rest }: ModalProps) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open ? <ModalPanel key="modal" onClose={onClose} size={size} {...rest} /> : null}
    </AnimatePresence>,
    document.body,
  );
}
