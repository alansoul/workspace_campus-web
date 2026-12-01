import { CopilotAttachment, CopilotAttachmentKind } from '../types/copilot.types';

const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'yaml', 'yml', 'toml', 'xml',
  'html', 'css', 'scss', 'js', 'jsx', 'ts', 'tsx', 'py', 'c', 'h', 'cpp', 'hpp',
  'java', 'kt', 'dart', 'go', 'rs', 'sql', 'sh', 'bat', 'ps1', 'log', 'env', 'ini',
]);

function inferKind(file: File): CopilotAttachmentKind {
  const mime = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime === 'application/pdf' || ext === 'pdf' || ext === 'doc' || ext === 'docx' || ext === 'ppt' || ext === 'pptx') {
    return 'document';
  }
  if (TEXT_EXTENSIONS.has(ext) || mime.startsWith('text/')) {
    return ['txt', 'md', 'markdown', 'csv', 'tsv'].includes(ext) ? 'document' : 'code';
  }
  return 'file';
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

async function compressImageToDataUrl(file: File, maxDim = 1280): Promise<string> {
  const raw = await readAsDataUrl(file);
  if (typeof window === 'undefined' || file.size <= 380_000) return raw;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(raw);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

async function extractVideoMetadataAndFrame(
  file: File,
): Promise<{ durationSec?: number; frameDataUrl?: string; previewUrl?: string }> {
  if (typeof window === 'undefined' || typeof URL === 'undefined') return {};
  const previewUrl = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const video = document.createElement('video');
    let settled = false;
    const finish = (payload: { durationSec?: number; frameDataUrl?: string; previewUrl?: string }) => {
      if (settled) return;
      settled = true;
      resolve(payload);
    };

    const timer = window.setTimeout(() => finish({ previewUrl }), 2600);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = previewUrl;

    video.onloadedmetadata = () => {
      const durationSec = Number.isFinite(video.duration) ? Math.round(video.duration) : undefined;
      try {
        video.currentTime = Math.min(0.6, (video.duration || 1) * 0.25);
      } catch {
        window.clearTimeout(timer);
        finish({ durationSec, previewUrl });
      }
    };

    video.onseeked = () => {
      try {
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 360;
        const scale = Math.min(1, 960 / Math.max(vw, vh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vw * scale));
        canvas.height = Math.max(1, Math.round(vh * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frameDataUrl = ctx ? canvas.toDataURL('image/jpeg', 0.8) : undefined;
        window.clearTimeout(timer);
        finish({
          durationSec: Number.isFinite(video.duration) ? Math.round(video.duration) : undefined,
          frameDataUrl,
          previewUrl,
        });
      } catch {
        window.clearTimeout(timer);
        finish({ previewUrl });
      }
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      finish({ previewUrl });
    };
  });
}

export async function processFileToCopilotAttachment(
  file: File,
  threadTitle?: string,
): Promise<CopilotAttachment> {
  const kind = inferKind(file);
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const mimeType = file.type || (kind === 'code' ? 'text/plain' : 'application/octet-stream');
  const base: CopilotAttachment = {
    id,
    name: file.name,
    mimeType,
    kind,
    size: file.size,
    createdAt: new Date().toISOString(),
    threadTitle,
  };

  if (kind === 'image') {
    const dataUrl = await compressImageToDataUrl(file);
    return {
      ...base,
      previewUrl: dataUrl,
      dataUrlOrBase64: dataUrl,
    };
  }

  if (kind === 'video') {
    const { durationSec, frameDataUrl, previewUrl } = await extractVideoMetadataAndFrame(file);
    return {
      ...base,
      previewUrl: previewUrl || frameDataUrl,
      dataUrlOrBase64: frameDataUrl,
      durationSec,
      extractedText: `Video clip "${file.name}" (${durationSec ? `${durationSec}s, ` : ''}${Math.max(1, Math.round(file.size / 1024))} KB). Keyframe image attached for visual inspection.`,
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (kind === 'code' || mimeType.startsWith('text/') || TEXT_EXTENSIONS.has(ext)) {
    const text = await file.text().catch(() => '');
    return {
      ...base,
      extractedText: text.slice(0, 14_000),
    };
  }

  if ((mimeType === 'application/pdf' || mimeType.startsWith('audio/')) && file.size <= 2_400_000) {
    const dataUrl = await readAsDataUrl(file).catch(() => '');
    return {
      ...base,
      dataUrlOrBase64: dataUrl || undefined,
      extractedText:
        mimeType === 'application/pdf'
          ? `PDF Document: "${file.name}" (${Math.max(1, Math.round(file.size / 1024))} KB)`
          : `Audio File: "${file.name}" (${Math.max(1, Math.round(file.size / 1024))} KB)`,
    };
  }

  return {
    ...base,
    extractedText: `Attached ${kind} "${file.name}" (${mimeType}, ${Math.max(1, Math.round(file.size / 1024))} KB).`,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
