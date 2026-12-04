'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Globe,
  Hash,
  Lock,
  Plus,
  Search,
  Settings2,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type {
  Channel,
  CommunityDetail,
  CommunitySummary,
} from '../types/chat.types';
import { ChannelTypeIcon } from './CommunityWorkbench';
import { CircleAvatar } from './CircleAvatar';

interface CommunitySidebarProps {
  communities: CommunitySummary[];
  selectedCommunityId: string | null;
  communityDetail: CommunityDetail | null;
  loadingCommunities: boolean;
  loadingDetail: boolean;
  currentChannelId?: string | null;
  viewMode: 'workbench' | 'channel';
  onSelectCommunity: (communityId: string) => void;
  onOpenChannel: (channel: Channel) => void;
  onShowOverview: () => void;
  onMarkCommunityRead?: (communityId: string) => void;
  onOpenSpaceCreator?: () => void;
  isConnected: boolean;
  userName: string;
  userInitials: string;
  userAvatarUrl?: string | null;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function CommunitySidebar({
  communities,
  selectedCommunityId,
  communityDetail,
  loadingCommunities,
  loadingDetail,
  currentChannelId,
  viewMode,
  onSelectCommunity,
  onOpenChannel,
  onShowOverview,
  onMarkCommunityRead,
  isConnected,
  userName,
  userInitials,
  userAvatarUrl,
  mobileOpen = false,
  onCloseMobile,
}: CommunitySidebarProps) {
  const [channelFilter, setChannelFilter] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  const selectedSummary = useMemo(
    () => communities.find((c) => c.id === selectedCommunityId) || communities[0] || null,
    [communities, selectedCommunityId],
  );

  const activeCommunityName = communityDetail?.name || selectedSummary?.name || 'Campus Spaces';
  const activeMemberCount = communityDetail?.memberCount ?? selectedSummary?.memberCount ?? 0;
  const activeVisibility = communityDetail?.visibility || selectedSummary?.visibility || 'CAMPUS_ONLY';
  const activeUnreadCount =
    communityDetail?.unreadCount ??
    (communityDetail?.channels || []).reduce((sum, ch) => sum + (ch.unreadCount || 0), 0);

  const groupedChannels = useMemo(() => {
    const channels = communityDetail?.channels || [];
    const normalized = channelFilter.trim().toLowerCase();
    const visible = normalized
      ? channels.filter((ch) => ch.name.toLowerCase().includes(normalized))
      : channels;

    const byCat = new Map<string, Channel[]>();
    const uncategorized: Channel[] = [];

    for (const ch of visible) {
      if (ch.categoryId) {
        const list = byCat.get(ch.categoryId) || [];
        list.push(ch);
        byCat.set(ch.categoryId, list);
      } else {
        uncategorized.push(ch);
      }
    }

    const categoryGroups = (communityDetail?.categories || [])
      .map((cat) => ({
        id: cat.id,
        name: cat.name,
        items: byCat.get(cat.id) || [],
      }))
      .filter((group) => !normalized || group.items.length > 0);

    return { categoryGroups, uncategorized };
  }, [communityDetail, channelFilter]);

  const toggleCategory = (catId: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  return (
    <>
      {mobileOpen && onCloseMobile && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Community Navigation Sidebar"
        data-testid="community-sidebar"
        className={`fixed top-14 bottom-14 left-0 z-40 flex h-[calc(100%-7rem)] w-72 shrink-0 flex-col overflow-x-hidden border-r border-[#DFDBD2] bg-white transition-transform duration-200 md:static md:h-full md:w-76 md:translate-x-0 dark:border-[#222E35] dark:bg-[#111B21] ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Top Space Identity Header */}
        <div className="shrink-0 border-b border-[#DFDBD2] bg-[#F0F2F5]/85 px-3.5 py-3 dark:border-[#222E35] dark:bg-[#202C33]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-extrabold text-white shadow-xs">
                {activeCommunityName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold tracking-tight text-[#111B21] dark:text-[#E9EDEF]">
                  {activeCommunityName}
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#54656F] dark:text-[#8696A0]">
                  <span className="inline-flex items-center gap-1">
                    {activeVisibility === 'PRIVATE' ? (
                      <Lock className="h-3 w-3" />
                    ) : (
                      <Globe className="h-3 w-3" />
                    )}
                    {activeVisibility === 'CAMPUS_ONLY'
                      ? 'Campus'
                      : activeVisibility === 'PRIVATE'
                        ? 'Private'
                        : 'Public'}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {activeMemberCount}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {activeUnreadCount > 0 && communityDetail && onMarkCommunityRead && (
                <button
                  type="button"
                  onClick={() => onMarkCommunityRead(communityDetail.id)}
                  title="Mark all channels read"
                  aria-label="Mark space read"
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10.5px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <CheckCheck className="h-3 w-3" />
                  <span>Read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onShowOverview();
                  onCloseMobile?.();
                }}
                title="Space hub & settings"
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  viewMode === 'workbench'
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[#DFDBD2] bg-white text-[#3B4A54] hover:border-emerald-500 hover:text-emerald-700 dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]'
                }`}
              >
                <Settings2 className="h-3 w-3" />
                <span>Hub</span>
              </button>

              {onCloseMobile && (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close space sidebar"
                  className="rounded-lg p-1 text-[#54656F] hover:bg-black/5 md:hidden dark:text-[#AEBAC1] dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Space Switcher Strip */}
          {communities.length > 0 && (
            <div className="chat-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {communities.map((comm) => {
                const isSelected = comm.id === selectedCommunityId;
                const spaceUnread = comm.unreadCount ?? 0;
                return (
                  <button
                    key={comm.id}
                    type="button"
                    onClick={() => onSelectCommunity(comm.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      isSelected
                        ? 'bg-[#D9FDD3] text-[#008069] ring-1 ring-emerald-500/40 dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                        : 'bg-white/80 text-[#54656F] hover:bg-white dark:bg-[#111B21] dark:text-[#8696A0] dark:hover:text-[#E9EDEF]'
                    }`}
                  >
                    <span className="max-w-28 truncate block">{comm.name}</span>
                    {spaceUnread > 0 && (
                      <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 py-0.2 text-[9.5px] font-bold text-white">
                        {spaceUnread > 99 ? '99+' : spaceUnread}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onShowOverview}
                title="Browse or create Space"
                aria-label="Browse or create Space"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] text-[#54656F] hover:border-emerald-500 hover:text-emerald-700 dark:border-[#2A3942] dark:text-[#8696A0]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Channel filter within selected space */}
          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667781] dark:text-[#8696A0]" />
            <input
              type="search"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              placeholder={`Search channels in ${activeCommunityName}...`}
              aria-label="Filter community channels"
              className="w-full rounded-xl border border-[#DFDBD2] bg-white py-1.5 pl-8 pr-3 text-xs text-[#111B21] outline-none placeholder:text-[#667781] focus:border-emerald-500 dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#E9EDEF]"
            />
          </div>
        </div>

        {/* Community Channel Tree */}
        <div className="chat-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-2.5 py-3">
          {loadingCommunities || loadingDetail ? (
            <div className="space-y-2 px-1">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-9 animate-pulse rounded-xl bg-slate-100 dark:bg-[#202C33]"
                />
              ))}
            </div>
          ) : !communityDetail ? (
            <div className="rounded-2xl border border-dashed border-[#DFDBD2] p-4 text-center text-xs text-[#54656F] dark:border-[#2A3942] dark:text-[#8696A0]">
              Select or create a Campus Space to view its categories and channels.
            </div>
          ) : (
            <>
              {groupedChannels.categoryGroups.map((group) => {
                const isCollapsed = Boolean(collapsedCategories[group.id]);
                return (
                  <div key={group.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleCategory(group.id)}
                      className="flex w-full items-center justify-between px-1.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#54656F] hover:text-[#111B21] dark:text-[#8696A0] dark:hover:text-[#E9EDEF]"
                    >
                      <span className="flex min-w-0 items-center gap-1 truncate">
                        {isCollapsed ? (
                          <ChevronRight className="h-3 w-3 shrink-0" />
                        ) : (
                          <ChevronDown className="h-3 w-3 shrink-0" />
                        )}
                        <span className="truncate">{group.name}</span>
                      </span>
                      <span className="shrink-0 text-[10px] font-medium">
                        {group.items.length}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-0.5">
                        {group.items.map((ch) => (
                          <CommunityChannelRow
                            key={ch.id}
                            channel={ch}
                            isActive={viewMode === 'channel' && currentChannelId === ch.id}
                            onClick={() => {
                              onOpenChannel(ch);
                              onCloseMobile?.();
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {groupedChannels.uncategorized.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-1.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#54656F] dark:text-[#8696A0]">
                    <span className="flex items-center gap-1">
                      <Hash className="h-3 w-3" />
                      <span>Channels</span>
                    </span>
                    <span className="text-[10px] font-medium">
                      {groupedChannels.uncategorized.length}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {groupedChannels.uncategorized.map((ch) => (
                      <CommunityChannelRow
                        key={ch.id}
                        channel={ch}
                        isActive={viewMode === 'channel' && currentChannelId === ch.id}
                        onClick={() => {
                          onOpenChannel(ch);
                          onCloseMobile?.();
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {groupedChannels.categoryGroups.length === 0 &&
                groupedChannels.uncategorized.length === 0 && (
                  <p className="px-2 py-4 text-center text-xs text-[#667781] dark:text-[#8696A0]">
                    No matching channels in {activeCommunityName}.
                  </p>
                )}
            </>
          )}
        </div>

        {/* Distinct Community Identity Footer */}
        <div className="shrink-0 border-t border-[#DFDBD2] bg-[#F8FAFC] px-3 py-2.5 dark:border-[#222E35] dark:bg-[#182229]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative shrink-0">
                <CircleAvatar
                  src={userAvatarUrl}
                  name={userName}
                  initials={userInitials}
                  sizeClass="h-8 w-8 text-[11px]"
                />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#F8FAFC] dark:border-[#182229] ${
                    isConnected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
                  {userName}
                </div>
                <div className="flex items-center gap-1 truncate text-[10.5px] text-emerald-700 dark:text-emerald-400">
                  <Shield className="h-3 w-3 shrink-0" />
                  <span className="truncate">Space: {activeCommunityName}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onShowOverview}
              className="shrink-0 rounded-lg px-2 py-1 text-[10.5px] font-semibold text-[#54656F] hover:bg-black/5 dark:text-[#AEBAC1] dark:hover:bg-white/10"
            >
              Manage
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function CommunityChannelRow({
  channel,
  isActive,
  onClick,
}: {
  channel: Channel;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
        isActive
          ? 'bg-[#D9FDD3] font-semibold text-[#008069] dark:bg-[#005C4B] dark:text-[#E9EDEF]'
          : 'text-[#3B4A54] hover:bg-[#F0F2F5] dark:text-[#D1D7DB] dark:hover:bg-[#202C33]'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <ChannelTypeIcon
          type={channel.type}
          className="h-3.5 w-3.5 shrink-0 opacity-85"
        />
        <span className="truncate">{channel.name}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {(channel.activeVoiceCount ?? 0) > 0 && (
          <span
            title={`${channel.activeVoiceCount} live in room`}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>{channel.activeVoiceCount}</span>
          </span>
        )}
        {(channel.unreadCount ?? 0) > 0 && !isActive && (
          <span
            data-testid={`channel-unread-${channel.id}`}
            className="inline-flex min-w-4.5 items-center justify-center rounded-full bg-[#008069] px-1.5 py-0.5 text-[9.5px] font-bold text-white dark:bg-[#00A884] dark:text-[#0B141A]"
          >
            {(channel.unreadCount ?? 0) > 99 ? '99+' : channel.unreadCount}
          </span>
        )}
        {channel.type && channel.type !== 'TEXT' && (
          <span className="rounded bg-black/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide dark:bg-white/10">
            {channel.type === 'ANNOUNCEMENT' ? 'NEWS' : channel.type}
          </span>
        )}
        {(channel.isPrivate || channel.isLocked) && (
          <Lock className="h-3 w-3 opacity-70" />
        )}
      </div>
    </button>
  );
}
