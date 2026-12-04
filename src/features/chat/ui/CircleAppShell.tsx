'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Calendar,
  CircleDot,
  Compass,
  FolderOpen,
  Home,
  MessageSquare,
  Phone,
  Search,
  Settings,
  User,
  Users,
} from 'lucide-react';
import type { CircleNavSection, CirclePresenceStatus } from '../types/chat.types';
import { PRESENCE_META } from './CirclePanels';
import { CircleAvatar } from './CircleAvatar';

interface NavItem {
  id: CircleNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_RAIL_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'updates', label: 'Updates', icon: CircleDot },
  { id: 'communities', label: 'Spaces', icon: Users },
  { id: 'calls', label: 'Calls', icon: Phone },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'files', label: 'Files', icon: FolderOpen },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'search', label: 'Search', icon: Search },
];

const MOBILE_BOTTOM_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'calls', label: 'Calls', icon: Phone },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface CircleAppShellProps {
  activeSection: CircleNavSection;
  onSelectSection: (section: CircleNavSection) => void;
  presenceStatus: CirclePresenceStatus;
  userInitials: string;
  userAvatarUrl?: string | null;
  userName?: string;
  activeCallCount?: number;
  children: React.ReactNode;
}

export function CircleAppShell({
  activeSection,
  onSelectSection,
  presenceStatus,
  userInitials,
  userAvatarUrl,
  userName,
  activeCallCount = 0,
  children,
}: CircleAppShellProps) {
  const presenceDot = PRESENCE_META[presenceStatus]?.dotClass ?? 'bg-emerald-500';

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
      {/* Desktop / Tablet Primary Rail */}
      <nav
        aria-label="Northstar Circle Navigation"
        className="hidden w-[84px] shrink-0 flex-col items-center justify-between border-r border-[#E7E3DC] bg-[#F7F5F0] py-3 dark:border-[#2A3942] dark:bg-[#111B21] md:flex"
      >
        <div className="chat-scrollbar flex min-h-0 w-full flex-col items-center gap-1 overflow-y-auto overflow-x-hidden px-1.5">
          <Link
            href="/dashboard"
            aria-label="Back to Dashboard"
            title="Back to Workspace Dashboard"
            className="mb-1 flex w-[68px] flex-col items-center justify-center gap-1 rounded-xl border border-[#DFDBD2] bg-white py-2 text-[10.5px] font-semibold text-[#111B21] transition-colors hover:bg-[#EAE6DF] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="leading-none">Dashboard</span>
          </Link>
          {PRIMARY_RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const showCallBadge = item.id === 'calls' && activeCallCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectSection(item.id)}
                className={`relative group flex w-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors motion-reduce:transition-none ${
                  active
                    ? 'bg-[#008069] text-white shadow-sm dark:bg-[#00A884] dark:text-[#0B141A]'
                    : 'text-[#54656F] hover:bg-[#EAE6DF] dark:text-[#AEBAC1] dark:hover:bg-[#202C33]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="max-w-full whitespace-nowrap px-0.5 leading-none">{item.label}</span>
                {showCallBadge && (
                  <span
                    aria-label={`${activeCallCount} active calls`}
                    className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00A884] px-1 text-[9px] font-bold text-white shadow-xs"
                  >
                    {activeCallCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2 border-t border-[#E7E3DC] pt-2 dark:border-[#2A3942]">
          <button
            type="button"
            aria-label="Profile and Presence"
            aria-current={activeSection === 'profile' ? 'page' : undefined}
            onClick={() => onSelectSection('profile')}
            className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-xs font-bold transition-colors ${
              activeSection === 'profile'
                ? 'ring-2 ring-[#008069] ring-offset-2 dark:ring-[#00A884] dark:ring-offset-[#111B21]'
                : ''
            }`}
          >
            {userAvatarUrl ? (
              <CircleAvatar
                src={userAvatarUrl}
                name={userName}
                initials={userInitials}
                sizeClass="h-10 w-10 text-xs"
              />
            ) : (
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  activeSection === 'profile'
                    ? 'bg-[#008069] text-white dark:bg-[#00A884] dark:text-[#0B141A]'
                    : 'bg-[#E7E3DC] text-[#111B21] hover:bg-[#DCD7CD] dark:bg-[#202C33] dark:text-[#E9EDEF] dark:hover:bg-[#2A3942]'
                }`}
              >
                {userInitials || <User className="h-4 w-4" />}
              </span>
            )}
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#F7F5F0] dark:border-[#111B21] ${presenceDot}`}
            />
          </button>

          <button
            type="button"
            aria-label="Settings and Privacy"
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            onClick={() => onSelectSection('settings')}
            className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-colors ${
              activeSection === 'settings'
                ? 'bg-[#008069] text-white dark:bg-[#00A884] dark:text-[#0B141A]'
                : 'text-[#54656F] hover:bg-[#EAE6DF] dark:text-[#AEBAC1] dark:hover:bg-[#202C33]'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </nav>

      {/* Main Content Stage */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile Quick Sub-Section Strip when browsing non-Messages tabs */}
        {activeSection !== 'messages' && (
          <div className="chat-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#E7E3DC] bg-[#F7F5F0] px-3 py-2 dark:border-[#2A3942] dark:bg-[#111B21] md:hidden">
            <Link
              href="/dashboard"
              aria-label="Back to Dashboard"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DFDBD2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111B21] dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>
            {PRIMARY_RAIL_ITEMS.concat([{ id: 'profile', label: 'Profile', icon: User }]).map(
              (item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
                      active
                        ? 'bg-[#008069] text-white dark:bg-[#00A884] dark:text-[#0B141A]'
                        : 'bg-white text-[#54656F] dark:bg-[#202C33] dark:text-[#AEBAC1]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              },
            )}
          </div>
        )}

        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">{children}</div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Northstar Circle Mobile Navigation"
        className="flex h-14 shrink-0 items-center justify-around border-t border-[#E7E3DC] bg-[#F7F5F0] px-1 dark:border-[#2A3942] dark:bg-[#111B21] md:hidden"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectSection(item.id)}
              className={`flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#008069] dark:text-[#00A884]'
                  : 'text-[#54656F] hover:text-[#111B21] dark:text-[#8696A0] dark:hover:text-[#E9EDEF]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
