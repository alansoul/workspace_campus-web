'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  CreditCard,
  FileText,
  FolderKanban,
  Layers,
  MessageSquare,
  PlusCircle,
  Search,
  Star,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { workflowV2Service } from '../../services/workflowV2.service';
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
  ReviewLedgerResponse,
  RoleAnalyticsResponse,
  SavedTalentEntry,
} from '../../types/northstar.types';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ContractRoomPanel } from './ContractRoomPanel';
import {
  ContractMessagesHub,
  ReviewsLedgerPanel,
  RoleAnalyticsPanel,
} from './RoleInsightsPanels';
import { BillingAndInvoicesPanel } from './BillingAndInvoicesPanel';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { CLIENT_INDUSTRIES, UNIVERSAL_WORK_CATEGORIES } from '../../constants/workCategories';
import {
  Briefcase as RailBriefcase,
  Building2 as RailBuilding,
  Compass as RailCompass,
  Home as RailHome,
  Settings as RailSettings,
  Wallet as RailWallet,
} from 'lucide-react';
import { OrbitWorkspaceShell } from '../orbit/OrbitWorkspaceShell';
import { useSyncWorkspaceMode } from '../orbit/useSyncWorkspaceMode';
import { OrbitStatTile } from '../orbit/OrbitPrimitives';

const CLIENT_CACHE_TTL_MS = 30_000;
const clientShellCache = new Map<
  string,
  {
    ts: number;
    myJobs: MarketplaceJob[];
    contracts: MarketplaceContract[];
    finance: FinancialOverviewResponse | null;
    savedTalent: SavedTalentEntry[];
    analytics: RoleAnalyticsResponse | null;
    reviews: ReviewLedgerResponse | null;
    clientProfile?: Record<string, unknown> | null;
  }
>();

export type ClientSection =
  | 'dashboard'
  | 'post-job'
  | 'jobs'
  | 'proposals'
  | 'talent'
  | 'saved-talent'
  | 'contracts'
  | 'projects'
  | 'milestones'
  | 'messages'
  | 'billing'
  | 'reviews'
  | 'analytics';

const CLIENT_NAV: Array<{
  section: ClientSection;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { section: 'dashboard', href: '/client/dashboard', label: 'Hiring overview', icon: Layers },
  { section: 'post-job', href: '/client/post-job', label: 'Post a project', icon: PlusCircle },
  { section: 'jobs', href: '/client/jobs', label: 'My job posts', icon: Briefcase },
  { section: 'proposals', href: '/client/proposals', label: 'Applicants', icon: FileText },
  { section: 'talent', href: '/client/talent', label: 'Find talent', icon: Search },
  { section: 'saved-talent', href: '/client/saved-talent', label: 'Saved talent', icon: Users },
  { section: 'contracts', href: '/client/contracts', label: 'Contracts', icon: CheckCircle2 },
  { section: 'projects', href: '/client/projects', label: 'Projects', icon: FolderKanban },
  { section: 'milestones', href: '/client/milestones', label: 'Milestones & Escrow', icon: CreditCard },
  { section: 'messages', href: '/client/messages', label: 'Messages', icon: MessageSquare },
  { section: 'billing', href: '/client/billing', label: 'Billing & Invoices', icon: CreditCard },
  { section: 'reviews', href: '/client/reviews', label: 'Reviews', icon: Star },
  { section: 'analytics', href: '/client/analytics', label: 'Analytics', icon: BarChart3 },
];

export function ClientWorkspaceShell({ section = 'dashboard' }: { section?: ClientSection }) {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  useSyncWorkspaceMode({
    expectedMode: 'CLIENT',
    currentMode: user?.activeWorkspaceMode,
    isAuthenticated: Boolean(user?.id),
    switchWorkspaceMode,
  });
  const [myJobs, setMyJobs] = useState<MarketplaceJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [jobProposals, setJobProposals] = useState<MarketplaceProposal[]>([]);
  const [contracts, setContracts] = useState<MarketplaceContract[]>([]);
  const [finance, setFinance] = useState<FinancialOverviewResponse | null>(null);
  const [financeError, setFinanceError] = useState<string | null>(null);
  const [savedTalent, setSavedTalent] = useState<SavedTalentEntry[]>([]);
  const [analytics, setAnalytics] = useState<RoleAnalyticsResponse | null>(null);
  const [reviews, setReviews] = useState<ReviewLedgerResponse | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyIndustry, setCompanyIndustry] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [wizardStep, setWizardStep] = useState(1);
  const loadSeqRef = useRef(0);

  const userId = user?.id;
  const clientContracts = useMemo(
    () =>
      userId
        ? contracts.filter(
            (c) =>
              c.client?.id === userId ||
              (Boolean(c.organization) && c.freelancer?.id !== userId),
          )
        : contracts,
    [contracts, userId],
  );

  // 10-step Post a Job form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(UNIVERSAL_WORK_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [skillsCsv, setSkillsCsv] = useState('');
  const [visibilityScope, setVisibilityScope] = useState<'GLOBAL' | 'CAMPUS'>('GLOBAL');
  const [contractType, setContractType] = useState<'MILESTONE' | 'FIXED' | 'HOURLY'>('MILESTONE');
  const [experienceLevel, setExperienceLevel] = useState<'ENTRY' | 'INTERMEDIATE' | 'EXPERT'>('INTERMEDIATE');
  const [budgetMinRupees, setBudgetMinRupees] = useState('5000');
  const [budgetMaxRupees, setBudgetMaxRupees] = useState('15000');
  const [estimatedDuration, setEstimatedDuration] = useState('2-4 weeks');
  const [location, setLocation] = useState('Remote');
  const [screeningQuestion, setScreeningQuestion] = useState('Share 1 relevant sample or project you completed.');
  const [milestoneOneTitle, setMilestoneOneTitle] = useState('Phase 1 Deliverable');
  const [milestoneOneRupees, setMilestoneOneRupees] = useState('5000');
  const [isPublishing, setIsPublishing] = useState(false);

  const applyClientProfile = useCallback((cp?: Record<string, unknown> | null) => {
    if (!cp) return;
    if (cp.companyName) setCompanyName(String(cp.companyName));
    if (cp.website) setCompanyWebsite(String(cp.website));
    if (cp.industry) setCompanyIndustry(String(cp.industry));
    if (cp.companyDescription) setCompanyDescription(String(cp.companyDescription));
  }, []);

  const loadClientData = useCallback(async (forceRefresh = false) => {
    const reqId = ++loadSeqRef.current;
    const cacheKey = user?.id || 'anon';
    const cached = !forceRefresh ? clientShellCache.get(cacheKey) : undefined;
    if (cached) {
      setMyJobs(cached.myJobs);
      setContracts(cached.contracts);
      setFinance(cached.finance);
      setSavedTalent(cached.savedTalent);
      setAnalytics(cached.analytics);
      setReviews(cached.reviews);
      applyClientProfile(cached.clientProfile);
      if (cached.myJobs.length > 0) {
        setSelectedJobId((prev) => prev || cached.myJobs[0].id);
      }
      setIsLoading(false);
      if (Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
        return;
      }
    }
    try {
      const [jobsRes, ctrs, finRes, savedRes, analyticsRes, reviewsRes, profilesRes] =
        await Promise.all([
          northstarService.listJobs({ mine: true, limit: 30 }).catch(() => null),
          northstarService.listContracts().catch(() => null),
          northstarService.getFinancialOverviewSafe(),
          northstarService.listSavedTalent().catch(() => null),
          northstarService.getMyAnalytics().catch(() => null),
          northstarService.getMyReviews().catch(() => null),
          northstarService.getMyProfiles().catch(() => null),
        ]);
      if (reqId !== loadSeqRef.current) return;
      const fin = finRes.data;
      setFinanceError(finRes.error);
      const prevCached = clientShellCache.get(cacheKey);
      const loadedJobs = jobsRes ? jobsRes.items ?? [] : (prevCached?.myJobs ?? []);
      const loadedContracts = ctrs ?? prevCached?.contracts ?? [];
      const loadedSaved = savedRes ?? prevCached?.savedTalent ?? [];
      const cp = (profilesRes?.clientProfile as Record<string, unknown> | null | undefined) ?? null;
      clientShellCache.set(cacheKey, {
        ts: Date.now(),
        myJobs: loadedJobs,
        contracts: loadedContracts,
        finance: fin ?? prevCached?.finance ?? null,
        savedTalent: loadedSaved,
        analytics: analyticsRes ?? prevCached?.analytics ?? null,
        reviews: reviewsRes ?? prevCached?.reviews ?? null,
        clientProfile: cp ?? prevCached?.clientProfile ?? null,
      });
      if (jobsRes) setMyJobs(loadedJobs);
      if (ctrs) setContracts(loadedContracts);
      if (fin) setFinance(fin);
      if (savedRes) setSavedTalent(loadedSaved);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (reviewsRes) setReviews(reviewsRes);
      applyClientProfile(cp);
      if (loadedJobs.length > 0) {
        setSelectedJobId((prev) => prev || loadedJobs[0].id);
      }
    } finally {
      if (reqId === loadSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [applyClientProfile, user?.id]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadClientData();
    })();
    return () => {
      mounted = false;
    };
  }, [loadClientData]);

  useAutoRefresh(() => loadClientData(true), {
    enabled: Boolean(user?.id),
    intervalMs: 12_000,
  });

  useEffect(() => {
    let mounted = true;
    if (!selectedJobId) return;
    (async () => {
      try {
        const list = await northstarService.listJobProposals(selectedJobId);
        if (mounted) setJobProposals(list);
      } catch {
        if (mounted) setJobProposals([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [selectedJobId]);

  const [pendingMode, setPendingMode] = useState<'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN' | null>(null);

  const handleModeSwitch = async (mode: 'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN') => {
    setPendingMode(mode);
    try {
      await switchWorkspaceMode(mode);
      if (mode === 'FREELANCER') router.push('/workspace');
      else if (mode === 'AGENCY') router.push('/agency');
      else if (mode === 'ADMIN') router.push('/admin');
      else router.push('/client/dashboard');
    } catch {
      setPendingMode(null);
      toast.error(mode === 'AGENCY' ? 'Create an Agency workspace first.' : 'Could not switch mode.');
      if (mode === 'AGENCY') router.push('/agency');
    }
  };

  const handlePublishJob = async (targetStatus: 'OPEN' | 'DRAFT' = 'OPEN') => {
    if (title.trim().length < 5 || description.trim().length < 20) {
      toast.error('Provide a title (5+ chars) and project brief (20+ chars).');
      return;
    }
    const resolvedCategory =
      category === 'CUSTOM'
        ? customCategory.trim() || 'Events, Campus Logistics & General Work'
        : category;
    setIsPublishing(true);
    try {
      await northstarService.createJob({
        title: title.trim(),
        category: resolvedCategory,
        description: description.trim(),
        requiredSkills: skillsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        visibilityScope,
        contractType,
        experienceLevel,
        budgetMinMinor: Math.max(100, Math.round(Number(budgetMinRupees || 0) * 100)),
        budgetMaxMinor: Math.max(100, Math.round(Number(budgetMaxRupees || 0) * 100)),
        estimatedDuration,
        location,
        status: targetStatus,
        screeningQuestions: screeningQuestion.trim() ? [{ question: screeningQuestion.trim() }] : undefined,
        milestoneTemplates: [
          {
            title: milestoneOneTitle.trim() || 'Milestone 1',
            amountMinor: Math.max(100, Math.round(Number(milestoneOneRupees || 5000) * 100)),
          },
        ],
      });
      toast.success(targetStatus === 'DRAFT' ? 'Project saved to drafts.' : 'Project published live.');
      setTitle('');
      setDescription('');
      setCustomCategory('');
      setWizardStep(1);
      await loadClientData(true);
      router.push('/client/jobs');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not publish project.'));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSaveClientProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (companyName.trim().length < 2) {
      toast.error('Provide a company or studio name.');
      return;
    }
    setIsSavingProfile(true);
    try {
      await northstarService.upsertClientProfile({
        companyName: companyName.trim(),
        website: companyWebsite.trim() || undefined,
        industry: companyIndustry.trim() || undefined,
        companyDescription: companyDescription.trim() || undefined,
      });
      toast.success('Client company profile updated.');
      await loadClientData(true);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not update client profile.'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUpdateJobStatus = async (
    jobId: string,
    status: 'DRAFT' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
  ) => {
    try {
      await northstarService.updateJob(jobId, { status });
      toast.success(`Project moved to ${status}.`);
      await loadClientData(true);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not update project status.'));
    }
  };

  const handleHireProposal = async (proposalId: string) => {
    try {
      await northstarService.acceptProposalToContract(proposalId, {});
      toast.success('Proposal accepted. Contract, milestones, and private chat room created.');
      await loadClientData(true);
      router.push('/client/contracts');
    } catch {
      toast.error('Could not hire proposal.');
    }
  };

  const isAdminCapable = Boolean(
    user?.capabilities?.isAdminCapable ||
      ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR', 'SUPPORT_OPERATOR'].includes(
        user?.role || '',
      ),
  );

  return (
    <OrbitWorkspaceShell
      title="Client Hiring Console"
      subtitle="Briefs & Escrow"
      userRole={user?.role || 'STUDENT'}
      activeMode={pendingMode ?? 'CLIENT'}
      isAdminCapable={isAdminCapable}
      isAgencyCapable
      onSwitchMode={(mode) => void handleModeSwitch(mode)}
      primaryRail={[
        {
          id: 'home',
          label: 'Overview',
          icon: RailHome,
          active: section === 'dashboard' || section === 'analytics',
          onSelect: () => router.push('/client/dashboard'),
        },
        {
          id: 'hire',
          label: 'Briefs',
          icon: RailCompass,
          active:
            section === 'post-job' ||
            section === 'jobs' ||
            section === 'proposals' ||
            section === 'talent' ||
            section === 'saved-talent',
          onSelect: () => router.push('/client/jobs'),
        },
        {
          id: 'contracts',
          label: 'Contracts',
          icon: RailBriefcase,
          active:
            section === 'contracts' ||
            section === 'projects' ||
            section === 'milestones' ||
            section === 'reviews',
          badgeCount: clientContracts.filter((c) => c.status === 'ACTIVE').length,
          onSelect: () => router.push('/client/contracts'),
        },
        {
          id: 'messages',
          label: 'Messages',
          icon: MessageSquare,
          active: section === 'messages',
          onSelect: () => router.push('/client/messages'),
        },
        {
          id: 'teams',
          label: 'Agency',
          icon: RailBuilding,
          active: false,
          onSelect: () => router.push('/agency'),
        },
        {
          id: 'finance',
          label: 'Billing',
          icon: RailWallet,
          active: section === 'billing',
          onSelect: () => router.push('/client/billing'),
        },
        {
          id: 'hub',
          label: 'Hub',
          icon: Layers,
          active: false,
          onSelect: () => router.push('/freelance'),
        },
        {
          id: 'settings',
          label: 'Security',
          icon: RailSettings,
          active: false,
          onSelect: () => router.push('/settings/security'),
        },
      ]}
      secondaryGroups={[
        {
          label: 'Hiring Console',
          items: CLIENT_NAV.map((item) => ({
            id: item.section,
            label: item.label,
            href: item.href,
            icon: item.icon,
            active: section === item.section,
          })),
        },
        {
          label: 'Connected Views',
          items: [
            {
              id: 'to-hub',
              label: 'Unified Workflow Hub',
              href: '/freelance',
              icon: Layers,
              active: false,
            },
            {
              id: 'to-freelancer',
              label: 'Freelancer Ledger',
              href: '/workspace',
              icon: RailBriefcase,
              active: false,
            },
          ],
        },
      ]}
      mobileDock={[
        {
          id: 'cd-home',
          label: 'Overview',
          icon: RailHome,
          active: section === 'dashboard',
          onSelect: () => router.push('/client/dashboard'),
        },
        {
          id: 'cd-post',
          label: 'Post Brief',
          icon: PlusCircle,
          active: section === 'post-job',
          onSelect: () => router.push('/client/post-job'),
        },
        {
          id: 'cd-jobs',
          label: 'Briefs',
          icon: Briefcase,
          active: section === 'jobs' || section === 'proposals',
          onSelect: () => router.push('/client/jobs'),
        },
        {
          id: 'cd-contracts',
          label: 'Contracts',
          icon: CheckCircle2,
          active: section === 'contracts' || section === 'milestones',
          onSelect: () => router.push('/client/contracts'),
        },
        {
          id: 'cd-billing',
          label: 'Billing',
          icon: CreditCard,
          active: section === 'billing',
          onSelect: () => router.push('/client/billing'),
        },
      ]}
      commandItems={CLIENT_NAV.map((item) => ({
        id: `cmd-client-${item.section}`,
        group: 'Navigate',
        label: item.label,
        description: `Client route ${item.href}`,
        icon: item.icon,
        onSelect: () => router.push(item.href),
      }))}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <OrbitStatTile
            label="Published Briefs"
            value={String(myJobs.length)}
            icon={Briefcase}
            tone="indigo"
            onClick={() => router.push('/client/jobs')}
          />
          <OrbitStatTile
            label="Active Contracts"
            value={String(
              clientContracts.filter((c) => c.status === 'ACTIVE').length,
            )}
            hint={
              clientContracts.length > 0
                ? `${clientContracts.filter((c) => c.status === 'COMPLETED').length} settled · ${clientContracts.length} total`
                : 'Ready to hire'
            }
            icon={CheckCircle2}
            tone="success"
            onClick={() => router.push('/client/contracts')}
          />
          <OrbitStatTile
            label="Applicants Loaded"
            value={String(jobProposals.length)}
            icon={FileText}
            tone="blue"
            onClick={() => router.push('/client/proposals')}
          />
          <OrbitStatTile
            label="Orders / Invoices"
            value={`${finance?.payments.length ?? 0} / ${finance?.invoices.length ?? 0}`}
            icon={CreditCard}
            tone="warning"
            onClick={() => router.push('/client/billing')}
          />
        </div>

        {section === 'post-job' && (
          <div className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  4-Step Project Brief Wizard (Step {wizardStep} of 4)
                </h2>
                <p className="text-xs text-slate-500">
                  Configure scope, skills, milestone escrow schedule, and visibility.
                </p>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setWizardStep(step)}
                    className={`h-7 w-7 rounded-full text-xs font-medium cursor-pointer ${
                      wizardStep === step
                        ? 'bg-[var(--orbit-primary)] text-white'
                        : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {step}
                  </button>
                ))}
              </div>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-4">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Project title</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Build Double-Entry Billing Portal in Next.js + NestJS"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Category (any work type)</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {UNIVERSAL_WORK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="CUSTOM">Other — enter any custom work field</option>
                    </select>
                    {category === 'CUSTOM' && (
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="e.g., Architecture Drafting, Voiceover, GST & Bookkeeping"
                        className="mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    )}
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Visibility scope</span>
                    <select
                      value={visibilityScope}
                      onChange={(e) => setVisibilityScope(e.target.value as 'GLOBAL' | 'CAMPUS')}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="GLOBAL">Global marketplace</option>
                      <option value="CAMPUS">Campus verified students & alumni only</option>
                    </select>
                  </label>
                </div>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Scope description & deliverables</span>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe goals, expected deliverables, timeline, and quality criteria..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
                  />
                </label>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-4">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Required skills (comma-separated)</span>
                  <input
                    type="text"
                    value={skillsCsv}
                    onChange={(e) => setSkillsCsv(e.target.value)}
                    placeholder="e.g., Figma, Video Editing, Accounting, Python, Copywriting"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Contract structure</span>
                    <select
                      value={contractType}
                      onChange={(e) =>
                        setContractType(e.target.value as 'MILESTONE' | 'FIXED' | 'HOURLY')
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="MILESTONE">Milestone escrow</option>
                      <option value="FIXED">Fixed price</option>
                      <option value="HOURLY">Hourly timesheet</option>
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Experience level</span>
                    <select
                      value={experienceLevel}
                      onChange={(e) =>
                        setExperienceLevel(e.target.value as 'ENTRY' | 'INTERMEDIATE' | 'EXPERT')
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="ENTRY">Entry</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="EXPERT">Expert</option>
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Duration estimate</span>
                    <input
                      type="text"
                      value={estimatedDuration}
                      onChange={(e) => setEstimatedDuration(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Min budget (INR)</span>
                    <input
                      type="number"
                      value={budgetMinRupees}
                      onChange={(e) => setBudgetMinRupees(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Max budget (INR)</span>
                    <input
                      type="number"
                      value={budgetMaxRupees}
                      onChange={(e) => setBudgetMaxRupees(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Primary milestone template</span>
                    <input
                      type="text"
                      value={milestoneOneTitle}
                      onChange={(e) => setMilestoneOneTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Milestone amount (INR)</span>
                    <input
                      type="number"
                      value={milestoneOneRupees}
                      onChange={(e) => setMilestoneOneRupees(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Screening prompt</span>
                    <input
                      type="text"
                      value={screeningQuestion}
                      onChange={(e) => setScreeningQuestion(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Work location / timezone</span>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                </div>
              </div>
            )}

            {wizardStep === 4 && (
              <div className="rounded-xl border border-[var(--orbit-border)] bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2 text-sm">
                <p>
                  <strong>Title:</strong> {title || 'Untitled brief'}
                </p>
                <p>
                  <strong>Scope:</strong> {visibilityScope} · {contractType} · ₹{budgetMinRupees}–₹
                  {budgetMaxRupees}
                </p>
                <p>
                  <strong>Skills:</strong> {skillsCsv}
                </p>
                <p>
                  <strong>Location:</strong> {location}
                </p>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => Math.max(1, s - 1))}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Back
              </button>
              {wizardStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => Math.min(4, s + 1))}
                  className="rounded-full bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Continue
                </button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={() => handlePublishJob('DRAFT')}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={() => handlePublishJob('OPEN')}
                    className="rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-5 py-2 text-xs font-medium text-white cursor-pointer"
                  >
                    {isPublishing ? 'Publishing...' : 'Publish project'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'dashboard' && (
          <form
            onSubmit={handleSaveClientProfile}
            className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Client Brand & Organization Profile
                </h2>
                <p className="text-xs text-slate-500">
                  Specialists see your company details and industry when reviewing project briefs.
                </p>
              </div>
              <button
                type="submit"
                disabled={isSavingProfile}
                className="rounded-full bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {isSavingProfile ? 'Saving...' : 'Save profile'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Company or studio name"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
              <input
                type="text"
                list="client-industries-list"
                value={companyIndustry}
                onChange={(e) => setCompanyIndustry(e.target.value)}
                placeholder="Industry (e.g., Media & Creators, Education, Retail, Tech)"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
              <datalist id="client-industries-list">
                {CLIENT_INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind} />
                ))}
              </datalist>
              <input
                type="url"
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
                placeholder="https://company.example"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              value={companyDescription}
              onChange={(e) => setCompanyDescription(e.target.value)}
              placeholder="Short description of team and hiring focus..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </form>
        )}

        {(section === 'jobs' || section === 'proposals' || section === 'dashboard') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {section === 'jobs'
                    ? `My Job Posts (${myJobs.length})`
                    : section === 'proposals'
                      ? `Applicants & Proposal Review (${jobProposals.length})`
                      : `Hiring Pipeline Snapshot (${myJobs.length} briefs)`}
                </h2>
                <p className="text-xs text-slate-500">
                  {section === 'jobs'
                    ? 'Pause, reopen, complete, or close your published project briefs.'
                    : section === 'proposals'
                      ? 'Select a project below to shortlist, decline, or hire ranked specialists into an escrow contract.'
                      : 'Manage your active job posts and jump straight into applicants or contracts.'}
                </p>
              </div>
              <Link
                href="/client/post-job"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-4 py-2 text-xs font-semibold text-white"
              >
                <PlusCircle className="w-3.5 h-3.5" /> New project
              </Link>
            </div>

            {myJobs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myJobs.map((job) => (
                  <div
                    key={job.id}
                    className={`rounded-2xl border p-4 transition-colors space-y-2 ${
                      selectedJobId === job.id
                        ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)]'
                        : 'border-zinc-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedJobId(job.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {job.title}
                        </p>
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase shrink-0">
                          {job.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {job.visibilityScope} · {job.proposalCount} proposals ·{' '}
                        {formatMinorCurrency(job.budgetMinMinor, job.currency)}–
                        {formatMinorCurrency(job.budgetMaxMinor, job.currency)}
                      </p>
                    </button>
                    {section === 'jobs' && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                        {job.status === 'OPEN' ? (
                          <button
                            type="button"
                            onClick={() => handleUpdateJobStatus(job.id, 'DRAFT')}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                          >
                            Pause to Draft
                          </button>
                        ) : job.status !== 'COMPLETED' ? (
                          <button
                            type="button"
                            onClick={() => handleUpdateJobStatus(job.id, 'OPEN')}
                            className="rounded-lg border border-[var(--orbit-primary)]/30 bg-[var(--orbit-primary-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--orbit-primary)] cursor-pointer"
                          >
                            Reopen Hiring
                          </button>
                        ) : null}
                        {job.status !== 'COMPLETED' && job.status !== 'CANCELLED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateJobStatus(job.id, 'COMPLETED')}
                              className="rounded-lg border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 cursor-pointer"
                            >
                              Mark Completed
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateJobStatus(job.id, 'CANCELLED')}
                              className="rounded-lg border border-rose-200 dark:border-rose-800 px-2.5 py-1 text-[11px] font-medium text-rose-600 cursor-pointer"
                            >
                              Close Job
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {section !== 'jobs' && jobProposals.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Ranked applicants for selected job
                </h3>
                {jobProposals.map((prop) => {
                  const breakdownEntries = prop.match?.breakdown
                    ? Object.entries(prop.match.breakdown)
                    : [];
                  return (
                    <div
                      key={prop.id}
                      className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <CircleAvatar
                            src={prop.freelancer?.avatarUrl}
                            name={prop.freelancer?.fullName || 'Applicant'}
                            sizeClass="h-7 w-7 text-[10px]"
                          />
                          <span className="font-semibold text-sm">
                            {prop.freelancer?.fullName || 'Applicant'}
                          </span>
                          {prop.match && (
                            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                              {prop.match.score}% match
                            </span>
                          )}
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px]">
                            {prop.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {prop.coverLetter}
                        </p>
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                          Proposed: {formatMinorCurrency(prop.bidAmountMinor ?? prop.bidAmount * 100)} ·{' '}
                          {prop.deliveryDays} days
                        </p>
                        {breakdownEntries.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                            {breakdownEntries.map(([metricKey, val]) => (
                              <div key={metricKey} className="space-y-0.5">
                                <div className="flex justify-between text-[10px] text-slate-500 capitalize">
                                  <span>{metricKey.replace(/([A-Z])/g, ' $1')}</span>
                                  <span className="tabular-nums">{Math.round(Number(val))}%</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[var(--orbit-primary)]"
                                    style={{ width: `${Math.max(0, Math.min(100, Number(val)))}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        {prop.freelancer?.id && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await workflowV2Service.startPreHireChat(
                                  prop.freelancer!.id,
                                );
                                router.push(
                                  `/chat?channel=${encodeURIComponent(res.channelId)}`,
                                );
                              } catch (err) {
                                toast.error(
                                  getApiErrorMessage(err, 'Could not open pre-hire chat.'),
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Message
                          </button>
                        )}
                        {prop.status !== 'SHORTLISTED' && prop.status !== 'ACCEPTED' && prop.status !== 'DECLINED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await northstarService.updateProposalStatus(prop.id, 'SHORTLISTED');
                                const list = await northstarService.listJobProposals(selectedJobId);
                                setJobProposals(list);
                                toast.success('Applicant shortlisted.');
                              } catch (err: unknown) {
                                toast.error(getApiErrorMessage(err, 'Could not shortlist proposal.'));
                              }
                            }}
                            className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                          >
                            Shortlist
                          </button>
                        )}
                        {prop.status !== 'ACCEPTED' && prop.status !== 'DECLINED' && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await northstarService.updateProposalStatus(prop.id, 'DECLINED');
                                  const list = await northstarService.listJobProposals(selectedJobId);
                                  setJobProposals(list);
                                  toast.success('Applicant declined.');
                                } catch (err: unknown) {
                                  toast.error(getApiErrorMessage(err, 'Could not decline proposal.'));
                                }
                              }}
                              className="rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-1.5 text-xs font-medium text-rose-600 cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() => handleHireProposal(prop.id)}
                              className="rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                            >
                              Hire & open contract
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {section === 'talent' && (
          <PublicMarketplaceView
            initialTab="talent"
            isAuthenticated
            onSavedTalentChange={() => loadClientData(true)}
          />
        )}

        {section === 'saved-talent' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Saved Talent Shortlist ({savedTalent.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Verified specialists bookmarked across your active hiring pipelines.
                </p>
              </div>
              <Link
                href="/client/talent"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Search className="w-3.5 h-3.5" /> Discover specialists
              </Link>
            </div>

            {savedTalent.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                No specialists saved yet. Browse Find Talent and bookmark top candidates to shortlist them here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedTalent.map((person) => (
                  <div
                    key={person.savedId}
                    className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <CircleAvatar
                        src={person.user.avatarUrl}
                        name={person.user.fullName}
                        sizeClass="h-9 w-9 text-xs"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {person.user.fullName}
                        </h3>
                        <p className="text-xs text-slate-500 truncate">{person.headline}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {person.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                    {person.note && (
                      <p className="text-xs italic text-slate-600 dark:text-slate-400">
                        Note: {person.note}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <span className="font-semibold tabular-nums">
                        {formatMinorCurrency(person.hourlyRateMinor, person.currency)}/hr ·{' '}
                        {person.averageRating.toFixed(1)} ★
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await northstarService.unsaveTalent(person.userId);
                            toast.success('Removed from shortlist.');
                            await loadClientData(true);
                          } catch {
                            toast.error('Could not remove specialist.');
                          }
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-rose-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(section === 'contracts' || section === 'dashboard') && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Client contracts & escrow vaults ({clientContracts.length})
            </h2>
            {clientContracts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                Publish a project or hire a shortlisted applicant to manage milestones and escrow releases here.
              </div>
            ) : (
              clientContracts.map((ctr) => (
                <ContractRoomPanel
                  key={ctr.id}
                  contract={ctr}
                  viewerRole="CLIENT"
                  payments={finance?.payments}
                  onRefresh={() => loadClientData(true)}
                />
              ))
            )}
          </div>
        )}

        {section === 'projects' && (
          <div className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-5 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Deliverables & Task Execution Board
            </h2>
            {clientContracts.length === 0 ? (
              <p className="text-sm text-slate-500">No active contract execution boards yet.</p>
            ) : (
              <div className="space-y-3">
                {clientContracts.map((ctr) => (
                  <div
                    key={ctr.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{ctr.title}</span>
                      <span className="text-xs text-slate-500">
                        {(ctr.tasks ?? []).filter((t) => t.status === 'DONE').length} /{' '}
                        {(ctr.tasks ?? []).length} tasks done
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {(ctr.tasks ?? []).slice(0, 6).map((t) => (
                        <span
                          key={t.id}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1"
                        >
                          [{t.status}] {t.title}
                        </span>
                      ))}
                      {(ctr.tasks ?? []).length === 0 && (
                        <span className="text-slate-500">No sprint tasks logged yet.</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'milestones' && (
          <div className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-5 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              All Milestone Escrow Schedules
            </h2>
            {clientContracts.flatMap((c) => c.milestones.map((m) => ({ c, m }))).length === 0 ? (
              <p className="text-sm text-slate-500">No milestones scheduled yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {clientContracts.flatMap((c) =>
                  c.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{m.title}</p>
                        <p className="text-slate-500">{c.title}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-medium">
                          {m.status}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatMinorCurrency(m.amountMinor, m.currency)}
                        </span>
                      </div>
                    </div>
                  )),
                )}
              </div>
            )}
          </div>
        )}

        {section === 'messages' && <ContractMessagesHub contracts={clientContracts} viewerRole="CLIENT" />}

        {section === 'reviews' && (
          <ReviewsLedgerPanel reviews={reviews} isLoading={isLoading} roleLabel="Client" />
        )}

        {section === 'billing' && (
          <BillingAndInvoicesPanel
            finance={finance}
            mode="CLIENT"
            error={financeError}
            onRefresh={() => loadClientData(true)}
          />
        )}

        {section === 'analytics' && (
          <RoleAnalyticsPanel analytics={analytics} mode="CLIENT" isLoading={isLoading} />
        )}
      </div>
    </OrbitWorkspaceShell>
  );
}
