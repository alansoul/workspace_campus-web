'use client';

import React from 'react';
import {
  Bell,
  Calendar,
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

interface NavItem {
  id: CircleNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_RAIL_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'communities', label: 'Communities', icon: Users },
  { id: 'calls', label: 'Calls', icon: Phone },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'files', label: 'Files', icon: FolderOpen },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'search', label: 'Search', icon: Search },
];

const MOBILE_BOTTOM_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface CircleAppShellProps {
  activeSection: CircleNavSection;
  onSelectSection: (section: CircleNavSection) => void;
  presenceStatus: CirclePresenceStatus;
  userInitials: string;
  children: React.ReactNode;
}

export function CircleAppShell({
  activeSection,
  onSelectSection,
  presenceStatus,
  userInitials,
  children,
}: CircleAppShellProps) {
  const presenceDot = PRESENCE_META[presenceStatus]?.dotClass ?? 'bg-emerald-500';

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
      {/* Desktop / Tablet Primary Rail */}
      <nav
        aria-label="Northstar Circle Navigation"
        className="hidden w-[72px] shrink-0 flex-col items-center justify-between border-r border-slate-200 bg-slate-50 py-3 dark:border-slate-800 dark:bg-slate-900 md:flex"
      >
        <div className="flex flex-col items-center gap-1.5 overflow-y-auto px-1.5">
          {PRIMARY_RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectSection(item.id)}
                className={`group flex w-14 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors motion-reduce:transition-none ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="max-w-full truncate px-0.5 leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            aria-label="Profile and Presence"
            aria-current={activeSection === 'profile' ? 'page' : undefined}
            onClick={() => onSelectSection('profile')}
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
              activeSection === 'profile'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {userInitials || <User className="h-4 w-4" />}
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-50 dark:border-slate-900 ${presenceDot}`}
            />
          </button>

          <button
            type="button"
            aria-label="Settings and Privacy"
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            onClick={() => onSelectSection('settings')}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
              activeSection === 'settings'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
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
          <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900 md:hidden">
            {PRIMARY_RAIL_ITEMS.concat([{ id: 'profile', label: 'Profile', icon: User }]).map(
              (item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'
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
        className="flex h-14 shrink-0 items-center justify-around border-t border-slate-200 bg-white px-1 dark:border-slate-800 dark:bg-slate-950 md:hidden"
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
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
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
