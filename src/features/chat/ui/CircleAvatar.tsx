'use client';

import React, { useEffect, useState } from 'react';
import { axiosInstance } from '@/lib/api';
import {
  isProtectedChatAssetUrl,
  resolveChatAssetUrl,
  toAxiosAssetPath,
} from '../utils/messageFormat';

const API_URL =
  process.env.NODE_ENV === 'production'
    ? '/api'
    : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const avatarBlobCache = new Map<string, string>();
const avatarPendingCache = new Map<string, Promise<string | null>>();

export function notifyAvatarUpdated(avatarUrl: string | null) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('northstar:avatar-updated', { detail: avatarUrl }),
    );
  }
}

/**
 * Center-crops and compresses an uploaded image file to a crisp 256×256 JPEG
 * data URL (~12–28 KB) so profile pictures persist directly in PostgreSQL
 * across Render redeploys and render with zero extra auth requests.
 */
export async function compressImageToAvatarDataUrl(
  file: File,
  targetSize = 256,
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - minSide) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - minSide) / 2));

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > 130_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    }
    if (dataUrl.length > 140_000) {
      return null;
    }
    return dataUrl;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function fetchAuthenticatedAvatarBlob(resolvedUrl: string): Promise<string | null> {
  if (!isProtectedChatAssetUrl(resolvedUrl)) return null;
  const cached = avatarBlobCache.get(resolvedUrl);
  if (cached) return cached;

  const inflight = avatarPendingCache.get(resolvedUrl);
  if (inflight) return inflight;

  const requestPath = toAxiosAssetPath(resolvedUrl);
  const task = axiosInstance
    .get<Blob>(requestPath, { responseType: 'blob' })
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
