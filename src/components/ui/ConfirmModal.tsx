import type { ReactNode } from 'react';
import { AlertCircle, HelpCircle } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  loading?: boolean;
  variant?: 'primary' | 'danger';
  icon?: ReactNode;
  error?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  loading = false,
  variant = 'primary',
  icon,
  error,
  size = 'md',
}: ConfirmModalProps) {
  const defaultIcon = (
    <span
      className={
        variant === 'danger'
          ? 'flex h-11 w-11 items-center justify-center rounded-full border border-cranberry-400/35 bg-cranberry-500/15 text-[#F3A7B4]'
          : 'flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-200'
      }
    >
      {variant === 'danger' ? <AlertCircle className="h-5 w-5" /> : <HelpCircle className="h-5 w-5" />}
    </span>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size={size}
      icon={icon ?? defaultIcon}
      preventClose={loading}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {error ? (
        <p
          className="mt-4 flex items-start gap-2 rounded-xl border border-cranberry-400/30 bg-cranberry-500/10 px-3.5 py-3 text-[13px] leading-relaxed text-[#F5B5C0]"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </Modal>
  );
}
