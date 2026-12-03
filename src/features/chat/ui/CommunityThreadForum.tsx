'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Lock,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Unlock,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getSocket } from '@/lib/socket';
import { circleApi, generateClientMessageId } from '../services/circle.api';
import type {
  Channel,
  ChatMessage,
  ChatThread,
  ForumPost,
} from '../types/chat.types';

export function ForumChannelView({
  channel,
  currentUserId,
  onOpenThread,
}: {
  channel: Channel;
  currentUserId?: string;
  onOpenThread: (threadId: string, fallbackTitle: string) => void;
}) {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const reloadPosts = useCallback(async () => {
    try {
      const items = await circleApi.listForumPosts(channel.id);
      setPosts(items);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [channel.id]);

  useEffect(() => {
    let active = true;
    circleApi
      .listForumPosts(channel.id)
      .then((items) => {
        if (!active) return;
        setPosts(items);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setPosts([]);
        setLoading(false);
      });
    const socket = getSocket();
    const onPostCreated = (post: ForumPost) => {
      if (post.channelId !== channel.id) return;
      setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev]));
    };
    socket.on('circle:forum:post:created', onPostCreated);
    return () => {
      active = false;
      socket.off('circle:forum:post:created', onPostCreated);
    };
  }, [channel.id]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      for (const t of p.tags || []) set.add(t);
    }
    return Array.from(set);
  }, [posts]);

  const visiblePosts = useMemo(() => {
    if (!selectedTag) return posts;
    return posts.filter((p) => (p.tags || []).includes(selectedTag));
  }, [posts, selectedTag]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const created = await circleApi.createForumPost(channel.id, {
        title: title.trim(),
        content: content.trim(),
        tags,
      });
      setPosts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      setTitle('');
      setContent('');
      setTagsRaw('');
      setComposerOpen(false);
      toast.success('Forum topic published');
    } catch {
      toast.error('Unable to publish forum topic.');
    }
  };

  const canModerate = Boolean(
    channel.effectivePermissions?.isOwner ||
      channel.effectivePermissions?.isAdmin ||
      channel.effectivePermissions?.canModerateThreads,
  );

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Forum Topics</h3>
          <p className="text-xs text-slate-500">
            Structured discussions with tags, pins, and dedicated reply threads.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposerOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Topic</span>
        </button>
      </div>

      {composerOpen && (
        <form
          onSubmit={handleCreatePost}
          className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3 shadow-xs dark:border-emerald-500/30 dark:bg-slate-900"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Topic title"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            rows={3}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share context, question, or proposal..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Comma-separated tags (e.g. systems, benchmark)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Publish Topic
            </button>
          </div>
        </form>
      )}

      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTag(null)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              selectedTag === null
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            All ({posts.length})
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                selectedTag === tag
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-xs text-slate-400">Loading forum posts...</p>
      ) : visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 dark:border-slate-800">
          No forum posts yet. Start the first structured discussion above.
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePosts.map((post) => {
            const canToggleLock = canModerate || post.authorId === currentUserId;
            return (
              <div
                key={post.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {post.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-amber-500" />
                      )}
                      {post.isLocked && (
                        <Lock className="h-3.5 w-3.5 text-rose-500" />
                      )}
                      <h4 className="text-sm font-bold">{post.title}</h4>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Posted by {post.authorName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canToggleLock && (
                      <button
                        type="button"
                        onClick={() =>
                          void circleApi
                            .updateForumPost(post.id, { isPinned: !post.isPinned })
                            .then(() => reloadPosts())
                        }
                        title={post.isPinned ? 'Unpin topic' : 'Pin topic'}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700"
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canToggleLock && (
                      <button
                        type="button"
                        onClick={() =>
                          void circleApi
                            .updateForumPost(post.id, { isLocked: !post.isLocked })
                            .then(() => reloadPosts())
                        }
                        title={post.isLocked ? 'Unlock topic' : 'Lock topic'}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700"
                      >
                        {post.isLocked ? (
                          <Unlock className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-700 dark:text-slate-300">
                  {post.content}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap gap-1">
                    {(post.tags || []).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  {post.threadId && (
                    <button
                      type="button"
                      onClick={() => onOpenThread(post.threadId!, post.title)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Open Discussion</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ThreadDrawer({
  thread,
  canModerate = false,
  onClose,
}: {
  thread: ChatThread;
  canModerate?: boolean;
  onClose: () => void;
}) {
  const [threadState, setThreadState] = useState<ChatThread>(thread);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    circleApi
      .getThreadMessages(thread.id)
      .then((res) => {
        if (!active) return;
        setThreadState(res.thread);
        setMessages(res.messages || []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const socket = getSocket();
    socket.emit('joinThread', thread.id);

    const onNewMessage = (msg: ChatMessage) => {
      if (msg.threadId !== thread.id) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    };

    socket.on('newMessage', onNewMessage);
    return () => {
      active = false;
      socket.emit('leaveThread', thread.id);
      socket.off('newMessage', onNewMessage);
    };
  }, [thread.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || sending) return;
    setSending(true);
    try {
      const created = await circleApi.sendThreadMessage(thread.id, {
        content: replyText.trim(),
        clientMessageId: generateClientMessageId(),
      });
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created],
      );
      setReplyText('');
    } catch {
      toast.error('Could not reply in thread.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleLock = async () => {
    try {
      const updated = await circleApi.updateThread(threadState.id, {
        isLocked: !threadState.isLocked,
      });
      setThreadState(updated);
      toast.success(updated.isLocked ? 'Thread locked' : 'Thread unlocked');
    } catch {
      toast.error('Unable to update thread state.');
    }
  };

  return (
    <aside
      aria-label="Thread drawer"
      className="flex h-full w-full shrink-0 flex-col border-l border-slate-200 bg-white sm:w-96 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {threadState.isLocked && <Lock className="h-3.5 w-3.5 text-rose-500" />}
            <h3 className="truncate text-sm font-bold">{threadState.title}</h3>
          </div>
          <p className="text-[11px] text-slate-500">
            {messages.length} thread replies
          </p>
        </div>

        <div className="flex items-center gap-1">
          {canModerate && (
            <button
              type="button"
              onClick={() => void handleToggleLock()}
              aria-label={threadState.isLocked ? 'Unlock thread' : 'Lock thread'}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700"
            >
              {threadState.isLocked ? (
                <Unlock className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close thread"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <p className="text-center text-xs text-slate-400">Loading thread...</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-xs text-slate-500">
            No replies yet. Start the thread below.
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{msg.senderName}</span>
                <span className="text-[10px] text-slate-400">
                  {new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-200">
                {msg.content}
              </p>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-slate-200 p-3 dark:border-slate-800"
      >
        {threadState.isLocked ? (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            This thread is locked by moderators.
          </p>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Reply in thread..."
              aria-label="Reply in thread input"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              disabled={!replyText.trim() || sending}
              aria-label="Send thread reply"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </form>
    </aside>
  );
}
