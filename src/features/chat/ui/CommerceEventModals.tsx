'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  IndianRupee,
  Loader2,
  MapPin,
  QrCode,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ChatEventCardSummary,
  ChatPaymentRequestSummary,
  ChatWallpaperThemeId,
  EventRsvpResponse,
} from '../types/chat.types';
import { openRazorpayCheckout } from '@/features/freelance/services/gatewayCheckout';

export const CHAT_WALLPAPER_THEMES: Record<
  ChatWallpaperThemeId,
  {
    id: ChatWallpaperThemeId;
    label: string;
    swatch: string;
    lightCanvas: string;
    darkCanvas: string;
  }
> = {
  default: {
    id: 'default',
    label: 'Default Sand',
    swatch: '#EFEAE2',
    lightCanvas: 'bg-[#EFEAE2]',
    darkCanvas: 'bg-[#0B141A]',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Slate',
    swatch: '#1E293B',
    lightCanvas: 'bg-gradient-to-br from-slate-100 via-slate-200/80 to-indigo-100/60',
    darkCanvas: 'bg-gradient-to-br from-[#090E1A] via-[#0F172A] to-[#111827]',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Forest',
    swatch: '#008069',
    lightCanvas: 'bg-gradient-to-br from-[#E6F7F0] via-[#EEF9F4] to-[#E1F3EC]',
    darkCanvas: 'bg-gradient-to-br from-[#071C17] via-[#0A251F] to-[#0B141A]',
  },
  indigo: {
    id: 'indigo',
    label: 'Royal Indigo',
    swatch: '#4F46E5',
    lightCanvas: 'bg-gradient-to-br from-indigo-50 via-violet-50/70 to-sky-50',
    darkCanvas: 'bg-gradient-to-br from-[#0E1029] via-[#131636] to-[#0B141A]',
  },
  sunset: {
    id: 'sunset',
    label: 'Warm Sunset',
    swatch: '#EA580C',
    lightCanvas: 'bg-gradient-to-br from-amber-50 via-orange-50/70 to-rose-50/60',
    darkCanvas: 'bg-gradient-to-br from-[#1C1210] via-[#211412] to-[#0B141A]',
  },
};

function ScannableUpiQr({ payload }: { payload: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(payload, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#111B21', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [payload]);

  if (!dataUrl) {
    return (
      <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-white text-[11px] text-[#667781] shadow-inner">
        <Loader2 className="h-4 w-4 animate-spin text-[#008069]" />
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={dataUrl}
      alt="Scannable UPI payment QR code"
      className="h-36 w-36 rounded-xl bg-white p-1.5 shadow-inner"
    />
  );
}

export function PaymentRequestCard({
  payment,
  currentUserId,
  onSubmitUtr,
  onMarkPaid,
  onRejectUtr,
  onCreateGatewayOrder,
  onCaptureSandboxGateway,
  onCancel,
}: {
  payment: ChatPaymentRequestSummary;
  currentUserId?: string;
  onSubmitUtr?: (paymentId: string, utrNumber: string) => Promise<unknown>;
  onMarkPaid?: (paymentId: string) => Promise<unknown>;
  onRejectUtr?: (paymentId: string) => Promise<unknown>;
  onCreateGatewayOrder?: (
    paymentId: string,
    provider?: 'RAZORPAY_ROUTE' | 'CASHFREE_EASY_SPLIT',
  ) => Promise<{
    paymentRequest: ChatPaymentRequestSummary;
    order: {
      provider: string;
      providerOrderId: string;
      isSandbox: boolean;
      checkoutPayload: Record<string, unknown>;
    };
  }>;
  onCaptureSandboxGateway?: (paymentId: string) => Promise<unknown>;
  onCancel?: (paymentId: string) => Promise<unknown>;
}) {
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [utrError, setUtrError] = useState<string | null>(null);
  const [sandboxOrderReady, setSandboxOrderReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const isPending = payment.status === 'PENDING';
  const isVerifying = payment.status === 'VERIFICATION_PENDING';
  const isPaid = payment.status === 'PAID';
  const isCancelled = payment.status === 'CANCELLED';
  const isRequester = Boolean(currentUserId && payment.requesterId === currentUserId);

  const handleCopyUpi = () => {
    void navigator.clipboard?.writeText(payment.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitUtr) return;
    const cleaned = utrInput.trim().replace(/\s+/g, '');
    if (!/^[A-Za-z0-9]{8,32}$/.test(cleaned)) {
      setUtrError('Enter a valid 8–32 character UPI UTR / Reference ID.');
      return;
    }
    setUtrError(null);
    setBusy(true);
    try {
      await onSubmitUtr(payment.id, cleaned);
      setUtrInput('');
    } catch {
      setUtrError('Could not submit UTR. Please retry.');
    } finally {
      setBusy(false);
    }
  };

  const handleGatewayCheckout = async () => {
    if (!onCreateGatewayOrder) return;
    setBusy(true);
    setUtrError(null);
    try {
      const res = await onCreateGatewayOrder(payment.id, 'RAZORPAY_ROUTE');
      if (!res.order.isSandbox) {
        const keyId = String(res.order.checkoutPayload?.keyId || '');
        const launched = await openRazorpayCheckout({
          keyId,
          orderId: res.order.providerOrderId,
          amountMinor: payment.amountPaise,
          currency: payment.currency || 'INR',
          name: 'Northstar Circle',
          description: payment.note || `Payment to ${payment.payeeName}`,
        });
        if (!launched) {
          setUtrError('Could not load Razorpay Checkout popup.');
        }
      } else {
        setSandboxOrderReady(true);
      }
    } catch {
      setUtrError('Unable to initialize gateway checkout.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid={`payment-card-${payment.id}`}
      className="mb-1 w-76 max-w-full overflow-hidden rounded-xl border border-[#C5EFC0] bg-white text-[#111B21] shadow-2xs dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]"
    >
      <div className="flex items-center justify-between bg-[#008069] px-3 py-2 text-white dark:bg-[#005C4B]">
        <div className="flex items-center gap-1.5 text-[11px] font-bold">
          <IndianRupee className="h-3.5 w-3.5" />
          <span>UPI / Verified Payment</span>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
            isPaid
              ? 'bg-emerald-200 text-emerald-950'
              : isVerifying
                ? 'bg-amber-200 text-amber-950'
                : isCancelled
                  ? 'bg-rose-200 text-rose-950'
                  : 'bg-white/20 text-white'
          }`}
        >
          {isVerifying ? 'VERIFYING UTR' : payment.status}
        </span>
      </div>

      <div className="space-y-2.5 p-3">
        <div>
          <p className="text-xl font-extrabold tracking-tight text-[#111B21] dark:text-[#E9EDEF]">
            ₹{payment.amountRupees}
          </p>
          <p className="text-xs font-semibold text-[#3B4A54] dark:text-[#D1D7DB]">
            {payment.payeeName}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#667781] dark:text-[#8696A0]">
            <span className="truncate font-mono">{payment.upiId}</span>
            <button
              type="button"
              onClick={handleCopyUpi}
              title="Copy UPI ID"
              className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold text-[#008069] hover:bg-[#ECF9F1] dark:text-[#00A884] dark:hover:bg-[#182229]"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {payment.note && (
          <p className="rounded-lg bg-[#F7F5F0] px-2.5 py-1.5 text-[11px] text-[#3B4A54] dark:bg-[#202C33] dark:text-[#D1D7DB]">
            {payment.note}
          </p>
        )}

        {payment.escrowContractId && (
          <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <ShieldCheck className="h-3 w-3" />
            <span>Escrow Ref: {payment.escrowContractId}</span>
          </div>
        )}

        {payment.utrNumber && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[10.5px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
            <span className="font-bold">Submitted UTR:</span>{' '}
            <span className="font-mono">{payment.utrNumber}</span>
          </div>
        )}

        {isPaid && payment.verifiedMethod && (
          <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            <span>
              {payment.verifiedMethod === 'RAZORPAY_WEBHOOK'
                ? 'Verified via Razorpay Webhook'
                : payment.verifiedMethod === 'CASHFREE_WEBHOOK'
                  ? 'Verified via Cashfree Webhook'
                  : payment.verifiedMethod === 'SANDBOX_GATEWAY'
                    ? 'Verified via Sandbox Gateway'
                    : 'Confirmed by Payee'}
            </span>
          </div>
        )}

        {showQr && (
          <div className="flex flex-col items-center gap-1.5 rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-2.5 dark:border-[#2A3942] dark:bg-[#182229]">
            <ScannableUpiQr payload={payment.upiUri} />
            <p className="text-center text-[10px] text-[#667781] dark:text-[#8696A0]">
              Scan with GPay / PhonePe / Paytm / BHIM to pay directly
            </p>
          </div>
        )}

        {(isPending || isVerifying) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <a
              href={payment.upiUri}
              onClick={(e) => {
                const isMobileUa =
                  typeof navigator !== 'undefined' &&
                  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
                if (!isMobileUa) {
                  e.preventDefault();
                  setShowQr(true);
                  setUtrError(
                    'Desktop browsers cannot launch Paytm/GPay directly — scan the QR above with your phone UPI app, or use Gateway Checkout below.',
                  );
                }
              }}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#008069] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#017561] dark:bg-[#00A884] dark:text-[#0B141A]"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Pay via UPI</span>
            </a>
            <button
              type="button"
              onClick={() => setShowQr((v) => !v)}
              title="Toggle scannable UPI QR"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DFDBD2] px-2 py-1.5 text-[11px] font-semibold text-[#3B4A54] hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:text-[#D1D7DB] dark:hover:bg-[#202C33]"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>{showQr ? 'Hide QR' : 'Scan QR'}</span>
            </button>
          </div>
        )}

        {/* Payer 2-Step UTR Proof Submission + Optional Gateway Checkout */}
        {(isPending || isVerifying) && !isRequester && (
          <div className="space-y-2 border-t border-[#EFECE6] pt-2 dark:border-[#2A3942]">
            {onSubmitUtr && (
              <form onSubmit={handleSubmitUtr} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="Enter 12-digit UPI UTR"
                  aria-label="Enter 12-digit UPI UTR"
                  className="min-w-0 flex-1 rounded-lg border border-[#DFDBD2] bg-[#FAF9F6] px-2 py-1 text-[11px] outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="shrink-0 cursor-pointer rounded-lg bg-[#ECF9F1] px-2.5 py-1 text-[10.5px] font-semibold text-[#008069] hover:bg-[#D9FDD3] disabled:opacity-50 dark:bg-[#005C4B]/50 dark:text-[#D9FDD3]"
                >
                  Submit UTR
                </button>
              </form>
            )}
            {onCreateGatewayOrder && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGatewayCheckout()}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-300"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Pay via Razorpay Gateway</span>
              </button>
            )}
            {(sandboxOrderReady || payment.gatewayOrderId) &&
              onCaptureSandboxGateway && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onCaptureSandboxGateway(payment.id);
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-[10.5px] font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Complete Sandbox Gateway Test</span>
                </button>
              )}
          </div>
        )}

        {/* Payee-only Confirmation & Cancel Controls */}
        {(isPending || isVerifying) && isRequester && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EFECE6] pt-2 dark:border-[#2A3942]">
            {onMarkPaid && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onMarkPaid(payment.id);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#ECF9F1] px-2.5 py-1 text-[11px] font-semibold text-[#008069] hover:bg-[#D9FDD3] disabled:opacity-50 dark:bg-[#005C4B]/40 dark:text-[#D9FDD3]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Confirm Received</span>
              </button>
            )}
            {isVerifying && onRejectUtr && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onRejectUtr(payment.id);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50 dark:text-amber-300"
              >
                <span>Reject UTR</span>
              </button>
            )}
            {onCancel && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onCancel(payment.id);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        )}

        {utrError && <p className="text-[10.5px] font-medium text-rose-600">{utrError}</p>}
      </div>
    </div>
  );
}

export function ChatEventCardView({
  event,
  onRsvp,
}: {
  event: ChatEventCardSummary;
  onRsvp?: (eventId: string, response: EventRsvpResponse) => Promise<unknown>;
}) {
  const [busyResp, setBusyResp] = useState<EventRsvpResponse | null>(null);
  const startsDate = new Date(event.startsAt);
  const monthLabel = Number.isNaN(startsDate.getTime())
    ? 'EVENT'
    : startsDate.toLocaleDateString([], { month: 'short' }).toUpperCase();
  const dayLabel = Number.isNaN(startsDate.getTime())
    ? '•'
    : String(startsDate.getDate());
  const timeLabel = Number.isNaN(startsDate.getTime())
    ? event.startsAt
    : startsDate.toLocaleString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const handleRsvp = async (resp: EventRsvpResponse) => {
    if (!onRsvp) return;
    setBusyResp(resp);
    try {
      await onRsvp(event.id, resp);
    } finally {
      setBusyResp(null);
    }
  };

  return (
    <div
      data-testid={`event-card-${event.id}`}
      className="mb-1 w-72 max-w-full overflow-hidden rounded-xl border border-[#DFDBD2] bg-white text-[#111B21] shadow-2xs dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]"
    >
      <div className="flex items-start gap-2.5 p-3">
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
          <span className="text-[9px] font-bold tracking-wider">{monthLabel}</span>
          <span className="text-base font-extrabold leading-none">{dayLabel}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Campus Event
          </p>
          <p className="truncate text-xs font-bold">{event.title}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#54656F] dark:text-[#AEBAC1]">
            <Clock className="h-3 w-3 shrink-0" />
            <span className="truncate">{timeLabel}</span>
          </p>
          {event.location && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#54656F] dark:text-[#AEBAC1]">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
        </div>
      </div>

      {event.description && (
        <p className="border-t border-[#EFECE6] px-3 py-2 text-[11px] text-[#3B4A54] dark:border-[#2A3942] dark:text-[#D1D7DB]">
          {event.description}
        </p>
      )}

      <div className="grid grid-cols-3 gap-1.5 border-t border-[#EFECE6] bg-[#FAF9F6] p-2 dark:border-[#2A3942] dark:bg-[#182229]">
        {(
          [
            { id: 'GOING', label: 'Going', count: event.goingCount },
            { id: 'MAYBE', label: 'Maybe', count: event.maybeCount },
            { id: 'DECLINED', label: "Can't Go", count: event.declinedCount },
          ] as const
        ).map((opt) => {
          const active = event.myResponse === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!onRsvp || busyResp !== null}
              onClick={() => void handleRsvp(opt.id)}
              className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition disabled:opacity-60 ${
                active
                  ? 'border-[#008069] bg-[#008069] text-white dark:border-[#00A884] dark:bg-[#00A884] dark:text-[#0B141A]'
                  : 'border-[#DFDBD2] bg-white text-[#3B4A54] hover:bg-[#ECF9F1] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#D1D7DB] dark:hover:bg-[#2A3942]'
              }`}
            >
              {opt.label} ({opt.count})
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PaymentRequestModal({
  defaultPayeeName,
  onClose,
  onSubmit,
}: {
  defaultPayeeName?: string;
  onClose: () => void;
  onSubmit: (payload: {
    upiId: string;
    payeeName: string;
    amountPaise: number;
    note?: string;
    escrowContractId?: string;
  }) => Promise<unknown>;
}) {
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState(defaultPayeeName || '');
  const [amountRupees, setAmountRupees] = useState('250');
  const [note, setNote] = useState('');
  const [escrowContractId, setEscrowContractId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUpi = upiId.trim();
    const cleanPayee = payeeName.trim();
    const rupees = Number(amountRupees);
    if (!/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,32}$/.test(cleanUpi)) {
      setError('Enter a valid UPI ID (e.g. aarav@okaxis).');
      return;
    }
    if (!cleanPayee) {
      setError('Payee name is required.');
      return;
    }
    if (!Number.isFinite(rupees) || rupees < 1 || rupees > 500000) {
      setError('Amount must be between ₹1 and ₹5,00,000.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        upiId: cleanUpi,
        payeeName: cleanPayee,
        amountPaise: Math.round(rupees * 100),
        note: note.trim() || undefined,
        escrowContractId: escrowContractId.trim() || undefined,
      });
    } catch {
      setError('Failed to send UPI payment request.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#DFDBD2] bg-white p-5 text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#008069] text-white">
              <IndianRupee className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold">Request UPI / Escrow Payment</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="cursor-pointer rounded-full p-1 text-[#667781] hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
              UPI ID (VPA)
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="name@okaxis or student@upi"
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
                Payee Name
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
                Amount (₹ INR)
              </label>
              <input
                type="number"
                min={1}
                max={500000}
                step="0.01"
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
              Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Hackathon snacks split / Milestone #1"
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
              Freelance Escrow Ref (optional)
            </label>
            <input
              type="text"
              value={escrowContractId}
              onChange={(e) => setEscrowContractId(e.target.value)}
              placeholder="escrow-contract-id"
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#008069] px-4 py-2 text-xs font-semibold text-white hover:bg-[#017561] disabled:opacity-50 dark:bg-[#00A884] dark:text-[#0B141A]"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Send Payment Card</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EventCreatorModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description?: string;
    location?: string;
    startsAt: string;
  }) => Promise<unknown>;
}) {
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState(() => {
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Event title is required.');
      return;
    }
    const parsed = new Date(startsAt);
    if (Number.isNaN(parsed.getTime())) {
      setError('Pick a valid start date and time.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        startsAt: parsed.toISOString(),
        location: location.trim() || undefined,
        description: description.trim() || undefined,
      });
    } catch {
      setError('Failed to create event card.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#DFDBD2] bg-white p-5 text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white">
              <Calendar className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold">Create Campus Event Card</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event modal"
            className="cursor-pointer rounded-full p-1 text-[#667781] hover:bg-[#F0F2F5] dark:hover:bg-[#2A3942]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
              Event Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="DSA Study Jam / Pitch Night"
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-[#2A3942] dark:bg-[#111B21]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
                Date & Time
              </label>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-[#2A3942] dark:bg-[#111B21]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Auditorium / Room 204"
                className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-[#2A3942] dark:bg-[#111B21]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#54656F] dark:text-[#AEBAC1]">
              Details (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Bring laptops and slides..."
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-[#2A3942] dark:bg-[#111B21]"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Post Event Card</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
