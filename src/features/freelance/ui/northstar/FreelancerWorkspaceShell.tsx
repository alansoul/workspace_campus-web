'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  FileText,
  FolderKanban,
  Handshake,
  Layers,
  Mail,
  MessageSquare,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  User,
  Video,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import type {
  FinancialOverviewResponse,
  MarketplaceContract,
  MarketplaceJob,
  MarketplaceProposal,
  PaymentProviderType,
  ReviewLedgerResponse,
  RoleAnalyticsResponse,
} from '../../types/northstar.types';
import {
  WorkspaceModeSwitcher,
  WORKSPACE_MODE_ROUTES,
  isUserAdminCapable,
} from './WorkspaceModeSwitcher';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ServicesMarketplacePanel } from './ServicesMarketplacePanel';
import { PortfolioGrowthPanel } from './PortfolioGrowthPanel';
import { ContractRoomPanel } from './ContractRoomPanel';
import {
  ContractMessagesHub,
  ReviewsLedgerPanel,
  RoleAnalyticsPanel,
} from './RoleInsightsPanels';
import { BillingAndInvoicesPanel } from './BillingAndInvoicesPanel';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import {
  PastelActiveModeCard,
  PastelDesktopIconRail,
  PastelEditorialHero,
  PastelKpiCard,
} from './PastelStudioPrimitives';

export type FreelancerSection =
  | 'overview'
  | 'notifications'
  | 'find-work'
  | 'search'
  | 'saved-jobs'
  | 'proposals'
  | 'invitations'
  | 'my-services'
  | 'service-orders'
  | 'custom-offers'
  | 'consultations'
  | 'contracts'
  | 'milestones'
  | 'time-tracker'
  | 'messages'
  | 'earnings'
  | 'transactions'
  | 'withdrawals'
  | 'analytics'
  | 'portfolio'
  | 'profile'
  | 'reviews'
  | 'reputation'
  | 'ai';

interface FreelancerNavGroup {
  label: string;
  items: Array<{
    section: FreelancerSection;
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const FREELANCER_NAV_GROUPS: FreelancerNavGroup[] = [
  {
    label: 'Overview',
    items: [
      { section: 'overview', href: '/workspace', label: 'Dashboard', icon: Layers },
      { section: 'notifications', href: '/workspace/notifications', label: 'Activity & Alerts', icon: Bell },
    ],
  },
  {
    label: 'Find Work',
    items: [
      { section: 'find-work', href: '/workspace/find-work', label: 'Browse Jobs', icon: Compass },
      { section: 'search', href: '/workspace/search', label: 'Advanced Search', icon: Search },
      { section: 'saved-jobs', href: '/workspace/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
      { section: 'proposals', href: '/workspace/proposals', label: 'My Proposals', icon: FileText },
      { section: 'invitations', href: '/workspace/invitations', label: 'Invitations', icon: Mail },
    ],
  },
  {
    label: 'Seller Studio',
    items: [
      { section: 'my-services', href: '/workspace/my-services', label: 'My Services', icon: Package },
      { section: 'service-orders', href: '/workspace/service-orders', label: 'Service Orders', icon: ShoppingBag },
      { section: 'custom-offers', href: '/workspace/custom-offers', label: 'Custom Offers', icon: Handshake },
      { section: 'consultations', href: '/workspace/consultations', label: 'Consultations & Retainers', icon: Video },
    ],
  },
  {
    label: 'Project Management',
    items: [
      { section: 'contracts', href: '/workspace/contracts', label: 'Active Contracts', icon: Briefcase },
      { section: 'milestones', href: '/workspace/milestones', label: 'Milestones & Escrow', icon: CheckCircle2 },
      { section: 'time-tracker', href: '/workspace/time-tracker', label: 'Tasks & Time Tracker', icon: Clock },
    ],
  },
  {
    label: 'Communication',
    items: [
      { section: 'messages', href: '/workspace/messages', label: 'Messages', icon: MessageSquare },
    ],
  },
  {
    label: 'Financial Centre',
    items: [
      { section: 'earnings', href: '/workspace/earnings', label: 'Earnings Overview', icon: DollarSign },
      { section: 'transactions', href: '/workspace/transactions', label: 'Transactions & Invoices', icon: Wallet },
      { section: 'withdrawals', href: '/workspace/withdrawals', label: 'Withdrawals & Bank/UPI', icon: Wallet },
    ],
  },
  {
    label: 'Profile & Tools',
    items: [
      { section: 'profile', href: '/workspace/profile', label: 'My Profile & Skills', icon: User },
      { section: 'portfolio', href: '/workspace/portfolio', label: 'Portfolio Showcase', icon: FolderKanban },
      { section: 'reviews', href: '/workspace/reviews', label: 'Reviews & Reputation', icon: Star },
      { section: 'reputation', href: '/workspace/reputation', label: 'Reputation Levels', icon: Award },
      { section: 'ai', href: '/workspace/ai', label: 'Workflow AI Copilot', icon: Sparkles },
      { section: 'analytics', href: '/workspace/analytics', label: 'Performance Analytics', icon: BarChart3 },
    ],
  },
];

const NAV_ITEMS = FREELANCER_NAV_GROUPS.flatMap((g) => g.items);

const WORKSPACE_CACHE_TTL_MS = 30_000;
const workspaceShellCache = new Map<
  string,
  {
    ts: number;
    contracts: MarketplaceContract[];
    proposals: MarketplaceProposal[];
    savedJobs: Array<{ id: string; job: MarketplaceJob }>;
    finance: FinancialOverviewResponse | null;
    analytics: RoleAnalyticsResponse | null;
    reviews: ReviewLedgerResponse | null;
    freelancerProfile?: Record<string, unknown> | null;
  }
>();

export function FreelancerWorkspaceShell({
  section = 'overview',
}: {
  section?: FreelancerSection;
}) {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [contracts, setContracts] = useState<MarketplaceContract[]>([]);
  const [proposals, setProposals] = useState<MarketplaceProposal[]>([]);
  const [savedJobs, setSavedJobs] = useState<Array<{ id: string; job: MarketplaceJob }>>([]);
  const [finance, setFinance] = useState<FinancialOverviewResponse | null>(null);
  const [financeError, setFinanceError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<RoleAnalyticsResponse | null>(null);
  const [reviews, setReviews] = useState<ReviewLedgerResponse | null>(null);
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [hourlyRateRupees, setHourlyRateRupees] = useState('1200');
  const [experienceLevel, setExperienceLevel] = useState<'ENTRY' | 'INTERMEDIATE' | 'EXPERT'>(
    'INTERMEDIATE',
  );
  const [availability, setAvailability] = useState<
    'AVAILABLE' | 'FULL_TIME' | 'PART_TIME' | 'UNAVAILABLE'
  >('AVAILABLE');
  const [languagesText, setLanguagesText] = useState('English, Hindi');
  const [skillsText, setSkillsText] = useState('');
  const [portfolioItems, setPortfolioItems] = useState<
    Array<{ title: string; url?: string; summary?: string }>
  >([]);
  const [newPortfolioTitle, setNewPortfolioTitle] = useState('');
  const [newPortfolioUrl, setNewPortfolioUrl] = useState('');
  const [newPortfolioSummary, setNewPortfolioSummary] = useState('');
  const [timeContractId, setTimeContractId] = useState('');
  const [timeMinutes, setTimeMinutes] = useState('60');
  const [timeNote, setTimeNote] = useState('');
  const [payoutProvider, setPayoutProvider] = useState<PaymentProviderType>('RAZORPAY_ROUTE');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [bankExternalId, setBankExternalId] = useState('acc_sandbox_bank_01');
  const [bankLast4, setBankLast4] = useState('4242');
  const [withdrawRupees, setWithdrawRupees] = useState('500');
  const [isLoading, setIsLoading] = useState(true);
  const [pendingMode, setPendingMode] = useState<'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN' | null>(null);
  const [contractFilter, setContractFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [milestoneFilter, setMilestoneFilter] = useState<string>('ALL');
  const loadSeqRef = useRef(0);

  const userId = user?.id;
  const freelancerContracts = useMemo(
    () =>
      userId
        ? contracts.filter(
            (c) =>
              c.freelancer?.id === userId ||
              (Boolean(c.organization) && c.client?.id !== userId),
          )
        : contracts,
    [contracts, userId],
  );

  const applyFreelancerProfile = useCallback((fp?: Record<string, unknown> | null) => {
    if (!fp) return;
    setHeadline(String(fp.headline || ''));
    setBio(String(fp.bio || ''));
    if (fp.experienceLevel) {
      setExperienceLevel(fp.experienceLevel as 'ENTRY' | 'INTERMEDIATE' | 'EXPERT');
    }
    if (fp.availability) {
      setAvailability(
        fp.availability as 'AVAILABLE' | 'FULL_TIME' | 'PART_TIME' | 'UNAVAILABLE',
      );
    }
    if (Array.isArray(fp.languages) && fp.languages.length > 0) {
      setLanguagesText(fp.languages.join(', '));
    }
    if (Array.isArray(fp.portfolioItems)) {
      setPortfolioItems(
        fp.portfolioItems.filter((item): item is { title: string; url?: string; summary?: string } =>
          Boolean(item && typeof item === 'object' && 'title' in item),
        ),
      );
    }
    if (fp.hourlyRateMinor) {
      setHourlyRateRupees(String(Math.round(Number(fp.hourlyRateMinor) / 100)));
    }
    if (Array.isArray(fp.skills) && fp.skills.length > 0) {
      setSkillsText(fp.skills.join(', '));
    }
  }, []);

  const loadWorkspace = useCallback(async (forceRefresh = false) => {
    const reqId = ++loadSeqRef.current;
    const cacheKey = user?.id || 'anon';
    const cached = !forceRefresh ? workspaceShellCache.get(cacheKey) : undefined;
    if (cached) {
      setContracts(cached.contracts);
      setProposals(cached.proposals);
      setSavedJobs(cached.savedJobs);
      setFinance(cached.finance);
      setAnalytics(cached.analytics);
      setReviews(cached.reviews);
      applyFreelancerProfile(cached.freelancerProfile);
      if (cached.contracts.length > 0) {
        setTimeContractId((prev) => prev || cached.contracts[0].id);
      }
      if (cached.finance?.providerAccounts?.length) {
        setSelectedAccountId((prev) => prev || cached.finance!.providerAccounts[0].id);
      }
      setIsLoading(false);
      if (Date.now() - cached.ts < WORKSPACE_CACHE_TTL_MS) {
        return;
      }
    }
    try {
      const [ctrs, props, saved, finRes, prof, analyticsRes, reviewsRes] = await Promise.all([
        northstarService.listContracts().catch(() => null),
        northstarService.listMyProposals().catch(() => null),
        northstarService.listSavedJobs().catch(() => null),
        northstarService.getFinancialOverviewSafe(),
        northstarService.getMyProfiles().catch(() => null),
        northstarService.getMyAnalytics().catch(() => null),
        northstarService.getMyReviews().catch(() => null),
      ]);
      if (reqId !== loadSeqRef.current) return;
      const fin = finRes.data;
      setFinanceError(finRes.error);
      const prevCached = workspaceShellCache.get(cacheKey);
      const loadedContracts = ctrs ?? prevCached?.contracts ?? [];
      const loadedProposals = props ?? prevCached?.proposals ?? [];
      const loadedSaved = saved ?? prevCached?.savedJobs ?? [];
      const fp = (prof?.freelancerProfile as Record<string, unknown> | null | undefined) ?? null;
      workspaceShellCache.set(cacheKey, {
        ts: Date.now(),
        contracts: loadedContracts,
        proposals: loadedProposals,
        savedJobs: loadedSaved,
        finance: fin ?? prevCached?.finance ?? null,
        analytics: analyticsRes ?? prevCached?.analytics ?? null,
        reviews: reviewsRes ?? prevCached?.reviews ?? null,
        freelancerProfile: fp ?? prevCached?.freelancerProfile ?? null,
      });
      if (ctrs) setContracts(loadedContracts);
      if (props) setProposals(loadedProposals);
      if (saved) setSavedJobs(loadedSaved);
      if (fin) setFinance(fin);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (reviewsRes) setReviews(reviewsRes);
      if (loadedContracts.length > 0) {
        setTimeContractId((prev) => prev || loadedContracts[0].id);
      }
      if (fin?.providerAccounts?.length) {
        setSelectedAccountId((prev) => prev || fin.providerAccounts[0].id);
      }
      applyFreelancerProfile(fp);
    } finally {
      if (reqId === loadSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [applyFreelancerProfile, user?.id]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await loadWorkspace();
      if (mounted) setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [loadWorkspace]);

  useAutoRefresh(() => loadWorkspace(true), {
    enabled: Boolean(user?.id),
    intervalMs: 12_000,
  });

  const handleModeSwitch = async (mode: 'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN') => {
    setPendingMode(mode);
    try {
      await switchWorkspaceMode(mode);
      router.push(WORKSPACE_MODE_ROUTES[mode]);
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await northstarService.upsertFreelancerProfile({
        headline: headline.trim() || 'Independent Freelance Specialist',
        bio: bio.trim() || undefined,
        hourlyRateMinor: Math.max(0, Math.round(Number(hourlyRateRupees || 0) * 100)),
        experienceLevel,
        availability,
        languages: languagesText
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        portfolioItems,
      });
      toast.success('Freelancer profile saved cleanly.');
      await loadWorkspace(true);
    } catch {
      toast.error('Failed to save profile.');
    }
  };

  const handleQuickLogTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeContractId) {
      toast.error('Select an active contract first.');
      return;
    }
    try {
      const mins = Math.max(1, Math.min(1440, Number(timeMinutes || 60)));
      const now = new Date();
      const startedAt = new Date(now.getTime() - mins * 60_000).toISOString();
      await northstarService.logTimeEntry(timeContractId, {
        startedAt,
        durationMinutes: mins,
        note: timeNote.trim() || 'Project work session',
      });
      setTimeNote('');
      toast.success('Time entry logged to contract ledger.');
      await loadWorkspace(true);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not log contract time.'));
    }
  };

  const handleRegisterPayoutAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await northstarService.registerProviderAccount({
        provider: payoutProvider,
        externalAccountId: bankExternalId.trim(),
        maskedBankLast4: bankLast4.trim(),
      });
      toast.success('Payout account linked cleanly.');
      await loadWorkspace(true);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not link payout account.'));
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const accountId = selectedAccountId || finance?.providerAccounts[0]?.id;
    if (!accountId) {
      toast.error('Link a beneficiary payout account first.');
      return;
    }
    try {
      await northstarService.requestWithdrawal({
        providerAccountId: accountId,
        amountMinor: Math.round(Number(withdrawRupees || 0) * 100),
      });
      toast.success('Withdrawal submitted and ledger debited.');
      await loadWorkspace(true);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Withdrawal rejected.'));
    }
  };

  const availableMinor = finance?.balances?.availableBalanceMinor ?? 0;
  const withdrawnMinor = finance?.balances?.withdrawnTotalMinor ?? 0;
  const isAdminCapable = isUserAdminCapable(user);

  const railItems = [
    {
      id: 'overview',
      label: 'Dashboard',
      icon: Layers,
      active: section === 'overview',
      href: '/workspace',
    },
    {
      id: 'find-work',
      label: 'Browse Jobs',
      icon: Compass,
      active: section === 'find-work' || section === 'search',
      href: '/workspace/find-work',
    },
    {
      id: 'my-services',
      label: 'My Services',
      icon: Package,
      active: section === 'my-services',
      href: '/workspace/my-services',
    },
    {
      id: 'service-orders',
      label: 'Service Orders',
      icon: ShoppingBag,
      active: section === 'service-orders' || section === 'custom-offers',
      href: '/workspace/service-orders',
    },
    {
      id: 'proposals',
      label: 'My Proposals',
      icon: FileText,
      active: section === 'proposals' || section === 'invitations',
      href: '/workspace/proposals',
    },
    {
      id: 'contracts',
      label: 'Contracts',
      icon: Briefcase,
      active: section === 'contracts',
      href: '/workspace/contracts',
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      active: section === 'messages',
      href: '/workspace/messages',
    },
    {
      id: 'withdrawals',
      label: 'Earnings & Withdrawals',
      icon: Wallet,
      active: section === 'withdrawals' || section === 'earnings' || section === 'transactions',
      href: '/workspace/earnings',
    },
  ];

  return (
    <div className="ns-studio-backdrop min-h-[calc(100vh-56px)] text-[#0F1D2E] dark:text-slate-100 transition-colors">
      <div className="flex min-h-[calc(100vh-56px)]">
        <PastelDesktopIconRail items={railItems} />

        <div className="min-w-0 flex-1">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            <PastelEditorialHero
              title="Freelancer Workspace"
              badge="Seller Studio & Payouts"
              subtitle="Find work, publish 3-tier services, deliver milestone orders, and withdraw GST-verified earnings."
              actions={
                <>
                  <Link
                    href="/dashboard"
                    className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/90 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#0F1D2E] dark:text-slate-100 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    ← Dashboard
                  </Link>
                  <Link
                    href="/freelance"
                    className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]/50 hover:text-[#0F9D68] transition shadow-2xs"
                  >
                    Explore Marketplace →
                  </Link>
                </>
              }
            />

            <div className="flex flex-col lg:flex-row items-start gap-6">
              {/* Mobile Mode Switcher */}
              <div className="w-full lg:hidden space-y-2">
                <WorkspaceModeSwitcher
                  activeMode={pendingMode ?? 'FREELANCER'}
                  isAdminCapable={isAdminCapable}
                  isAgencyCapable
                  onSwitch={handleModeSwitch}
                />
              </div>

              {/* Navigation Sidebar */}
              <aside className="w-full lg:w-60 shrink-0 space-y-4 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:pr-1">
                <div className="hidden lg:block">
                  <PastelActiveModeCard
                    activeMode={pendingMode ?? 'FREELANCER'}
                    isAdminCapable={isAdminCapable}
                    isAgencyCapable
                    onSwitch={handleModeSwitch}
                  />
                </div>

                {/* Mobile horizontal tabs */}
                <nav className="flex lg:hidden gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.section;
                    return (
                      <Link
                        key={item.section}
                        href={item.href}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all ${
                          active
                            ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white font-semibold shadow-xs'
                            : 'border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-[#111827] text-[#475569] dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                {/* Desktop grouped sidebar */}
                <nav className="hidden lg:flex flex-col gap-4">
                  {FREELANCER_NAV_GROUPS.map((group) => (
                    <div key={group.label} className="space-y-1">
                      <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#8A94A6] dark:text-slate-500">
                        {group.label}
                      </p>
                      <div className="flex flex-col gap-0.5">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = section === item.section;
                          return (
                            <Link
                              key={item.section}
                              href={item.href}
                              className={`inline-flex items-center justify-between gap-2.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-all ${
                                active
                                  ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white font-semibold shadow-[0_6px_16px_-6px_rgba(15,157,104,0.45)]'
                                  : 'text-[#475569] dark:text-slate-300 hover:bg-white/80 dark:hover:bg-[#111827] hover:text-[#0F1D2E] dark:hover:text-white'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 truncate">
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{item.label}</span>
                              </span>
                              {item.section === 'proposals' && proposals.length > 0 && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                    active
                                      ? 'bg-white/25 text-white'
                                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {proposals.length}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>
              </aside>

              {/* Main Content */}
              <div className="flex-1 min-w-0 space-y-6">
                {/* Live Pastel KPI Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                  <PastelKpiCard
                    tone="mint"
                    label="Available balance"
                    value={formatMinorCurrency(availableMinor, finance?.balances?.currency)}
                    icon={Wallet}
                    href="/workspace/withdrawals"
                  />
                  <PastelKpiCard
                    tone="sky"
                    label="Withdrawn total"
                    value={formatMinorCurrency(withdrawnMinor, finance?.balances?.currency)}
                    icon={DollarSign}
                    href="/workspace/transactions"
                  />
                  <PastelKpiCard
                    tone="periwinkle"
                    label="Active contracts"
                    value={freelancerContracts.filter((c) => c.status === 'ACTIVE').length}
                    sublabel={
                      freelancerContracts.length > 0
                        ? `${freelancerContracts.filter((c) => c.status === 'COMPLETED').length} completed · ${freelancerContracts.length} total`
                        : undefined
                    }
                    icon={Briefcase}
                    href="/workspace/contracts"
                  />
                  <PastelKpiCard
                    tone="lavender"
                    label="Proposals sent"
                    value={proposals.length}
                    icon={FileText}
                    href="/workspace/proposals"
                  />
                </div>

        {section === 'find-work' && (
          <PublicMarketplaceView initialTab="jobs" isAuthenticated onApplied={() => loadWorkspace(true)} />
        )}

        {section === 'search' && (
          <div className="space-y-4">
            <div className="ns-studio-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#0F1D2E] dark:text-white">
                  Advanced Opportunity Search &amp; Filters
                </h2>
                <p className="text-xs text-slate-500">
                  Combine skill keywords, category filters, experience levels, and Global vs Campus scope.
                </p>
              </div>
              <Link
                href="/workspace/saved-jobs"
                className="rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0F9D68]"
              >
                Saved briefs ({savedJobs.length})
              </Link>
            </div>
            <PublicMarketplaceView initialTab="jobs" isAuthenticated onApplied={() => loadWorkspace(true)} />
          </div>
        )}

        {section === 'saved-jobs' && (
          <div className="space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
              Saved opportunities ({savedJobs.length})
            </h2>
            {savedJobs.length === 0 ? (
              <div className="ns-studio-card rounded-3xl border-dashed p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                Bookmark projects from Find work to review them later.
              </div>
            ) : (
              <div className="space-y-3">
                {savedJobs.map((item) => (
                  <div
                    key={item.id}
                    className="ns-studio-card rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#0F1D2E] dark:text-white">
                        {item.job.title}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {formatMinorCurrency(item.job.budgetMinMinor, item.job.currency)} –{' '}
                        {formatMinorCurrency(item.job.budgetMaxMinor, item.job.currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await northstarService.unsaveJob(item.job.id);
                          await loadWorkspace();
                          toast.success('Removed from saved jobs.');
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not remove saved job.'));
                        }
                      }}
                      className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'proposals' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                My submitted proposals ({proposals.length})
              </h2>
              <Link
                href="/workspace/find-work"
                className="text-xs font-semibold text-[#0F9D68] hover:underline"
              >
                Find more work →
              </Link>
            </div>
            {proposals.length === 0 ? (
              <div className="ns-studio-card rounded-3xl border-dashed p-12 text-center text-sm text-[#64748B] dark:text-slate-400">
                No proposals submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {proposals.map((p) => (
                  <div
                    key={p.id}
                    className="ns-studio-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                        {p.job?.title || 'Project proposal'}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        Bid:{' '}
                        {formatMinorCurrency(
                          p.bidAmountMinor ?? p.bidAmount * 100,
                          p.job?.currency || 'INR',
                        )}{' '}
                        · {p.deliveryDays} days
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-medium">
                        {p.status}
                      </span>
                      {['DRAFT', 'SUBMITTED', 'VIEWED', 'SHORTLISTED'].includes(p.status) && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await northstarService.updateProposalStatus(p.id, 'WITHDRAWN');
                              toast.success('Proposal withdrawn.');
                              await loadWorkspace(true);
                            } catch (err: unknown) {
                              toast.error(
                                getApiErrorMessage(err, 'Could not withdraw proposal.'),
                              );
                            }
                          }}
                          className="text-xs text-rose-600 hover:underline cursor-pointer"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'invitations' && (() => {
          const shortlisted = proposals.filter((p) =>
            ['VIEWED', 'SHORTLISTED', 'ACCEPTED'].includes(p.status),
          );
          return (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                  Shortlisted Pitches &amp; Client Invitations ({shortlisted.length})
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Proposals actively viewed, shortlisted, or accepted by hiring clients.
                </p>
              </div>
              {shortlisted.length === 0 ? (
                <div className="ns-studio-card rounded-3xl border-dashed p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                  No client shortlists or direct invitations yet. Apply to open projects or publish services in Northstar Workflow to get invited.
                </div>
              ) : (
                <div className="space-y-3">
                  {shortlisted.map((p) => (
                    <div
                      key={p.id}
                      className="ns-studio-card rounded-2xl border-[#0F9D68]/30 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                          {p.job?.title || 'Shortlisted Opportunity'}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          Agreed bid:{' '}
                          {formatMinorCurrency(
                            p.bidAmountMinor ?? p.bidAmount * 100,
                            p.job?.currency || 'INR',
                          )}{' '}
                          · {p.deliveryDays} days
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#DCFCEB] text-[#0F6E4A] dark:bg-emerald-500/20 dark:text-emerald-300 px-3 py-1 text-xs font-semibold">
                          {p.status}
                        </span>
                        {p.status === 'ACCEPTED' && (
                          <Link
                            href="/workspace/contracts"
                            className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Open contract →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {section === 'overview' && (
          <div className="space-y-5">
            <div className="ns-studio-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                  Freelancer Workspace Overview
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Quick summary of your contracts, milestones, proposals, and verified GST payouts.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/workspace/find-work"
                  className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-4 py-1.5 text-xs font-semibold text-white shadow-xs"
                >
                  Find Work
                </Link>
                <Link
                  href="/workspace/my-services"
                  className="rounded-full border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 px-4 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]"
                >
                  My Services
                </Link>
                <Link
                  href="/workspace/service-orders"
                  className="rounded-full border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 px-4 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]"
                >
                  Service Orders
                </Link>
                <Link
                  href="/workspace/contracts"
                  className="rounded-full border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 px-4 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]"
                >
                  Contracts ({freelancerContracts.length})
                </Link>
                <Link
                  href="/workspace/withdrawals"
                  className="rounded-full border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 px-4 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]"
                >
                  Withdraw ({formatMinorCurrency(availableMinor, finance?.balances?.currency)})
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="ns-studio-card rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                    Recent Contracts ({freelancerContracts.length})
                  </h3>
                  <Link href="/workspace/contracts" className="text-xs font-semibold text-[#0F9D68] hover:underline">
                    View all →
                  </Link>
                </div>
                {freelancerContracts.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">No contracts yet. Submit proposals on open jobs to start.</p>
                ) : (
                  <div className="space-y-2">
                    {freelancerContracts.slice(0, 4).map((ctr) => (
                      <Link
                        key={ctr.id}
                        href="/workspace/contracts"
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#DDE5F0] dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 p-3 hover:border-[#0F9D68]/50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F1D2E] dark:text-white truncate">
                            {ctr.title}
                          </p>
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                            Client: {ctr.client?.fullName || 'Client'} · {ctr.milestones.length} milestone{ctr.milestones.length === 1 ? '' : 's'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold tabular-nums">
                            {formatMinorCurrency(ctr.agreedPriceMinor, ctr.currency)}
                          </p>
                          <span className="text-[10px] font-semibold text-slate-500">{ctr.status}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="ns-studio-card rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                    Milestone Schedule Snapshot
                  </h3>
                  <Link href="/workspace/milestones" className="text-xs font-semibold text-[#0F9D68] hover:underline">
                    Track milestones →
                  </Link>
                </div>
                {freelancerContracts.flatMap((c) => c.milestones).length === 0 ? (
                  <p className="text-xs text-slate-500">No milestones scheduled yet.</p>
                ) : (
                  <div className="space-y-2">
                    {freelancerContracts
                      .flatMap((c) => c.milestones.map((m) => ({ contractTitle: c.title, m })))
                      .slice(0, 4)
                      .map(({ contractTitle, m }) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">{m.title}</p>
                            <p className="text-[11px] text-slate-500 truncate">{contractTitle}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold tabular-nums">{formatMinorCurrency(m.amountMinor, m.currency)}</p>
                            <span className="text-[10px] font-semibold text-[#0F6E4A]">{m.status}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'contracts' && (() => {
          const filteredContracts = freelancerContracts.filter((c) =>
            contractFilter === 'ALL' ? true : c.status === contractFilter,
          );
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                    Contracts &amp; Execution Rooms ({filteredContracts.length})
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Manage deliverables, private contract chat, sprint tasks, time logs, and verified reviews.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setContractFilter(tab)}
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold cursor-pointer transition ${
                        contractFilter === tab
                          ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white shadow-xs'
                          : 'border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      {tab === 'ALL'
                        ? `All (${freelancerContracts.length})`
                        : tab === 'ACTIVE'
                          ? `Active (${freelancerContracts.filter((c) => c.status === 'ACTIVE').length})`
                          : `Completed (${freelancerContracts.filter((c) => c.status === 'COMPLETED').length})`}
                    </button>
                  ))}
                </div>
              </div>
              {isLoading ? (
                <div className="h-40 rounded-3xl bg-white/70 dark:bg-slate-900 animate-pulse" />
              ) : filteredContracts.length === 0 ? (
                <div className="ns-studio-card rounded-3xl border-dashed p-12 text-center text-sm text-[#64748B] dark:text-slate-400">
                  {freelancerContracts.length === 0
                    ? 'Accepted proposals create milestone-backed contracts and dedicated project chat rooms automatically.'
                    : `No ${contractFilter.toLowerCase()} contracts found.`}
                </div>
              ) : (
                filteredContracts.map((ctr) => (
                  <ContractRoomPanel
                    key={ctr.id}
                    contract={ctr}
                    viewerRole="FREELANCER"
                    payments={finance?.payments}
                    onRefresh={() => loadWorkspace(true)}
                  />
                ))
              )}
            </div>
          );
        })()}

        {section === 'milestones' && (() => {
          const allMilestones = freelancerContracts.flatMap((c) =>
            c.milestones.map((m) => ({ contract: c, milestone: m })),
          );
          const filteredMilestones = allMilestones.filter(({ milestone }) =>
            milestoneFilter === 'ALL' ? true : milestone.status === milestoneFilter,
          );
          const stages = ['CREATED', 'FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'APPROVED', 'SETTLED'];
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                    Milestone Escrow &amp; Deliverable Tracker ({filteredMilestones.length})
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Track every milestone across all contracts by escrow stage, deliverables, and settlement status.
                  </p>
                </div>
                <Link
                  href="/workspace/contracts"
                  className="rounded-full border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]"
                >
                  Open full contract rooms →
                </Link>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'CREATED', 'FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'APPROVED', 'SETTLED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setMilestoneFilter(st)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer transition ${
                      milestoneFilter === st
                        ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white'
                        : 'border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                    }`}
                  >
                    {st.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>

              {filteredMilestones.length === 0 ? (
                <div className="ns-studio-card rounded-3xl border-dashed p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                  No milestones match this escrow filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMilestones.map(({ contract, milestone }) => {
                    const stageIdx = Math.max(0, stages.indexOf(milestone.status));
                    const pct =
                      milestone.status === 'REVISION_REQUESTED'
                        ? 60
                        : Math.round(((stageIdx + 1) / stages.length) * 100);
                    return (
                      <div
                        key={milestone.id}
                        className="ns-studio-card rounded-3xl p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-[#DCFCEB] dark:bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F6E4A] dark:text-emerald-300">
                                {milestone.status.replace(/_/g, ' ')}
                              </span>
                              <span className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                                {contract.title} · Client: {contract.client?.fullName || 'Client'}
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                              {milestone.sequenceOrder}. {milestone.title}
                            </h3>
                            {milestone.criteria && (
                              <p className="text-xs text-[#64748B] dark:text-slate-400">{milestone.criteria}</p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-base font-bold text-[#0F1D2E] dark:text-white tabular-nums">
                              {formatMinorCurrency(milestone.amountMinor, milestone.currency)}
                            </p>
                            <p className="text-[11px] text-[#0F9D68] font-medium tabular-nums">
                              Net 90%: {formatMinorCurrency(Math.round(milestone.amountMinor * 0.9), milestone.currency)}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                milestone.status === 'REVISION_REQUESTED'
                                  ? 'bg-amber-500'
                                  : 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Funded</span>
                            <span>In Progress</span>
                            <span>Submitted</span>
                            <span>Approved</span>
                            <span>Settled</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                          <span className="text-[#64748B] dark:text-slate-400">
                            Deliverables submitted: {milestone.deliverables?.length ?? 0}
                            {milestone.revisionCount > 0 ? ` · Revisions: ${milestone.revisionCount}` : ''}
                          </span>
                          <Link
                            href="/workspace/contracts"
                            className="font-semibold text-[#0F9D68] hover:underline"
                          >
                            Manage in Contract Room →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {section === 'messages' && (
          <ContractMessagesHub contracts={freelancerContracts} viewerRole="FREELANCER" />
        )}

        {section === 'reviews' && (
          <div className="space-y-6">
            <ReviewsLedgerPanel reviews={reviews} isLoading={isLoading} roleLabel="Specialist" />
            <PortfolioGrowthPanel
              mode="reputation"
              currentUserId={user?.id || ''}
              currency="INR"
              contracts={freelancerContracts}
            />
          </div>
        )}

        {section === 'time-tracker' && (
          <div className="space-y-4">
            <form
              onSubmit={handleQuickLogTime}
              className="ns-studio-card rounded-3xl p-5 space-y-3"
            >
              <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                Billable Contract Time Tracker
              </h2>
              {freelancerContracts.length === 0 ? (
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Accept a contract offer first to record hourly or sprint delivery logs.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={timeContractId}
                    onChange={(e) => setTimeContractId(e.target.value)}
                    aria-label="Select contract for time log"
                    className="sm:col-span-2 rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {freelancerContracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={timeMinutes}
                    onChange={(e) => setTimeMinutes(e.target.value)}
                    placeholder="Minutes"
                    className="rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Log work session
                  </button>
                </div>
              )}
              {freelancerContracts.length > 0 && (
                <input
                  type="text"
                  value={timeNote}
                  onChange={(e) => setTimeNote(e.target.value)}
                  placeholder="Summary of deliverables completed during session..."
                  className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              )}
            </form>

            <div className="ns-studio-card rounded-3xl p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                Recorded Time Entries (
                {freelancerContracts.reduce((sum, c) => sum + (c.timeEntries?.length ?? 0), 0)})
              </h3>
              {freelancerContracts.flatMap((c) =>
                (c.timeEntries ?? []).map((entry) => ({ contractTitle: c.title, entry })),
              ).length === 0 ? (
                <p className="text-xs text-[#64748B] dark:text-slate-400">No billable sessions logged yet.</p>
              ) : (
                freelancerContracts.flatMap((c) =>
                  (c.timeEntries ?? []).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#0F1D2E] dark:text-white">
                          {entry.note || 'Work session'} · {c.title}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                          {new Date(entry.startedAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#0F9D68]">
                        {entry.durationMinutes} min {entry.isBillable ? '· Billable' : ''}
                      </span>
                    </div>
                  )),
                )
              )}
            </div>

            <PortfolioGrowthPanel
              mode="tracker"
              currentUserId={user?.id || ''}
              currency="INR"
              contracts={freelancerContracts}
            />
          </div>
        )}

        {section === 'earnings' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                  Earnings &amp; 90/10 Commission Summary
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Real-time ledger breakdown of gross settled contracts, 10% platform commission, and your 90% net balance.
                </p>
              </div>
              <Link
                href="/workspace/transactions"
                className="text-xs font-semibold text-[#0F9D68] hover:underline"
              >
                View GST Invoices &amp; Ledger →
              </Link>
            </div>
            <BillingAndInvoicesPanel
              finance={finance}
              mode="FREELANCER"
              currentUserId={user?.id}
              view="earnings"
              error={financeError}
              onRefresh={() => loadWorkspace(true)}
            />
          </div>
        )}

        {section === 'transactions' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                  Transactions &amp; GST Tax Invoices
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Immutable double-entry escrow payment orders and downloadable GST tax receipts.
                </p>
              </div>
              <Link
                href="/workspace/withdrawals"
                className="text-xs font-semibold text-[#0F9D68] hover:underline"
              >
                Manage Bank / UPI Withdrawals →
              </Link>
            </div>
            <BillingAndInvoicesPanel
              finance={finance}
              mode="FREELANCER"
              currentUserId={user?.id}
              view="transactions"
              error={financeError}
              onRefresh={() => loadWorkspace(true)}
            />
          </div>
        )}

        {section === 'withdrawals' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                Payout Accounts &amp; Bank / UPI Withdrawals
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Link a beneficiary bank or UPI split account and withdraw your available ledger balance.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <form
                onSubmit={handleRegisterPayoutAccount}
                className="ns-studio-card rounded-3xl p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                  Beneficiary payout account ({finance?.providerAccounts.length ?? 0} linked)
                </h3>
                <select
                  value={payoutProvider}
                  onChange={(e) => setPayoutProvider(e.target.value as PaymentProviderType)}
                  aria-label="Payout provider"
                  className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="RAZORPAY_ROUTE">Razorpay Route</option>
                  <option value="CASHFREE_EASY_SPLIT">Cashfree Easy Split</option>
                </select>
                <input
                  type="text"
                  value={bankExternalId}
                  onChange={(e) => setBankExternalId(e.target.value)}
                  placeholder="Linked account reference ID"
                  className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={bankLast4}
                  onChange={(e) => setBankLast4(e.target.value)}
                  placeholder="Account last 4 digits"
                  className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Link beneficiary account
                </button>
              </form>

              <form
                onSubmit={handleWithdraw}
                className="ns-studio-card rounded-3xl p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                  Request withdrawal (INR)
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Available in ledger: {formatMinorCurrency(availableMinor)}
                </p>
                {(finance?.providerAccounts.length ?? 0) > 0 && (
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    aria-label="Beneficiary payout account"
                    className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {finance?.providerAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.provider} (*{acc.maskedBankLast4 || '0000'}) · {acc.kycStatus}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="number"
                  min={1}
                  value={withdrawRupees}
                  onChange={(e) => setWithdrawRupees(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-gradient-to-r from-[#0F9D68] to-[#0D9488] hover:opacity-95 px-5 py-2 text-xs font-semibold text-white cursor-pointer shadow-xs"
                >
                  Withdraw funds
                </button>
              </form>
            </div>

            <BillingAndInvoicesPanel
              finance={finance}
              mode="FREELANCER"
              currentUserId={user?.id}
              view="payouts"
              error={financeError}
              onRefresh={() => loadWorkspace(true)}
            />
          </div>
        )}

        {section === 'analytics' && (
          <RoleAnalyticsPanel analytics={analytics} mode="FREELANCER" isLoading={isLoading} />
        )}

        {section === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="ns-studio-card rounded-3xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Public Specialist Profile &amp; Availability
                </h2>
                <p className="text-xs text-slate-500">
                  Manage your headline, hourly rate, skills, languages, and bio shown in Find Talent.
                </p>
              </div>
              <Link
                href="/workspace/portfolio"
                className="text-xs font-semibold text-[#0F9D68] hover:underline"
              >
                Manage Portfolio Case Studies ({portfolioItems.length}) →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium">
                <span>Professional headline</span>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Full-Stack NestJS & Flutter Engineer"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>Hourly rate (INR)</span>
                <input
                  type="number"
                  value={hourlyRateRupees}
                  onChange={(e) => setHourlyRateRupees(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1 text-xs font-medium">
                <span>Experience level</span>
                <select
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(e.target.value as 'ENTRY' | 'INTERMEDIATE' | 'EXPERT')
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="ENTRY">Entry</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="EXPERT">Expert</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>Availability</span>
                <select
                  value={availability}
                  onChange={(e) =>
                    setAvailability(
                      e.target.value as 'AVAILABLE' | 'FULL_TIME' | 'PART_TIME' | 'UNAVAILABLE',
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="AVAILABLE">Available now</option>
                  <option value="FULL_TIME">Full-time (40h/wk)</option>
                  <option value="PART_TIME">Part-time (20h/wk)</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>Languages (comma-separated)</span>
                <input
                  type="text"
                  value={languagesText}
                  onChange={(e) => setLanguagesText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium">
              <span>Core skills (comma-separated)</span>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="e.g., Video Editing, UI Design, Accounting, React, Tutoring"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>Bio & work summary</span>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
              />
            </label>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-slate-900/40">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                Portfolio Case Studies ({portfolioItems.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newPortfolioTitle}
                  onChange={(e) => setNewPortfolioTitle(e.target.value)}
                  placeholder="Case study title"
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
                <input
                  type="url"
                  value={newPortfolioUrl}
                  onChange={(e) => setNewPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newPortfolioTitle.trim().length < 2) {
                      toast.error('Enter a portfolio title first.');
                      return;
                    }
                    setPortfolioItems((prev) => [
                      ...prev,
                      {
                        title: newPortfolioTitle.trim(),
                        url: newPortfolioUrl.trim() || undefined,
                        summary: newPortfolioSummary.trim() || undefined,
                      },
                    ]);
                    setNewPortfolioTitle('');
                    setNewPortfolioUrl('');
                    setNewPortfolioSummary('');
                  }}
                  className="rounded-full border border-[#0F9D68] px-3.5 py-1.5 text-xs font-semibold text-[#0F6E4A] hover:bg-[#DCFCEB] cursor-pointer"
                >
                  + Add case study
                </button>
              </div>
              <input
                type="text"
                value={newPortfolioSummary}
                onChange={(e) => setNewPortfolioSummary(e.target.value)}
                placeholder="One-line outcome or measurable impact..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              />
              {portfolioItems.length > 0 && (
                <div className="space-y-2">
                  {portfolioItems.map((item, idx) => (
                    <div
                      key={`${item.title}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{item.title}</p>
                        {item.summary && <p className="text-slate-500 truncate">{item.summary}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPortfolioItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-600 text-[11px] font-medium cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-5 py-2 text-xs font-semibold text-white cursor-pointer shadow-xs"
            >
              Save freelancer profile
            </button>
          </form>
        )}

        {section === 'portfolio' && (
          <form
            onSubmit={handleSaveProfile}
            className="ns-studio-card rounded-3xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                  Portfolio Case Studies Showcase ({portfolioItems.length})
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Add live work links, reels, designs, or GitHub repos displayed on your public talent card.
                </p>
              </div>
              <Link
                href="/workspace/profile"
                className="text-xs font-semibold text-[#0F9D68] hover:underline"
              >
                Edit Headline &amp; Rate →
              </Link>
            </div>

            <div className="ns-studio-well rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newPortfolioTitle}
                  onChange={(e) => setNewPortfolioTitle(e.target.value)}
                  placeholder="Case study title"
                  className="rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
                <input
                  type="url"
                  value={newPortfolioUrl}
                  onChange={(e) => setNewPortfolioUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or https://github.com/..."
                  className="rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newPortfolioTitle.trim().length < 2) {
                      toast.error('Enter a portfolio title first.');
                      return;
                    }
                    setPortfolioItems((prev) => [
                      ...prev,
                      {
                        title: newPortfolioTitle.trim(),
                        url: newPortfolioUrl.trim() || undefined,
                        summary: newPortfolioSummary.trim() || undefined,
                      },
                    ]);
                    setNewPortfolioTitle('');
                    setNewPortfolioUrl('');
                    setNewPortfolioSummary('');
                  }}
                  className="rounded-full border border-[#0F9D68] px-3.5 py-1.5 text-xs font-semibold text-[#0F6E4A] dark:text-emerald-300 hover:bg-[#DCFCEB]/50 cursor-pointer"
                >
                  + Add case study
                </button>
              </div>
              <input
                type="text"
                value={newPortfolioSummary}
                onChange={(e) => setNewPortfolioSummary(e.target.value)}
                placeholder="One-line outcome or measurable impact..."
                className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              />
            </div>

            {portfolioItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-slate-700 p-8 text-center text-xs text-[#64748B] dark:text-slate-400">
                No portfolio case studies yet. Add your best projects above and click Save portfolio.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {portfolioItems.map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#DDE5F0] dark:border-slate-700 bg-white/90 dark:bg-slate-950 p-3.5 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold text-[#0F1D2E] dark:text-white truncate">{item.title}</p>
                      {item.summary && <p className="text-[#64748B] dark:text-slate-400">{item.summary}</p>}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0F9D68] hover:underline truncate block"
                        >
                          {item.url}
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPortfolioItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-600 text-[11px] font-medium cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="submit"
              className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-5 py-2 text-xs font-semibold text-white cursor-pointer shadow-xs"
            >
              Save portfolio showcase
            </button>
          </form>
        )}

        {(section === 'my-services' || section === 'service-orders' || section === 'custom-offers') && (
          <ServicesMarketplacePanel
            mode={
              section === 'my-services'
                ? 'my-services'
                : section === 'service-orders'
                  ? 'orders'
                  : 'offers'
            }
            currentUserId={user?.id || ''}
            currency="INR"
            scope="GLOBAL"
            universityId={user?.universityId}
            onRefreshCounts={() => loadWorkspace(true)}
            onOpenContracts={() => router.push('/workspace/contracts')}
          />
        )}

        {(section === 'notifications' ||
          section === 'consultations' ||
          section === 'reputation' ||
          section === 'ai') && (
          <PortfolioGrowthPanel
            mode={section}
            currentUserId={user?.id || ''}
            currency="INR"
            contracts={freelancerContracts}
          />
        )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
