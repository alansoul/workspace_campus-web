'use client';

import { useEffect, useState } from 'react';
import { axiosInstance } from '@/lib/api';
import { toast } from 'sonner';

const mediaBlobCache = new Map<string, string>();
const mediaPendingCache = new Map<string, Promise<string | null>>();

/**
 * Strips duplicate /api prefix when axiosInstance baseURL already ends with /api
 * (prevents /api/api/chat/files/... 404 errors on production Vercel builds).
 */
export function normalizeAxiosApiPath(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const base = (axiosInstance.defaults.baseURL || '').replace(/\/+$/, '');
      if (base.endsWith('/api') && parsed.pathname.startsWith('/api/')) {
        return `${parsed.pathname.slice(4)}${parsed.search}`;
      }
      return `${parsed.pathname}${parsed.search}`;
    } catch {
      return trimmed;
    }
  }
  const base = (axiosInstance.defaults.baseURL || '').replace(/\/+$/, '');
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (base.endsWith('/api') && withLeadingSlash.startsWith('/api/')) {
    return withLeadingSlash.slice(4);
  }
  return withLeadingSlash;
}

export function isProtectedCampusAssetUrl(url?: string | null): boolean {
  if (!url) return false;
  return (
    url.includes('/api/chat/files/') ||
    url.includes('/api/chat/proxy-file') ||
    url.includes('/api/universities/drive/files/') ||
    url.includes('/chat/files/') ||
    url.includes('/chat/proxy-file')
  );
}

/**
 * React hook resolving protected /api/chat/files/* URLs to authenticated blob object URLs
 * so <img> tags render seamlessly across Vercel proxy and Render backend.
 */
export function useResolvedAcademicMediaUrl(rawUrl?: string | null): string | null {
  const clean = (rawUrl || '').trim();
  const isProtected = Boolean(clean) && isProtectedCampusAssetUrl(clean);
  const [blobEntry, setBlobEntry] = useState<{ src: string; url: string } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    if (!isProtected || !clean || mediaBlobCache.has(clean)) {
      return () => {
        active = false;
      };
    }

    let pending = mediaPendingCache.get(clean);
    if (!pending) {
      const reqPath = normalizeAxiosApiPath(clean);
      pending = axiosInstance
        .get<Blob>(reqPath, { responseType: 'blob' })
        .then((res) => {
          if (res.data && res.data.size > 0) {
            const objUrl = URL.createObjectURL(res.data);
            mediaBlobCache.set(clean, objUrl);
            return objUrl;
          }
          return null;
        })
        .catch(() => null)
        .finally(() => {
          mediaPendingCache.delete(clean);
        });
      mediaPendingCache.set(clean, pending);
    }

    void pending.then((objUrl) => {
      if (active && objUrl) {
        setBlobEntry({ src: clean, url: objUrl });
      }
    });

    return () => {
      active = false;
    };
  }, [clean, isProtected]);

  if (!clean) return null;
  if (!isProtected) return clean;
  const cached = mediaBlobCache.get(clean);
  if (cached) return cached;
  if (blobEntry && blobEntry.src === clean) return blobEntry.url;
  return null;
}

export function shouldProxyExternalAcademicUrl(url: string, forceDownload: boolean): boolean {
  try {
    const parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://northstar.local');
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();
    const isCloudinary = host.endsWith('.cloudinary.com') || host === 'cloudinary.com';
    const isPdfOrRaw = pathLower.endsWith('.pdf') || pathLower.includes('/raw/upload/');
    if (isCloudinary && (isPdfOrRaw || forceDownload)) {
      return true;
    }
    if (forceDownload && (host === 'drive.google.com' || host === 'docs.google.com' || host.endsWith('.r2.cloudflarestorage.com') || host === 'storage.googleapis.com')) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Fetches an authenticated Blob object URL so PDFs & images can be previewed inline
 * without browser cross-origin / Cloudinary raw delivery blocks.
 */
export async function fetchAcademicFileBlobUrl(
  rawUrl?: string | null,
  fileName = 'document.pdf',
): Promise<{ blobUrl: string; mimeType: string } | null> {
  if (!rawUrl || !rawUrl.trim()) return null;
  const url = rawUrl.trim();
  if (url.startsWith('data:') || url.startsWith('blob:')) {
    return { blobUrl: url, mimeType: url.startsWith('data:image/') ? 'image/png' : 'application/pdf' };
  }

  try {
    const useDirectCampusPath = isProtectedCampusAssetUrl(url);
    const useProxy = !useDirectCampusPath && shouldProxyExternalAcademicUrl(url, true);
    if (!useDirectCampusPath && !useProxy) {
      return null;
    }

    const response = useDirectCampusPath
      ? await axiosInstance.get<Blob>(normalizeAxiosApiPath(url), { responseType: 'blob' })
      : await axiosInstance.get<Blob>('/chat/proxy-file', {
          params: { url, name: fileName, download: '0' },
          responseType: 'blob',
        });

    const blob = response.data;
    if (!blob || blob.size === 0) return null;
    const blobUrl = URL.createObjectURL(blob);
    return {
      blobUrl,
      mimeType: blob.type || (fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'),
    };
  } catch {
    return null;
  }
}

/**
 * Opens or downloads a file safely across protected /api/chat/files/*,
 * Cloudinary /raw/upload PDFs, Google Drive proxy URLs, Data URLs, and public HTTPS links.
 */
export async function openOrDownloadAcademicFile(
  rawUrl?: string | null,
  fileName = 'document.pdf',
  forceDownload = false,
): Promise<void> {
  if (!rawUrl || !rawUrl.trim()) {
    toast.info('No attachment file URL is linked to this item yet.');
    return;
  }

  const url = rawUrl.trim();

  if (url.startsWith('data:') || url.startsWith('blob:')) {
    const a = document.createElement('a');
    a.href = url;
    if (forceDownload) {
      a.download = fileName;
    } else {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const useDirectProtected = isProtectedCampusAssetUrl(url);
  const useBackendProxy = !useDirectProtected && shouldProxyExternalAcademicUrl(url, forceDownload);

  if (useDirectProtected || useBackendProxy) {
    try {
      const response = useDirectProtected
        ? await axiosInstance.get<Blob>(normalizeAxiosApiPath(url), {
            params: forceDownload ? { download: '1' } : undefined,
            responseType: 'blob',
          })
        : await axiosInstance.get<Blob>('/chat/proxy-file', {
            params: {
              url,
              name: fileName,
              download: forceDownload ? '1' : '0',
            },
            responseType: 'blob',
          });
      const blob = response.data;
      if (!blob || blob.size === 0) {
        toast.error('Downloaded file is empty.');
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      if (forceDownload) {
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      } else {
        const opened = window.open(objectUrl, '_blank', 'noopener,noreferrer');
        if (!opened) {
          const a = document.createElement('a');
          a.href = objectUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      }
    } catch {
      toast.error('Unable to open attachment. It may require re-syncing or has expired.');
    }
    return;
  }

  if (forceDownload) {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  hellip: '...',
  rupee: '₹',
};

/**
 * Cleans synced Gmail / circular strings of HTML entities (&#8199;, &#65279;, &#847;),
 * zero-width email padding, raw HTML tags, and noisy line breaks.
 */
export function cleanAcademicText(raw?: string | null): string {
  if (!raw) return '';
  let text = String(raw);

  for (let pass = 0; pass < 2; pass += 1) {
    const prev = text;
    text = text
      .replace(/&#(\d+);/g, (_m, dec) => {
        const code = Number(dec);
        if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return ' ';
        if (
          code === 160 ||
          (code >= 8192 && code <= 8207) ||
          code === 847 ||
          code === 65279 ||
          code === 173
        ) {
          return ' ';
        }
        return String.fromCodePoint(code);
      })
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
        const code = parseInt(hex, 16);
        if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return ' ';
        if (
          code === 0xa0 ||
          (code >= 0x2000 && code <= 0x200f) ||
          code === 0x034f ||
          code === 0xfeff
        ) {
          return ' ';
        }
        return String.fromCodePoint(code);
      })
      .replace(/&([a-zA-Z]+);/g, (full, name) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
    if (text === prev) break;
  }

  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(
      /[\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u2000-\u200F\u202A-\u202F\u205F-\u206F\u2800\u3164\uFEFF]/g,
      ' ',
    )
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/^>+\s?/, '').replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function computeIiitSubjectCredits(
  subjectName: string,
  code = '',
  weeklyHours = 4,
): number {
  const n = `${subjectName} ${code}`.toLowerCase();
  if (/\b(music|yoga|sports|nss|ncc|audit|club|co-?curricular)\b|\b(ms101|yg101|cl101|cl102)\b/i.test(n)) {
    return 0;
  }
  if (/\b(entrepreneurship|seminar|colloquium|ethics|environmental|en101|hs102)\b/i.test(n)) {
    return 1;
  }
  if (/\b(workshop|internet of things|iot|international language|ilc|communication skill|cs102|cs103|it101|it102|il101|hs101)\b/i.test(n)) {
    return 2;
  }
  if (/\b(digital electronics|verilog|de101|ec101|management|economics)\b/i.test(n)) {
    return 3;
  }
  if (/\b(linear algebra|calcul[au]s|programming with c|data structure|operating system|dbms|database|algorithm|computer network|discrete|probability|ma101|ma102|cs101|cs2\d\d|ds\d\d\d|ai\d\d\d)\b/i.test(n)) {
    return 4;
  }
  if (weeklyHours <= 1) return 1;
  if (weeklyHours === 2) return 2;
  if (weeklyHours === 3) return 3;
  return 4;
}

export function parseAcademicDateTimestamp(dateStr?: string): number {
  if (!dateStr) return Number.MAX_SAFE_INTEGER;
  const iso = dateStr.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) {
    const t = Date.parse(iso[1]);
    if (!Number.isNaN(t)) return t;
  }
  const direct = Date.parse(dateStr);
  if (!Number.isNaN(direct)) return direct;
  return Number.MAX_SAFE_INTEGER;
}

export function getNextUpcomingExam<T extends { dateStr?: string }>(
  exams: T[],
): T | null {
  if (!exams || exams.length === 0) return null;
  const sorted = [...exams].sort(
    (a, b) => parseAcademicDateTimestamp(a.dateStr) - parseAcademicDateTimestamp(b.dateStr),
  );
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const upcoming = sorted.find((ex) => {
    const ts = parseAcademicDateTimestamp(ex.dateStr);
    if (ts === Number.MAX_SAFE_INTEGER) return true;
    return ts >= todayStart.getTime();
  });
  return upcoming || sorted[sorted.length - 1] || sorted[0] || null;
}
