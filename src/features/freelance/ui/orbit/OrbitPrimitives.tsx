'use client';

import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';

export function OrbitCard({
  children,
  className = '',
  elevated = false,
  subtle = false,
  padding = 'p-5',
}: {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
  subtle?: boolean;
  padding?: string;
}) {
  const surfaceClass = subtle
    ? 'orbit-surface-subtle'
    : elevated
      ? 'orbit-card-elevated'
      : 'orbit-card';

  return (
    <div className={`${surfaceClass} rounded-2xl ${padding} ${className}`}>
      {children}
    </div>
  );
}

export type OrbitButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'citrus';

export function OrbitButton({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: OrbitButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[36px] px-3 py-1.5 text-xs rounded-xl'
      : size === 'lg'
        ? 'min-h-[44px] px-5 py-2.5 text-sm rounded-xl'
        : 'min-h-[40px] px-4 py-2 text-[13px] rounded-xl';

  const variantClass =
    variant === 'primary'
      ? 'bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] text-white shadow-xs'
      : variant === 'citrus'
        ? 'bg-[var(--orbit-citrus)] text-[#14172B] hover:brightness-95 font-semibold'
        : variant === 'danger'
          ? 'bg-[var(--orbit-error)] text-white hover:opacity-95'
          : variant === 'ghost'
            ? 'bg-transparent text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)]'
            : 'bg-[var(--orbit-surface)] text-[var(--orbit-text)] border border-[var(--orbit-border)] hover:bg-[var(--orbit-surface-2)]';

  return (
    <button
      type={type}
      disabled={disabled}
      className={`orbit-focus-ring inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${sizeClass} ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export type OrbitTone = 'neutral' | 'indigo' | 'blue' | 'success' | 'warning' | 'error' | 'citrus' | 'coral';

const BADGE_CLASSES: Record<OrbitTone, string> = {
  neutral:
    'bg-[var(--orbit-surface-2)] text-[var(--orbit-text-secondary)] border-[var(--orbit-border)]',
  indigo:
    'bg-[#6558F5]/12 text-[#6558F5] dark:bg-[#8177FF]/18 dark:text-[#B4ACFF] border-[#6558F5]/25 dark:border-[#8177FF]/30',
  blue:
    'bg-[#3D7BFA]/12 text-[#2E63D6] dark:text-[#8FB4FF] border-[#3D7BFA]/25',
  success:
    'bg-[#238A69]/12 text-[#1D7357] dark:text-[#5FD3AB] border-[#238A69]/25',
  warning:
    'bg-[#BC7A22]/12 text-[#9E6418] dark:text-[#F4B860] border-[#BC7A22]/25',
  error:
    'bg-[#D84F63]/12 text-[#BD3A4D] dark:text-[#FF8C9D] border-[#D84F63]/25',
  citrus:
    'bg-[#D2F36B]/30 text-[#14172B] dark:bg-[#D2F36B]/20 dark:text-[#D2F36B] border-[#B2D844]/40',
  coral:
    'bg-[#FF8B75]/15 text-[#BA422C] dark:text-[#FF9E8A] border-[#FF8B75]/35',
};

export function OrbitBadge({
  children,
  tone = 'neutral',
  className = '',
  withDot = false,
}: {
  children: React.ReactNode;
  tone?: OrbitTone;
  className?: string;
  withDot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-tight whitespace-nowrap ${BADGE_CLASSES[tone]} ${className}`}
    >
      {withDot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
        />
      )}
      {children}
    </span>
  );
}

export function OrbitSectionHeader({
  eyebrow,
  title,
  description,
  actions,
  className = '',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 ${className}`}
    >
      <div className="min-w-0 space-y-1">
        {eyebrow && (
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-primary)]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[var(--orbit-text)] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] sm:text-[14px] text-[var(--orbit-text-secondary)] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function OrbitStatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'indigo',
  badgeText,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: OrbitTone;
  badgeText?: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  const iconToneClass =
    tone === 'success'
      ? 'bg-[#238A69]/12 text-[#238A69] dark:text-[#5FD3AB]'
      : tone === 'warning'
        ? 'bg-[#BC7A22]/12 text-[#BC7A22] dark:text-[#F4B860]'
        : tone === 'error'
          ? 'bg-[#D84F63]/12 text-[#D84F63] dark:text-[#FF8C9D]'
          : tone === 'blue'
            ? 'bg-[#3D7BFA]/12 text-[#3D7BFA] dark:text-[#8FB4FF]'
            : tone === 'coral'
              ? 'bg-[#FF8B75]/15 text-[#D25A42] dark:text-[#FF9E8A]'
              : 'bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)]';

  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={`orbit-card rounded-2xl p-4 sm:p-5 text-left transition-colors ${
        onClick
          ? 'hover:border-[var(--orbit-primary)] cursor-pointer orbit-focus-ring w-full'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-[13px] font-medium text-[var(--orbit-text-secondary)] truncate">
            {label}
          </p>
          <p className="orbit-tabular text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--orbit-text)] truncate">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${iconToneClass}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(hint || badgeText) && (
        <div className="mt-3 pt-3 border-t border-[var(--orbit-border)] flex items-center justify-between gap-2">
          <span className="text-[12px] text-[var(--orbit-text-muted)] truncate">
            {hint}
          </span>
          {badgeText && <OrbitBadge tone={tone}>{badgeText}</OrbitBadge>}
        </div>
      )}
    </Tag>
  );
}

export function OrbitFilterChip({
  label,
  active,
  count,
  onClick,
}: {
  label: string;
  active: boolean;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`orbit-focus-ring min-h-[36px] inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
        active
          ? 'bg-[var(--orbit-primary)] border-[var(--orbit-primary)] text-white shadow-xs'
          : 'bg-[var(--orbit-surface)] border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)]'
      }`}
    >
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`orbit-tabular rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
            active
              ? 'bg-white/20 text-white'
              : 'bg-[var(--orbit-surface-2)] text-[var(--orbit-text-secondary)]'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function OrbitEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="orbit-card rounded-2xl border-dashed p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="h-12 w-12 rounded-2xl bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)] flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-[17px] font-semibold text-[var(--orbit-text)]">{title}</h3>
        <p className="text-[13px] text-[var(--orbit-text-secondary)] leading-relaxed">
          {description}
        </p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function OrbitStatusBanner({
  tone = 'info',
  title,
  description,
  action,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'error'
          ? XCircle
          : Info;

  const paletteClass =
    tone === 'success'
      ? 'border-[#238A69]/30 bg-[#238A69]/8 text-[#19634A] dark:text-[#7DE0BE]'
      : tone === 'warning'
        ? 'border-[#BC7A22]/35 bg-[#BC7A22]/10 text-[#8D5710] dark:text-[#F5C57B]'
        : tone === 'error'
          ? 'border-[#D84F63]/35 bg-[#D84F63]/10 text-[#A82E41] dark:text-[#FF9DAB]'
          : 'border-[#3F78D8]/30 bg-[#3F78D8]/8 text-[#2856A3] dark:text-[#9FC0FF]';

  return (
    <div
      className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${paletteClass}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5 min-w-0">
          <p className="text-[13px] font-semibold">{title}</p>
          {description && <p className="text-[12px] opacity-90 leading-relaxed">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function OrbitSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="orbit-card rounded-2xl p-5 space-y-3 animate-pulse"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="h-4 w-48 rounded-lg bg-[var(--orbit-surface-2)]" />
            <div className="h-6 w-20 rounded-full bg-[var(--orbit-surface-2)]" />
          </div>
          <div className="h-3 w-full max-w-xl rounded bg-[var(--orbit-surface-2)]" />
          <div className="h-3 w-2/3 rounded bg-[var(--orbit-surface-2)]" />
        </div>
      ))}
    </div>
  );
}

export function OrbitDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  widthClass = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${widthClass} h-full bg-[var(--orbit-surface)] border-l border-[var(--orbit-border)] shadow-2xl flex flex-col`}
      >
        <div className="px-5 py-4 border-b border-[var(--orbit-border)] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold text-[var(--orbit-text)] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] text-[var(--orbit-text-secondary)] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="orbit-focus-ring h-9 w-9 rounded-xl border border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto orbit-scroll-thin p-5 space-y-4">
          {children}
        </div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function OrbitConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md orbit-card-elevated rounded-2xl p-6 space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-[18px] font-semibold text-[var(--orbit-text)]">{title}</h3>
          <p className="text-[13px] text-[var(--orbit-text-secondary)] leading-relaxed">
            {description}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <OrbitButton variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </OrbitButton>
          <OrbitButton
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => void onConfirm()}
            disabled={busy}
          >
            {busy ? 'Processing...' : confirmLabel}
          </OrbitButton>
        </div>
      </div>
    </div>
  );
}

export const orbitInputClass =
  'orbit-focus-ring w-full min-h-[40px] rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] px-3.5 py-2 text-[14px] text-[var(--orbit-text)] placeholder:text-[var(--orbit-text-muted)] transition-colors';
