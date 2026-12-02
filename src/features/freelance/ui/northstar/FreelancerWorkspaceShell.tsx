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
} from '../../types/northstar.types';
import { WorkspaceModeSwitcher } from './WorkspaceModeSwitcher';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ContractRoomPanel } from './ContractRoomPanel';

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
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [hourlyRateRupees, setHourlyRateRupees] = useState('1200');
  const [skillsText, setSkillsText] = useState('TypeScript, Next.js, NestJS');
  const [payoutProvider, setPayoutProvider] = useState<PaymentProviderType>('RAZORPAY_ROUTE');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [bankExternalId, setBankExternalId] = useState('acc_sandbox_bank_01');
  const [bankLast4, setBankLast4] = useState('4242');
  const [withdrawRupees, setWithdrawRupees] = useState('500');
  const [isLoading, setIsLoading] = useState(true);

  const loadWorkspace = useCallback(async () => {
    try {
      const [ctrs, props, saved, fin, prof] = await Promise.all([
        northstarService.listContracts().catch(() => []),
        northstarService.listMyProposals().catch(() => []),
        northstarService.listSavedJobs().catch(() => []),
        northstarService.getFinancialOverview().catch(() => null),
        northstarService.getMyProfiles().catch(() => null),
      ]);
      setContracts(ctrs);
      setProposals(props);
      setSavedJobs(saved);
      setFinance(fin);
      if (fin?.providerAccounts?.length) {
        setSelectedAccountId((prev) => prev || fin.providerAccounts[0].id);
      }
      const fp = prof?.freelancerProfile as Record<string, unknown> | null | undefined;
      if (fp) {
        setHeadline(String(fp.headline || ''));
        setBio(String(fp.bio || ''));
        if (fp.hourlyRateMinor) {
          setHourlyRateRupees(String(Math.round(Number(fp.hourlyRateMinor) / 100)));
        }
        if (Array.isArray(fp.skills) && fp.skills.length > 0) {
          setSkillsText(fp.skills.join(', '));
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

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
    try {
      await switchWorkspaceMode(mode);
      if (mode === 'CLIENT') router.push('/client/dashboard');
      else if (mode === 'AGENCY') router.push('/agency');
      else if (mode === 'ADMIN') router.push('/admin');
      else router.push('/workspace');
    } catch {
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
        headline: headline.trim() || 'Fullstack Product Engineer',
        bio: bio.trim() || undefined,
        hourlyRateMinor: Math.max(0, Math.round(Number(hourlyRateRupees || 0) * 100)),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Freelancer profile saved cleanly.');
      await loadWorkspace();
    } catch {
      toast.error('Failed to save profile.');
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
      await loadWorkspace();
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
      await loadWorkspace();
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
      {/* Navigation Sidebar */}
      <aside className="lg:w-60 shrink-0 space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-3 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2">
            Active mode
          </p>
          <WorkspaceModeSwitcher
            activeMode={
              (user?.activeWorkspaceMode as 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN') ||
              'FREELANCER'
            }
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
                className={`inline-flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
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

        {(section === 'overview' ||
          section === 'contracts' ||
          section === 'milestones' ||
          section === 'time-tracker' ||
          section === 'messages' ||
          section === 'reviews') && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Active contracts & execution rooms ({contracts.length})
              </h2>
              <Link
                href="/workspace/find-work"
                className="text-xs font-medium text-blue-600 hover:underline"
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

        {(section === 'earnings' ||
          section === 'transactions' ||
          section === 'withdrawals' ||
          section === 'analytics') && (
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
                  className="rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2 text-xs font-medium text-white cursor-pointer"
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

        {(section === 'profile' || section === 'portfolio') && (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Specialist profile & rate settings
            </h2>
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
            <label className="block space-y-1 text-xs font-medium">
              <span>Core skills (comma-separated)</span>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>Bio & case studies summary</span>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              Save freelancer profile
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
