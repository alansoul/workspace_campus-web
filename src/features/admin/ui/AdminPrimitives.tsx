'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export function AdminCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-[0_6px_24px_-16px_rgba(16,16,16,0.12)] ${className}`}
    >
      {children}
    </div>
  );
}

export function AdminKpiTile({
  label,
  value,
  sublabel,
  icon: Icon,
  highlight = false,
  tone = 'neutral',
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  sublabel?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
  tone?: 'neutral' | 'emerald' | 'amber' | 'rose';
  onClick?: () => void;
}) {
  const valueToneClass =
    tone === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'amber'
        ? 'text-amber-700 dark:text-amber-400'
        : tone === 'rose'
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-[#101010] dark:text-white';

  const content = (
    <div
      className={`rounded-2xl border p-4 transition-all text-left h-full ${
        highlight
          ? 'border-[#101010] bg-[#D4FF52] text-[#101010] dark:border-[#D4FF52]'
          : 'border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-[#101010]/30 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`text-xs font-medium ${
            highlight ? 'text-[#101010]/80' : 'text-[#666666] dark:text-slate-400'
          }`}
        >
          {label}
        </span>
        <span
          className={`inline-flex h-7 w-7 items-center justify-center rounded-xl ${
            highlight
              ? 'bg-[#101010]/10 text-[#101010]'
              : 'bg-[#F5F5F5] dark:bg-slate-800 text-[#101010] dark:text-slate-300'
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>
      <p
        className={`mt-2.5 text-2xl font-bold tracking-tight tabular-nums leading-none ${
          highlight ? 'text-[#101010]' : valueToneClass
        }`}
      >
        {value}
      </p>
      {sublabel ? (
        <p
          className={`mt-1.5 text-[11px] font-medium ${
            highlight ? 'text-[#101010]/75' : 'text-[#858585] dark:text-slate-400'
          }`}
        >
          {sublabel}
        </p>
      ) : null}
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left cursor-pointer">
        {content}
      </button>
    );
  }
  return content;
}

export function AdminStatusBadge({ status }: { status: string }) {
  const norm = status.toUpperCase();
  let cls = 'bg-[#F5F5F5] text-[#404040] border-[#E6E6E6] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

  if (
    ['ACTIVE', 'VERIFIED', 'SETTLED', 'CAPTURED', 'PROCESSED', 'MATCHED', 'RESOLVED', 'RESOLVED_RELEASE', 'COMPLETED', 'ACTIONED', 'OK'].includes(
      norm,
    )
  ) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
  } else if (
    ['PENDING', 'OPEN', 'UNDER_REVIEW', 'REQUESTED', 'PROCESSING', 'IN_PROGRESS', 'INITIATED', 'RESTRICTED'].includes(
      norm,
    )
  ) {
    cls = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
  } else if (
    ['SUSPENDED', 'BANNED', 'REJECTED', 'FAILED', 'MODERATED', 'REFUNDED', 'RESOLVED_REFUND', 'MISMATCH', 'DEACTIVATED'].includes(
      norm,
    )
  ) {
    cls = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${cls}`}
    >
      {norm.replace(/_/g, ' ')}
    </span>
  );
}

export function AdminSectionHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
      <div>
        <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#101010] dark:text-white">
          {title}
        </h2>
        <p className="text-xs text-[#666666] dark:text-slate-400 mt-0.5">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <AdminCard className="p-8 text-center">
      <p className="text-sm font-semibold text-[#101010] dark:text-white">{title}</p>
      <p className="text-xs text-[#858585] dark:text-slate-400 mt-1 max-w-md mx-auto">
        {description}
      </p>
    </AdminCard>
  );
}

export function AdminSlideOverDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-xl bg-white dark:bg-[#0B1120] border-l border-[#E6E6E6] dark:border-slate-800 h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E6E6E6] dark:border-slate-800 pb-4">
          <div className="min-w-0">
            <h3 className="font-serif text-lg font-semibold text-[#101010] dark:text-white truncate">
              {title}
            </h3>
            {subtitle ? (
              <p className="text-xs text-[#666666] dark:text-slate-400 mt-0.5 truncate">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 p-1.5 text-[#666666] hover:text-[#101010] dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </aside>
    </div>
  );
}

export function AdminReasonModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm action',
  tone = 'dark',
  placeholder = 'Provide an explicit audit reason (logged permanently)...',
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'dark' | 'danger';
  placeholder?: string;
  onConfirm: (reason: string) => Promise<void> | void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) return;
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      setReason('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4 shadow-2xl"
      >
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#101010] dark:text-white">
            {title}
          </h3>
          <p className="text-xs text-[#666666] dark:text-slate-400 mt-1">{description}</p>
        </div>
        <textarea
          required
          minLength={3}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 p-3 text-xs text-[#101010] dark:text-white outline-none focus:border-[#101010]"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#666666] dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || reason.trim().length < 3}
            className={`rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
              tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#101010] hover:bg-black dark:bg-[#D4FF52] dark:text-[#101010]'
            }`}
          >
            {busy ? 'Applying...' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
