'use client';

import { axiosInstance } from '@/lib/api';

/**
 * Safely opens or downloads an academic PDF, Drive file, image, or stored chat file.
 * Handles authenticated `/api/...` routes via axios blob fetch (preventing CORS/token issues)
 * and opens external HTTPS links cleanly in a new tab.
 */
export async function openOrDownloadAcademicFile(
  rawUrl?: string | null,
  fileName?: string | null,
  preferDownload = false,
): Promise<void> {
  const url = (rawUrl || '').trim();
  if (!url) return;

  const isInternalProtected =
    url.includes('/api/chat/files/') || url.includes('/api/universities/drive/files/');

  if (isInternalProtected) {
    const relativeOrFull = url.startsWith('http') ? url : url.startsWith('/') ? url : `/${url}`;
    const response = await axiosInstance.get<Blob>(relativeOrFull, {
      responseType: 'blob',
    });
    const blobUrl = URL.createObjectURL(response.data);
    if (preferDownload) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName || 'academic-document.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      return;
    }
    const opened = window.open(blobUrl, '_blank', 'noopener,noreferrer');
    if (!opened) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName || 'academic-document.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 120_000);
    return;
  }

  if (preferDownload) {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'document';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}
