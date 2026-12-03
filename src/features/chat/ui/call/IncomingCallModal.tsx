
'use client';

import React from 'react';
import { Phone, PhoneOff, Video, ShieldCheck } from 'lucide-react';
import { IncomingCallData } from '../../hooks/useWebRTCCall';

interface IncomingCallModalProps {
  incomingCall: IncomingCallData;
  onAccept: () => void;
  onReject: () => void;
  getInitials: (name?: string) => string;
}

export function IncomingCallModal({
  incomingCall,
  onAccept,
  onReject,
  getInitials,
}: IncomingCallModalProps) {
  const isVideo = incomingCall.isVideo;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Incoming call"
    >
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#DFDBD2] bg-[#FAF9F6] p-7 text-center text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="relative">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C5EFC0] bg-[#ECF9F1] px-3 py-1.5 text-[11px] font-semibold text-[#008069] shadow-2xs dark:border-[#005C4B] dark:bg-[#111B21] dark:text-[#00A884]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#00A884]" />
            Incoming call
          </div>

          <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#008069] text-2xl font-bold text-white shadow-xl ring-4 ring-[#D9FDD3] dark:bg-[#00A884] dark:text-[#0B141A] dark:ring-[#005C4B]">
            <span className="absolute -inset-2 animate-pulse rounded-full border border-[#00A884]/50" />
            <span className="relative">{getInitials(incomingCall.callerName)}</span>
          </div>

          <h3 className="wrap-break-words text-xl font-bold tracking-tight text-slate-900">
            {incomingCall.callerName}
          </h3>

          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-xs font-medium text-slate-600">
            {isVideo ? (
              <Video className="h-4 w-4 text-[#008069] dark:text-[#00A884]" />
            ) : (
              <Phone className="h-4 w-4 text-emerald-500" />
            )}
            {isVideo ? 'Video call' : 'Voice call'}
          </p>

          <p className="mt-3 text-xs text-slate-500">
            Answer when you’re ready to connect.
          </p>

          <div className="mt-8 flex items-center justify-center gap-8">
            <button
              type="button"
              onClick={onReject}
              className="group flex flex-col items-center gap-2"
              title="Decline"
              aria-label="Decline call"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500 text-white shadow-lg shadow-rose-500/25 transition hover:scale-105 hover:bg-rose-600 active:scale-95">
                <PhoneOff className="h-6 w-6" />
              </span>
              <span className="text-[11px] font-semibold text-slate-600">
                Decline
              </span>
            </button>

            <button
              type="button"
              onClick={onAccept}
              className="group flex flex-col items-center gap-2"
              title="Accept"
              aria-label="Accept call"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition hover:scale-105 hover:bg-emerald-600 active:scale-95">
                {isVideo ? (
                  <Video className="h-6 w-6" />
                ) : (
                  <Phone className="h-6 w-6" />
                )}
              </span>
              <span className="text-[11px] font-semibold text-slate-600">
                Accept
              </span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Campus calling
          </div>
        </div>
      </div>
    </div>
  );
}
