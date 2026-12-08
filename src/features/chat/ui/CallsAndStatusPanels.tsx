'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Link2,
  Loader2,
  Pencil,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Plus,
  Trash2,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { circleApi } from '../services/circle.api';
import { resolveChatAssetUrl } from '../utils/messageFormat';
import { CircleAvatar, compressImageToAvatarDataUrl } from './CircleAvatar';
import type {
  CallHistoryItem,
  CallLinkItem,
  Channel,
  CircleStatusAuthorGroup,
  CircleStatusFeedResponse,
  CircleStatusItem,
} from '../types/chat.types';

const STATUS_SWATCHES = [
  '#008069',
  '#1D4ED8',
  '#7C3AED',
  '#BE123C',
  '#D97706',
  '#0F172A',
];

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function CallsUpgradeSection({
  rooms,
  onStartCall,
}: {
  rooms: Channel[];
  onStartCall: (channelId: string, isVideo: boolean, targetUserId?: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'missed' | 'incoming' | 'outgoing'>('all');
  const [history, setHistory] = useState<CallHistoryItem[]>([]);
  const [links, setLinks] = useState<CallLinkItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [creatingLink, setCreatingLink] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkVideo, setLinkVideo] = useState(true);
  const [linkChannelId, setLinkChannelId] = useState('');
  const [linkScheduledFor, setLinkScheduledFor] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setLoading(true);
      Promise.all([
        typeof circleApi.listCallHistory === 'function'
          ? circleApi.listCallHistory(filter)
          : Promise.resolve([]),
        typeof circleApi.listCallLinks === 'function'
          ? circleApi.listCallLinks()
          : Promise.resolve([]),
      ])
        .then(([hist, callLinks]) => {
          if (!active) return;
          setHistory(hist);
          setLinks(callLinks);
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [filter]);

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTitle.trim()) return;
    setCreatingLink(true);
    try {
      const created = await circleApi.createCallLink({
        title: linkTitle.trim(),
        isVideo: linkVideo,
        channelId: linkChannelId || undefined,
        scheduledFor: linkScheduledFor ? new Date(linkScheduledFor).toISOString() : undefined,
      });
      setLinks((prev) => [created, ...prev]);
      setLinkTitle('');
      setLinkScheduledFor('');
      toast.success(`Call link ${created.code} created.`);
    } catch {
      toast.error('Unable to create call link.');
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyLink = (link: CallLinkItem) => {
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${link.joinPath}`
        : link.joinPath;
    void navigator.clipboard?.writeText(fullUrl);
    setCopiedCode(link.code);
    toast.success('Call invite link copied.');
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleRevokeLink = async (id: string) => {
    try {
      await circleApi.revokeCallLink(id);
      setLinks((prev) => prev.filter((l) => l.id !== id));
      toast.success('Call link revoked.');
    } catch {
      toast.error('Unable to revoke call link.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Create Shareable Call Link & Scheduled Call */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          <Link2 className="h-4 w-4" />
          <span>Create Call Link &amp; Schedule Call</span>
        </div>
        <form onSubmit={handleCreateLink} className="grid gap-2.5 sm:grid-cols-4">
          <input
            type="text"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            placeholder="Call title (e.g. Sprint Standup)"
            aria-label="Call link title"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 sm:col-span-2 dark:border-slate-700 dark:bg-slate-900"
          />
          <input
            type="datetime-local"
            value={linkScheduledFor}
            onChange={(e) => setLinkScheduledFor(e.target.value)}
            aria-label="Schedule call time"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={linkChannelId}
            onChange={(e) => setLinkChannelId(e.target.value)}
            aria-label="Link room channel"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Any Room / Ad-hoc</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.isDirect ? r.friend?.name || 'Direct Peer' : `#${r.name}`}
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between gap-2 sm:col-span-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={linkVideo}
                onChange={(e) => setLinkVideo(e.target.checked)}
                className="accent-emerald-600"
              />
              <span>Enable video by default</span>
            </label>
            <button
              type="submit"
              disabled={creatingLink || !linkTitle.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {creatingLink ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span>Create Call Link</span>
            </button>
          </div>
        </form>

        {links.length > 0 && (
          <div className="mt-3 space-y-2">
            {links.map((lk) => (
              <div
                key={lk.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-semibold">
                    <span>{lk.title}</span>
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {lk.code}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{lk.isVideo ? 'Video Call' : 'Voice Call'}</span>
                    {lk.scheduledFor && (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <Calendar className="h-3 w-3" />
                        {new Date(lk.scheduledFor).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(lk)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    {copiedCode === lk.code ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCode === lk.code ? 'Copied' : 'Copy Link'}</span>
                  </button>
                  {lk.channelId && (
                    <button
                      type="button"
                      onClick={() => onStartCall(lk.channelId!, lk.isVideo)}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      Join
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Revoke ${lk.title}`}
                    onClick={() => void handleRevokeLink(lk.id)}
                    className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Call History Filter Tabs & Log */}
      <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Recent Call Log
          </h2>
          <div role="tablist" aria-label="Call history filters" className="flex gap-1">
            {(['all', 'missed', 'incoming', 'outgoing'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={filter === tab}
                onClick={() => setFilter(tab)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                  filter === tab
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-6 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading call log…
          </div>
        ) : history.length === 0 ? (
          <p className="py-5 text-center text-xs text-slate-500">
            No {filter === 'all' ? '' : `${filter} `}calls recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 px-3.5 py-2.5 dark:border-slate-800"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      item.missed
                        ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    }`}
                  >
                    {item.missed ? (
                      <PhoneMissed className="h-4 w-4" />
                    ) : item.direction === 'INCOMING' ? (
                      <PhoneIncoming className="h-4 w-4" />
                    ) : (
                      <PhoneOutgoing className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{item.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {item.missed ? 'Missed' : item.direction === 'INCOMING' ? 'Incoming' : 'Outgoing'}{' '}
                      · {item.isVideo ? 'Video' : 'Voice'}
                      {item.durationSec > 0 ? ` · ${formatDuration(item.durationSec)}` : ''} ·{' '}
                      {new Date(item.startedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Voice call ${item.title}`}
                    onClick={() =>
                      onStartCall(item.channelId, false, item.peerUserId ?? undefined)
                    }
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Video call ${item.title}`}
                    onClick={() =>
                      onStartCall(item.channelId, true, item.peerUserId ?? undefined)
                    }
                    className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-700"
                  >
                    <Video className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function StatusUpdatesPanel({
  userName,
  userAvatarUrl,
  onUploadFile,
}: {
  userName: string;
  userAvatarUrl?: string | null;
  onUploadFile?: (file: File) => Promise<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  }>;
}) {
  const [feed, setFeed] = useState<CircleStatusFeedResponse>({
    myStatuses: [],
    recent: [],
    viewed: [],
    muted: [],
  });
  const [loading, setLoading] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const [bgColor, setBgColor] = useState(STATUS_SWATCHES[0]);
  const [privacy, setPrivacy] = useState<'EVERYONE' | 'CONTACTS' | 'ONLY_ME'>('EVERYONE');
  const [posting, setPosting] = useState(false);
  const [showMuted, setShowMuted] = useState(false);
  const [editingStatus, setEditingStatus] = useState<CircleStatusItem | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editBgColor, setEditBgColor] = useState(STATUS_SWATCHES[0]);
  const [editPrivacy, setEditPrivacy] = useState<'EVERYONE' | 'CONTACTS' | 'ONLY_ME'>('EVERYONE');
  const [savingEdit, setSavingEdit] = useState(false);
  const [viewerPaused, setViewerPaused] = useState(false);
  const [viewerGroup, setViewerGroup] = useState<{
    authorName: string;
    authorUsername: string;
    userId: string;
    isMine: boolean;
    isMuted: boolean;
    items: CircleStatusItem[];
    index: number;
  } | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const loadFeed = async () => {
    if (typeof circleApi.getStatusFeed !== 'function') return;
    setLoading(true);
    try {
      const data = await circleApi.getStatusFeed();
      setFeed(data);
    } catch {
      // Ignore transient offline error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadFeed();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handlePostTextStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textDraft.trim()) return;
    setPosting(true);
    try {
      await circleApi.createStatus({
        mediaType: 'TEXT',
        textContent: textDraft.trim(),
        bgColor,
        privacy,
      });
      setTextDraft('');
      setComposerOpen(false);
      await loadFeed();
      toast.success('24h Status update posted!');
    } catch {
      toast.error('Failed to post status update.');
    } finally {
      setPosting(false);
    }
  };

  const handlePhotoStatus = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadFile) return;
    setPosting(true);
    try {
      const uploaded = await onUploadFile(file);
      await circleApi.createStatus({
        mediaType: file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
        mediaUrl: uploaded.fileUrl,
        textContent: textDraft.trim() || undefined,
        bgColor,
        privacy,
      });
      setTextDraft('');
      setComposerOpen(false);
      await loadFeed();
      toast.success('Media status published for 24 hours!');
    } catch {
      toast.error('Unable to upload media status.');
    } finally {
      setPosting(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const openGroupViewer = (
    group: CircleStatusAuthorGroup | { items: CircleStatusItem[]; isMine: true },
  ) => {
    if ('isMine' in group) {
      if (!group.items.length) return;
      setViewerGroup({
        authorName: userName,
        authorUsername: 'you',
        userId: group.items[0].userId,
        isMine: true,
        isMuted: false,
        items: group.items,
        index: 0,
      });
      return;
    }
    if (!group.items.length) return;
    setViewerGroup({
      authorName: group.authorName,
      authorUsername: group.authorUsername,
      userId: group.userId,
      isMine: false,
      isMuted: group.isMuted,
      items: group.items,
      index: 0,
    });
    void circleApi.markStatusViewed(group.items[0].id).then(() => loadFeed());
  };

  const stepViewer = (delta: number) => {
    if (!viewerGroup) return;
    const nextIdx = viewerGroup.index + delta;
    if (nextIdx < 0 || nextIdx >= viewerGroup.items.length) {
      setViewerGroup(null);
      return;
    }
    const nextItem = viewerGroup.items[nextIdx];
    setViewerGroup({ ...viewerGroup, index: nextIdx });
    if (!viewerGroup.isMine) {
      void circleApi.markStatusViewed(nextItem.id).then(() => loadFeed());
    }
  };

  const handleToggleMute = async () => {
    if (!viewerGroup || viewerGroup.isMine) return;
    try {
      if (viewerGroup.isMuted) {
        await circleApi.unmuteStatusAuthor(viewerGroup.userId);
        toast.success(`Unmuted ${viewerGroup.authorName}`);
      } else {
        await circleApi.muteStatusAuthor(viewerGroup.userId);
        toast.success(`Muted ${viewerGroup.authorName}'s updates`);
      }
      setViewerGroup(null);
      await loadFeed();
    } catch {
      toast.error('Unable to update status mute setting.');
    }
  };

  const handleDeleteOwnStatus = async (statusId: string) => {
    try {
      await circleApi.deleteStatus(statusId);
      setViewerGroup(null);
      await loadFeed();
      toast.success('Status deleted.');
    } catch {
      toast.error('Unable to delete status.');
    }
  };

  const openEditStatusModal = (st: CircleStatusItem) => {
    setEditingStatus(st);
    setEditDraft(st.textContent || '');
    setEditBgColor(st.bgColor || STATUS_SWATCHES[0]);
    setEditPrivacy((st.privacy as 'EVERYONE' | 'CONTACTS' | 'ONLY_ME') || 'EVERYONE');
    setViewerGroup(null);
  };

  const handleSaveEditedStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStatus) return;
    if (editingStatus.mediaType === 'TEXT' && !editDraft.trim()) {
      toast.error('Text status cannot be empty.');
      return;
    }
    setSavingEdit(true);
    try {
      await circleApi.updateStatus(editingStatus.id, {
        textContent: editDraft.trim(),
        bgColor: editBgColor,
        privacy: editPrivacy,
      });
      setEditingStatus(null);
      await loadFeed();
      toast.success('Status updated!');
    } catch {
      toast.error('Failed to update status.');
    } finally {
      setSavingEdit(false);
    }
  };

  const activeViewerItem = viewerGroup ? viewerGroup.items[viewerGroup.index] : null;
  const resolvedAvatar = resolveChatAssetUrl(userAvatarUrl ?? undefined);

  useEffect(() => {
    if (!viewerGroup || viewerPaused || editingStatus) return;
    const current = viewerGroup.items[viewerGroup.index];
    if (!current || current.mediaType === 'VIDEO') return;
    const timer = window.setTimeout(() => {
      const nextIdx = viewerGroup.index + 1;
      if (nextIdx >= viewerGroup.items.length) {
        setViewerGroup(null);
      } else {
        const nextItem = viewerGroup.items[nextIdx];
        setViewerGroup((prev) => (prev ? { ...prev, index: nextIdx } : null));
        if (!viewerGroup.isMine) {
          void circleApi.markStatusViewed(nextItem.id).then(() => loadFeed());
        }
      }
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [viewerGroup, viewerPaused, editingStatus]);

  return (
    <div className="space-y-6" data-testid="status-updates-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Status &amp; 24h Updates</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Share quick text or media moments that automatically expire after 24 hours.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposerOpen((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Status</span>
        </button>
      </div>

      {/* My Status Card */}
      <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              feed.myStatuses.length > 0
                ? openGroupViewer({ items: feed.myStatuses, isMine: true })
                : setComposerOpen(true)
            }
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
          >
            <div
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-offset-2 dark:ring-offset-slate-950 ${
                feed.myStatuses.length > 0 ? 'ring-emerald-500' : 'ring-slate-300'
              } bg-emerald-600 text-sm font-bold text-white`}
            >
              {resolvedAvatar ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={resolvedAvatar} alt={userName} className="h-full w-full object-cover" />
              ) : (
                userName.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold">My Status</div>
              <div className="text-xs text-slate-500">
                {feed.myStatuses.length > 0
                  ? `${feed.myStatuses.length} active update(s) · ${feed.myStatuses.reduce((sum, s) => sum + (s.viewCount ?? 0), 0)} total view(s)`
                  : 'Tap to add a 24-hour text or photo status'}
              </div>
            </div>
          </button>
          {feed.myStatuses.length > 0 && (
            <button
              type="button"
              onClick={() => openGroupViewer({ items: feed.myStatuses, isMine: true })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-emerald-600" />
              <span>View</span>
            </button>
          )}
        </div>

        {feed.myStatuses.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            {feed.myStatuses.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
              >
                <button
                  type="button"
                  onClick={() =>
                    setViewerGroup({
                      authorName: userName,
                      authorUsername: 'you',
                      userId: st.userId,
                      isMine: true,
                      isMuted: false,
                      items: feed.myStatuses,
                      index: feed.myStatuses.findIndex((x) => x.id === st.id),
                    })
                  }
                  className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: st.bgColor || '#008069' }}
                  />
                  <span className="truncate font-medium">
                    {st.textContent || `${st.mediaType} update`}
                  </span>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {st.viewCount ?? 0} views
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label="Edit status"
                    onClick={() => openEditStatusModal(st)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-emerald-700 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove status"
                    onClick={() => void handleDeleteOwnStatus(st.id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {composerOpen && (
          <form onSubmit={handlePostTextStatus} className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div
              className="rounded-2xl p-4 text-white transition-colors"
              style={{ backgroundColor: bgColor }}
            >
              <textarea
                rows={3}
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                placeholder="Type a campus update, study vibe, or announcement…"
                aria-label="Status text content"
                className="w-full resize-none bg-transparent text-sm font-semibold text-white outline-none placeholder:text-white/70"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {STATUS_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Color ${hex}`}
                    onClick={() => setBgColor(hex)}
                    className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
                      bgColor === hex ? 'border-slate-900 scale-110 dark:border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Status privacy"
                  value={privacy}
                  onChange={(e) =>
                    setPrivacy(e.target.value as 'EVERYONE' | 'CONTACTS' | 'ONLY_ME')
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="EVERYONE">Campus Everyone</option>
                  <option value="CONTACTS">Contacts Only</option>
                  <option value="ONLY_ME">Only Me</option>
                </select>
                {onUploadFile && (
                  <>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={handlePhotoStatus}
                    />
                    <button
                      type="button"
                      disabled={posting}
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Photo/Video</span>
                    </button>
                  </>
                )}
                <button
                  type="submit"
                  disabled={posting || !textDraft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {posting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Publish</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {loading && (
        <div className="flex items-center justify-center py-4 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Syncing updates…
        </div>
      )}

      {/* Recent Updates */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Recent Updates ({feed.recent.length})
        </h2>
        {feed.recent.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-800">
            No unviewed updates right now.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {feed.recent.map((grp) => (
              <button
                key={grp.userId}
                type="button"
                onClick={() => openGroupViewer(grp)}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left transition hover:border-emerald-400 dark:border-slate-800"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-950">
                  {grp.authorName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{grp.authorName}</div>
                  <div className="text-xs text-slate-500">
                    {grp.unviewedCount} new · {new Date(grp.latestAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Viewed Updates */}
      {feed.viewed.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Viewed Updates ({feed.viewed.length})
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {feed.viewed.map((grp) => (
              <button
                key={grp.userId}
                type="button"
                onClick={() => openGroupViewer(grp)}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left opacity-80 hover:opacity-100 dark:border-slate-800"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-500 text-xs font-bold text-white ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-slate-950">
                  {grp.authorName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{grp.authorName}</div>
                  <div className="text-xs text-slate-500">
                    Viewed · {new Date(grp.latestAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Muted Updates */}
      {feed.muted.length > 0 && (
        <section className="space-y-2">
          <button
            type="button"
            onClick={() => setShowMuted((v) => !v)}
            className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600"
          >
            Muted Updates ({feed.muted.length}) {showMuted ? '▴' : '▾'}
          </button>
          {showMuted && (
            <div className="grid gap-2 sm:grid-cols-2">
              {feed.muted.map((grp) => (
                <button
                  key={grp.userId}
                  type="button"
                  onClick={() => openGroupViewer(grp)}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left opacity-60 hover:opacity-100 dark:border-slate-800"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-400 text-xs font-bold text-white">
                    {grp.authorName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{grp.authorName}</div>
                    <div className="text-xs text-slate-500">Muted</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Story Viewer Modal */}
      {viewerGroup && activeViewerItem && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewerGroup(null);
          }}
        >
          <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl bg-slate-950 text-white shadow-2xl">
            <div className="flex gap-1 p-3">
              {viewerGroup.items.map((st, idx) => (
                <div
                  key={st.id}
                  className={`h-1 flex-1 rounded-full ${
                    idx <= viewerGroup.index ? 'bg-emerald-400' : 'bg-white/25'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between px-4 pb-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">{viewerGroup.authorName}</div>
                <div className="text-[11px] text-white/70">
                  {new Date(activeViewerItem.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {viewerGroup.isMine ? (
                  <>
                    <button
                      type="button"
                      aria-label="Edit status"
                      onClick={() => openEditStatusModal(activeViewerItem)}
                      className="rounded-lg bg-white/10 p-1.5 text-emerald-300 hover:bg-white/20 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete status"
                      onClick={() => void handleDeleteOwnStatus(activeViewerItem.id)}
                      className="rounded-lg bg-white/10 p-1.5 text-rose-300 hover:bg-white/20 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label={viewerGroup.isMuted ? 'Unmute status' : 'Mute status'}
                    onClick={() => void handleToggleMute()}
                    className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
                  >
                    {viewerGroup.isMuted ? (
                      <Volume2 className="h-4 w-4" />
                    ) : (
                      <VolumeX className="h-4 w-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close status viewer"
                  onClick={() => setViewerGroup(null)}
                  className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              className="relative flex min-h-80 items-center justify-center p-6 text-center"
              style={{ backgroundColor: activeViewerItem.bgColor || '#008069' }}
              onMouseEnter={() => setViewerPaused(true)}
              onMouseLeave={() => setViewerPaused(false)}
            >
              {activeViewerItem.mediaUrl && activeViewerItem.mediaType === 'IMAGE' ? (
                <div className="relative flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveChatAssetUrl(activeViewerItem.mediaUrl) || activeViewerItem.mediaUrl}
                    alt="Status media"
                    className="max-h-80 rounded-2xl object-contain"
                  />
                  {activeViewerItem.textContent && (
                    <p className="mt-3 rounded-xl bg-black/55 px-3 py-1.5 text-sm font-medium text-white">
                      {activeViewerItem.textContent}
                    </p>
                  )}
                </div>
              ) : activeViewerItem.mediaUrl && activeViewerItem.mediaType === 'VIDEO' ? (
                <div className="relative flex flex-col items-center">
                  <video
                    controls
                    autoPlay
                    src={resolveChatAssetUrl(activeViewerItem.mediaUrl) || activeViewerItem.mediaUrl}
                    className="max-h-80 rounded-2xl"
                  />
                  {activeViewerItem.textContent && (
                    <p className="mt-3 rounded-xl bg-black/55 px-3 py-1.5 text-sm font-medium text-white">
                      {activeViewerItem.textContent}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-lg font-bold leading-relaxed text-white">
                  {activeViewerItem.textContent}
                </p>
              )}

              <button
                type="button"
                aria-label="Previous status"
                onClick={() => stepViewer(-1)}
                className="absolute left-2 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next status"
                onClick={() => stepViewer(1)}
                className="absolute right-2 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {viewerGroup.isMine && (
              <div className="border-t border-white/10 px-4 py-3 text-xs text-white/80">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Viewed by {activeViewerItem.viewCount ?? 0}</span>
                </div>
                {activeViewerItem.viewers && activeViewerItem.viewers.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeViewerItem.viewers.map((v) => (
                      <span
                        key={v.userId}
                        className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px]"
                      >
                        {v.fullName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {editingStatus && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEditingStatus(null);
          }}
        >
          <form
            onSubmit={handleSaveEditedStatus}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Edit Status Update</h3>
              <button
                type="button"
                onClick={() => setEditingStatus(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              className="rounded-2xl p-4 text-white"
              style={{ backgroundColor: editBgColor }}
            >
              <textarea
                rows={3}
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                placeholder="Update text or caption…"
                className="w-full resize-none bg-transparent text-sm font-semibold text-white outline-none placeholder:text-white/70"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {STATUS_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setEditBgColor(hex)}
                    className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
                      editBgColor === hex ? 'border-slate-900 scale-110 dark:border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <select
                aria-label="Edit status privacy"
                value={editPrivacy}
                onChange={(e) =>
                  setEditPrivacy(e.target.value as 'EVERYONE' | 'CONTACTS' | 'ONLY_ME')
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="EVERYONE">Campus Everyone</option>
                <option value="CONTACTS">Contacts Only</option>
                <option value="ONLY_ME">Only Me</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStatus(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AvatarDpUploader({
  userName,
  avatarUrl,
  onUploadFile,
  onSaveAvatarUrl,
}: {
  userName: string;
  avatarUrl?: string | null;
  onUploadFile?: (file: File) => Promise<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  }>;
  onSaveAvatarUrl: (avatarUrl: string) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleSelectPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const compressedDataUrl = await compressImageToAvatarDataUrl(file);
      if (compressedDataUrl) {
        await onSaveAvatarUrl(compressedDataUrl);
      } else if (onUploadFile) {
        const uploaded = await onUploadFile(file);
        await onSaveAvatarUrl(uploaded.fileUrl);
      } else {
        toast.error('Please pick a smaller image (JPG, PNG, or WebP).');
      }
    } catch {
      toast.error('Failed to upload display picture.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
      <CircleAvatar
        src={avatarUrl}
        name={userName}
        sizeClass="h-16 w-16 text-lg"
        className="shadow-sm"
      />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold">Profile Picture (DP)</div>
        <div className="text-xs text-slate-500">
          Shown across your DMs, Spaces, and Status updates according to your privacy setting.
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleSelectPhoto}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
            <span>Change DP</span>
          </button>
          {avatarUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onSaveAvatarUrl('')}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
