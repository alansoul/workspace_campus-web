
'use client';

import React, { useRef, useEffect } from 'react';
import { Phone, Mic, Users, Radio } from 'lucide-react';
import { OnlineMember } from '../hooks/useChat';
import { CircleAvatar } from './CircleAvatar';

interface ChatRosterProps {
  onlineMembers: OnlineMember[];
  isCalling: boolean;
  onEndCall: () => void;
  localStream?: MediaStream | null;
  localStreamRef?: React.MutableRefObject<MediaStream | null> | {
    current: MediaStream | null;
  };
  getInitials: (name?: string) => string;
}

export function ChatRoster({
  onlineMembers,
  isCalling,
  onEndCall,
  localStream,
  localStreamRef,
  getInitials,
}: ChatRosterProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const activeStream = localStream ?? localStreamRef?.current ?? null;
    const videoEl = videoRef.current;

    if (videoEl && activeStream) {
      if (videoEl.srcObject !== activeStream) {
        videoEl.srcObject = activeStream;
      }
      videoEl.play().catch(() => {});
    } else if (videoEl) {
      videoEl.srcObject = null;
    }
  }, [isCalling, localStream, localStreamRef]);

  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-5 border-l border-[#E7E3DC] bg-[#FAF9F6] p-4 dark:border-[#2A3942] dark:bg-[#111B21] lg:flex">
      {isCalling && (
        <section className="rounded-2xl border border-[#C5EFC0] bg-[#ECF9F1] p-3.5 shadow-sm dark:border-[#005C4B] dark:bg-[#182229]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#00A884]" />
              <h3 className="text-xs font-bold text-[#111B21] dark:text-[#E9EDEF]">
                Active Room Call
              </h3>
            </div>

            <button
              type="button"
              onClick={onEndCall}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:bg-rose-500/20 dark:text-rose-300"
              title="End Call"
              aria-label="End call"
            >
              <Phone className="h-4 w-4 rotate-135" />
            </button>
          </div>

          <div className="relative aspect-video overflow-hidden rounded-xl border border-white bg-[#111B21] shadow-sm dark:border-[#2A3942]">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover"
            />

            <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg bg-black/55 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
              <Mic className="h-3 w-3 text-[#00A884]" />
              You
            </div>
          </div>

          <p className="mt-2 text-[11px] text-[#54656F] dark:text-[#8696A0]">
            Your call is in progress.
          </p>
        </section>
      )}

      <section className="chat-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#008069] dark:text-[#00A884]" />
            <h3 className="text-xs font-semibold text-[#54656F] dark:text-[#AEBAC1]">
              Online peers
            </h3>
            <span className="rounded-full bg-[#D9FDD3] px-2 py-0.5 text-[10px] font-bold text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]">
              {onlineMembers.length}
            </span>
          </div>
        </div>

        {onlineMembers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFDBD2] bg-white px-3 py-5 text-center dark:border-[#2A3942] dark:bg-[#202C33]/60">
            <Radio className="mx-auto mb-2 h-5 w-5 text-[#667781]" />
            <p className="text-xs font-medium text-[#3B4A54] dark:text-[#D1D7DB]">
              No other peers online.
            </p>
            <p className="mt-1 text-[11px] text-[#667781] dark:text-[#8696A0]">
              Members will appear here when available.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {onlineMembers.map((member) => (
              <div
                key={member.userId}
                className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#F0F2F5] dark:hover:bg-[#202C33]"
              >
                <div className="relative shrink-0">
                  <CircleAvatar
                    src={member.avatarUrl}
                    name={member.name}
                    initials={getInitials(member.name)}
                    sizeClass="h-10 w-10 text-xs"
                    className="ring-2 ring-white dark:ring-[#111B21]"
                  />
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#00A884] dark:border-[#111B21]" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                    {member.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#008069] dark:text-[#00A884]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00A884]" />
                    Online
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
}
