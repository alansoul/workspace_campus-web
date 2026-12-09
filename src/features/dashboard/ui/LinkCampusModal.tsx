// campus-web/src/features/dashboard/ui/LinkCampusModal.tsx
'use client';

import React, { useState } from 'react';
import { axiosInstance } from '@/lib/api';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, X, Mail, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface LinkCampusModalProps {
  open: boolean;
  onClose: () => void;
}

export function LinkCampusModal({ open, onClose }: LinkCampusModalProps) {
  const { refreshSession } = useAuthSession();
  const searchParams = useSearchParams();
  const fromRoute = searchParams.get('from') || 'dashboard';

  const [institutionalEmail, setInstitutionalEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'input' | 'otp'>('input');
  const [isLoading, setIsLoading] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [ownershipNotice, setOwnershipNotice] = useState<string | null>(null);

  if (!open) return null;

  const extractReadableError = (err: unknown, fallback: string) => {
    if (err instanceof Error && err.message.trim().length > 0) {
      return err.message;
    }
    return fallback;
  };

  const handleClose = () => {
    setInlineError(null);
    setOwnershipNotice(null);
    onClose();
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setInlineError(null);
    setOwnershipNotice(null);

    try {
      const { data: res } = await axiosInstance.post<{
        message: string;
        universityName?: string;
        existingCampusAccountFound?: boolean;
        alreadyLinkedToSelf?: boolean;
      }>('/auth/campus/link/request', {
        institutionalEmail: institutionalEmail.trim().toLowerCase(),
      });

      if (res.alreadyLinkedToSelf) {
        toast.success(res.message || 'Already linked to this account.');
        await refreshSession();
        handleClose();
        return;
      }

      if (res.existingCampusAccountFound) {
        setOwnershipNotice(
          'This university email already has a Northstar campus profile. Enter the 6-digit OTP from your university mailbox to prove ownership and connect this Gmail across all your devices.',
        );
      }

      toast.success(res.message || 'Verification code sent to your email!');
      setStep('otp');
    } catch (err: unknown) {
      const msg = extractReadableError(
        err,
        'Failed to send verification code.',
      );
      setInlineError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setInlineError(null);

    try {
      await axiosInstance.post('/auth/campus/link/verify', {
        institutionalEmail: institutionalEmail.trim().toLowerCase(),
        otp: otp.trim(),
      });

      // Account type is managed server-side; set client UI hint cookie only
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `account_type=INSTITUTIONAL; path=/; max-age=604800; SameSite=Lax; ${isSecure ? 'Secure;' : ''}`;

      toast.success('Campus email linked successfully! Access granted.');

      // 2. Refresh auth session context
      await refreshSession();

      // 3. Close modal
      handleClose();

      // 4. Transfer smoothly into target workspace without stale modal query
      const targetUrl = fromRoute === 'academics' ? '/academics' : '/dashboard';
      window.location.href = targetUrl;
    } catch (err: unknown) {
      const msg = extractReadableError(
        err,
        'Invalid or expired verification code.',
      );
      setInlineError(msg);
      toast.error(msg);
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] select-none font-['Google_Sans',sans-serif] animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0F1626] shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 relative animate-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-5 top-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 text-[#0B57D0] dark:text-sky-400 mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#E8F0FE] dark:bg-sky-500/15 flex items-center justify-center text-[#1A73E8] dark:text-sky-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Unlock Campus Features
          </h2>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
          Link your official university email (e.g.{' '}
          <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            student@univ.edu.in
          </code>
          ) to unlock Academics, PYQs, and campus sync across all your Gmail sign-ins. Only someone with access to the campus inbox OTP can connect it.
        </p>

        {ownershipNotice && (
          <div className="mb-4 rounded-xl border border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-950/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-blue-800 dark:text-blue-200">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
            <span className="leading-snug">{ownershipNotice}</span>
          </div>
        )}

        {inlineError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-snug">{inlineError}</span>
          </div>
        )}

        {step === 'input' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Official University Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={institutionalEmail}
                  onChange={(e) => {
                    setInstitutionalEmail(e.target.value);
                    if (inlineError) setInlineError(null);
                  }}
                  placeholder="student@iiitnr.ac.in"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !institutionalEmail}
              className="w-full py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white font-medium text-sm transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Sending OTP...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ''));
                  if (inlineError) setInlineError(null);
                }}
                placeholder="123456"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-center tracking-[0.4em] font-mono text-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.length < 6}
              className="w-full py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white font-medium text-sm transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Linking Campus...' : 'Verify Code & Link Campus'}
            </button>

            <button
              type="button"
              onClick={() => {
                setInlineError(null);
                setStep('input');
              }}
              className="w-full py-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer text-center"
            >
              Change email address
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default LinkCampusModal;