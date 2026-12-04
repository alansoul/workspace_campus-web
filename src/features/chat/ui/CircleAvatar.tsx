'use client';

import React, { useEffect, useState } from 'react';
import { axiosInstance } from '@/lib/api';
import { resolveChatAssetUrl } from '../utils/messageFormat';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  'https://workspace-campus-api.onrender.com';

const avatarBlobCache = new Map<string, string>();
const avatarPendingCache = new Map<string, Promise<string | null>>();

export function notifyAvatarUpdated(avatarUrl: string | null) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('northstar:avatar-updated', { detail: avatarUrl }),
    );
  }
}

async function fetchAuthenticatedAvatarBlob(resolvedUrl: string): Promise<string | null> {
  const cached = avatarBlobCache.get(resolvedUrl);
  if (cached) return cached;

  const inflight = avatarPendingCache.get(resolvedUrl);
  if (inflight) return inflight;

  const task = axiosInstance
    .get<Blob>(resolvedUrl, { responseType: 'blob' })
    .then((res) => {
      if (res.data && res.data.size > 0) {
        const objectUrl = URL.createObjectURL(res.data);
        avatarBlobCache.set(resolvedUrl, objectUrl);
        return objectUrl;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      avatarPendingCache.delete(resolvedUrl);
    });

  avatarPendingCache.set(resolvedUrl, task);
  return task;
}

function computeInitials(name?: string | null, fallback?: string): string {
  if (fallback && fallback.trim()) return fallback.trim().slice(0, 2).toUpperCase();
  if (!name || !name.trim()) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export interface CircleAvatarProps {
  src?: string | null;
  name?: string | null;
  initials?: string;
  sizeClass?: string;
  className?: string;
  alt?: string;
}

export function CircleAvatar({
  src,
  name,
  initials,
  sizeClass = 'h-10 w-10 text-xs',
  className = '',
  alt,
}: CircleAvatarProps) {
  const cleanRaw = src?.trim() || '';
  const resolved = cleanRaw ? resolveChatAssetUrl(cleanRaw, API_URL) : '';
  const isProtectedChatFile =
    resolved.includes('/chat/files/') || resolved.includes('/api/chat/files/');

  const [state, setState] = useState<{
    forUrl: string;
    blobUrl: string | null;
    failed: boolean;
  }>(() => ({
    forUrl: resolved,
    blobUrl: resolved ? avatarBlobCache.get(resolved) ?? null : null,
    failed: false,
  }));

  useEffect(() => {
    if (!resolved || !isProtectedChatFile) return;
    if (avatarBlobCache.has(resolved)) return;

    let active = true;
    void fetchAuthenticatedAvatarBlob(resolved).then((blobUrl) => {
      if (!active) return;
      if (blobUrl) {
        setState({ forUrl: resolved, blobUrl, failed: false });
      }
    });
    return () => {
      active = false;
    };
  }, [resolved, isProtectedChatFile]);

  const current =
    state.forUrl === resolved
      ? state
      : {
          forUrl: resolved,
          blobUrl: resolved ? avatarBlobCache.get(resolved) ?? null : null,
          failed: false,
        };

  const displaySrc = current.blobUrl ?? (isProtectedChatFile ? '' : resolved);
  const label = alt || name || 'User avatar';
  const fallbackText = computeInitials(name, initials);

  const handleImgError = () => {
    if (!resolved) {
      setState({ forUrl: resolved, blobUrl: null, failed: true });
      return;
    }
    if (!current.blobUrl) {
      void fetchAuthenticatedAvatarBlob(resolved).then((blobUrl) => {
        if (blobUrl) {
          setState({ forUrl: resolved, blobUrl, failed: false });
        } else {
          setState({ forUrl: resolved, blobUrl: null, failed: true });
        }
      });
      return;
    }
    setState({ forUrl: resolved, blobUrl: null, failed: true });
  };

  if (displaySrc && !current.failed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full bg-[#008069] shadow-2xs dark:bg-[#00A884] ${sizeClass} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={displaySrc}
          alt={label}
          loading="lazy"
          onError={handleImgError}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={label}
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#008069] font-bold uppercase text-white shadow-2xs dark:bg-[#00A884] dark:text-[#0B141A] ${sizeClass} ${className}`}
    >
      {fallbackText}
    </div>
  );
}
