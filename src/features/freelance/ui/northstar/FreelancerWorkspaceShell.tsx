'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  FileText,
  FolderKanban,
  Layers,
  Mail,
  MessageSquare,
  Search,
  Star,
  User,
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
import { WorkspaceModeSwitcher } from './WorkspaceModeSwitcher';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ContractRoomPanel } from './ContractRoomPanel';
import {
  ContractMessagesHub,
  ReviewsLedgerPanel,
  RoleAnalyticsPanel,
} from './RoleInsightsPanels';

export type FreelancerSection =
  | 'overview'
  | 'find-work'
  | 'search'
  | 'saved-jobs'
  | 'proposals'
  | 'invitations'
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
  | 'reviews';

const NAV_ITEMS: Array<{
  section: FreelancerSection;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { section: 'overview', href: '/workspace', label: 'Overview', icon: Layers },
  { section: 'find-work', href: '/workspace/find-work', label: 'Find work', icon: Compass },
  { section: 'search', href: '/workspace/search', label: 'Advanced search', icon: Search },
  { section: 'saved-jobs', href: '/workspace/saved-jobs', label: 'Saved jobs', icon: Bookmark },
  { section: 'proposals', href: '/workspace/proposals', label: 'Proposals', icon: FileText },
  { section: 'invitations', href: '/workspace/invitations', label: 'Invitations', icon: Mail },
  { section: 'contracts', href: '/workspace/contracts', label: 'Contracts', icon: Briefcase },
  { section: 'milestones', href: '/workspace/milestones', label: 'Milestones', icon: CheckCircle2 },
  { section: 'time-tracker', href: '/workspace/time-tracker', label: 'Time tracker', icon: Clock },
  { section: 'messages', href: '/workspace/messages', label: 'Messages', icon: MessageSquare },
  { section: 'earnings', href: '/workspace/earnings', label: 'Earnings', icon: DollarSign },
  { section: 'transactions', href: '/workspace/transactions', label: 'Transactions', icon: Wallet },
  { section: 'withdrawals', href: '/workspace/withdrawals', label: 'Withdrawals', icon: Wallet },
  { section: 'analytics', href: '/workspace/analytics', label: 'Analytics', icon: BarChart3 },
  { section: 'portfolio', href: '/workspace/portfolio', label: 'Portfolio', icon: FolderKanban },
  { section: 'profile', href: '/workspace/profile', label: 'Public profile', icon: User },
  { section: 'reviews', href: '/workspace/reviews', label: 'Reviews', icon: Star },
];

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
      const [ctrs, props, saved, fin, prof, analyticsRes, reviewsRes] = await Promise.all([
        northstarService.listContracts().catch(() => []),
        northstarService.listMyProposals().catch(() => []),
        northstarService.listSavedJobs().catch(() => []),
        northstarService.getFinancialOverview().catch(() => null),
        northstarService.getMyProfiles().catch(() => null),
        northstarService.getMyAnalytics().catch(() => null),
        northstarService.getMyReviews().catch(() => null),
      ]);
      const fp = (prof?.freelancerProfile as Record<string, unknown> | null | undefined) ?? null;
      workspaceShellCache.set(cacheKey, {
        ts: Date.now(),
        contracts: ctrs,
        proposals: props,
        savedJobs: saved,
        finance: fin,
        analytics: analyticsRes,
        reviews: reviewsRes,
        freelancerProfile: fp,
      });
      setContracts(ctrs);
      setProposals(props);
      setSavedJobs(saved);
      setFinance(fin);
      setAnalytics(analyticsRes);
      setReviews(reviewsRes);
      if (ctrs.length > 0) {
        setTimeContractId((prev) => prev || ctrs[0].id);
      }
      if (fin?.providerAccounts?.length) {
        setSelectedAccountId((prev) => prev || fin.providerAccounts[0].id);
      }
      applyFreelancerProfile(fp);
    } finally {
      setIsLoading(false);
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

  const handleModeSwitch = async (mode: 'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN') => {
    setPendingMode(mode);
    try {
      await switchWorkspaceMode(mode);
      if (mode === 'CLIENT') router.push('/client/dashboard');
      else if (mode === 'AGENCY') router.push('/agency');
      else if (mode === 'ADMIN') router.push('/admin');
      else router.push('/workspace');
    } catch {
      setPendingMode(null);
      toast.error(
        mode === 'AGENCY'
          ? 'Create or join an Agency first under the Agency workspace.'
          : 'Could not switch workspace mode.',
      );
      if (mode === 'AGENCY') router.push('/agency');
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
  const isAdminCapable = Boolean(
    user?.capabilities?.isAdminCapable ||
      ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR', 'SUPPORT_OPERATOR'].includes(user?.role || ''),
  );

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F7F8FA] text-zinc-900">
      <div className="border-b border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-zinc-900">
                Freelancer Proposals &amp; Ledger
              </h1>
              <span className="rounded-full bg-[#EDF8EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F6E00]">
                Payouts &amp; Portfolio
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Track submitted proposals, link beneficiary bank/UPI payout accounts, withdraw balance &amp; edit talent profile
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/freelance"
              className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-[#14A800] hover:text-[#0F6E00]"
            >
              ← Northstar Workflow (Jobs + Services)
            </Link>
            <Link
              href="/client"
              className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Client Console
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row items-start gap-6">
        {/* Navigation Sidebar */}
        <aside className="w-full lg:w-60 shrink-0 space-y-4 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:pr-1">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3 space-y-2">
            <p className="text-xs font-medium text-zinc-500 px-2">
              Active mode
            </p>
            <WorkspaceModeSwitcher
              layout="grid"
              activeMode={pendingMode ?? 'FREELANCER'}
              isAdminCapable={isAdminCapable}
              isAgencyCapable
              onSwitch={handleModeSwitch}
            />
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.section;
              return (
                <Link
                  key={item.section}
                  href={item.href}
                  className={`inline-flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#14A800] text-white font-semibold'
                      : 'text-zinc-700 hover:bg-white hover:text-zinc-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 space-y-6">
        {/* Live KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Available balance</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
              {formatMinorCurrency(availableMinor, finance?.balances?.currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Withdrawn total</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
              {formatMinorCurrency(withdrawnMinor, finance?.balances?.currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Active contracts</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
              {contracts.filter((c) => c.status === 'ACTIVE').length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Proposals sent</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
              {proposals.length}
            </p>
          </div>
        </div>

        {(section === 'find-work' || section === 'search') && (
          <PublicMarketplaceView initialTab="jobs" isAuthenticated onApplied={loadWorkspace} />
        )}

        {section === 'saved-jobs' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Saved opportunities ({savedJobs.length})
            </h2>
            {savedJobs.length === 0 ? (
              <p className="text-sm text-slate-500">Bookmark projects from Find work to review them later.</p>
            ) : (
              <div className="space-y-3">
                {savedJobs.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium text-sm text-slate-900 dark:text-white">
                        {item.job.title}
                      </p>
                      <p className="text-xs text-slate-500">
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
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(section === 'proposals' || section === 'invitations') && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {section === 'invitations' ? 'Client invitations & shortlisted pitches' : 'My proposals'}
            </h2>
            {proposals.length === 0 ? (
              <p className="text-sm text-slate-500">No proposals submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {proposals.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {p.job?.title || 'Project proposal'}
                      </p>
                      <p className="text-xs text-slate-500">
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
                              await loadWorkspace();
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

        {(section === 'overview' || section === 'contracts' || section === 'milestones') && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {section === 'milestones'
                  ? `Escrow milestones & deliverables (${contracts.length} contracts)`
                  : `Active contracts & execution rooms (${contracts.length})`}
              </h2>
              <Link
                href="/workspace/find-work"
                className="text-xs font-semibold text-[#14A800] hover:underline"
              >
                Browse open projects
              </Link>
            </div>
            {isLoading ? (
              <div className="h-40 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
            ) : contracts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                Accepted proposals create milestone-backed contracts and dedicated project chat rooms automatically.
              </div>
            ) : (
              contracts.map((ctr) => (
                <ContractRoomPanel
                  key={ctr.id}
                  contract={ctr}
                  viewerRole="FREELANCER"
                  payments={finance?.payments}
                  onRefresh={loadWorkspace}
                />
              ))
            )}
          </div>
        )}

        {section === 'messages' && (
          <ContractMessagesHub contracts={contracts} viewerRole="FREELANCER" />
        )}

        {section === 'reviews' && (
          <ReviewsLedgerPanel reviews={reviews} isLoading={isLoading} roleLabel="Specialist" />
        )}

        {section === 'time-tracker' && (
          <div className="space-y-4">
            <form
              onSubmit={handleQuickLogTime}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Billable Contract Time Tracker
              </h2>
              {contracts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Accept a contract offer first to record hourly or sprint delivery logs.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={timeContractId}
                    onChange={(e) => setTimeContractId(e.target.value)}
                    aria-label="Select contract for time log"
                    className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {contracts.map((c) => (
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
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#14A800] hover:bg-[#108A00] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Log work session
                  </button>
                </div>
              )}
              {contracts.length > 0 && (
                <input
                  type="text"
                  value={timeNote}
                  onChange={(e) => setTimeNote(e.target.value)}
                  placeholder="Summary of deliverables completed during session..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              )}
            </form>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recorded Time Entries (
                {contracts.reduce((sum, c) => sum + (c.timeEntries?.length ?? 0), 0)})
              </h3>
              {contracts.flatMap((c) =>
                (c.timeEntries ?? []).map((entry) => ({ contractTitle: c.title, entry })),
              ).length === 0 ? (
                <p className="text-xs text-slate-500">No billable sessions logged yet.</p>
              ) : (
                contracts.flatMap((c) =>
                  (c.timeEntries ?? []).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {entry.note || 'Work session'} · {c.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(entry.startedAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#0F6E00]">
                        {entry.durationMinutes} min {entry.isBillable ? '· Billable' : ''}
                      </span>
                    </div>
                  )),
                )
              )}
            </div>
          </div>
        )}

        {(section === 'earnings' || section === 'transactions' || section === 'withdrawals') && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <form
                onSubmit={handleRegisterPayoutAccount}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Beneficiary payout account ({finance?.providerAccounts.length ?? 0} linked)
                </h3>
                <select
                  value={payoutProvider}
                  onChange={(e) => setPayoutProvider(e.target.value as PaymentProviderType)}
                  aria-label="Payout provider"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="RAZORPAY_ROUTE">Razorpay Route</option>
                  <option value="CASHFREE_EASY_SPLIT">Cashfree Easy Split</option>
                </select>
                <input
                  type="text"
                  value={bankExternalId}
                  onChange={(e) => setBankExternalId(e.target.value)}
                  placeholder="Linked account reference ID"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={bankLast4}
                  onChange={(e) => setBankLast4(e.target.value)}
                  placeholder="Account last 4 digits"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#14A800] hover:bg-[#108A00] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Link beneficiary account
                </button>
              </form>

              <form
                onSubmit={handleWithdraw}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Request withdrawal (INR)
                </h3>
                <p className="text-xs text-slate-500">
                  Available in ledger: {formatMinorCurrency(availableMinor)}
                </p>
                {(finance?.providerAccounts.length ?? 0) > 0 && (
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    aria-label="Beneficiary payout account"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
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
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  Withdraw funds
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Payouts & Invoices
              </h3>
              {(finance?.payouts.length ?? 0) === 0 && (finance?.invoices.length ?? 0) === 0 ? (
                <p className="text-xs text-slate-500">No settled payouts or invoices yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {finance?.payouts.map((po) => (
                    <div
                      key={po.id}
                      className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2"
                    >
                      <span>Payout {po.providerPayoutId || po.id.slice(0, 8)}</span>
                      <span className="font-medium tabular-nums">
                        {formatMinorCurrency(po.amountMinor, po.currency)} · {po.status}
                      </span>
                    </div>
                  ))}
                  {finance?.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2"
                    >
                      <span>Invoice {inv.invoiceNumber}</span>
                      <span className="font-medium tabular-nums">
                        {formatMinorCurrency(inv.totalMinor, inv.currency)} (Fee:{' '}
                        {formatMinorCurrency(inv.platformFeeMinor, inv.currency)})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'analytics' && (
          <RoleAnalyticsPanel analytics={analytics} mode="FREELANCER" isLoading={isLoading} />
        )}

        {(section === 'profile' || section === 'portfolio') && (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Specialist profile, availability & portfolio showcase
            </h2>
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
                  className="rounded-full border border-[#14A800] px-3.5 py-1.5 text-xs font-semibold text-[#0F6E00] hover:bg-[#EDF8EB] cursor-pointer"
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
              className="rounded-full bg-[#14A800] hover:bg-[#108A00] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Save freelancer profile
            </button>
          </form>
        )}
      </div>
    </div>
    </div>
  );
}
