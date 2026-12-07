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
  Handshake,
  Home,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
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
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ContractRoomPanel } from './ContractRoomPanel';
import { AgencyWorkspaceView } from './AgencyWorkspaceView';
import { ServicesMarketplacePanel } from './ServicesMarketplacePanel';
import { PortfolioGrowthPanel } from './PortfolioGrowthPanel';
import { RoleAnalyticsPanel } from './RoleInsightsPanels';
import { BillingAndInvoicesPanel } from './BillingAndInvoicesPanel';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import {
  OrbitWorkspaceShell,
  type OrbitPrimaryRailItem,
  type OrbitSecondaryNavGroup,
} from '../orbit/OrbitWorkspaceShell';
import type { OrbitCommandItem } from '../orbit/OrbitCommandPalette';
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitEmptyState,
  OrbitSectionHeader,
  OrbitStatTile,
} from '../orbit/OrbitPrimitives';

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

const ADMIN_ROLE_SET = new Set([
  'ADMIN',
  'CAMPUS_ADMIN',
  'SUPER_ADMIN',
  'FINANCE_OPERATOR',
  'SUPPORT_OPERATOR',
]);

/**
 * Northstar Orbit Unified Workflow Hub
 * Consolidates service packages, project marketplace, contract rooms,
 * time tracking, agency studios, ledger settlements, and Workflow AI.
 */
export function NorthstarUnifiedWorkflowHub() {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [section, setSection] = useState<HubSection>('explore-services');
  const [optimisticMode, setOptimisticMode] = useState<
    'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN' | null
  >(null);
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

  const isAdminCapable = Boolean(user?.role && ADMIN_ROLE_SET.has(user.role));

  const userId = user?.id;
  const loadSummary = useCallback(
    async (forceRefresh = false) => {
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
        const loadedUnread = notifs
          ? notifs.unreadCount || 0
          : (prevCached?.unreadAlerts ?? 0);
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
        toast.error(getApiErrorMessage(err, 'Unable to load workspace metrics.'));
      }
    },
    [userId],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

  useAutoRefresh(() => loadSummary(true), {
    enabled: Boolean(userId),
    intervalMs: 12_000,
  });

  const handleHubModeSwitch = async (
    mode: 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN',
  ) => {
    if (mode === 'ADMIN') {
      router.push('/admin');
      return;
    }
    setOptimisticMode(mode);
    if (mode === 'CLIENT') setSection('hire-talent');
    else if (mode === 'AGENCY') setSection('agency');
    else setSection('explore-services');

    try {
      await switchWorkspaceMode(mode);
    } catch {
      if (mode === 'AGENCY') {
        toast.info('Select or create an agency team to activate team mode.');
      } else {
        toast.error('Unable to synchronize active role with server.');
      }
    }
  };

  const roleContracts = userId
    ? activeRoleMode === 'CLIENT'
      ? contracts.filter(
          (c) =>
            c.client?.id === userId ||
            (Boolean(c.organization) && c.freelancer?.id !== userId),
        )
      : activeRoleMode === 'FREELANCER'
        ? contracts.filter(
            (c) =>
              c.freelancer?.id === userId ||
              (Boolean(c.organization) && c.client?.id !== userId),
          )
        : contracts
    : contracts;

  const activeContract =
    roleContracts.find((c) => c.id === selectedContractId) ??
    roleContracts[0] ??
    null;

  const escrowHeldMinor = roleContracts.reduce(
    (sum, c) =>
      sum +
      (c.milestones || [])
        .filter((m) => m.status === 'FUNDED' || m.status === 'SUBMITTED')
        .reduce((ms, m) => ms + (m.amountMinor || 0), 0),
    0,
  );

  const primaryRail: OrbitPrimaryRailItem[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      active: section === 'overview' || section === 'notifications',
      badgeCount: unreadAlerts,
      onSelect: () => setSection('overview'),
    },
    {
      id: 'discover',
      label: 'Discover',
      icon: Compass,
      active:
        section === 'explore-services' ||
        section === 'find-jobs' ||
        section === 'hire-talent',
      onSelect: () =>
        setSection(activeRoleMode === 'CLIENT' ? 'hire-talent' : 'explore-services'),
    },
    {
      id: 'work',
      label: 'My Work',
      icon: Briefcase,
      active:
        section === 'contracts' ||
        section === 'service-orders' ||
        section === 'custom-offers' ||
        section === 'tracker' ||
        section === 'consultations' ||
        section === 'my-services' ||
        section === 'invitations',
      badgeCount: roleContracts.length,
      onSelect: () => setSection('contracts'),
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      active: false,
      onSelect: () => router.push('/chat'),
    },
    {
      id: 'teams',
      label: 'Teams',
      icon: Building2,
      active: section === 'agency',
      onSelect: () => setSection('agency'),
    },
    {
      id: 'finance',
      label: 'Finance',
      icon: Wallet,
      active: section === 'wallet' || section === 'analytics',
      onSelect: () => setSection('wallet'),
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
      active: section === 'portfolio' || section === 'reputation',
      onSelect: () => setSection('portfolio'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      active: section === 'ai',
      onSelect: () => setSection('ai'),
    },
  ];

  const secondaryGroups: OrbitSecondaryNavGroup[] = [
    {
      label: 'Overview',
      items: [
        {
          id: 'overview',
          label: 'Workspace overview',
          icon: Home,
          active: section === 'overview',
          onSelect: () => setSection('overview'),
        },
        {
          id: 'notifications',
          label: 'Activity & alerts',
          icon: Bell,
          badge: unreadAlerts > 0 ? String(unreadAlerts) : undefined,
          active: section === 'notifications',
          onSelect: () => setSection('notifications'),
        },
      ],
    },
    {
      label: 'Marketplace',
      items:
        activeRoleMode === 'CLIENT'
          ? [
              {
                id: 'hire-talent',
                label: 'Hire specialists',
                icon: Users,
                active: section === 'hire-talent',
                onSelect: () => setSection('hire-talent'),
              },
              {
                id: 'explore-services',
                label: 'Service catalog',
                icon: ShoppingBag,
                active: section === 'explore-services',
                onSelect: () => setSection('explore-services'),
              },
              {
                id: 'find-jobs',
                label: 'Open project briefs',
                icon: Search,
                active: section === 'find-jobs',
                onSelect: () => setSection('find-jobs'),
              },
            ]
          : [
              {
                id: 'explore-services',
                label: 'Service catalog',
                icon: ShoppingBag,
                active: section === 'explore-services',
                onSelect: () => setSection('explore-services'),
              },
              {
                id: 'find-jobs',
                label: 'Open project briefs',
                icon: Search,
                active: section === 'find-jobs',
                onSelect: () => setSection('find-jobs'),
              },
              {
                id: 'hire-talent',
                label: 'Specialist directory',
                icon: Users,
                active: section === 'hire-talent',
                onSelect: () => setSection('hire-talent'),
              },
            ],
    },
    ...(activeRoleMode !== 'CLIENT'
      ? [
          {
            label: 'Seller Studio',
            items: [
              {
                id: 'my-services',
                label: 'Service packages',
                icon: Package,
                active: section === 'my-services',
                onSelect: () => setSection('my-services'),
              },
              {
                id: 'portfolio',
                label: 'Portfolio showcase',
                icon: FolderKanban,
                active: section === 'portfolio',
                onSelect: () => setSection('portfolio'),
              },
              {
                id: 'invitations',
                label: 'Invites & saved rules',
                icon: Briefcase,
                active: section === 'invitations',
                onSelect: () => setSection('invitations'),
              },
            ],
          } satisfies OrbitSecondaryNavGroup,
        ]
      : []),
    {
      label: 'Delivery & Escrow',
      items: [
        {
          id: 'contracts',
          label: 'Contract rooms',
          icon: Briefcase,
          badge: roleContracts.length > 0 ? String(roleContracts.length) : undefined,
          active: section === 'contracts',
          onSelect: () => setSection('contracts'),
        },
        {
          id: 'service-orders',
          label: 'Service orders',
          icon: ShoppingBag,
          active: section === 'service-orders',
          onSelect: () => setSection('service-orders'),
        },
        {
          id: 'custom-offers',
          label: 'Custom quotations',
          icon: Handshake,
          active: section === 'custom-offers',
          onSelect: () => setSection('custom-offers'),
        },
        {
          id: 'tracker',
          label: 'Time tracker & scope',
          icon: Clock,
          active: section === 'tracker',
          onSelect: () => setSection('tracker'),
        },
        {
          id: 'consultations',
          label: 'Sessions & retainers',
          icon: Video,
          active: section === 'consultations',
          onSelect: () => setSection('consultations'),
        },
      ],
    },
    {
      label: 'Finance & Intelligence',
      items: [
        {
          id: 'wallet',
          label: 'Escrow & payouts',
          icon: Wallet,
          active: section === 'wallet',
          onSelect: () => setSection('wallet'),
        },
        {
          id: 'analytics',
          label: 'Performance analytics',
          icon: BarChart3,
          active: section === 'analytics',
          onSelect: () => setSection('analytics'),
        },
        {
          id: 'reputation',
          label: 'Reputation standing',
          icon: Award,
          active: section === 'reputation',
          onSelect: () => setSection('reputation'),
        },
        {
          id: 'ai',
          label: 'Workflow AI copilot',
          icon: Sparkles,
          active: section === 'ai',
          onSelect: () => setSection('ai'),
        },
        {
          id: 'agency',
          label: 'Agency studio',
          icon: Building2,
          active: section === 'agency',
          onSelect: () => setSection('agency'),
        },
      ],
    },
    {
      label: 'Dedicated Consoles',
      items: [
        {
          id: 'route-client',
          label: 'Client hiring console',
          href: '/client/dashboard',
          icon: Users,
          active: false,
        },
        {
          id: 'route-freelancer',
          label: 'Proposals & payouts',
          href: '/workspace',
          icon: ShieldCheck,
          active: false,
        },
        {
          id: 'route-security',
          label: 'Account security',
          href: '/settings/security',
          icon: Settings,
          active: false,
        },
      ],
    },
  ];

  const commandItems: OrbitCommandItem[] = [
    {
      id: 'cmd-overview',
      group: 'Navigate',
      label: 'Workspace overview',
      description: 'Balances, escrow summary & live marketplace highlights',
      icon: Home,
      onSelect: () => setSection('overview'),
    },
    {
      id: 'cmd-services',
      group: 'Navigate',
      label: 'Explore service packages',
      description: 'Fixed-tier services with milestone-backed checkout',
      icon: ShoppingBag,
      onSelect: () => setSection('explore-services'),
    },
    {
      id: 'cmd-jobs',
      group: 'Navigate',
      label: 'Open project briefs',
      description: 'Filter global and campus project briefs & bid interactively',
      icon: Search,
      onSelect: () => setSection('find-jobs'),
    },
    {
      id: 'cmd-contracts',
      group: 'Navigate',
      label: 'Active contract rooms',
      description: 'Milestones, deliverables, time logs & disputes',
      icon: Briefcase,
      onSelect: () => setSection('contracts'),
    },
    {
      id: 'cmd-wallet',
      group: 'Navigate',
      label: 'Escrow & financial centre',
      description: 'Double-entry settlement invoices, fees & withdrawals',
      icon: Wallet,
      onSelect: () => setSection('wallet'),
    },
    {
      id: 'cmd-ai',
      group: 'Navigate',
      label: 'Workflow AI copilot',
      description: 'Draft scoped proposals, briefs, milestones & deliverables',
      icon: Sparkles,
      onSelect: () => setSection('ai'),
    },
    {
      id: 'cmd-role-client',
      group: 'Switch Role',
      label: 'Switch to Client Hiring Console',
      description: 'Open /client/dashboard for briefs, applicants & funding',
      icon: Users,
      onSelect: () => router.push('/client/dashboard'),
    },
    {
      id: 'cmd-role-freelancer',
      group: 'Switch Role',
      label: 'Switch to Freelancer Console',
      description: 'Open /workspace for proposals, time logs & bank withdrawals',
      icon: User,
      onSelect: () => router.push('/workspace'),
    },
    {
      id: 'cmd-role-agency',
      group: 'Switch Role',
      label: 'Open Agency Studio',
      description: 'Manage team seats, agency contracts & shared revenue',
      icon: Building2,
      onSelect: () => router.push('/agency'),
    },
    {
      id: 'cmd-toggle-scope',
      group: 'Preferences',
      label:
        scope === 'GLOBAL'
          ? 'Switch visibility to My Campus only'
          : 'Switch visibility to Global marketplace',
      description: 'Toggle verified university vs global scope',
      icon: Compass,
      onSelect: () =>
        setScope((prev) => (prev === 'GLOBAL' ? 'CAMPUS_ONLY' : 'GLOBAL')),
    },
  ];

  const sectionSubtitle =
    activeRoleMode === 'CLIENT'
      ? 'Client Hiring Desk'
      : activeRoleMode === 'AGENCY'
        ? 'Agency Operations'
        : 'Specialist Studio';

  const contextRightPanel =
    section === 'overview' ? (
      <div className="space-y-4">
        <OrbitCard className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-primary)]">
              Direct Role Consoles
            </span>
            <OrbitBadge tone="indigo">Route Synced</OrbitBadge>
          </div>
          <p className="text-[13px] text-[var(--orbit-text-secondary)] leading-relaxed">
            Open focused workspaces tailored to your immediate workflow without losing unified ledger continuity.
          </p>
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => router.push('/client/post-job')}
              className="orbit-focus-ring w-full rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 hover:border-[var(--orbit-primary)] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="text-[13px] font-semibold text-[var(--orbit-text)]">
                Client Hiring Console →
              </div>
              <div className="text-[12px] text-[var(--orbit-text-secondary)]">
                Post project brief, shortlist &amp; fund escrow
              </div>
            </button>
            <button
              type="button"
              onClick={() => router.push('/workspace')}
              className="orbit-focus-ring w-full rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 hover:border-[var(--orbit-primary)] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="text-[13px] font-semibold text-[var(--orbit-text)]">
                Freelancer Proposals &amp; Payouts →
              </div>
              <div className="text-[12px] text-[var(--orbit-text-secondary)]">
                Manage proposals, payout accounts &amp; withdrawals
              </div>
            </button>
            <button
              type="button"
              onClick={() => router.push('/agency')}
              className="orbit-focus-ring w-full rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 hover:border-[var(--orbit-primary)] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="text-[13px] font-semibold text-[var(--orbit-text)]">
                Agency Team Studio →
              </div>
              <div className="text-[12px] text-[var(--orbit-text-secondary)]">
                Seat invitations, splits &amp; team pipelines
              </div>
            </button>
          </div>
        </OrbitCard>

        <OrbitCard subtle className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[var(--orbit-text)]">
              Workflow AI Copilot
            </span>
            <OrbitBadge tone="citrus">Assistant</OrbitBadge>
          </div>
          <p className="text-[12.5px] text-[var(--orbit-text-secondary)] leading-relaxed">
            Draft clean scopes, milestone breakups, or tailored project bids grounded in your workspace role.
          </p>
          <OrbitButton
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => setSection('ai')}
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--orbit-primary)]" />
            Launch AI Studio
          </OrbitButton>
        </OrbitCard>
      </div>
    ) : undefined;

  return (
    <OrbitWorkspaceShell
      title="Workflow Hub"
      subtitle={sectionSubtitle}
      userRole={user?.role || 'STUDENT'}
      activeMode={activeRoleMode}
      isAdminCapable={isAdminCapable}
      isAgencyCapable
      onSwitchMode={(mode) => void handleHubModeSwitch(mode)}
      primaryRail={primaryRail}
      secondaryGroups={secondaryGroups}
      scope={scope}
      onScopeChange={setScope}
      currency={currency}
      onCurrencyChange={setCurrency}
      unreadNotifications={unreadAlerts}
      onOpenNotifications={() => setSection('notifications')}
      commandItems={commandItems}
      rightPanel={contextRightPanel}
      mobileDock={[
        {
          id: 'dock-services',
          label: 'Services',
          icon: ShoppingBag,
          active: section === 'explore-services',
          onSelect: () => setSection('explore-services'),
        },
        {
          id: 'dock-jobs',
          label: 'Briefs',
          icon: Compass,
          active: section === 'find-jobs',
          onSelect: () => setSection('find-jobs'),
        },
        {
          id: 'dock-contracts',
          label: 'Contracts',
          icon: Briefcase,
          active: section === 'contracts',
          badgeCount: roleContracts.length,
          onSelect: () => setSection('contracts'),
        },
        {
          id: 'dock-orders',
          label: 'Orders',
          icon: Package,
          active: section === 'service-orders',
          onSelect: () => setSection('service-orders'),
        },
        {
          id: 'dock-wallet',
          label: 'Ledger',
          icon: Wallet,
          active: section === 'wallet',
          onSelect: () => setSection('wallet'),
        },
      ]}
    >
      <DynamicScrollNotch
        accent="indigo"
        title={`Northstar Orbit · ${
          activeRoleMode === 'CLIENT'
            ? 'Client'
            : activeRoleMode === 'AGENCY'
              ? 'Agency'
              : 'Freelancer'
        }`}
        subtitle={`${roleContracts.length} active contract${
          roleContracts.length === 1 ? '' : 's'
        }`}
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
            label: 'Ledger',
            active: section === 'wallet',
            onClick: () => setSection('wallet'),
          },
        ]}
      />

      {section === 'overview' && (
        <div className="space-y-6">
          <OrbitCard className="p-5 sm:p-6">
            <OrbitSectionHeader
              eyebrow="Northstar Orbit Workspace"
              title={`Welcome back, ${user?.fullName || user?.name || 'Builder'}`}
              description="Run fixed-tier service storefronts, submit milestone proposals, manage multi-seat agencies, and settle escrow transparently."
              actions={
                <>
                  <OrbitButton onClick={() => setSection('explore-services')}>
                    <ShoppingBag className="w-4 h-4" />
                    Browse Services
                  </OrbitButton>
                  <OrbitButton
                    variant="secondary"
                    onClick={() => setSection('find-jobs')}
                  >
                    <Compass className="w-4 h-4" />
                    Explore Briefs
                  </OrbitButton>
                </>
              }
            />
          </OrbitCard>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <OrbitStatTile
              label="Active Contracts"
              value={String(roleContracts.length)}
              hint="Milestone & order rooms"
              icon={Briefcase}
              tone="indigo"
              onClick={() => setSection('contracts')}
            />
            <OrbitStatTile
              label="Available Wallet"
              value={formatDisplayMoney(
                finance?.balances?.availableBalanceMinor || 0,
                currency,
              )}
              hint="Settled funds eligible for withdrawal"
              icon={Wallet}
              tone="success"
              onClick={() => setSection('wallet')}
            />
            <OrbitStatTile
              label="Escrow In Progress"
              value={formatDisplayMoney(escrowHeldMinor, currency)}
              hint="Funded or pending review"
              icon={ShieldCheck}
              tone="blue"
              onClick={() => setSection('contracts')}
            />
            <OrbitStatTile
              label="Unread Activity"
              value={String(unreadAlerts)}
              hint="Proposals, reviews & releases"
              icon={Bell}
              tone={unreadAlerts > 0 ? 'coral' : 'neutral'}
              onClick={() => setSection('notifications')}
            />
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
        <PublicMarketplaceView
          initialTab="jobs"
          isAuthenticated
          defaultScope={scope === 'CAMPUS_ONLY' ? 'CAMPUS' : 'ALL'}
        />
      )}

      {section === 'hire-talent' && (
        <PublicMarketplaceView
          initialTab="talent"
          isAuthenticated
          defaultScope={scope === 'CAMPUS_ONLY' ? 'CAMPUS' : 'ALL'}
        />
      )}

      {section === 'contracts' && (
        <div className="space-y-5">
          <OrbitSectionHeader
            eyebrow="Contract Delivery"
            title={`Active Contract Rooms (${roleContracts.length})`}
            description="Review milestone status, upload universal deliverables, track time entries, and release escrow safely."
            actions={
              roleContracts.length > 1 ? (
                <select
                  aria-label="Select contract room"
                  value={activeContract?.id || ''}
                  onChange={(e) => setSelectedContractId(e.target.value)}
                  className="orbit-focus-ring min-h-[40px] rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] px-3.5 py-2 text-[13px] font-medium text-[var(--orbit-text)]"
                >
                  {roleContracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              ) : undefined
            }
          />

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
            <OrbitEmptyState
              icon={Briefcase}
              title="No active contracts yet"
              description="Order a service package or accept a project proposal to launch your first milestone escrow room."
              action={
                <div className="flex flex-wrap gap-2 justify-center">
                  <OrbitButton onClick={() => setSection('explore-services')}>
                    Explore Services
                  </OrbitButton>
                  <OrbitButton
                    variant="secondary"
                    onClick={() => setSection('find-jobs')}
                  >
                    Browse Project Briefs
                  </OrbitButton>
                </div>
              }
            />
          )}
        </div>
      )}

      {section === 'analytics' && (
        <div className="space-y-5">
          <OrbitSectionHeader
            eyebrow="Telemetry"
            title={
              activeRoleMode === 'CLIENT'
                ? 'Hiring Spend & Settlement Insights'
                : 'Earnings & Conversion Performance'
            }
            description="Interactive monthly cashflow splines, settlement distribution, funnel stages, and category mix."
            actions={
              <OrbitButton
                variant="secondary"
                size="sm"
                onClick={() => void loadSummary(true)}
              >
                Refresh Analytics
              </OrbitButton>
            }
          />
          <RoleAnalyticsPanel
            analytics={analytics}
            mode={activeRoleMode === 'CLIENT' ? 'CLIENT' : 'FREELANCER'}
          />
        </div>
      )}

      {section === 'wallet' && (
        <div className="space-y-5">
          <OrbitSectionHeader
            eyebrow="Financial Ledger"
            title="Escrow Balances, 10% Commission & GST Invoices"
            description="Double-entry settlement records, sandbox/gateway holds, platform fee breakdowns, and payout tracking."
            actions={
              <Link
                href="/workspace/withdrawals"
                className="orbit-focus-ring inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-4 py-2 text-[13px] font-medium text-white transition-colors"
              >
                Manage Bank Accounts &amp; Withdrawals →
              </Link>
            }
          />
          <BillingAndInvoicesPanel
            finance={finance}
            mode="UNIFIED"
            escrowHeldMinor={escrowHeldMinor}
            error={financeError}
            onRefresh={() => loadSummary(true)}
          />
        </div>
      )}

      {section === 'agency' && <AgencyWorkspaceView embedded />}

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
    </OrbitWorkspaceShell>
  );
}
