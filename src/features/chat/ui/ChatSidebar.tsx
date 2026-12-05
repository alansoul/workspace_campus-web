'use client';

import React, { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  BellOff,
  Search,
  Hash,
  MoreVertical,
  Pin,
  Plus,
  Mail,
  Loader2,
  Star,
  X,
} from 'lucide-react';
import type { Channel, ConversationUserState } from '../types/chat.types';
import { OnlineMember } from '../hooks/useChat';
import { CircleAvatar } from './CircleAvatar';

type SidebarFilter =
  | 'all'
  | 'unread'
  | 'favorites'
  | 'direct'
  | 'channels'
  | 'archived';

interface ChatSidebarProps {
  channels: Channel[];
  directChats: Channel[];
  currentChannel: Channel | null;
  onlineMembers: OnlineMember[];
  onSelectChannel: (channel: Channel) => void;
  onUpdateConversationState?: (
    channelId: string,
    patch: Partial<ConversationUserState>,
  ) => Promise<unknown>;
  onOpenAddFriend: () => void;
  onOpenCreateChannel?: () => void;
  isLoadingChannels: boolean;
  isConnected: boolean;
  userName: string;
  userInitials: string;
  userAvatarUrl?: string | null;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenAlerts?: () => void;
}

export function ChatSidebar({
  channels,
  directChats,
  currentChannel,
  onlineMembers,
  onSelectChannel,
  onUpdateConversationState,
  onOpenAddFriend,
  onOpenCreateChannel,
  isLoadingChannels,
  isConnected,
  userName,
  userInitials,
  userAvatarUrl,
  mobileOpen = false,
  onCloseMobile,
  onOpenAlerts,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [spaceFilter, setSpaceFilter] = useState<SidebarFilter>('all');
  const [openMenuChannelId, setOpenMenuChannelId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesStateFilter = (chat: Channel): boolean => {
    const isArchived = Boolean(chat.userState?.isArchived);
    if (spaceFilter === 'archived') return isArchived;
    if (isArchived) return false;
    if (spaceFilter === 'unread') return (chat.unreadCount ?? 0) > 0;
    if (spaceFilter === 'favorites') return Boolean(chat.userState?.isFavorite);
    return true;
  };

  const filteredDirectChats = useMemo(
    () =>
      directChats
        .filter((chat) => {
          if (!matchesStateFilter(chat)) return false;
          const name = chat.friend?.name || 'Peer';
          const username = chat.friend?.username || '';
          return (
            name.toLowerCase().includes(normalizedQuery) ||
            username.toLowerCase().includes(normalizedQuery)
          );
        })
        .sort(
          (a, b) =>
            Number(Boolean(b.userState?.isPinned)) -
            Number(Boolean(a.userState?.isPinned)),
        ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [directChats, normalizedQuery, spaceFilter],
  );

  const filteredChannels = useMemo(
    () =>
      channels
        .filter((channel) => {
          if (!matchesStateFilter(channel)) return false;
          return (
            channel.name.toLowerCase().includes(normalizedQuery) ||
            (channel.description || '').toLowerCase().includes(normalizedQuery)
          );
        })
        .sort(
          (a, b) =>
            Number(Boolean(b.userState?.isPinned)) -
            Number(Boolean(a.userState?.isPinned)),
        ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [channels, normalizedQuery, spaceFilter],
  );

  const archivedCount = useMemo(
    () =>
      [...directChats, ...channels].filter((c) => Boolean(c.userState?.isArchived))
        .length,
    [directChats, channels],
  );

  const unreadTotalCount = useMemo(
    () =>
      [...directChats, ...channels].filter(
        (c) => !c.userState?.isArchived && (c.unreadCount ?? 0) > 0,
      ).length,
    [directChats, channels],
  );

  const isUserOnline = (id?: string) =>
    Boolean(id) && onlineMembers.some((member) => member.userId === id);

  const isActiveChannel = (channel: Channel) =>
    currentChannel?.id === channel.id;

  const handleSelect = (channel: Channel) => {
    setOpenMenuChannelId(null);
    onSelectChannel(channel);
    onCloseMobile?.();
  };

  const renderConversationMenu = (chat: Channel) => {
    if (!onUpdateConversationState || openMenuChannelId !== chat.id) return null;
    const st = chat.userState;
    return (
      <>
        <div
          className="fixed inset-0 z-30"
          onClick={() => setOpenMenuChannelId(null)}
        />
        <div className="absolute right-2 top-11 z-40 w-44 rounded-xl border border-[#DFDBD2] bg-white p-1 text-xs shadow-xl dark:border-[#2A3942] dark:bg-[#202C33]">
          <button
            type="button"
            onClick={() => {
              setOpenMenuChannelId(null);
              void onUpdateConversationState(chat.id, { isPinned: !st?.isPinned });
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#111B21] hover:bg-[#F0F2F5] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]"
          >
            <Pin className="h-3.5 w-3.5 text-[#008069] dark:text-[#00A884]" />
            <span>{st?.isPinned ? 'Unpin chat' : 'Pin chat'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenuChannelId(null);
              void onUpdateConversationState(chat.id, {
                isFavorite: !st?.isFavorite,
              });
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#111B21] hover:bg-[#F0F2F5] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]"
          >
            <Star className="h-3.5 w-3.5 text-amber-500" />
            <span>{st?.isFavorite ? 'Remove favourite' : 'Add to favourites'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenuChannelId(null);
              void onUpdateConversationState(chat.id, { isMuted: !st?.isMuted });
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#111B21] hover:bg-[#F0F2F5] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]"
          >
            <BellOff className="h-3.5 w-3.5 text-[#54656F] dark:text-[#AEBAC1]" />
            <span>{st?.isMuted ? 'Unmute alerts' : 'Mute alerts'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenuChannelId(null);
              void onUpdateConversationState(chat.id, {
                isArchived: !st?.isArchived,
              });
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#111B21] hover:bg-[#F0F2F5] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]"
          >
            <Archive className="h-3.5 w-3.5 text-[#54656F] dark:text-[#AEBAC1]" />
            <span>{st?.isArchived ? 'Unarchive chat' : 'Archive chat'}</span>
          </button>
        </div>
      </>
    );
  };

  return (
    <div
      className={`${
        mobileOpen
          ? 'fixed top-14 bottom-14 left-0 z-40 flex shadow-2xl md:static md:inset-auto md:z-auto md:shadow-none'
          : 'hidden md:flex'
      } h-full shrink-0`}
    >
      {/* Channels and direct messages pane (single-rail layout inside CircleAppShell) */}
      <aside className="flex min-h-0 w-72 shrink-0 flex-col overflow-x-hidden border-r border-[#E7E3DC] bg-white sm:w-80 dark:border-[#2A3942] dark:bg-[#111B21]">
        {/* Sidebar heading */}
        <div className="border-b border-[#EFECE6] px-4 pb-3 pt-3.5 dark:border-[#2A3942]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#008069] dark:text-[#00A884]">
                Campus Circle
              </p>
              <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight text-[#111B21] dark:text-[#E9EDEF]">
                Chats
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {onOpenCreateChannel && (
                <button
                  type="button"
                  title="Create channel"
                  aria-label="Create channel"
                  onClick={onOpenCreateChannel}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E7E3DC] bg-[#F7F5F0] text-[#54656F] transition hover:border-[#008069]/40 hover:bg-[#E7FCEB] hover:text-[#008069] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#AEBAC1] dark:hover:text-[#00A884]"
                >
                  <Hash className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                title="Add friend"
                aria-label="Add friend"
                onClick={onOpenAddFriend}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#008069] text-white shadow-xs transition hover:bg-[#017561] dark:bg-[#00A884] dark:text-[#0B141A]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <label className="mb-2.5 flex items-center gap-2.5 rounded-full bg-[#F0F2F5] px-3.5 py-2 transition focus-within:ring-2 focus-within:ring-[#008069]/25 dark:bg-[#202C33]">
            <Search className="h-4 w-4 shrink-0 text-[#54656F] dark:text-[#8696A0]" />

            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search or start a new chat"
              aria-label="Search chats and channels"
              className="w-full min-w-0 bg-transparent text-xs text-[#111B21] outline-none placeholder:text-[#667781] dark:text-[#E9EDEF] dark:placeholder:text-[#8696A0]"
            />

            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="shrink-0 text-[#54656F] transition hover:text-[#111B21] dark:text-[#8696A0] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          {/* Phase 7 WhatsApp-style organization filter chips */}
          <div
            role="tablist"
            aria-label="Filter conversations"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'all', label: 'All' },
                {
                  id: 'unread',
                  label: unreadTotalCount > 0 ? `Unread (${unreadTotalCount})` : 'Unread',
                },
                { id: 'favorites', label: 'Favourites' },
                { id: 'direct', label: 'Direct' },
                { id: 'channels', label: 'Channels' },
                {
                  id: 'archived',
                  label: archivedCount > 0 ? `Archived (${archivedCount})` : 'Archived',
                },
              ] as const
            ).map((tab) => {
              const active = spaceFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSpaceFilter(tab.id)}
                  className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#D9FDD3] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                      : 'bg-[#F0F2F5] text-[#54656F] hover:bg-[#E7E3DC] dark:bg-[#202C33] dark:text-[#AEBAC1] dark:hover:bg-[#2A3942]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Add contact card */}
        <button
          type="button"
          onClick={onOpenAddFriend}
          className="group mx-3 mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border border-[#DFECE5] bg-[#F5FBF7] p-2.5 text-left transition hover:border-[#008069]/40 hover:bg-[#ECF9F1] dark:border-[#2A3942] dark:bg-[#182229] dark:hover:border-[#00A884]/40"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#008069] text-white shadow-xs transition group-hover:scale-105 dark:bg-[#00A884] dark:text-[#0B141A]">
            <Mail className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
              Add a friend
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#54656F] dark:text-[#8696A0]">
              Start a direct conversation
            </p>
          </div>

          <Plus className="h-4 w-4 shrink-0 text-[#008069] transition group-hover:rotate-90 dark:text-[#00A884]" />
        </button>

        {/* Scrollable lists */}
        <div className="chat-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-2.5 pb-3 pt-3.5">
          {/* Direct messages */}
          {spaceFilter !== 'channels' && (
            <section>
              <div className="mb-1.5 flex items-center justify-between px-2">
                <h2 className="text-[11px] font-semibold text-[#54656F] dark:text-[#8696A0]">
                  Direct messages
                </h2>
                <span className="rounded-full bg-[#F0F2F5] px-2 py-0.5 text-[10px] font-semibold text-[#54656F] dark:bg-[#202C33] dark:text-[#8696A0]">
                  {filteredDirectChats.length}
                </span>
              </div>

              <div className="space-y-0.5">
                {filteredDirectChats.length === 0 ? (
                  <p className="px-2 py-3 text-xs leading-5 text-[#667781] dark:text-[#8696A0]">
                    {normalizedQuery
                      ? 'No matching direct messages.'
                      : spaceFilter === 'archived'
                        ? 'No archived direct chats.'
                        : spaceFilter === 'favorites'
                          ? 'No favourite direct chats yet.'
                          : spaceFilter === 'unread'
                            ? 'All direct messages are caught up.'
                            : 'No friends yet. Add a friend to start chatting.'}
                  </p>
                ) : (
                  filteredDirectChats.map((dm) => {
                    const friend = dm.friend;
                    const online = isUserOnline(friend?.id);
                    const active = isActiveChannel(dm);
                    const unread = dm.unreadCount ?? 0;

                    return (
                      <div key={dm.id} className="group relative">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelect(dm)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelect(dm);
                            }
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition ${
                            active
                              ? 'bg-[#F0F2F5] text-[#111B21] dark:bg-[#2A3942] dark:text-[#E9EDEF]'
                              : 'text-[#3B4A54] hover:bg-[#F5F6F6] dark:text-[#D1D7DB] dark:hover:bg-[#202C33]'
                          }`}
                        >
                          <div className="relative shrink-0">
                            <CircleAvatar
                              src={friend?.avatarUrl}
                              name={friend?.name || 'Peer'}
                              sizeClass="h-10 w-10 text-xs"
                            />
                            <span
                              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white dark:border-[#111B21] ${
                                online
                                  ? 'bg-[#00A884]'
                                  : 'bg-[#CBD5E1] dark:bg-[#475569]'
                              }`}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <p className="truncate text-[13px] font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                                {friend?.name || 'Peer'}
                              </p>
                              {dm.userState?.isPinned && (
                                <Pin
                                  aria-label="Pinned"
                                  className="h-3 w-3 shrink-0 text-[#008069] dark:text-[#00A884]"
                                />
                              )}
                              {dm.userState?.isFavorite && (
                                <Star
                                  aria-label="Favourite"
                                  className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400"
                                />
                              )}
                              {dm.userState?.isMuted && (
                                <BellOff
                                  aria-label="Muted"
                                  className="h-3 w-3 shrink-0 text-[#667781]"
                                />
                              )}
                            </div>

                            <p className="mt-0.5 truncate text-[11px] text-[#667781] dark:text-[#8696A0]">
                              {online
                                ? 'Online'
                                : friend?.username
                                  ? `@${friend.username}`
                                  : 'Offline'}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {unread > 0 && !active && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00A884] px-1.5 text-[10px] font-bold text-white">
                                {unread > 99 ? '99+' : unread}
                              </span>
                            )}
                            {onUpdateConversationState && (
                              <button
                                type="button"
                                aria-label={`Chat options for ${friend?.name || 'Peer'}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuChannelId((prev) =>
                                    prev === dm.id ? null : dm.id,
                                  );
                                }}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#667781] opacity-70 transition hover:bg-black/5 hover:opacity-100 group-hover:opacity-100 dark:text-[#8696A0] dark:hover:bg-white/10"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        {renderConversationMenu(dm)}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* Campus channels / groups */}
          {spaceFilter !== 'direct' && (
            <section>
              <div className="mb-1.5 flex items-center justify-between px-2">
                <h2 className="text-[11px] font-semibold text-[#54656F] dark:text-[#8696A0]">
                  Campus channels
                </h2>
                {onOpenCreateChannel ? (
                  <button
                    type="button"
                    onClick={onOpenCreateChannel}
                    title="Create channel"
                    aria-label="Create channel"
                    className="cursor-pointer rounded-full p-1 text-[#54656F] transition hover:bg-[#E7FCEB] hover:text-[#008069] dark:text-[#8696A0] dark:hover:bg-[#202C33]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Hash className="h-3.5 w-3.5 text-[#667781]" />
                )}
              </div>

              <div className="space-y-0.5">
                {isLoadingChannels ? (
                  <div className="flex items-center gap-2 px-2 py-3 text-xs text-[#667781] dark:text-[#8696A0]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#008069]" />
                    <span>Loading channels...</span>
                  </div>
                ) : filteredChannels.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-[#667781] dark:text-[#8696A0]">
                    {normalizedQuery
                      ? 'No matching channels.'
                      : spaceFilter === 'archived'
                        ? 'No archived channels.'
                        : 'No channels available.'}
                  </p>
                ) : (
                  filteredChannels.map((channel) => {
                    const active = isActiveChannel(channel);
                    const unread = channel.unreadCount ?? 0;

                    return (
                      <div key={channel.id} className="group relative">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelect(channel)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelect(channel);
                            }
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition ${
                            active
                              ? 'bg-[#F0F2F5] font-semibold text-[#111B21] dark:bg-[#2A3942] dark:text-[#E9EDEF]'
                              : 'text-[#3B4A54] hover:bg-[#F5F6F6] hover:text-[#111B21] dark:text-[#D1D7DB] dark:hover:bg-[#202C33] dark:hover:text-white'
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                              active
                                ? 'bg-[#008069] text-white dark:bg-[#00A884] dark:text-[#0B141A]'
                                : 'bg-[#F0F2F5] text-[#54656F] dark:bg-[#202C33] dark:text-[#8696A0]'
                            }`}
                          >
                            <Hash className="h-3.5 w-3.5" />
                          </span>

                          <div className="flex min-w-0 flex-1 items-center gap-1.5">
                            <span className="truncate">{channel.name}</span>
                            {channel.name.startsWith('contract-') && (
                              <span className="shrink-0 rounded-full bg-[#EDF8EB] px-1.5 py-0.5 text-[9px] font-semibold text-[#0F6E00]">
                                Contract
                              </span>
                            )}
                            {channel.userState?.isPinned && (
                              <Pin className="h-3 w-3 shrink-0 text-[#008069] dark:text-[#00A884]" />
                            )}
                            {channel.userState?.isFavorite && (
                              <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                            )}
                            {channel.userState?.isMuted && (
                              <BellOff className="h-3 w-3 shrink-0 text-[#667781]" />
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {unread > 0 && !active && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00A884] px-1.5 text-[10px] font-bold text-white">
                                {unread > 99 ? '99+' : unread}
                              </span>
                            )}
                            {onUpdateConversationState && (
                              <button
                                type="button"
                                aria-label={`Channel options for ${channel.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuChannelId((prev) =>
                                    prev === channel.id ? null : channel.id,
                                  );
                                }}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#667781] opacity-70 transition hover:bg-black/5 hover:opacity-100 group-hover:opacity-100 dark:text-[#8696A0] dark:hover:bg-white/10"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        {renderConversationMenu(channel)}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}
        </div>

        {/* Signed-in user */}
        <div className="border-t border-[#EFECE6] bg-[#FAF9F6] px-3 py-2.5 dark:border-[#2A3942] dark:bg-[#111B21]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative shrink-0">
              <CircleAvatar
                src={userAvatarUrl}
                name={userName}
                initials={userInitials}
                sizeClass="h-9 w-9 text-xs"
              />
              <span
                className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#FAF9F6] dark:border-[#111B21] ${
                  isConnected ? 'bg-[#00A884]' : 'bg-amber-500'
                }`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                {userName}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#54656F] dark:text-[#8696A0]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isConnected ? 'bg-[#00A884]' : 'animate-pulse bg-amber-500'
                  }`}
                />
                {isConnected ? 'Connected' : 'Reconnecting...'}
              </p>
            </div>

            {onOpenAlerts ? (
              <button
                type="button"
                onClick={onOpenAlerts}
                title="Open Circle Alerts"
                aria-label="Open Circle Alerts"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#54656F] transition hover:bg-[#EAE6DF] hover:text-[#008069] dark:text-[#8696A0] dark:hover:bg-[#202C33] dark:hover:text-[#00A884]"
              >
                <Bell className="h-4 w-4" />
              </button>
            ) : (
              <Bell className="h-4 w-4 shrink-0 text-[#54656F]" />
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
