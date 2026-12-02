'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
} from '../../types/northstar.types';
import { WorkspaceModeSwitcher } from './WorkspaceModeSwitcher';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ContractRoomPanel } from './ContractRoomPanel';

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
  const [myJobs, setMyJobs] = useState<MarketplaceJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [jobProposals, setJobProposals] = useState<MarketplaceProposal[]>([]);
  const [contracts, setContracts] = useState<MarketplaceContract[]>([]);
  const [finance, setFinance] = useState<FinancialOverviewResponse | null>(null);
  const [wizardStep, setWizardStep] = useState(1);

  // 10-step Post a Job form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Fullstack & Backend Engineering');
  const [description, setDescription] = useState('');
  const [skillsCsv, setSkillsCsv] = useState('TypeScript, NestJS, PostgreSQL');
  const [visibilityScope, setVisibilityScope] = useState<'GLOBAL' | 'CAMPUS'>('GLOBAL');
  const [contractType, setContractType] = useState<'MILESTONE' | 'FIXED' | 'HOURLY'>('MILESTONE');
  const [experienceLevel, setExperienceLevel] = useState<'ENTRY' | 'INTERMEDIATE' | 'EXPERT'>('INTERMEDIATE');
  const [budgetMinRupees, setBudgetMinRupees] = useState('5000');
  const [budgetMaxRupees, setBudgetMaxRupees] = useState('15000');
  const [estimatedDuration, setEstimatedDuration] = useState('2-4 weeks');
  const [location, setLocation] = useState('Remote');
  const [screeningQuestion, setScreeningQuestion] = useState('Share 1 shipped system architecture you led.');
  const [milestoneOneTitle, setMilestoneOneTitle] = useState('Architecture & Core Implementation');
  const [milestoneOneRupees, setMilestoneOneRupees] = useState('5000');
  const [isPublishing, setIsPublishing] = useState(false);

  const loadClientData = useCallback(async () => {
    const [jobsRes, ctrs, fin] = await Promise.all([
      northstarService.listJobs({ mine: true, limit: 30 }).catch(() => ({ items: [] as MarketplaceJob[] })),
      northstarService.listContracts().catch(() => []),
      northstarService.getFinancialOverview().catch(() => null),
    ]);
    const loadedJobs = jobsRes.items ?? [];
    setMyJobs(loadedJobs);
    setContracts(ctrs);
    setFinance(fin);
    if (loadedJobs.length > 0) {
      setSelectedJobId((prev) => prev || loadedJobs[0].id);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadClientData();
    })();
    return () => {
      mounted = false;
    };
  }, [loadClientData]);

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

  const handleModeSwitch = async (mode: 'CLIENT' | 'FREELANCER' | 'AGENCY' | 'ADMIN') => {
    try {
      await switchWorkspaceMode(mode);
      if (mode === 'FREELANCER') router.push('/workspace');
      else if (mode === 'AGENCY') router.push('/agency');
      else if (mode === 'ADMIN') router.push('/admin');
      else router.push('/client/dashboard');
    } catch {
      toast.error(mode === 'AGENCY' ? 'Create an Agency workspace first.' : 'Could not switch mode.');
      if (mode === 'AGENCY') router.push('/agency');
    }
  };

  const handlePublishJob = async () => {
    if (title.trim().length < 5 || description.trim().length < 20) {
      toast.error('Provide a title (5+ chars) and project brief (20+ chars).');
      return;
    }
    setIsPublishing(true);
    try {
      await northstarService.createJob({
        title: title.trim(),
        category,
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
        screeningQuestions: screeningQuestion.trim() ? [{ question: screeningQuestion.trim() }] : undefined,
        milestoneTemplates: [
          {
            title: milestoneOneTitle.trim() || 'Milestone 1',
            amountMinor: Math.max(100, Math.round(Number(milestoneOneRupees || 5000) * 100)),
          },
        ],
      });
      toast.success('Project published live.');
      setTitle('');
      setDescription('');
      setWizardStep(1);
      await loadClientData();
      router.push('/client/jobs');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not publish project.'));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleHireProposal = async (proposalId: string) => {
    try {
      await northstarService.acceptProposalToContract(proposalId, {});
      toast.success('Proposal accepted. Contract, milestones, and private chat room created.');
      await loadClientData();
      router.push('/client/contracts');
    } catch {
      toast.error('Could not hire proposal.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
      <aside className="lg:w-60 shrink-0 space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-3 space-y-2">
          <p className="text-xs font-medium text-slate-500 px-2">Active mode</p>
          <WorkspaceModeSwitcher
            activeMode={
              (user?.activeWorkspaceMode as 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN') ||
              'CLIENT'
            }
            isAdminCapable={Boolean(
              user?.capabilities?.isAdminCapable ||
                ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR', 'SUPPORT_OPERATOR'].includes(
                  user?.role || '',
                ),
            )}
            isAgencyCapable
            onSwitch={handleModeSwitch}
          />
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {CLIENT_NAV.map((item) => {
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

      <div className="flex-1 min-w-0 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500">Published jobs</p>
            <p className="text-xl font-semibold mt-1 tabular-nums">{myJobs.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500">Active contracts</p>
            <p className="text-xl font-semibold mt-1 tabular-nums">
              {contracts.filter((c) => c.status === 'ACTIVE').length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500">Applicants loaded</p>
            <p className="text-xl font-semibold mt-1 tabular-nums">{jobProposals.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
            <p className="text-xs text-slate-500">Payments & Invoices</p>
            <p className="text-xl font-semibold mt-1 tabular-nums">
              {(finance?.payments.length ?? 0)} / {(finance?.invoices.length ?? 0)}
            </p>
          </div>
        </div>

        {section === 'post-job' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  10-Step Project Brief Wizard (Step {wizardStep} of 4)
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
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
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
                    <span>Category</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option>Fullstack & Backend Engineering</option>
                      <option>Mobile & Cross-Platform</option>
                      <option>AI & Data Systems</option>
                      <option>UI/UX & Product Design</option>
                      <option>Cloud, DevOps & Security</option>
                    </select>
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
                    placeholder="Describe architecture expectations, deliverables, and testing bar..."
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
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2 text-sm">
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
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={handlePublishJob}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  {isPublishing ? 'Publishing...' : 'Publish project'}
                </button>
              )}
            </div>
          </div>
        )}

        {(section === 'jobs' || section === 'proposals' || section === 'dashboard') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Posted jobs & Applicant review ({myJobs.length})
              </h2>
              <Link
                href="/client/post-job"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white"
              >
                <PlusCircle className="w-3.5 h-3.5" /> New project
              </Link>
            </div>

            {myJobs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myJobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setSelectedJobId(job.id)}
                    className={`text-left rounded-2xl border p-4 cursor-pointer transition-colors ${
                      selectedJobId === job.id
                        ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525]'
                    }`}
                  >
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">
                      {job.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {job.visibilityScope} · {job.proposalCount} proposals ·{' '}
                      {formatMinorCurrency(job.budgetMinMinor, job.currency)}–
                      {formatMinorCurrency(job.budgetMaxMinor, job.currency)}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {jobProposals.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Ranked applicants for selected job
                </h3>
                {jobProposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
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
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {prop.status !== 'SHORTLISTED' && prop.status !== 'ACCEPTED' && (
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
                        <button
                          type="button"
                          onClick={() => handleHireProposal(prop.id)}
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                        >
                          Hire & open contract
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(section === 'talent' || section === 'saved-talent') && (
          <PublicMarketplaceView initialTab="talent" isAuthenticated />
        )}

        {(section === 'contracts' ||
          section === 'projects' ||
          section === 'milestones' ||
          section === 'messages' ||
          section === 'reviews' ||
          section === 'dashboard') && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Client contracts & escrow vaults ({contracts.length})
            </h2>
            {contracts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                Publish a project or hire a shortlisted applicant to manage milestones and escrow releases here.
              </div>
            ) : (
              contracts.map((ctr) => (
                <ContractRoomPanel
                  key={ctr.id}
                  contract={ctr}
                  viewerRole="CLIENT"
                  payments={finance?.payments}
                  onRefresh={loadClientData}
                />
              ))
            )}
          </div>
        )}

        {(section === 'billing' || section === 'analytics') && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Payment orders & GST invoices
            </h2>
            {(finance?.payments.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">No milestone escrow payments initiated yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {finance?.payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2"
                  >
                    <span>
                      {pay.provider} · {pay.providerOrderId} {pay.isSandbox ? '(Sandbox)' : ''}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatMinorCurrency(pay.amountMinor, pay.currency)} · {pay.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
