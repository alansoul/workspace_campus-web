'use client';

import React, { useMemo, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  FileAudio,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  FolderOpen,
  FolderUp,
  Globe,
  HardDrive,
  Image as ImageIcon,
  Link2,
  Loader2,
  Paperclip,
  Plus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { workflowV2Service } from '../../services/workflowV2.service';
import { getApiErrorMessage } from '../../services/northstar.service';

export type DeliverableItemKind =
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'document'
  | 'archive'
  | 'code'
  | 'link'
  | 'folder'
  | 'other';

export interface DeliverableFileRef {
  name: string;
  url: string;
  relativePath?: string;
  mimeType?: string;
  size?: number;
  kind?: DeliverableItemKind;
  provider?: string;
}

const SAFE_URL_PREFIX = /^https?:\/\//i;
const PLACEHOLDER_URL_FRAGMENTS = [
  'drive.google.com/example-',
  'example.com/',
  'example.org/',
  'placeholder.invalid',
];

export function isPlaceholderDeliverableUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  if (!SAFE_URL_PREFIX.test(lower)) return true;
  return PLACEHOLDER_URL_FRAGMENTS.some((frag) => lower.includes(frag));
}
const IMAGE_RE = /(\.(?:png|jpe?g|webp|gif|svg|avif|bmp|heic|tiff?)(?:[?#].*)?$|\/image\/upload\/)/i;
const VIDEO_RE = /\.(?:mp4|webm|mov|m4v|mkv|avi|mpeg|mpg|3gp)(?:[?#].*)?$/i;
const AUDIO_RE = /\.(?:mp3|wav|m4a|aac|ogg|oga|opus|flac|wma|aiff)(?:[?#].*)?$/i;
const PDF_RE = /\.pdf(?:[?#].*)?$/i;
const ARCHIVE_RE = /\.(?:zip|rar|7z|tar|gz|tgz|bz2|xz)(?:[?#].*)?$/i;
const DOC_RE = /\.(?:docx?|xlsx?|pptx?|odt|ods|odp|csv|tsv|rtf|txt|md|pages|numbers|key|epub)(?:[?#].*)?$/i;
const CODE_RE = /\.(?:json|xml|ya?ml|sql|ipynb|html|css|scss|jsx?|tsx?|py|java|kt|swift|dart|go|rs|cpp?|h|php|rb|srt|vtt|ass|psd|ai|fig|sketch|xd|prproj|aep|blend|glb|gltf|obj|stl|apk|ipa)(?:[?#].*)?$/i;

function matchesHost(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function detectLinkProvider(url: string): {
  label: string;
  isFolderLink?: boolean;
} {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (matchesHost(host, 'drive.google.com')) {
      return {
        label: path.includes('/folders/') ? 'Google Drive Folder' : 'Google Drive',
        isFolderLink: path.includes('/folders/'),
      };
    }
    if (matchesHost(host, 'docs.google.com')) {
      if (path.includes('/spreadsheets/')) return { label: 'Google Sheets' };
      if (path.includes('/presentation/')) return { label: 'Google Slides' };
      return { label: 'Google Docs' };
    }
    if (matchesHost(host, 'figma.com')) return { label: 'Figma' };
    if (matchesHost(host, 'github.com')) return { label: 'GitHub' };
    if (matchesHost(host, 'youtube.com') || matchesHost(host, 'youtu.be')) return { label: 'YouTube' };
    if (matchesHost(host, 'loom.com')) return { label: 'Loom Video' };
    if (matchesHost(host, 'vimeo.com')) return { label: 'Vimeo' };
    if (matchesHost(host, 'dropbox.com')) return { label: 'Dropbox' };
    if (
      matchesHost(host, 'onedrive.live.com') ||
      matchesHost(host, '1drv.ms') ||
      matchesHost(host, 'sharepoint.com')
    ) {
      return { label: 'OneDrive' };
    }
    if (matchesHost(host, 'notion.so') || matchesHost(host, 'notion.site')) return { label: 'Notion' };
    if (matchesHost(host, 'canva.com')) return { label: 'Canva' };
    if (matchesHost(host, 'res.cloudinary.com') || path.includes('/api/chat/files/')) {
      return { label: 'Uploaded File' };
    }
    return { label: host.replace(/^www\./, '') };
  } catch {
    return { label: 'External Link' };
  }
}

export function classifyDeliverableRef(item: DeliverableFileRef): DeliverableFileRef & {
  resolvedKind: DeliverableItemKind;
  providerLabel: string;
} {
  const probe = `${item.relativePath || ''} ${item.name || ''} ${item.url || ''}`;
  const providerInfo = detectLinkProvider(item.url);

  let resolvedKind: DeliverableItemKind = item.kind || 'other';
  if (!item.kind || item.kind === 'other') {
    if (providerInfo.isFolderLink) resolvedKind = 'folder';
    else if (PDF_RE.test(probe) || item.mimeType === 'application/pdf') resolvedKind = 'pdf';
    else if (AUDIO_RE.test(probe) || item.mimeType?.startsWith('audio/')) resolvedKind = 'audio';
    else if (VIDEO_RE.test(probe) || item.mimeType?.startsWith('video/')) resolvedKind = 'video';
    else if (IMAGE_RE.test(probe) || item.mimeType?.startsWith('image/')) resolvedKind = 'image';
    else if (ARCHIVE_RE.test(probe)) resolvedKind = 'archive';
    else if (DOC_RE.test(probe)) resolvedKind = 'document';
    else if (CODE_RE.test(probe)) resolvedKind = 'code';
    else if (providerInfo.label !== 'Uploaded File') resolvedKind = 'link';
    else resolvedKind = 'other';
  }

  return {
    ...item,
    resolvedKind,
    providerLabel: item.provider || providerInfo.label,
  };
}

export function parseDeliverableRefs(
  rawNotes?: string | null,
  structuredRefs?: unknown,
): {
  summaryText: string;
  items: Array<DeliverableFileRef & { resolvedKind: DeliverableItemKind; providerLabel: string }>;
} {
  const collected: DeliverableFileRef[] = [];
  const seenUrls = new Set<string>();

  if (Array.isArray(structuredRefs)) {
    for (const raw of structuredRefs) {
      if (!raw || typeof raw !== 'object') continue;
      const rec = raw as Record<string, unknown>;
      const url = typeof rec.url === 'string' ? rec.url.trim() : '';
      if (!SAFE_URL_PREFIX.test(url) || seenUrls.has(url)) continue;
      seenUrls.add(url);
      collected.push({
        name: typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : 'Attached file',
        url,
        relativePath: typeof rec.relativePath === 'string' ? rec.relativePath : undefined,
        mimeType: typeof rec.mimeType === 'string' ? rec.mimeType : undefined,
        size: typeof rec.size === 'number' ? rec.size : undefined,
        kind: typeof rec.kind === 'string' ? (rec.kind as DeliverableItemKind) : undefined,
        provider: typeof rec.provider === 'string' ? rec.provider : undefined,
      });
    }
  }

  const text = rawNotes || '';
  const withoutMd = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi,
    (_, label: string, url: string) => {
      const cleanUrl = url.trim();
      if (SAFE_URL_PREFIX.test(cleanUrl) && !seenUrls.has(cleanUrl)) {
        seenUrls.add(cleanUrl);
        collected.push({
          name: label.trim() || 'Attached file',
          url: cleanUrl,
        });
      }
      return '';
    },
  );

  const summaryText = withoutMd
    .replace(/https?:\/\/[^\s)]+/gi, (rawUrl: string) => {
      const cleanUrl = rawUrl.replace(/[.,;!?]+$/, '');
      if (SAFE_URL_PREFIX.test(cleanUrl) && !seenUrls.has(cleanUrl)) {
        seenUrls.add(cleanUrl);
        const provider = detectLinkProvider(cleanUrl);
        const tail = cleanUrl.split('/').pop()?.split('?')[0] || '';
        const decodedTail = (() => {
          try {
            return decodeURIComponent(tail);
          } catch {
            return tail;
          }
        })();
        const label =
          decodedTail && decodedTail.length > 2 && !/^(view|edit|usp=sharing)$/i.test(decodedTail)
            ? decodedTail.slice(0, 56)
            : provider.label;
        collected.push({ name: label, url: cleanUrl });
      }
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();

  return {
    summaryText,
    items: collected.map(classifyDeliverableRef),
  };
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function KindBadgeIcon({ kind }: { kind: DeliverableItemKind }) {
  switch (kind) {
    case 'image':
      return <ImageIcon className="h-4 w-4 text-sky-500" />;
    case 'video':
      return <FileVideo className="h-4 w-4 text-purple-500" />;
    case 'audio':
      return <FileAudio className="h-4 w-4 text-pink-500" />;
    case 'pdf':
      return <FileText className="h-4 w-4 text-rose-500" />;
    case 'document':
      return <FileSpreadsheet className="h-4 w-4 text-emerald-500" />;
    case 'archive':
      return <Archive className="h-4 w-4 text-amber-500" />;
    case 'code':
      return <Code2 className="h-4 w-4 text-indigo-500" />;
    case 'folder':
      return <Folder className="h-4 w-4 text-amber-500" />;
    case 'link':
      return <HardDrive className="h-4 w-4 text-blue-500" />;
    default:
      return <Globe className="h-4 w-4 text-slate-500" />;
  }
}

/**
 * Rich Client & Freelancer Deliverable Gallery:
 * Renders inline Image previews, HTML5 Video & Audio players, PDF quick-open cards,
 * Google Drive / Figma / GitHub / YouTube link cards, and collapsible Folder trees.
 */
export function DeliverableMediaGallery({
  notes,
  fileRefs,
  emptyFallback,
}: {
  notes?: string | null;
  fileRefs?: unknown;
  emptyFallback?: string;
}) {
  const { summaryText, items } = useMemo(
    () => parseDeliverableRefs(notes, fileRefs),
    [notes, fileRefs],
  );
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

  const { folderGroups, standaloneItems } = useMemo(() => {
    const groups = new Map<string, typeof items>();
    const standalone: typeof items = [];
    for (const item of items) {
      if (item.relativePath && item.relativePath.includes('/')) {
        const root = item.relativePath.split('/')[0];
        const bucket = groups.get(root) || [];
        bucket.push(item);
        groups.set(root, bucket);
      } else {
        standalone.push(item);
      }
    }
    return {
      folderGroups: Array.from(groups.entries()),
      standaloneItems: standalone,
    };
  }, [items]);

  const imageItems = standaloneItems.filter((i) => i.resolvedKind === 'image');
  const mediaItems = standaloneItems.filter(
    (i) => i.resolvedKind === 'audio' || i.resolvedKind === 'video',
  );
  const otherItems = standaloneItems.filter(
    (i) => i.resolvedKind !== 'image' && i.resolvedKind !== 'audio' && i.resolvedKind !== 'video',
  );

  return (
    <div className="space-y-2.5">
      {summaryText ? (
        <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
          {summaryText}
        </p>
      ) : items.length === 0 && emptyFallback ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{emptyFallback}</p>
      ) : null}

      {/* Inline Images Grid */}
      {imageItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {imageItems.map((img) => (
            <a
              key={img.url}
              href={img.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 transition hover:border-indigo-400 dark:hover:border-emerald-500/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.name}
                className="max-h-48 w-full object-cover transition duration-200 group-hover:scale-[1.02]"
              />
              <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {img.name}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-blue-600 dark:text-emerald-400 font-semibold">
                  Open <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Inline Audio & Video Players */}
      {mediaItems.length > 0 && (
        <div className="space-y-2">
          {mediaItems.map((media) => (
            <div
              key={media.url}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <KindBadgeIcon kind={media.resolvedKind} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {media.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {media.resolvedKind.toUpperCase()}
                      {media.size ? ` · ${formatBytes(media.size)}` : ''}
                    </p>
                  </div>
                </div>
                <a
                  href={media.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              {media.resolvedKind === 'audio' ? (
                <audio controls preload="metadata" src={media.url} className="w-full h-9" />
              ) : (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={media.url}
                  className="max-h-64 w-full rounded-lg bg-black"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Collapsible Folder Bundles */}
      {folderGroups.length > 0 && (
        <div className="space-y-2">
          {folderGroups.map(([folderName, files]) => {
            const isOpen = openFolders[folderName] ?? true;
            const totalSize = files.reduce((sum, f) => sum + (f.size || 0), 0);
            return (
              <div
                key={folderName}
                className="overflow-hidden rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/40 dark:bg-amber-950/20"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenFolders((prev) => ({ ...prev, [folderName]: !isOpen }))
                  }
                  className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    )}
                    <FolderOpen className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {folderName}/
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-white/80 dark:bg-slate-900/70 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                    {files.length} file{files.length === 1 ? '' : 's'}
                    {totalSize ? ` · ${formatBytes(totalSize)}` : ''}
                  </span>
                </button>
                {isOpen && (
                  <div className="divide-y divide-amber-200/50 dark:divide-white/5 border-t border-amber-200/60 dark:border-white/10 bg-white/80 dark:bg-slate-950/60">
                    {files.map((file) => (
                      <a
                        key={file.url}
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-900/70"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <KindBadgeIcon kind={file.resolvedKind} />
                          <span className="truncate text-slate-700 dark:text-slate-200">
                            {file.relativePath || file.name}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-blue-600 dark:text-emerald-400">
                          {file.size ? formatBytes(file.size) : file.resolvedKind.toUpperCase()}
                          <ExternalLink className="h-3 w-3" />
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PDFs, Docs, Archives, Code & External Links (Google Drive, Figma, GitHub, YouTube, etc.) */}
      {otherItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {otherItems.map((item) => {
            const isSamplePlaceholder = isPlaceholderDeliverableUrl(item.url);
            if (isSamplePlaceholder) {
              return (
                <div
                  key={item.url}
                  title="Sample link from demo mode — replace with a real file or Drive link before delivery"
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-dashed border-amber-300 dark:border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/20 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/50">
                      <KindBadgeIcon kind={item.resolvedKind} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="truncate text-[10px] text-amber-700 dark:text-amber-300">
                        {item.providerLabel} · Sample placeholder link (not a live file)
                      </p>
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 px-3 py-2.5 transition hover:border-blue-400 dark:hover:border-emerald-500/60"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <KindBadgeIcon kind={item.resolvedKind} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {item.providerLabel}
                      {item.size ? ` · ${formatBytes(item.size)}` : ''}
                    </p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Universal Deliverable Uploader & Link Stager:
 * Supports multi-file upload (PDF, Audio, Video, Docs, Archives, Design/Code),
 * full Folder upload (preserving nested relative paths), and direct Link cards (Drive, Figma, GitHub, etc.).
 */
export function DeliverableAttachmentComposer({
  items,
  onChange,
  disabled,
}: {
  items: DeliverableFileRef[];
  onChange: (next: DeliverableFileRef[]) => void;
  disabled?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [showLinkBox, setShowLinkBox] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploading(true);
    try {
      const uploadedRefs: DeliverableFileRef[] = [];
      // Upload in chunks of up to 20 files for folders/multi-select
      for (let i = 0; i < files.length; i += 20) {
        const chunk = files.slice(i, i + 20);
        if (chunk.length === 1 && !(chunk[0] as File & { webkitRelativePath?: string }).webkitRelativePath) {
          const single = await workflowV2Service.uploadAttachment(chunk[0]);
          uploadedRefs.push({
            name: single.fileName,
            url: single.fileUrl,
            relativePath: single.relativePath,
            mimeType: single.mimeType || chunk[0].type,
            size: single.fileSize || chunk[0].size,
            kind: single.kind as DeliverableItemKind | undefined,
          });
        } else {
          const batch = await workflowV2Service.uploadAttachmentBatch(chunk);
          for (const entry of batch.items) {
            uploadedRefs.push({
              name: entry.fileName,
              url: entry.fileUrl,
              relativePath: entry.relativePath,
              mimeType: entry.mimeType,
              size: entry.fileSize,
              kind: entry.kind as DeliverableItemKind | undefined,
            });
          }
        }
      }
      onChange([...items, ...uploadedRefs]);
      toast.success(
        uploadedRefs.length === 1
          ? `Attached ${uploadedRefs[0].name}`
          : `Attached ${uploadedRefs.length} files cleanly`,
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not upload selected file(s).'));
    } finally {
      setUploading(false);
    }
  };

  const handleAddLink = () => {
    const trimmedUrl = linkUrl.trim();
    if (!trimmedUrl) return;
    const normalized = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
    try {
      new URL(normalized);
    } catch {
      toast.error('Enter a valid URL (e.g. Google Drive, Figma, GitHub, or Loom link).');
      return;
    }
    const provider = detectLinkProvider(normalized);
    onChange([
      ...items,
      {
        name: linkLabel.trim() || provider.label,
        url: normalized,
        kind: provider.isFolderLink ? 'folder' : 'link',
        provider: provider.label,
      },
    ]);
    setLinkUrl('');
    setLinkLabel('');
    setShowLinkBox(false);
    toast.success(`Added ${provider.label} link`);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
          <span>Files / PDF / Audio</span>
          <input
            type="file"
            multiple
            disabled={disabled || uploading}
            className="hidden"
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
          <FolderUp className="h-3.5 w-3.5" />
          <span>Upload Folder</span>
          <input
            type="file"
            multiple
            disabled={disabled || uploading}
            className="hidden"
            {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>

        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => setShowLinkBox((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>Add Drive / URL Link</span>
        </button>
      </div>

      {showLinkBox && (
        <div className="flex flex-col sm:flex-row gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/90 p-2.5">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="Paste Google Drive, Figma, GitHub, YouTube, or any link..."
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-[#0F9D68]"
          />
          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Label (optional)"
            className="sm:w-36 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-[#0F9D68]"
          />
          <button
            type="button"
            onClick={handleAddLink}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F9D68] hover:bg-[#0C8558] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map((raw, idx) => {
            const item = classifyDeliverableRef(raw);
            return (
              <span
                key={`${item.url}-${idx}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200"
              >
                <KindBadgeIcon kind={item.resolvedKind} />
                <span className="truncate max-w-[180px]">
                  {item.relativePath || item.name}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
