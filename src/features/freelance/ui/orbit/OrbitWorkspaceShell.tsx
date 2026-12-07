'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Command,
  Globe2,
  GraduationCap,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { AppLauncher } from '@/components/layout/AppLauncher';
import { UserProfileMenu } from '@/components/layout/UserProfileMenu';
import { ObsidianMoonToggle } from '@/components/ui/ObsidianMoonToggle';
import type { DisplayCurrency } from '../../services/workflowV2.service';
import {
  WorkspaceModeSwitcher,
  type WorkspaceModeType,
} from '../northstar/WorkspaceModeSwitcher';
import { OrbitMark } from './OrbitMark';
import {
  OrbitCommandPalette,
  type OrbitCommandItem,
} from './OrbitCommandPalette';

export interface OrbitPrimaryRailItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
  active: boolean;
  onSelect: () => void;
}

export interface OrbitSecondaryNavGroup {
  label: string;
  items: Array<{
    id: string;
    label: string;
    href?: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    active: boolean;
    onSelect?: () => void;
  }>;
}

export interface OrbitMobileDockItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badgeCount?: number;
  onSelect: () => void;
}

interface OrbitWorkspaceShellProps {
  title: string;
  subtitle?: string;
  userRole?: string;
  activeMode: WorkspaceModeType;
  isAdminCapable?: boolean;
  isAgencyCapable?: boolean;
  onSwitchMode: (mode: WorkspaceModeType) => void;
  primaryRail: OrbitPrimaryRailItem[];
  secondaryGroups: OrbitSecondaryNavGroup[];
  mobileDock?: OrbitMobileDockItem[];
  scope?: 'GLOBAL' | 'CAMPUS_ONLY';
  onScopeChange?: (scope: 'GLOBAL' | 'CAMPUS_ONLY') => void;
  currency?: DisplayCurrency;
  onCurrencyChange?: (currency: DisplayCurrency) => void;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  commandItems?: OrbitCommandItem[];
  rightPanel?: React.ReactNode;
  quickHeaderAction?: React.ReactNode;
  children: React.ReactNode;
}

export function OrbitWorkspaceShell({
  title,
  subtitle,
  userRole = 'STUDENT',
  activeMode,
  isAdminCapable = false,
  isAgencyCapable = true,
  onSwitchMode,
  primaryRail,
  secondaryGroups,
  mobileDock,
  scope = 'GLOBAL',
  onScopeChange,
  currency = 'INR',
  onCurrencyChange,
  unreadNotifications = 0,
  onOpenNotifications,
  commandItems = [],
  rightPanel,
  quickHeaderAction,
  children,
}: OrbitWorkspaceShellProps) {
  const [secondaryCollapsed, setSecondaryCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const renderSecondaryNav = (onAfterSelect?: () => void) => (
    <div className="space-y-5">
      {secondaryGroups.map((group) => (
        <div key={group.label} className="space-y-1">
          <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--orbit-text-muted)]">
            {group.label}
          </div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const classes = `orbit-focus-ring w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
              item.active
                ? 'bg-[var(--orbit-primary)] text-white shadow-xs'
                : 'text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)]'
            }`;

            if (item.href && !item.onSelect) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={onAfterSelect}
                  className={classes}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`orbit-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        item.active
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.onSelect?.();
                  onAfterSelect?.();
                }}
                className={classes}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`orbit-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      item.active
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className="northstar-orbit-root min-h-screen flex bg-[var(--orbit-bg)] text-[var(--orbit-text)]">
      {/* Desktop Slim Primary Rail (72px) */}
      <aside
        aria-label="Primary workspace navigation"
        className="hidden lg:flex w-[72px] shrink-0 flex-col items-center justify-between py-4 border-r border-[var(--orbit-border)] bg-[var(--orbit-surface)] sticky top-0 h-screen z-30"
      >
        <div className="flex flex-col items-center gap-4 w-full px-2">
          <Link
            href="/freelance"
            title="Northstar Workflow Home"
            className="orbit-focus-ring rounded-xl p-1 hover:opacity-90 transition-opacity"
          >
            <OrbitMark size={36} />
          </Link>

          <nav className="flex flex-col items-center gap-1.5 w-full pt-2">
            {primaryRail.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={item.active}
                  onClick={item.onSelect}
                  className={`orbit-focus-ring relative group w-12 h-11 rounded-xl flex flex-col items-center justify-center transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[var(--orbit-primary)] text-white shadow-sm'
                      : 'text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="text-[9.5px] font-medium leading-none mt-1 truncate max-w-[44px]">
                    {item.label}
                  </span>
                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span className="orbit-tabular absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--orbit-coral)] text-[#14172B] text-[10px] font-bold flex items-center justify-center">
                      {item.badgeCount > 99 ? '99+' : item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2 px-2">
          <button
            type="button"
            onClick={() => setSecondaryCollapsed((prev) => !prev)}
            title={secondaryCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={secondaryCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="orbit-focus-ring h-10 w-10 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)] flex items-center justify-center cursor-pointer"
          >
            {secondaryCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>

      {/* Desktop Context-Aware Secondary Sidebar (236px) */}
      {!secondaryCollapsed && (
        <aside
          aria-label="Workspace sections"
          className="hidden lg:flex w-[236px] shrink-0 flex-col border-r border-[var(--orbit-border)] bg-[var(--orbit-surface)]/85 sticky top-0 h-screen z-20"
        >
          <div className="h-[68px] px-4 border-b border-[var(--orbit-border)] flex flex-col justify-center shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--orbit-primary)]">
              Northstar Orbit
            </span>
            <span className="text-[15px] font-semibold text-[var(--orbit-text)] truncate">
              {title}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto orbit-scroll-thin p-3">
            {renderSecondaryNav()}
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Unified Top Header (68px desktop, 60px mobile) */}
        <header className="min-h-[60px] lg:h-[68px] sticky top-0 z-30 border-b border-[var(--orbit-border)] bg-[var(--orbit-surface)]/95 backdrop-blur-md px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden orbit-focus-ring h-10 w-10 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <Link
              href="/freelance"
              className="lg:hidden inline-flex items-center gap-2 min-w-0"
            >
              <OrbitMark size={28} />
            </Link>

            <div className="min-w-0 hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-[var(--orbit-text)] truncate">
                  {title}
                </span>
                {subtitle && (
                  <span className="hidden xl:inline text-[12px] text-[var(--orbit-text-muted)] truncate">
                    / {subtitle}
                  </span>
                )}
              </div>
            </div>

            {commandItems.length > 0 && (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="orbit-focus-ring hidden md:inline-flex items-center justify-between gap-3 w-56 xl:w-72 h-9 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/70 px-3 text-[12.5px] text-[var(--orbit-text-secondary)] hover:border-[var(--orbit-primary)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="w-3.5 h-3.5 text-[var(--orbit-text-muted)] shrink-0" />
                  <span className="truncate">Jump or search workflow...</span>
                </span>
                <kbd className="inline-flex items-center gap-0.5 rounded-md border border-[var(--orbit-border)] bg-[var(--orbit-surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--orbit-text-muted)]">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onScopeChange && (
              <div className="hidden xl:inline-flex items-center rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => onScopeChange('GLOBAL')}
                  className={`orbit-focus-ring inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                    scope === 'GLOBAL'
                      ? 'bg-[var(--orbit-surface)] text-[var(--orbit-text)] shadow-2xs'
                      : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
                  }`}
                >
                  <Globe2 className="w-3.5 h-3.5 text-[var(--orbit-blue)]" />
                  Global
                </button>
                <button
                  type="button"
                  onClick={() => onScopeChange('CAMPUS_ONLY')}
                  className={`orbit-focus-ring inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                    scope === 'CAMPUS_ONLY'
                      ? 'bg-[var(--orbit-surface)] text-[var(--orbit-text)] shadow-2xs'
                      : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5 text-[var(--orbit-primary)]" />
                  Campus
                </button>
              </div>
            )}

            {onCurrencyChange && (
              <div className="hidden sm:inline-flex items-center rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] p-0.5 text-[11px] font-semibold orbit-tabular">
                {(['INR', 'USD', 'EUR'] as DisplayCurrency[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => onCurrencyChange(cur)}
                    className={`orbit-focus-ring rounded-lg px-2 py-1 cursor-pointer transition-colors ${
                      currency === cur
                        ? 'bg-[var(--orbit-surface)] text-[var(--orbit-text)] shadow-2xs'
                        : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            )}

            <div className="hidden md:block">
              <WorkspaceModeSwitcher
                activeMode={activeMode}
                isAdminCapable={isAdminCapable}
                isAgencyCapable={isAgencyCapable}
                onSwitch={onSwitchMode}
              />
            </div>

            {quickHeaderAction}

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Workflow notifications"
                className="orbit-focus-ring relative h-9 w-9 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)] flex items-center justify-center cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="orbit-tabular absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--orbit-coral)] text-[#14172B] text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </button>
            )}

            <span className="inline-flex items-center shrink-0">
              <ObsidianMoonToggle size={54} className="w-[58px] sm:w-[66px]" />
            </span>

            <AppLauncher userRole={userRole} />
            <UserProfileMenu />
          </div>

          {/* Mobile / Tablet Role Switcher Bar */}
          <div className="w-full md:hidden flex items-center justify-between gap-2 pt-1 border-t border-[var(--orbit-border)]/70">
            <WorkspaceModeSwitcher
              compact
              activeMode={activeMode}
              isAdminCapable={isAdminCapable}
              isAgencyCapable={isAgencyCapable}
              onSwitch={onSwitchMode}
            />
            {commandItems.length > 0 && (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Search workflow"
                className="orbit-focus-ring h-8 w-8 rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] text-[var(--orbit-text-secondary)] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Grid + Optional Right Context Panel */}
        <div
          className={`flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-7 py-5 sm:py-6 pb-24 lg:pb-8 ${
            rightPanel
              ? 'grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start'
              : 'block'
          }`}
        >
          <main className="min-w-0 space-y-6">{children}</main>
          {rightPanel && (
            <aside className="min-w-0 space-y-4 xl:sticky xl:top-[92px]">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile workspace menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-[292px] max-w-[85vw] h-full bg-[var(--orbit-surface)] border-r border-[var(--orbit-border)] flex flex-col">
            <div className="px-4 py-3.5 border-b border-[var(--orbit-border)] flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <OrbitMark size={30} />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-primary)]">
                    Northstar Orbit
                  </div>
                  <div className="text-[14px] font-semibold text-[var(--orbit-text)] truncate">
                    {title}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="h-9 w-9 rounded-xl border border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(onScopeChange || onCurrencyChange) && (
              <div className="px-4 py-3 border-b border-[var(--orbit-border)] flex flex-wrap items-center gap-2">
                {onScopeChange && (
                  <button
                    type="button"
                    onClick={() =>
                      onScopeChange(scope === 'GLOBAL' ? 'CAMPUS_ONLY' : 'GLOBAL')
                    }
                    className="min-h-[36px] rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] px-3 text-[12px] font-medium text-[var(--orbit-text)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {scope === 'GLOBAL' ? (
                      <>
                        <Globe2 className="w-3.5 h-3.5 text-[var(--orbit-blue)]" /> Global
                      </>
                    ) : (
                      <>
                        <GraduationCap className="w-3.5 h-3.5 text-[var(--orbit-primary)]" /> Campus
                      </>
                    )}
                  </button>
                )}
                {onCurrencyChange && (
                  <div className="inline-flex rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] p-0.5 text-[11px] font-semibold">
                    {(['INR', 'USD', 'EUR'] as DisplayCurrency[]).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => onCurrencyChange(cur)}
                        className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                          currency === cur
                            ? 'bg-[var(--orbit-surface)] text-[var(--orbit-text)]'
                            : 'text-[var(--orbit-text-secondary)]'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto orbit-scroll-thin p-3">
              {renderSecondaryNav(() => setMobileMenuOpen(false))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Dock (lg:hidden) */}
      {mobileDock && mobileDock.length > 0 && (
        <nav
          aria-label="Quick mobile navigation"
          className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)]/95 backdrop-blur-md px-2 py-1.5 shadow-xl flex items-center justify-around gap-1 pb-[max(6px,env(safe-area-inset-bottom))]"
        >
          {mobileDock.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                className={`orbit-focus-ring relative min-h-[44px] flex-1 rounded-xl px-1.5 py-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  item.active
                    ? 'bg-[var(--orbit-primary)] text-white'
                    : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full">{item.label}</span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span className="orbit-tabular absolute top-1 right-2 h-2 w-2 rounded-full bg-[var(--orbit-coral)]" />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Global Command Palette */}
      <OrbitCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
        currency={currency}
        scope={scope}
      />
    </div>
  );
}
