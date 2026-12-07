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
import {
  PastelActiveModeCard,
  PastelDesktopIconRail,
  PastelEditorialHero,
  PastelKpiCard,
} from './PastelStudioPrimitives';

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
      if (mode === 'ADMIN') router.push('/admin');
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

  const clientSettledMinor = (finance?.invoices ?? [])
    .filter((inv) => {
      const cId = inv.contract?.clientId ?? inv.contract?.client?.id;
      return userId && cId ? cId === userId : true;
    })
    .reduce((sum, inv) => sum + Number(inv.totalMinor || 0), 0);

  const isAdminCapable = Boolean(
    user?.capabilities?.isAdminCapable ||
      ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR', 'SUPPORT_OPERATOR'].includes(user?.role || ''),
  );

  const railItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      active: section === 'overview',
      onClick: () => setSection('overview'),
    },
    {
      id: 'explore-services',
      label: 'Explore Services',
      icon: ShoppingBag,
      active: section === 'explore-services' || section === 'my-services',
      onClick: () => setSection('explore-services'),
    },
    {
      id: 'find-jobs',
      label: 'Find Jobs',
      icon: Compass,
      active: section === 'find-jobs',
      onClick: () => setSection('find-jobs'),
    },
    {
      id: 'hire-talent',
      label: 'Hire Talent',
      icon: Users,
      active: section === 'hire-talent',
      onClick: () => setSection('hire-talent'),
    },
    {
      id: 'contracts',
      label: 'Contracts',
      icon: Briefcase,
      active: section === 'contracts',
      onClick: () => setSection('contracts'),
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      href: '/chat',
    },
    {
      id: 'wallet',
      label: 'Financial Centre',
      icon: Wallet,
      active: section === 'wallet',
      onClick: () => setSection('wallet'),
    },
  ];

  return (
    <div className="ns-studio-backdrop min-h-[calc(100vh-56px)] text-[#0F1D2E] dark:text-slate-100 transition-colors">
      <div className="flex min-h-[calc(100vh-56px)]">
        <PastelDesktopIconRail items={railItems} />

        <div className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-12">
            {/* Editorial Display Header (Image #1 Blueprint) */}
            <PastelEditorialHero
              title="Northstar Workflow"
              badge="Jobs + Services"
              subtitle="Unified campus & global freelance marketplace"
              actions={
                <>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1 rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/90 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#0F1D2E] dark:text-slate-100 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    ← Dashboard
                  </Link>

                  {/* Campus vs Global Scope Pill */}
                  <div className="inline-flex rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 p-0.5 text-xs shadow-2xs backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={() => setScope('GLOBAL')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                        scope === 'GLOBAL'
                          ? 'bg-[#0F1D2E] text-white dark:bg-white dark:text-[#0F1D2E] shadow-2xs'
                          : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
                      }`}
                    >
                      <Globe2 className="h-3.5 w-3.5" /> Global
                    </button>
                    <button
                      type="button"
                      onClick={() => setScope('CAMPUS_ONLY')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                        scope === 'CAMPUS_ONLY'
                          ? 'bg-[#0F1D2E] text-white dark:bg-white dark:text-[#0F1D2E] shadow-2xs'
                          : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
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
                    className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 outline-none focus:border-[#0F9D68] shadow-2xs"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>

                  <Link
                    href="/workspace"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    Freelancer Ledger
                  </Link>

                  <Link
                    href="/client/dashboard"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    Client Console
                  </Link>

                  <Link
                    href="/chat"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition shadow-2xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#0F9D68] dark:text-emerald-400" /> Messages
                  </Link>
                </>
              }
            />

            {/* Main Responsive Grid: Frosted Active Mode + Emerald Nav Sidebar + Studio Content */}
            <div className="mt-6 flex flex-col lg:flex-row items-start gap-6">
              {/* Mobile Mode Switcher + Horizontal Section Pills */}
              <div className="w-full space-y-2.5 lg:hidden">
                <WorkspaceModeSwitcher
                  activeMode={activeRoleMode}
                  isAdminCapable={isAdminCapable}
                  isAgencyCapable
                  onSwitch={handleHubModeSwitch}
                />
                <div className="flex w-full gap-1.5 overflow-x-auto pb-1">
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
                            ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white shadow-sm shadow-emerald-600/20'
                            : 'border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-[#111827] text-[#334155] dark:text-slate-300'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desktop Left Navigation Sidebar */}
              <aside className="hidden lg:block w-60 shrink-0 space-y-5 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:pr-1">
                <PastelActiveModeCard
                  activeMode={activeRoleMode}
                  isAdminCapable={isAdminCapable}
                  isAgencyCapable
                  onSwitch={handleHubModeSwitch}
                />

                {navGroups.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <p className="px-3 text-[11px] font-semibold text-[#8A94A6] dark:text-slate-500 uppercase tracking-wider">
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
                          className={`flex w-full items-center justify-between rounded-full px-3.5 py-2 text-left text-[13px] font-medium transition cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(15,157,104,0.45)]'
                              : 'text-[#475569] dark:text-slate-300 hover:bg-white/75 dark:hover:bg-[#111827] hover:text-[#0F1D2E] dark:hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badge && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                active
                                  ? 'bg-white/25 text-white'
                                  : 'bg-[#0F9D68] text-white'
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

                {/* Dedicated Role Hub Links */}
                <div className="ns-studio-card rounded-2xl p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-[#0F1D2E] dark:text-slate-100">
                    Dedicated Role Views
                  </p>
                  <div className="flex flex-col gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => router.push('/client/dashboard')}
                      className="rounded-xl border border-[#DDE5F0] dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-3 py-2 text-left hover:border-[#0F9D68]/60 hover:bg-[#DCFCEB]/35 dark:hover:bg-emerald-500/10 transition cursor-pointer"
                    >
                      <span className="block font-semibold text-[#0F1D2E] dark:text-slate-100">
                        Client Hiring Console →
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#64748B] dark:text-slate-400">
                        4-step job wizard, applicants &amp; company billing
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push('/workspace')}
                      className="rounded-xl border border-[#DDE5F0] dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-3 py-2 text-left hover:border-[#0F9D68]/60 hover:bg-[#DCFCEB]/35 dark:hover:bg-emerald-500/10 transition cursor-pointer"
                    >
                      <span className="block font-semibold text-[#0F1D2E] dark:text-slate-100">
                        Freelancer Proposals &amp; Ledger →
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#64748B] dark:text-slate-400">
                        Payout bank/UPI setup, withdrawals &amp; proposals
                      </span>
                    </button>
                  </div>
                </div>
              </aside>

              {/* Primary Pastel Studio Content Stage */}
              <main className="min-w-0 flex-1 space-y-6">
                {section === 'overview' && (
                  <div className="space-y-6">
                    {/* 4 Pastel Gradient KPI Cards Row (Image #1 Layout) */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <PastelKpiCard
                        tone="mint"
                        label="Active Contracts"
                        value={roleContracts.length}
                        sublabel="Escrow rooms live"
                        icon={Briefcase}
                        onClick={() => setSection('contracts')}
                      />
                      <PastelKpiCard
                        tone="sky"
                        label={activeRoleMode === 'CLIENT' ? 'Escrow Settled' : 'Available Wallet'}
                        value={formatDisplayMoney(
                          activeRoleMode === 'CLIENT'
                            ? clientSettledMinor
                            : finance?.balances?.availableBalanceMinor || 0,
                          currency,
                        )}
                        sublabel={
                          activeRoleMode === 'CLIENT' ? 'Total client spend' : 'Ready for payout'
                        }
                        icon={Wallet}
                        onClick={() => setSection('wallet')}
                      />
                      <PastelKpiCard
                        tone="periwinkle"
                        label="Escrow Held"
                        value={formatDisplayMoney(escrowHeldMinor, currency)}
                        sublabel="Protected milestone funds"
                        icon={Handshake}
                        onClick={() => setSection('contracts')}
                      />
                      <PastelKpiCard
                        tone="lavender"
                        label="Unread Alerts"
                        value={unreadAlerts}
                        sublabel="Invites & updates"
                        icon={Bell}
                        onClick={() => setSection('notifications')}
                      />
                    </div>

                    <div className="ns-studio-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#0F1D2E] dark:text-white">
                          Welcome back, {user?.fullName || user?.name || 'Builder'}
                        </h2>
                        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                          Win projects via job proposals OR publish Fiverr-style service packages — all backed by unified escrow.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSection('explore-services')}
                          className="rounded-full bg-[#0F1D2E] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-5 py-2 text-xs font-semibold text-white hover:bg-[#192D45] transition cursor-pointer shadow-xs"
                        >
                          Explore Services
                        </button>
                        <button
                          type="button"
                          onClick={() => setSection('find-jobs')}
                          className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900 px-5 py-2 text-xs font-semibold text-[#0F1D2E] dark:text-slate-200 hover:border-[#0F9D68]/50 transition cursor-pointer"
                        >
                          Browse Jobs
                        </button>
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
                      <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                        Active Escrow Contracts ({roleContracts.length})
                      </h2>
                      {roleContracts.length > 1 && (
                        <select
                          value={activeContract?.id || ''}
                          onChange={(e) => setSelectedContractId(e.target.value)}
                          className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/90 dark:bg-slate-900 px-4 py-1.5 text-xs font-medium text-[#0F1D2E] dark:text-slate-200"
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
                      <div className="ns-studio-card rounded-3xl border-dashed p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                        No active contracts yet. Order a service or accept a job proposal to launch your first escrow room.
                      </div>
                    )}
                  </div>
                )}

                {section === 'analytics' && (
                  <div className="space-y-4">
                    <div className="ns-studio-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                          {activeRoleMode === 'CLIENT'
                            ? 'Client Hiring & Spend Analytics'
                            : 'Freelancer Earnings & Growth Analytics'}
                        </h2>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          Visual trends across monthly cashflow, milestone settlement distribution, conversion funnel, and top work categories.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadSummary(true)}
                        className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68] cursor-pointer"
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
                    <div className="ns-studio-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                          Financial Centre, 10% Commission &amp; GST Invoices
                        </h2>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          Real-time double-entry ledger balances, escrow holds, 10% platform commission receipts, and payout history.
                        </p>
                      </div>
                      <Link
                        href={activeRoleMode === 'CLIENT' ? '/client/billing' : '/workspace/withdrawals'}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1D2E] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-5 py-2 text-xs font-semibold text-white hover:bg-[#192D45] transition shadow-xs"
                      >
                        {activeRoleMode === 'CLIENT'
                          ? 'Open Client Billing Console →'
                          : 'Manage Payout Accounts & Withdrawals →'}
                      </Link>
                    </div>
                    <BillingAndInvoicesPanel
                      finance={finance}
                      mode={
                        activeRoleMode === 'CLIENT'
                          ? 'CLIENT'
                          : activeRoleMode === 'FREELANCER'
                            ? 'FREELANCER'
                            : 'UNIFIED'
                      }
                      currentUserId={user?.id}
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
          </div>
        </div>
      </div>

      {/* Mobile Thumb-Zone Floating Glass Bottom Dock */}
      <nav
        aria-label="Mobile Freelance Navigation"
        className="fixed bottom-3 inset-x-3 z-30 lg:hidden rounded-2xl border border-[#DDE5F0] dark:border-white/15 bg-white/92 dark:bg-[#0D1426]/92 px-2 py-1.5 shadow-[0_12px_32px_-8px_rgba(2,6,23,0.35)] backdrop-blur-xl"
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
                    ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white shadow-xs'
                    : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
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
