'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Clock,
  Compass,
  FolderKanban,
  Globe2,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  MessageSquare,
  Package,
  ShoppingBag,
  Sparkles,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { DynamicScrollNotch } from '@/components/ui/DynamicScrollNotch';
import {
  northstarService,
  getApiErrorMessage,
} from '../../services/northstar.service';
import {
  workflowV2Service,
  formatDisplayMoney,
  type DisplayCurrency,
} from '../../services/workflowV2.service';
import type {
  FinancialOverviewResponse,
  MarketplaceContract,
  RoleAnalyticsResponse,
} from '../../types/northstar.types';
import { WorkspaceModeSwitcher } from './WorkspaceModeSwitcher';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ContractRoomPanel } from './ContractRoomPanel';
import { AgencyWorkspaceView } from './AgencyWorkspaceView';
import { ServicesMarketplacePanel } from './ServicesMarketplacePanel';
import { PortfolioGrowthPanel } from './PortfolioGrowthPanel';
import { RoleAnalyticsPanel } from './RoleInsightsPanels';
import { BillingAndInvoicesPanel } from './BillingAndInvoicesPanel';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

type HubSection =
  | 'overview'
  | 'notifications'
  | 'explore-services'
  | 'find-jobs'
  | 'hire-talent'
  | 'my-services'
  | 'portfolio'
  | 'custom-offers'
  | 'invitations'
  | 'contracts'
  | 'service-orders'
  | 'tracker'
  | 'consultations'
  | 'analytics'
  | 'wallet'
  | 'reputation'
  | 'ai'
  | 'agency';

const HUB_CACHE_TTL_MS = 30_000;
const hubSummaryCache = new Map<
  string,
  {
    ts: number;
    contracts: MarketplaceContract[];
    finance: FinancialOverviewResponse | null;
    analytics: RoleAnalyticsResponse | null;
    unreadAlerts: number;
  }
>();

interface NavGroup {
  label: string;
  items: Array<{
    id: HubSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }>;
}

/**
 * Upwork × Fiverr Pure White-Theme Unified Northstar Workflow Hub.
 * Combines Job Marketplace + Fiverr Service Storefront + Escrow Contracts +
 * Hourly Tracker + Change Orders + Portfolios + Consultations + Workflow AI.
 */
export function NorthstarUnifiedWorkflowHub() {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [section, setSection] = useState<HubSection>('explore-services');
  const [optimisticMode, setOptimisticMode] = useState<'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN' | null>(null);
  const [currency, setCurrency] = useState<DisplayCurrency>('INR');
  const [scope, setScope] = useState<'GLOBAL' | 'CAMPUS_ONLY'>('GLOBAL');
  const [contracts, setContracts] = useState<MarketplaceContract[]>([]);
  const [finance, setFinance] = useState<FinancialOverviewResponse | null>(null);
  const [financeError, setFinanceError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<RoleAnalyticsResponse | null>(null);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [selectedContractId, setSelectedContractId] = useState<string>('');
  const loadSeqRef = useRef(0);

  const activeRoleMode = (optimisticMode ||
    user?.activeWorkspaceMode ||
    'FREELANCER') as 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN';

  const userId = user?.id;
  const loadSummary = useCallback(async (forceRefresh = false) => {
    if (!userId) return;
    const reqId = ++loadSeqRef.current;
    const cached = !forceRefresh ? hubSummaryCache.get(userId) : undefined;
    if (cached) {
      setContracts(cached.contracts);
      setFinance(cached.finance);
      setAnalytics(cached.analytics);
      setUnreadAlerts(cached.unreadAlerts);
      setSelectedContractId((prev) => prev || cached.contracts[0]?.id || '');
      if (Date.now() - cached.ts < HUB_CACHE_TTL_MS) {
        return;
      }
    }
    try {
      const [ctrs, finRes, notifs, analyticsRes] = await Promise.all([
        northstarService.listContracts().catch(() => null),
        northstarService.getFinancialOverviewSafe(),
        workflowV2Service.listNotifications().catch(() => null),
        northstarService.getMyAnalytics().catch(() => null),
      ]);
      if (reqId !== loadSeqRef.current) return;
      const fin = finRes.data;
      setFinanceError(finRes.error);
      const prevCached = hubSummaryCache.get(userId);
      const loadedContracts = ctrs ?? prevCached?.contracts ?? [];
      const loadedUnread = notifs ? notifs.unreadCount || 0 : (prevCached?.unreadAlerts ?? 0);
      hubSummaryCache.set(userId, {
        ts: Date.now(),
        contracts: loadedContracts,
        finance: fin ?? prevCached?.finance ?? null,
        analytics: analyticsRes ?? prevCached?.analytics ?? null,
        unreadAlerts: loadedUnread,
      });
      if (ctrs) setContracts(loadedContracts);
      if (fin) setFinance(fin);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (notifs) setUnreadAlerts(loadedUnread);
      setSelectedContractId((prev) => prev || loadedContracts[0]?.id || '');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load workspace overview.'));
    }
  }, [userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

  useAutoRefresh(() => loadSummary(true), { enabled: Boolean(userId), intervalMs: 12_000 });

  const handleHubModeSwitch = async (mode: 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN') => {
    setOptimisticMode(mode);
    if (mode === 'CLIENT') setSection('hire-talent');
    else if (mode === 'AGENCY') setSection('agency');
    else if (mode === 'FREELANCER') setSection('explore-services');
    try {
      await switchWorkspaceMode(mode);
    } catch {
      toast.error(
        mode === 'AGENCY'
          ? 'Create an Agency workspace first under Agency Studio.'
          : 'Could not switch mode.',
      );
    }
  };

  const allNavGroups: NavGroup[] = [
    {
      label: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          badge: unreadAlerts > 0 ? String(unreadAlerts) : undefined,
        },
      ],
    },
    {
      label: 'Discover',
      items:
        activeRoleMode === 'CLIENT'
          ? [
              { id: 'hire-talent', label: 'Hire Talent', icon: Users },
              { id: 'explore-services', label: 'Explore Services', icon: ShoppingBag, badge: 'NEW' },
              { id: 'find-jobs', label: 'Browse All Jobs', icon: Compass },
            ]
          : [
              { id: 'explore-services', label: 'Explore Services', icon: ShoppingBag, badge: 'NEW' },
              { id: 'find-jobs', label: 'Find Jobs', icon: Compass },
              { id: 'hire-talent', label: 'Hire Talent', icon: Users },
            ],
    },
    ...(activeRoleMode !== 'CLIENT'
      ? [
          {
            label: 'Freelancer Studio',
            items: [
              { id: 'my-services' as HubSection, label: 'My Services', icon: Package },
              { id: 'portfolio' as HubSection, label: 'Portfolio & Badges', icon: FolderKanban },
              { id: 'invitations' as HubSection, label: 'Invitations & Alerts', icon: Briefcase },
            ],
          },
        ]
      : []),
    {
      label: 'Project Management',
      items: [
        { id: 'contracts', label: 'Active Contracts', icon: Briefcase },
        { id: 'service-orders', label: 'Service Orders', icon: ShoppingBag },
        { id: 'custom-offers', label: 'Custom Offers', icon: Handshake },
        { id: 'tracker', label: 'Time Tracker & Changes', icon: Clock },
        { id: 'consultations', label: 'Consultations & Retainers', icon: Video },
      ],
    },
    {
      label: 'Growth & Finance',
      items: [
        { id: 'analytics', label: 'Analytics & Charts', icon: BarChart3 },
        { id: 'wallet', label: 'Financial Centre', icon: Wallet },
        { id: 'reputation', label: 'Reputation Levels', icon: Award },
        { id: 'ai', label: 'Workflow AI Copilot', icon: Sparkles },
        { id: 'agency', label: 'Agency Studio', icon: Building2 },
      ],
    },
  ];
  const navGroups = allNavGroups;

  const roleContracts = userId
    ? activeRoleMode === 'CLIENT'
      ? contracts.filter(
          (c) => c.client?.id === userId || (Boolean(c.organization) && c.freelancer?.id !== userId),
        )
      : activeRoleMode === 'FREELANCER'
        ? contracts.filter(
            (c) => c.freelancer?.id === userId || (Boolean(c.organization) && c.client?.id !== userId),
          )
        : contracts
    : contracts;

  const activeContract =
    roleContracts.find((c) => c.id === selectedContractId) ?? roleContracts[0] ?? null;

  const escrowHeldMinor = roleContracts.reduce(
    (sum, c) =>
      sum +
      (c.milestones || [])
        .filter((m) => m.status === 'FUNDED' || m.status === 'SUBMITTED')
        .reduce((ms, m) => ms + (m.amountMinor || 0), 0),
    0,
  );

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F6F7FA] dark:bg-[#090E1A] text-zinc-900 dark:text-slate-100 transition-colors">
      <DynamicScrollNotch
        accent="emerald"
        title={`Northstar · ${activeRoleMode === 'CLIENT' ? 'Client' : activeRoleMode === 'AGENCY' ? 'Agency' : 'Freelancer'}`}
        subtitle={`${roleContracts.length} contract${roleContracts.length === 1 ? '' : 's'}`}
        metric={formatDisplayMoney(
          activeRoleMode === 'CLIENT'
            ? escrowHeldMinor
            : finance?.balances?.availableBalanceMinor || 0,
          currency,
        )}
        actions={[
          {
            id: 'services',
            label: 'Services',
            active: section === 'explore-services',
            onClick: () => setSection('explore-services'),
          },
          {
            id: 'contracts',
            label: 'Contracts',
            active: section === 'contracts',
            onClick: () => setSection('contracts'),
          },
          {
            id: 'orders',
            label: 'Orders',
            active: section === 'service-orders',
            onClick: () => setSection('service-orders'),
          },
          {
            id: 'offers',
            label: 'Offers',
            active: section === 'custom-offers',
            onClick: () => setSection('custom-offers'),
          },
          {
            id: 'wallet',
            label: 'Wallet',
            active: section === 'wallet',
            onClick: () => setSection('wallet'),
          },
        ]}
      />

      {/* Crisp Adaptive Light × Obsidian Dark Top Utility Header */}
      <div className="border-b border-zinc-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0E1526]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <CircleAvatar
              src={user?.avatarUrl}
              name={user?.fullName || user?.name || 'Member'}
              sizeClass="h-9 w-9 text-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-zinc-900 dark:text-white">
                  Northstar Workflow
                </h1>
                <span className="rounded-full bg-[#EDF8EB] dark:bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F6E00] dark:text-emerald-300 border border-transparent dark:border-emerald-500/25">
                  Jobs + Services
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Unified campus & global freelance marketplace
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Campus vs Global Scope Pill */}
            <div className="inline-flex rounded-full border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-slate-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope('GLOBAL')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                  scope === 'GLOBAL'
                    ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                <Globe2 className="h-3.5 w-3.5" /> Global
              </button>
              <button
                type="button"
                onClick={() => setScope('CAMPUS_ONLY')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                  scope === 'CAMPUS_ONLY'
                    ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" /> My Campus
              </button>
            </div>

            {/* Multi-Currency Switcher */}
            <select
              aria-label="Display currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
              className="rounded-full border border-zinc-200 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-slate-200 outline-none focus:border-[#14A800]"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>

            <WorkspaceModeSwitcher
              activeMode={activeRoleMode}
              onSwitch={handleHubModeSwitch}
            />

            <Link
              href="/chat"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-white/10 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#14A800] dark:text-emerald-400" /> Messages
            </Link>
          </div>
        </div>
      </div>

      {/* Main Responsive Grid: Crisp Left Navigation + Adaptive Content Stage */}
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row items-start gap-6 px-4 pt-5 pb-28 sm:px-6 lg:py-6">
        {/* Mobile Horizontal Pill Bar */}
        <div className="flex w-full gap-1.5 overflow-x-auto pb-1 lg:hidden">
          {navGroups.flatMap((g) => g.items).map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                  active
                    ? 'bg-[#14A800] text-white shadow-sm shadow-emerald-600/20'
                    : 'border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111827] text-zinc-700 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:block w-60 shrink-0 space-y-4 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:pr-1">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 text-[11px] font-semibold text-zinc-400 dark:text-slate-500 uppercase tracking-wider">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#EDF8EB] dark:bg-emerald-500/15 font-semibold text-[#0F6E00] dark:text-emerald-300'
                        : 'text-zinc-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#111827] hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="rounded-full bg-[#14A800] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Quick Role Hub Links */}
          <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-zinc-800 dark:text-slate-100">Dedicated Role Views</p>
            <div className="flex flex-col gap-2 text-xs">
              <button
                type="button"
                onClick={() => router.push('/client')}
                className="rounded-xl border border-zinc-200 dark:border-white/10 px-3 py-2 text-left hover:border-[#14A800] hover:bg-[#EDF8EB]/50 dark:hover:bg-emerald-500/10 transition cursor-pointer"
              >
                <span className="block font-semibold text-zinc-800 dark:text-slate-100">
                  Client Hiring Console →
                </span>
                <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-slate-400">
                  4-step job wizard, applicants & company billing
                </span>
              </button>
              <button
                type="button"
                onClick={() => router.push('/workspace')}
                className="rounded-xl border border-zinc-200 dark:border-white/10 px-3 py-2 text-left hover:border-[#14A800] hover:bg-[#EDF8EB]/50 dark:hover:bg-emerald-500/10 transition cursor-pointer"
              >
                <span className="block font-semibold text-zinc-800 dark:text-slate-100">
                  Freelancer Proposals & Ledger →
                </span>
                <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-slate-400">
                  Payout bank/UPI setup, withdrawals & proposals
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Primary White-Theme Stage */}
        <main className="min-w-0 flex-1 space-y-6">
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
                    Welcome back, {user?.fullName || user?.name || 'Builder'}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Win projects via job proposals OR publish Fiverr-style service packages — all backed by unified escrow.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSection('explore-services')}
                    className="rounded-full bg-[#14A800] px-5 py-2 text-xs font-semibold text-white hover:bg-[#108A00] cursor-pointer"
                  >
                    Explore Services
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('find-jobs')}
                    className="rounded-full border border-zinc-300 bg-white px-5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                  >
                    Browse Jobs
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Active Contracts</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">
                    {roleContracts.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Available Wallet</p>
                  <p className="mt-1 text-2xl font-bold text-[#14A800] tabular-nums">
                    {formatDisplayMoney(finance?.balances?.availableBalanceMinor || 0, currency)}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Escrow Held</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">
                    {formatDisplayMoney(escrowHeldMinor, currency)}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Unread Alerts</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">
                    {unreadAlerts}
                  </p>
                </div>
              </div>

              <ServicesMarketplacePanel
                mode="explore"
                currentUserId={user?.id || ''}
                currency={currency}
                scope={scope}
                universityId={user?.universityId}
                onRefreshCounts={() => loadSummary(true)}
              />
            </div>
          )}

          {(section === 'explore-services' ||
            section === 'my-services' ||
            section === 'service-orders' ||
            section === 'custom-offers') && (
            <ServicesMarketplacePanel
              mode={
                section === 'explore-services'
                  ? 'explore'
                  : section === 'my-services'
                    ? 'my-services'
                    : section === 'service-orders'
                      ? 'orders'
                      : 'offers'
              }
              currentUserId={user?.id || ''}
              currency={currency}
              scope={scope}
              universityId={user?.universityId}
              onRefreshCounts={() => loadSummary(true)}
              onOpenContracts={() => setSection('contracts')}
            />
          )}

          {section === 'find-jobs' && (
            <PublicMarketplaceView initialTab="jobs" isAuthenticated />
          )}

          {section === 'hire-talent' && (
            <PublicMarketplaceView initialTab="talent" isAuthenticated />
          )}

          {section === 'contracts' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold text-zinc-900">
                  Active Escrow Contracts ({roleContracts.length})
                </h2>
                {roleContracts.length > 1 && (
                  <select
                    value={activeContract?.id || ''}
                    onChange={(e) => setSelectedContractId(e.target.value)}
                    className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-medium"
                  >
                    {roleContracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {activeContract ? (
                <ContractRoomPanel
                  contract={activeContract}
                  viewerRole={
                    activeContract.client?.id === user?.id ? 'CLIENT' : 'FREELANCER'
                  }
                  payments={finance?.payments || []}
                  onRefresh={() => loadSummary(true)}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
                  No active contracts yet. Order a service or accept a job proposal to launch your first escrow room.
                </div>
              )}
            </div>
          )}

          {section === 'analytics' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900">
                    {activeRoleMode === 'CLIENT'
                      ? 'Client Hiring & Spend Analytics'
                      : 'Freelancer Earnings & Growth Analytics'}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Visual trends across monthly cashflow, milestone settlement distribution, conversion funnel, and top work categories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadSummary(true)}
                  className="rounded-full border border-zinc-200 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-[#14A800] cursor-pointer"
                >
                  Refresh charts
                </button>
              </div>
              <RoleAnalyticsPanel
                analytics={analytics}
                mode={activeRoleMode === 'CLIENT' ? 'CLIENT' : 'FREELANCER'}
              />
            </div>
          )}

          {section === 'wallet' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-zinc-900">
                    Financial Centre, 10% Commission &amp; GST Invoices
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Real-time double-entry ledger balances, escrow holds, 10% platform commission receipts, and payout history.
                  </p>
                </div>
                <Link
                  href="/workspace/withdrawals"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#14A800] px-5 py-2 text-xs font-semibold text-white hover:bg-[#108A00]"
                >
                  Manage Payout Accounts &amp; Withdrawals →
                </Link>
              </div>
              <BillingAndInvoicesPanel
                finance={finance}
                mode="UNIFIED"
                escrowHeldMinor={escrowHeldMinor}
                error={financeError}
                onRefresh={() => loadSummary(true)}
              />
            </div>
          )}

          {section === 'agency' && <AgencyWorkspaceView />}

          {(section === 'portfolio' ||
            section === 'tracker' ||
            section === 'consultations' ||
            section === 'reputation' ||
            section === 'ai' ||
            section === 'invitations' ||
            section === 'notifications') && (
            <PortfolioGrowthPanel
              mode={section}
              currentUserId={user?.id || ''}
              currency={currency}
              contracts={contracts}
            />
          )}
        </main>
      </div>

      {/* Mobile Thumb-Zone Floating Glass Bottom Dock */}
      <nav
        aria-label="Mobile Freelance Navigation"
        className="fixed bottom-3 inset-x-3 z-30 lg:hidden rounded-2xl border border-zinc-200/80 dark:border-white/15 bg-white/92 dark:bg-[#0D1426]/92 px-2 py-1.5 shadow-[0_12px_32px_-8px_rgba(2,6,23,0.35)] backdrop-blur-xl"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'explore-services' as HubSection, label: 'Services', icon: ShoppingBag },
            { id: 'find-jobs' as HubSection, label: 'Jobs', icon: Compass },
            { id: 'contracts' as HubSection, label: 'Contracts', icon: Briefcase },
            { id: 'service-orders' as HubSection, label: 'Orders', icon: Package },
            { id: 'wallet' as HubSection, label: 'Wallet', icon: Wallet },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#14A800] text-white shadow-xs'
                    : 'text-zinc-600 dark:text-slate-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
