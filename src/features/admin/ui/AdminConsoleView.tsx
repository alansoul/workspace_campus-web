'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  FileText,
  Gavel,
  HelpCircle,
  Layers,
  LayoutDashboard,
  RefreshCw,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  getApiErrorMessage,
  northstarService,
} from '@/features/freelance/services/northstar.service';
import { useAutoRefresh } from '@/features/freelance/hooks/useAutoRefresh';
import {
  WORKSPACE_MODE_ROUTES,
  WorkspaceModeSwitcher,
  isUserAdminCapable,
} from '@/features/freelance/ui/northstar/WorkspaceModeSwitcher';
import {
  ADMIN_NAV_GROUPS,
  canRoleAccessAdminNavItem,
  resolveAdminSection,
} from '../data/admin-nav';
import { adminControlService } from '../services/admin-control.service';
import type { AdminOverviewResponse } from '../types/admin.types';
import {
  AdminActivityPanel,
  AdminOverviewPanel,
  AdminSystemHealthPanel,
} from './AdminOverviewAndHealth';
import {
  AdminAgenciesDirectoryView,
  AdminFreelancersAndClientsSummary,
  AdminStaffAccessView,
  AdminUniversitiesAndStudentsView,
  AdminUsersDirectoryView,
} from './AdminPeopleViews';
import {
  AdminCategoriesAndSkillsView,
  AdminContractsInspectorView,
  AdminJobsModerationView,
  AdminReportedContentView,
  AdminReviewsAndPortfolioView,
  AdminServicesModerationView,
  AdminSupportTicketsView,
} from './AdminMarketplaceAndWorkViews';
import {
  AdminAuditLogsView,
  AdminDisputesCentreView,
  AdminInvoicesAndCommissionsView,
  AdminKycVerificationView,
  AdminPaymentsAndEscrowView,
  AdminPayoutsReviewView,
  AdminPlatformSettingsView,
  AdminReconciliationAndWebhooksView,
  AdminRefundsView,
  AdminSecurityCentreView,
} from './AdminFinanceAndSecurityViews';

export function AdminConsoleView() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();

  const activeSection = resolveAdminSection(pathname || '/admin');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [legacyGovernance, setLegacyGovernance] = useState<Record<string, unknown> | null>(null);
  const [disputes, setDisputes] = useState<Array<Record<string, unknown>>>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pendingMode, setPendingMode] = useState<'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN' | null>(null);
  const [quickJump, setQuickJump] = useState('');

  const loadGovernanceState = useCallback(async () => {
    const [ov, legacy, disp] = await Promise.all([
      adminControlService.getControlOverview().catch(() => null),
      northstarService.getAdminMarketplaceOverview().catch(() => null),
      northstarService.listAdminDisputes().catch(() => []),
    ]);
    if (ov) setOverview(ov);
    if (legacy) setLegacyGovernance(legacy);
    setDisputes(disp);
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      adminControlService.getControlOverview().catch(() => null),
      northstarService.getAdminMarketplaceOverview().catch(() => null),
      northstarService.listAdminDisputes().catch(() => []),
    ]).then(([ov, legacy, disp]) => {
      if (!mounted) return;
      if (ov) setOverview(ov);
      if (legacy) setLegacyGovernance(legacy);
      setDisputes(disp);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useAutoRefresh(loadGovernanceState, { enabled: true, intervalMs: 15_000 });

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadGovernanceState();
      toast.success('Control Centre telemetry refreshed.');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not refresh admin telemetry.'));
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleModeSwitch = async (mode: 'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN') => {
    setPendingMode(mode);
    try {
      await switchWorkspaceMode(mode);
      if (mode !== 'ADMIN') {
        router.push(WORKSPACE_MODE_ROUTES[mode]);
      }
    } catch {
      setPendingMode(null);
      if (mode === 'AGENCY') {
        toast.info('Create your first Agency organization to activate Agency mode.');
        router.push('/agency');
        return;
      }
      toast.error('Could not switch workspace mode.');
    }
  };

  const visibleNavGroups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => canRoleAccessAdminNavItem(user?.role, item)),
      })).filter((group) => group.items.length > 0),
    [user?.role],
  );

  const pendingKycProfiles =
    (legacyGovernance?.pendingKycProfiles as Array<Record<string, unknown>> | undefined) ?? [];
  const pendingProviderAccounts =
    (legacyGovernance?.pendingProviderAccounts as Array<Record<string, unknown>> | undefined) ?? [];
  const reconciliations =
    (legacyGovernance?.reconciliations as Array<Record<string, unknown>> | undefined) ?? [];

  const handleQuickJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickJump.trim().toLowerCase();
    if (!q) return;
    if (q.includes('disput')) router.push('/admin/disputes');
    else if (q.includes('payout') || q.includes('withdraw')) router.push('/admin/payouts');
    else if (q.includes('pay') || q.includes('escrow')) router.push('/admin/payments');
    else if (q.includes('refund')) router.push('/admin/refunds');
    else if (q.includes('contract')) router.push('/admin/contracts');
    else if (q.includes('service')) router.push('/admin/services');
    else if (q.includes('job')) router.push('/admin/jobs');
    else if (q.includes('kyc')) router.push('/admin/verification');
    else if (q.includes('audit') || q.includes('log')) router.push('/admin/reports');
    else if (q.includes('health')) router.push('/admin/health');
    else router.push('/admin/users');
  };

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <AdminOverviewPanel
            overview={overview}
            legacyMetrics={{
              pendingKycCount: pendingKycProfiles.length + pendingProviderAccounts.length,
            }}
          />
        );
      case 'activity':
        return <AdminActivityPanel overview={overview} />;
      case 'health':
        return <AdminSystemHealthPanel health={overview?.systemHealth ?? null} />;
      case 'users':
        return (
          <AdminUsersDirectoryView
            segment="ALL"
            title="All Platform Users"
            subtitle="Search accounts, manage suspensions & restrictions, revoke active sessions, and inspect audit logs."
            actorRole={user?.role}
          />
        );
      case 'students':
        return <AdminUniversitiesAndStudentsView actorRole={user?.role} />;
      case 'freelancers':
        return <AdminFreelancersAndClientsSummary segment="FREELANCERS" actorRole={user?.role} />;
      case 'clients':
        return <AdminFreelancersAndClientsSummary segment="CLIENTS" actorRole={user?.role} />;
      case 'agencies':
        return <AdminAgenciesDirectoryView actorRole={user?.role} />;
      case 'verification':
        return (
          <AdminKycVerificationView
            pendingKycProfiles={pendingKycProfiles}
            pendingProviderAccounts={pendingProviderAccounts}
            onRefresh={loadGovernanceState}
          />
        );
      case 'staff':
        return <AdminStaffAccessView actorRole={user?.role} />;
      case 'jobs':
        return <AdminJobsModerationView />;
      case 'services':
        return <AdminServicesModerationView />;
      case 'categories':
        return <AdminCategoriesAndSkillsView actorRole={user?.role} />;
      case 'reviews':
        return <AdminReviewsAndPortfolioView />;
      case 'moderation':
        return <AdminReportedContentView />;
      case 'contracts':
        return <AdminContractsInspectorView />;
      case 'disputes':
        return (
          <AdminDisputesCentreView
            disputes={disputes}
            actorRole={user?.role}
            onRefresh={loadGovernanceState}
          />
        );
      case 'tickets':
        return <AdminSupportTicketsView />;
      case 'payments':
        return <AdminPaymentsAndEscrowView />;
      case 'payouts':
        return <AdminPayoutsReviewView />;
      case 'refunds':
        return <AdminRefundsView />;
      case 'commissions':
        return <AdminInvoicesAndCommissionsView />;
      case 'reconciliation':
        return (
          <AdminReconciliationAndWebhooksView
            reconciliations={reconciliations}
            onRefresh={loadGovernanceState}
          />
        );
      case 'reports':
        return <AdminAuditLogsView />;
      case 'security':
        return <AdminSecurityCentreView />;
      case 'settings':
        return <AdminPlatformSettingsView actorRole={user?.role} />;
      default:
        return <AdminOverviewPanel overview={overview} />;
    }
  };

  const quickRailIcons = [
    { href: '/admin', label: 'Platform Overview', icon: LayoutDashboard, key: 'overview' },
    { href: '/admin/users', label: 'Users & Accounts', icon: Users, key: 'users' },
    { href: '/admin/jobs', label: 'Marketplace Listings', icon: ShoppingBag, key: 'jobs' },
    { href: '/admin/contracts', label: 'Contracts', icon: Layers, key: 'contracts' },
    { href: '/admin/disputes', label: 'Dispute Centre', icon: Gavel, key: 'disputes' },
    { href: '/admin/payments', label: 'Escrow & Finance', icon: CreditCard, key: 'payments' },
    { href: '/admin/reports', label: 'Audit Logs', icon: FileText, key: 'reports' },
  ];

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F5F5F5] dark:bg-[#090D16] text-[#101010] dark:text-slate-100 flex">
      {/* Fixed Left Enterprise Icon Rail with Top Back Button + Fixed Bottom Help & Settings */}
      <aside
        aria-label="Admin quick icon rail"
        className="hidden lg:flex w-14 shrink-0 flex-col items-center justify-between border-r border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0B1120] py-4 select-none sticky top-14 h-[calc(100vh-56px)] z-20"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href="/dashboard"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#666666] dark:text-slate-400 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 hover:text-[#101010] dark:hover:text-white transition mb-1 border border-transparent hover:border-[#E6E6E6] dark:hover:border-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          {quickRailIcons.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                  active
                    ? 'bg-[#D4FF52] text-[#101010] font-bold shadow-2xs'
                    : 'text-[#666666] dark:text-slate-400 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 hover:text-[#101010] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
              </Link>
            );
          })}
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1.5 pt-3 border-t border-[#E6E6E6] dark:border-slate-800">
          <Link
            href="/trust-and-safety"
            title="Help & Trust Policies"
            aria-label="Help & Trust Policies"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#666666] dark:text-slate-400 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 hover:text-[#101010] dark:hover:text-white transition"
          >
            <HelpCircle className="h-4 w-4" />
          </Link>
          <Link
            href="/admin/settings"
            title="Admin Platform Settings"
            aria-label="Admin Platform Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#666666] dark:text-slate-400 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 hover:text-[#101010] dark:hover:text-white transition"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </aside>

      {/* Desktop Grouped Sidebar (240px) */}
      <aside
        aria-label="Admin Control Centre navigation"
        className="hidden lg:flex w-60 shrink-0 flex-col justify-between border-r border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 sticky top-14 h-[calc(100vh-56px)] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="space-y-5">
          <div className="px-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-widest uppercase text-[#858585]">
                NORTHSTAR ADMIN
              </span>
              <span className="rounded-full bg-[#D4FF52] text-[#101010] px-2 py-0.5 text-[10px] font-bold">
                {user?.role || 'ADMIN'}
              </span>
            </div>
            <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5 truncate">
              {user?.universityName || 'Platform Control Centre'}
            </p>
          </div>

          <nav className="space-y-4">
            {visibleNavGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                <p className="px-2.5 text-[10px] font-bold tracking-wider uppercase text-[#858585]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.key;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs transition ${
                          active
                            ? 'bg-[#D4FF52] text-[#101010] font-semibold shadow-2xs'
                            : 'text-[#525252] dark:text-slate-300 hover:bg-[#F5F5F5] dark:hover:bg-slate-800/80 hover:text-[#101010] dark:hover:text-white font-medium'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Control Centre Bar */}
        <header className="border-b border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-[1440px] mx-auto flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-[#101010] dark:text-white hover:border-[#101010] transition"
              >
                ← Dashboard
              </Link>
              <div className="min-w-0">
                <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#101010] dark:text-white leading-tight truncate">
                  {user?.universityName || 'Northstar Platform Control Centre'}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <form onSubmit={handleQuickJumpSubmit} className="w-full sm:w-56">
                <input
                  type="search"
                  value={quickJump}
                  onChange={(e) => setQuickJump(e.target.value)}
                  placeholder="Jump to users, disputes, payouts..."
                  className="w-full rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none focus:border-[#101010]"
                />
              </form>

              <WorkspaceModeSwitcher
                activeMode="ADMIN"
                isAdminCapable={isUserAdminCapable(user)}
                isAgencyCapable
                isBusy={pendingMode !== null}
                onSwitch={handleModeSwitch}
              />

              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                Sync
              </button>
            </div>
          </div>

          {/* Mobile Section Tabs Strip */}
          <nav
            aria-label="Mobile Admin Sections"
            className="mt-3 flex lg:hidden gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visibleNavGroups.flatMap((g) => g.items).map((item) => {
              const active = activeSection === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    active
                      ? 'bg-[#D4FF52] text-[#101010]'
                      : 'border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 text-[#525252] dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {renderSectionContent()}
        </main>
      </div>
    </div>
  );
}

export default AdminConsoleView;
