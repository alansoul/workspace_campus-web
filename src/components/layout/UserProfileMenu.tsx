// src/components/layout/UserProfileMenu.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { circleApi } from '@/features/chat/services/circle.api';

export function UserProfileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const { user, logout } = useAuthSession();
  const initialAvatar =
    (user as { avatarUrl?: string | null } | null | undefined)?.avatarUrl ?? null;
  const [avatarOverride, setAvatarOverride] = useState<string | null | undefined>(
    undefined,
  );
  const avatarUrl = avatarOverride !== undefined ? avatarOverride : initialAvatar;

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    if (!initialAvatar) {
      void circleApi
        .getMe()
        .then((me) => {
          if (active && me?.user?.avatarUrl) {
            setAvatarOverride(me.user.avatarUrl);
          }
        })
        .catch(() => null);
    }
    const onAvatarUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<string | null>).detail;
      setAvatarOverride(detail ?? null);
    };
    window.addEventListener('northstar:avatar-updated', onAvatarUpdated);
    return () => {
      active = false;
      window.removeEventListener('northstar:avatar-updated', onAvatarUpdated);
    };
  }, [user?.id, initialAvatar]);

  if (!user) return null;

  const displayName = user.name?.trim() || user.fullName?.trim() || '';
  const initials = displayName
    ? displayName
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : user.email[0].toUpperCase();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center hover:opacity-90 transition shadow-xs cursor-pointer"
        aria-label="User Account Menu"
      >
        <CircleAvatar
          src={avatarUrl}
          name={displayName || user.email}
          initials={initials}
          sizeClass="w-8 h-8 text-xs"
          className="!bg-blue-600 dark:!bg-blue-600 !text-white"
        />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-2xl z-50 text-slate-200 animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <CircleAvatar
                src={avatarUrl}
                name={displayName || user.email}
                initials={initials}
                sizeClass="w-10 h-10 text-sm"
                className="!bg-blue-600 dark:!bg-blue-600 !text-white"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{displayName || 'Campus Member'}</p>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
            </div>

            <div className="py-3 space-y-1">
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Institution</p>
              <p className="text-xs text-white font-medium truncate">
                {user.universityName || 'Independent Workspace'}
              </p>
              <span className="inline-block px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-semibold mt-1">
                {user.role}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={async () => {
                  setIsOpen(false);
                  try {
                    await logout();
                  } finally {
                    // Flush all cached campus data and force clean login state
                    localStorage.clear();
                    sessionStorage.clear();
                    router.push('/login');
                    router.refresh();
                  }
                }}
                className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg font-medium transition cursor-pointer flex items-center justify-between"
              >
                <span>Sign out</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}