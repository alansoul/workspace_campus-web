'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe2,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { UNIVERSAL_WORK_CATEGORIES } from '../../constants/workCategories';
import { workflowV2Service } from '../../services/workflowV2.service';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import type {
  MarketplaceJob,
  ProposalStatus,
  PublicTalentDetail,
  PublicTalentItem,
} from '../../types/northstar.types';
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitDrawer,
  OrbitEmptyState,
  OrbitSectionHeader,
  OrbitSkeleton,
  OrbitStatusBanner,
  orbitInputClass,
} from '../orbit/OrbitPrimitives';

interface PublicMarketplaceViewProps {
  initialTab?: 'jobs' | 'talent';
  isAuthenticated?: boolean;
  defaultScope?: 'ALL' | 'GLOBAL' | 'CAMPUS';
  onApplied?: () => void;
  onSavedTalentChange?: () => void;
}

export function PublicMarketplaceView({
  initialTab = 'jobs',
  isAuthenticated = false,
  defaultScope = 'ALL',
  onApplied,
  onSavedTalentChange,
}: PublicMarketplaceViewProps) {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [activeTab, setActiveTab] = useState<'jobs' | 'talent'>(initialTab);
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('skill') || ''
      : '',
  );
  const [categoryFilter, setCategoryFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'GLOBAL' | 'CAMPUS'>(defaultScope);
  const [sortBy, setSortBy] = useState<'match' | 'newest' | 'budget'>('match');
  const [jobs, setJobs] = useState<MarketplaceJob[]>([]);
  const [talent, setTalent] = useState<PublicTalentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedJob, setSelectedJob] = useState<MarketplaceJob | null>(null);
  const [applyingJob, setApplyingJob] = useState<MarketplaceJob | null>(null);
  const [proposalStep, setProposalStep] = useState<1 | 2 | 3>(1);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(() => new Set());
  const [appliedJobMap, setAppliedJobMap] = useState<Record<string, ProposalStatus>>({});
  const [savedTalentIds, setSavedTalentIds] = useState<Set<string>>(() => new Set());
  const [viewingTalent, setViewingTalent] = useState<PublicTalentDetail | null>(null);

  const [coverLetter, setCoverLetter] = useState('');
  const [bidRupees, setBidRupees] = useState('5000');
  const [deliveryDays, setDeliveryDays] = useState('7');
  const [proposedMilestones, setProposedMilestones] = useState<
    Array<{ title: string; amountRupees: string }>
  >([]);
  const [isDraftingAi, setIsDraftingAi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hydrateViewerJobState = useCallback(async () => {
    if (!isAuthenticated) return;
    const [savedRows, myProposals] = await Promise.all([
      typeof northstarService.listSavedJobs === 'function'
        ? northstarService.listSavedJobs().catch(() => [])
        : Promise.resolve([]),
      typeof northstarService.listMyProposals === 'function'
        ? northstarService.listMyProposals().catch(() => [])
        : Promise.resolve([]),
    ]);
    setSavedJobIds(
      new Set(
        savedRows
          .map((row) => row.job?.id || (row as { jobId?: string }).jobId)
          .filter((id): id is string => Boolean(id)),
      ),
    );
    const activeMap: Record<string, ProposalStatus> = {};
    for (const p of myProposals) {
      const targetJobId = p.jobId || p.job?.id;
      if (
        targetJobId &&
        p.status !== 'WITHDRAWN' &&
        p.status !== 'DECLINED' &&
        p.status !== 'EXPIRED'
      ) {
        activeMap[targetJobId] = p.status;
      }
    }
    setAppliedJobMap(activeMap);
  }, [isAuthenticated]);

  const loadData = useCallback(async () => {
    setErrorMessage(null);
    try {
      if (activeTab === 'jobs') {
        const [res] = await Promise.all([
          northstarService.listJobs({
            search: search.trim() || undefined,
            category: categoryFilter || undefined,
            experienceLevel: experienceFilter || undefined,
            skill: skillFilter.trim() || undefined,
            scope: scopeFilter,
            limit: 24,
          }),
          hydrateViewerJobState(),
        ]);
        setJobs(res.items ?? []);
      } else {
        const res = await northstarService.listPublicTalent({
          search: search.trim() || undefined,
          experienceLevel: experienceFilter || undefined,
          skill: skillFilter.trim() || undefined,
          scope: scopeFilter === 'CAMPUS' ? 'CAMPUS' : 'GLOBAL',
        });
        setTalent(res.items ?? []);
        if (isAuthenticated && typeof northstarService.listSavedTalent === 'function') {
          const saved = await northstarService.listSavedTalent().catch(() => []);
          setSavedTalentIds(new Set(saved.map((item) => item.userId)));
        }
      }
    } catch {
      setErrorMessage('Unable to reach marketplace inventory right now.');
    } finally {
      setIsLoading(false);
    }
  }, [
    activeTab,
    search,
    categoryFilter,
    experienceFilter,
    skillFilter,
    scopeFilter,
    isAuthenticated,
    hydrateViewerJobState,
  ]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (activeTab === 'jobs') {
          const res = await northstarService.listJobs({
            search: search.trim() || undefined,
            category: categoryFilter || undefined,
            experienceLevel: experienceFilter || undefined,
            skill: skillFilter.trim() || undefined,
            scope: scopeFilter,
            limit: 24,
          });
          if (mounted) {
            setJobs(res.items ?? []);
            setErrorMessage(null);
          }
          if (mounted && isAuthenticated) {
            await hydrateViewerJobState();
          }
        } else {
          const res = await northstarService.listPublicTalent({
            search: search.trim() || undefined,
            experienceLevel: experienceFilter || undefined,
            skill: skillFilter.trim() || undefined,
            scope: scopeFilter === 'CAMPUS' ? 'CAMPUS' : 'GLOBAL',
          });
          if (mounted) {
            setTalent(res.items ?? []);
            setErrorMessage(null);
          }
          if (
            mounted &&
            isAuthenticated &&
            typeof northstarService.listSavedTalent === 'function'
          ) {
            const saved = await northstarService.listSavedTalent().catch(() => []);
            if (mounted) {
              setSavedTalentIds(new Set(saved.map((item) => item.userId)));
            }
          }
        }
      } catch {
        if (mounted) setErrorMessage('Unable to reach marketplace inventory right now.');
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [
    activeTab,
    search,
    categoryFilter,
    experienceFilter,
    skillFilter,
    scopeFilter,
    isAuthenticated,
    hydrateViewerJobState,
  ]);

  useAutoRefresh(loadData, { enabled: true, intervalMs: 15_000 });

  const sortedJobs = useMemo(() => {
    const clone = [...jobs];
    if (sortBy === 'budget') {
      clone.sort((a, b) => b.budgetMaxMinor - a.budgetMaxMinor);
    } else if (sortBy === 'newest') {
      clone.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    } else {
      clone.sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0));
    }
    return clone;
  }, [jobs, sortBy]);

  const openProposalBuilder = (job: MarketplaceJob) => {
    const minRupees = Math.max(100, Math.round(job.budgetMinMinor / 100));
    setBidRupees(String(minRupees));
    setDeliveryDays('7');
    setCoverLetter('');
    setProposalStep(1);
    if (job.milestoneTemplates && job.milestoneTemplates.length > 0) {
      setProposedMilestones(
        job.milestoneTemplates.map((m) => ({
          title: m.title,
          amountRupees: String(Math.max(100, Math.round(m.amountMinor / 100))),
        })),
      );
    } else {
      setProposedMilestones([
        {
          title: 'Milestone 1: Architecture & Initial Build',
          amountRupees: String(Math.round(minRupees * 0.5)),
        },
        {
          title: 'Milestone 2: QA, Polish & Handover',
          amountRupees: String(Math.max(100, minRupees - Math.round(minRupees * 0.5))),
        },
      ]);
    }
    setSelectedJob(null);
    setApplyingJob(job);
  };

  const handleToggleSaveTalent = async (person: PublicTalentItem) => {
    if (!isAuthenticated) {
      toast.info('Sign in to bookmark specialists into your shortlist.');
      return;
    }
    const alreadySaved = savedTalentIds.has(person.userId);
    try {
      if (alreadySaved) {
        await northstarService.unsaveTalent(person.userId);
        setSavedTalentIds((prev) => {
          const next = new Set(prev);
          next.delete(person.userId);
          return next;
        });
        toast.success('Removed from shortlisted specialists.');
      } else {
        await northstarService.saveTalent(person.userId);
        setSavedTalentIds((prev) => {
          const next = new Set(prev);
          next.add(person.userId);
          return next;
        });
        toast.success('Specialist added to hiring shortlist.');
      }
      onSavedTalentChange?.();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Unable to update talent shortlist.'));
    }
  };

  const handleOpenTalentDetail = async (person: PublicTalentItem) => {
    setViewingTalent(person);
    try {
      const detail = await northstarService.getPublicTalentByUserId(person.userId);
      setViewingTalent(detail);
    } catch {
      // Keep summary card when full dossier fetch fails
    }
  };

  const handleSaveJob = async (jobId: string) => {
    if (!isAuthenticated) {
      toast.info('Sign in to bookmark briefs into your saved feed.');
      return;
    }
    const alreadySaved = savedJobIds.has(jobId);
    try {
      if (alreadySaved) {
        await northstarService.unsaveJob(jobId);
        setSavedJobIds((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
        toast.success('Brief removed from saved items.');
      } else {
        await northstarService.saveJob(jobId);
        setSavedJobIds((prev) => {
          const next = new Set(prev);
          next.add(jobId);
          return next;
        });
        toast.success('Brief saved for follow-up.');
      }
    } catch {
      toast.error('Unable to update saved state.');
    }
  };

  const handleDraftWithAi = async () => {
    if (!applyingJob || typeof workflowV2Service.runAiAssist !== 'function') return;
    setIsDraftingAi(true);
    try {
      const res = await workflowV2Service.runAiAssist({
        mode: 'PROPOSAL_DRAFT',
        prompt: `Project: ${applyingJob.title}\nScope: ${applyingJob.description}\nDelivery: ${deliveryDays} days.`,
        budgetRupees: Number(bidRupees) || 5000,
        skills: applyingJob.requiredSkills,
      });
      if (res.output) {
        setCoverLetter(res.output);
        toast.success('Proposal draft generated. Tailor specifics before sending.');
      }
    } catch {
      toast.error('AI assistant unavailable right now.');
    } finally {
      setIsDraftingAi(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    if (coverLetter.trim().length < 20) {
      toast.error('Include at least 20 characters explaining your delivery approach.');
      setProposalStep(2);
      return;
    }
    const bidMinor = Math.max(100, Math.round(Number(bidRupees || 0) * 100));
    const parsedMilestones = proposedMilestones
      .filter((m) => m.title.trim() && Number(m.amountRupees) > 0)
      .map((m) => ({
        title: m.title.trim(),
        amountMinor: Math.round(Number(m.amountRupees) * 100),
      }));

    setIsSubmitting(true);
    try {
      await northstarService.submitProposal(applyingJob.id, {
        bidAmountMinor: bidMinor,
        coverLetter: coverLetter.trim(),
        deliveryDays: Math.max(1, Number(deliveryDays || 7)),
        ...(parsedMilestones.length > 0 ? { proposedMilestones: parsedMilestones } : {}),
      });
      setAppliedJobMap((prev) => ({
        ...prev,
        [applyingJob.id]: 'SUBMITTED',
      }));
      toast.success('Proposal sent to client.');
      setApplyingJob(null);
      setCoverLetter('');
      await loadData();
      onApplied?.();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not submit proposal.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const bidMinorPreview = Math.max(0, Math.round(Number(bidRupees || 0) * 100));

  return (
    <div className="northstar-orbit-root space-y-6 rounded-2xl">
      <OrbitSectionHeader
        eyebrow="Open Marketplace"
        title={
          activeTab === 'jobs'
            ? 'Discover open project briefs'
            : 'Hire verified campus & global specialists'
        }
        description="Structured proposals, explainable skill matching, and milestone-backed escrow across campus teams and external clients."
        actions={
          <div className="inline-flex rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] p-1">
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setActiveTab('jobs');
              }}
              className={`orbit-focus-ring inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] font-medium cursor-pointer transition-colors ${
                activeTab === 'jobs'
                  ? 'bg-[var(--orbit-primary)] text-white shadow-xs'
                  : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" /> Find work
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setActiveTab('talent');
              }}
              className={`orbit-focus-ring inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] font-medium cursor-pointer transition-colors ${
                activeTab === 'talent'
                  ? 'bg-[var(--orbit-primary)] text-white shadow-xs'
                  : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Hire talent
            </button>
          </div>
        }
      />

      {/* Precision Filter Matrix */}
      <OrbitCard padding="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="relative h-[40px] sm:col-span-2 lg:col-span-4 flex items-center">
            <Search className="w-4 h-4 text-[var(--orbit-text-muted)] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'jobs'
                  ? 'Search briefs, deliverables, or stacks...'
                  : 'Search specialists by name or domain...'
              }
              className={`${orbitInputClass} h-[40px] pl-10`}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            disabled={activeTab === 'talent'}
            aria-label="Filter by category"
            className={`${orbitInputClass} h-[40px] lg:col-span-2 disabled:opacity-50`}
          >
            <option value="">All categories</option>
            {UNIVERSAL_WORK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={experienceFilter}
            onChange={(e) => setExperienceFilter(e.target.value)}
            aria-label="Filter by experience level"
            className={`${orbitInputClass} h-[40px] lg:col-span-2`}
          >
            <option value="">All experience levels</option>
            <option value="ENTRY">Entry level</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="EXPERT">Expert</option>
          </select>

          <select
            value={scopeFilter}
            onChange={(e) =>
              setScopeFilter(e.target.value as 'ALL' | 'GLOBAL' | 'CAMPUS')
            }
            aria-label="Filter by scope"
            className={`${orbitInputClass} h-[40px] ${
              activeTab === 'jobs' ? 'lg:col-span-2' : 'lg:col-span-4'
            }`}
          >
            <option value="ALL">All scopes</option>
            <option value="GLOBAL">Global marketplace</option>
            {isAuthenticated && <option value="CAMPUS">Campus verified</option>}
          </select>

          {activeTab === 'jobs' && (
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'match' | 'newest' | 'budget')
              }
              aria-label="Sort project briefs"
              className={`${orbitInputClass} h-[40px] lg:col-span-2`}
            >
              <option value="match">Best match</option>
              <option value="newest">Newest briefs</option>
              <option value="budget">Top budget</option>
            </select>
          )}
        </div>

        {skillFilter && (
          <div className="mt-3 pt-3 border-t border-[var(--orbit-border)] flex items-center gap-2">
            <span className="text-[12px] text-[var(--orbit-text-secondary)]">
              Active skill filter:
            </span>
            <OrbitBadge tone="indigo">
              {skillFilter}
              <button
                type="button"
                aria-label="Clear skill filter"
                onClick={() => setSkillFilter('')}
                className="ml-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </OrbitBadge>
          </div>
        )}
      </OrbitCard>

      {errorMessage && (
        <OrbitStatusBanner
          tone="error"
          title="Marketplace sync issue"
          description={errorMessage}
        />
      )}

      {isLoading ? (
        <OrbitSkeleton rows={4} />
      ) : activeTab === 'jobs' ? (
        sortedJobs.length === 0 ? (
          <OrbitEmptyState
            icon={Briefcase}
            title="No open project briefs match your filters"
            description="Adjust keywords, switch between Global and Campus visibility, or publish a new brief from Client Hiring Console."
            action={
              isAuthenticated ? (
                <Link
                  href="/client/post-job"
                  className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[var(--orbit-primary)] px-4 py-2 text-[13px] font-medium text-white"
                >
                  Publish a project brief
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {sortedJobs.map((job) => {
              const isSaved = savedJobIds.has(job.id);
              const isOwnJob = Boolean(
                user?.id && (job.clientId === user.id || job.client?.id === user.id),
              );
              const appliedStatus = appliedJobMap[job.id];
              const isClientMode = user?.activeWorkspaceMode === 'CLIENT';

              return (
                <article
                  key={job.id}
                  className="orbit-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--orbit-primary)]/60 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                          <OrbitBadge tone={job.visibilityScope === 'CAMPUS' ? 'indigo' : 'blue'}>
                            <Globe2 className="w-3 h-3" />
                            {job.visibilityScope === 'CAMPUS'
                              ? job.university?.shortCode || 'Campus'
                              : 'Global'}
                          </OrbitBadge>
                          <span className="text-[var(--orbit-text-secondary)]">
                            {job.category}
                          </span>
                          <span className="text-[var(--orbit-text-muted)]">·</span>
                          <span className="text-[var(--orbit-text-secondary)]">
                            {job.experienceLevel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedJob(job)}
                          className="text-left text-[17px] font-semibold text-[var(--orbit-text)] hover:text-[var(--orbit-primary)] transition-colors leading-snug cursor-pointer"
                        >
                          {job.title}
                        </button>
                      </div>

                      {job.match && (
                        <OrbitBadge tone="citrus">
                          <Sparkles className="w-3 h-3" />
                          <span className="orbit-tabular">{job.match.score}% fit</span>
                        </OrbitBadge>
                      )}
                    </div>

                    <p className="text-[13.5px] text-[var(--orbit-text-secondary)] line-clamp-3 leading-relaxed">
                      {job.description}
                    </p>

                    {job.requiredSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {job.requiredSkills.slice(0, 6).map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => setSkillFilter(skill)}
                            className="rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/70 px-2.5 py-1 text-[12px] text-[var(--orbit-text-secondary)] hover:border-[var(--orbit-primary)] hover:text-[var(--orbit-primary)] transition-colors cursor-pointer"
                          >
                            {skill}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3.5 border-t border-[var(--orbit-border)] flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="orbit-tabular text-[15px] font-semibold text-[var(--orbit-text)]">
                        {formatMinorCurrency(job.budgetMinMinor, job.currency)} –{' '}
                        {formatMinorCurrency(job.budgetMaxMinor, job.currency)}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[var(--orbit-text-muted)]">
                        <span>{job.contractType}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {job.estimatedDuration || 'Flexible'}
                        </span>
                        <span className="orbit-tabular">{job.proposalCount} proposals</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveJob(job.id)}
                        aria-label={isSaved ? `Unsave ${job.title}` : `Save ${job.title}`}
                        aria-pressed={isSaved}
                        className={`orbit-focus-ring h-10 w-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                          isSaved
                            ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)]'
                            : 'border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>

                      <OrbitButton
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedJob(job)}
                      >
                        Details
                      </OrbitButton>

                      {!isAuthenticated ? (
                        <Link
                          href="/sign-in?redirect=/find-work"
                          className="inline-flex items-center min-h-[36px] rounded-xl bg-[var(--orbit-primary)] px-3.5 py-1.5 text-[12px] font-medium text-white"
                        >
                          Sign in to bid
                        </Link>
                      ) : isOwnJob ? (
                        <Link
                          href="/client/proposals"
                          className="inline-flex items-center gap-1 min-h-[36px] rounded-xl border border-[var(--orbit-primary)]/30 bg-[var(--orbit-primary-soft)] px-3 py-1.5 text-[12px] font-semibold text-[var(--orbit-primary)]"
                        >
                          Review bids
                        </Link>
                      ) : appliedStatus ? (
                        <OrbitBadge tone="indigo">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {appliedStatus === 'ACCEPTED'
                            ? 'Hired'
                            : appliedStatus === 'SHORTLISTED'
                              ? 'Shortlisted'
                              : 'Proposal sent'}
                        </OrbitBadge>
                      ) : isClientMode ? (
                        <OrbitButton
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await switchWorkspaceMode('FREELANCER').catch(() => null);
                            openProposalBuilder(job);
                          }}
                        >
                          Switch &amp; bid
                        </OrbitButton>
                      ) : (
                        <OrbitButton size="sm" onClick={() => openProposalBuilder(job)}>
                          Submit proposal
                        </OrbitButton>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : talent.length === 0 ? (
        <OrbitEmptyState
          icon={Users}
          title="No verified specialists match these filters"
          description="Try broadening required skills or switching from Campus verified only to Global marketplace."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {talent.map((person) => {
            const isSaved = savedTalentIds.has(person.userId);
            return (
              <article
                key={person.id}
                className="orbit-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--orbit-primary)]/60 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CircleAvatar
                        src={person.user.avatarUrl}
                        name={person.user.fullName}
                        sizeClass="h-11 w-11 text-xs"
                      />
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-semibold text-[var(--orbit-text)] truncate">
                          {person.user.fullName}
                        </h2>
                        <p className="text-[12.5px] text-[var(--orbit-text-secondary)] truncate">
                          {person.headline || 'Verified Specialist'}
                        </p>
                      </div>
                    </div>
                    {person.kycStatus === 'VERIFIED' && (
                      <OrbitBadge tone="success">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </OrbitBadge>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {person.skills.slice(0, 5).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/70 px-2 py-0.5 text-[12px] text-[var(--orbit-text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="pt-3 border-t border-[var(--orbit-border)] flex items-center justify-between text-[12.5px]">
                    <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                      {formatMinorCurrency(person.hourlyRateMinor, person.currency)}/hr
                    </span>
                    <span className="orbit-tabular text-[var(--orbit-text-secondary)] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--orbit-success)]" />
                      {person.completedJobs} delivered ·{' '}
                      {person.averageRating > 0
                        ? `${person.averageRating.toFixed(1)} ★`
                        : 'New'}
                    </span>
                  </div>

                  {person.user.university && (
                    <div className="text-[12px] text-[var(--orbit-text-muted)] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{person.user.university.name}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <OrbitButton
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenTalentDetail(person)}
                    >
                      Profile
                    </OrbitButton>
                    {isAuthenticated && (
                      <OrbitButton
                        size="sm"
                        onClick={async () => {
                          try {
                            const res = await workflowV2Service.startPreHireChat(
                              person.userId,
                            );
                            router.push(
                              `/chat?channel=${encodeURIComponent(res.channelId)}`,
                            );
                          } catch (err) {
                            toast.error(
                              getApiErrorMessage(err, 'Unable to open pre-hire chat.'),
                            );
                          }
                        }}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat
                      </OrbitButton>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleSaveTalent(person)}
                      aria-label={`Save ${person.user.fullName}`}
                      aria-pressed={isSaved}
                      className={`orbit-focus-ring h-9 px-3 rounded-xl border inline-flex items-center gap-1 text-[12px] font-medium cursor-pointer transition-colors ${
                        isSaved
                          ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)]'
                          : 'border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      {isSaved ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Split Brief Details Drawer */}
      <OrbitDrawer
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob?.title || 'Project Brief'}
        subtitle={
          selectedJob
            ? `${selectedJob.category} · ${selectedJob.contractType} · ${selectedJob.experienceLevel}`
            : undefined
        }
        footer={
          selectedJob && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="orbit-tabular text-[13px] font-semibold text-[var(--orbit-text)]">
                Budget:{' '}
                {formatMinorCurrency(selectedJob.budgetMinMinor, selectedJob.currency)} –{' '}
                {formatMinorCurrency(selectedJob.budgetMaxMinor, selectedJob.currency)}
              </div>
              <div className="flex items-center gap-2">
                <OrbitButton variant="secondary" size="sm" onClick={() => setSelectedJob(null)}>
                  Close
                </OrbitButton>
                {isAuthenticated &&
                  !appliedJobMap[selectedJob.id] &&
                  selectedJob.clientId !== user?.id && (
                    <OrbitButton size="sm" onClick={() => openProposalBuilder(selectedJob)}>
                      Start Proposal <ArrowRight className="w-3.5 h-3.5" />
                    </OrbitButton>
                  )}
              </div>
            </div>
          )
        }
      >
        {selectedJob && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <OrbitBadge tone={selectedJob.visibilityScope === 'CAMPUS' ? 'indigo' : 'blue'}>
                {selectedJob.visibilityScope === 'CAMPUS'
                  ? selectedJob.university?.name || 'Campus Verified'
                  : 'Global Open Brief'}
              </OrbitBadge>
              {selectedJob.client?.clientProfile?.isPaymentVerified && (
                <OrbitBadge tone="success">
                  <ShieldCheck className="w-3 h-3" /> Payment Verified Client
                </OrbitBadge>
              )}
              {selectedJob.match && (
                <OrbitBadge tone="citrus">
                  <Sparkles className="w-3 h-3" /> {selectedJob.match.score}% Match Score
                </OrbitBadge>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-[14px] font-semibold text-[var(--orbit-text)]">
                Project Scope &amp; Expectations
              </h3>
              <p className="text-[13.5px] text-[var(--orbit-text-secondary)] whitespace-pre-wrap leading-relaxed">
                {selectedJob.description}
              </p>
            </div>

            {selectedJob.match && (
              <OrbitCard subtle padding="p-4" className="space-y-2.5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-primary)]">
                  Explainable Match Breakdown
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
                  <div>
                    <span className="text-[var(--orbit-text-muted)]">Skills</span>
                    <p className="orbit-tabular font-semibold">{selectedJob.match.breakdown.skills}%</p>
                  </div>
                  <div>
                    <span className="text-[var(--orbit-text-muted)]">Experience</span>
                    <p className="orbit-tabular font-semibold">
                      {selectedJob.match.breakdown.experience}%
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--orbit-text-muted)]">Budget Fit</span>
                    <p className="orbit-tabular font-semibold">{selectedJob.match.breakdown.budget}%</p>
                  </div>
                  <div>
                    <span className="text-[var(--orbit-text-muted)]">Trust</span>
                    <p className="orbit-tabular font-semibold">{selectedJob.match.breakdown.trust}%</p>
                  </div>
                </div>
                {selectedJob.match.reasons.length > 0 && (
                  <p className="text-[12px] text-[var(--orbit-text-secondary)]">
                    {selectedJob.match.reasons.join(' · ')}
                  </p>
                )}
              </OrbitCard>
            )}

            <div className="space-y-2">
              <h3 className="text-[14px] font-semibold text-[var(--orbit-text)]">
                Required Capabilities
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedJob.requiredSkills.map((s) => (
                  <OrbitBadge key={s} tone="neutral">
                    {s}
                  </OrbitBadge>
                ))}
              </div>
            </div>

            {selectedJob.screeningQuestions && selectedJob.screeningQuestions.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-[14px] font-semibold text-[var(--orbit-text)]">
                  Client Screening Prompts
                </h3>
                <ul className="space-y-1.5 text-[13px] text-[var(--orbit-text-secondary)] list-disc pl-5">
                  {selectedJob.screeningQuestions.map((q, i) => (
                    <li key={i}>{q.question}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </OrbitDrawer>

      {/* Specialist Editorial Dossier Drawer */}
      <OrbitDrawer
        open={Boolean(viewingTalent)}
        onClose={() => setViewingTalent(null)}
        title={viewingTalent?.user.fullName || 'Specialist Profile'}
        subtitle={viewingTalent?.headline || 'Verified Marketplace Specialist'}
        footer={
          viewingTalent && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="orbit-tabular text-[13px] font-semibold text-[var(--orbit-text)]">
                {formatMinorCurrency(
                  viewingTalent.hourlyRateMinor,
                  viewingTalent.currency,
                )}
                /hr
              </span>
              <div className="flex items-center gap-2">
                <OrbitButton
                  variant="secondary"
                  size="sm"
                  onClick={() => handleToggleSaveTalent(viewingTalent)}
                >
                  {savedTalentIds.has(viewingTalent.userId)
                    ? 'Saved in shortlist'
                    : 'Save to shortlist'}
                </OrbitButton>
                {isAuthenticated && (
                  <OrbitButton
                    size="sm"
                    onClick={async () => {
                      try {
                        const res = await workflowV2Service.startPreHireChat(
                          viewingTalent.userId,
                        );
                        router.push(
                          `/chat?channel=${encodeURIComponent(res.channelId)}`,
                        );
                      } catch (err) {
                        toast.error(
                          getApiErrorMessage(err, 'Unable to start pre-hire chat.'),
                        );
                      }
                    }}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </OrbitButton>
                )}
              </div>
            </div>
          )
        }
      >
        {viewingTalent && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <CircleAvatar
                src={viewingTalent.user.avatarUrl}
                name={viewingTalent.user.fullName}
                sizeClass="h-14 w-14 text-sm"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <OrbitBadge tone="indigo">{viewingTalent.experienceLevel}</OrbitBadge>
                  <OrbitBadge tone="neutral">{viewingTalent.availability}</OrbitBadge>
                  {viewingTalent.kycStatus === 'VERIFIED' && (
                    <OrbitBadge tone="success">
                      <ShieldCheck className="w-3 h-3" /> KYC Verified
                    </OrbitBadge>
                  )}
                </div>
                {viewingTalent.user.university && (
                  <p className="text-[12px] text-[var(--orbit-text-secondary)]">
                    {viewingTalent.user.university.name}
                  </p>
                )}
              </div>
            </div>

            {viewingTalent.bio && (
              <p className="text-[13.5px] text-[var(--orbit-text-secondary)] whitespace-pre-wrap leading-relaxed">
                {viewingTalent.bio}
              </p>
            )}

            <div className="grid grid-cols-3 gap-3">
              <OrbitCard subtle padding="p-3">
                <p className="text-[11px] text-[var(--orbit-text-muted)]">Hourly Rate</p>
                <p className="orbit-tabular text-[15px] font-semibold mt-0.5">
                  {formatMinorCurrency(
                    viewingTalent.hourlyRateMinor,
                    viewingTalent.currency,
                  )}
                </p>
              </OrbitCard>
              <OrbitCard subtle padding="p-3">
                <p className="text-[11px] text-[var(--orbit-text-muted)]">Completed</p>
                <p className="orbit-tabular text-[15px] font-semibold mt-0.5">
                  {viewingTalent.completedJobs}
                </p>
              </OrbitCard>
              <OrbitCard subtle padding="p-3">
                <p className="text-[11px] text-[var(--orbit-text-muted)]">Rating</p>
                <p className="orbit-tabular text-[15px] font-semibold mt-0.5">
                  {viewingTalent.averageRating > 0
                    ? `${viewingTalent.averageRating.toFixed(1)} ★`
                    : 'New'}
                </p>
              </OrbitCard>
            </div>

            <div className="space-y-2">
              <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
                Core Capabilities
              </p>
              <div className="flex flex-wrap gap-1.5">
                {viewingTalent.skills.map((skill) => (
                  <OrbitBadge key={skill} tone="neutral">
                    {skill}
                  </OrbitBadge>
                ))}
              </div>
            </div>

            {Array.isArray(viewingTalent.portfolioItems) &&
              viewingTalent.portfolioItems.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
                    Featured Case Studies
                  </p>
                  <div className="space-y-2">
                    {(viewingTalent.portfolioItems as Array<Record<string, unknown>>).map(
                      (item, idx) => (
                        <OrbitCard key={idx} padding="p-3.5" className="space-y-1">
                          <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
                            {String(item.title || 'Project Case Study')}
                          </p>
                          {typeof item.summary === 'string' && item.summary && (
                            <p className="text-[12.5px] text-[var(--orbit-text-secondary)]">
                              {item.summary}
                            </p>
                          )}
                          {typeof item.url === 'string' && item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--orbit-primary)] hover:underline"
                            >
                              Open external showcase <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </OrbitCard>
                      ),
                    )}
                  </div>
                </div>
              )}
          </div>
        )}
      </OrbitDrawer>

      {/* Multi-Step Proposal Builder Drawer */}
      <OrbitDrawer
        open={Boolean(applyingJob)}
        onClose={() => setApplyingJob(null)}
        title="Build Proposal"
        subtitle={applyingJob?.title}
      >
        {applyingJob && (
          <form onSubmit={handleSubmitProposal} className="space-y-5">
            {/* Step Progress */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { step: 1 as const, label: '1. Pricing & Schedule' },
                { step: 2 as const, label: '2. Pitch & Scope' },
                { step: 3 as const, label: '3. Review & Send' },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setProposalStep(s.step)}
                  className={`rounded-xl border px-2.5 py-2 text-[12px] font-medium transition-colors cursor-pointer ${
                    proposalStep === s.step
                      ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)] font-semibold'
                      : 'border-[var(--orbit-border)] text-[var(--orbit-text-secondary)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {proposalStep === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5 text-[12.5px] font-medium text-[var(--orbit-text)]">
                    <span>Total Bid ({applyingJob.currency})</span>
                    <input
                      type="number"
                      min={10}
                      required
                      value={bidRupees}
                      onChange={(e) => setBidRupees(e.target.value)}
                      className={`${orbitInputClass} orbit-tabular`}
                    />
                  </label>
                  <label className="space-y-1.5 text-[12.5px] font-medium text-[var(--orbit-text)]">
                    <span>Delivery Days</span>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      required
                      value={deliveryDays}
                      onChange={(e) => setDeliveryDays(e.target.value)}
                      className={`${orbitInputClass} orbit-tabular`}
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[var(--orbit-text)]">
                      Proposed Milestone Breakdown (Optional)
                    </span>
                    <OrbitButton
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setProposedMilestones((prev) => [
                          ...prev,
                          {
                            title: `Milestone ${prev.length + 1}`,
                            amountRupees: '1000',
                          },
                        ])
                      }
                    >
                      + Add milestone
                    </OrbitButton>
                  </div>
                  {proposedMilestones.map((m, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_110px] gap-2">
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) =>
                          setProposedMilestones((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx ? { ...row, title: e.target.value } : row,
                            ),
                          )
                        }
                        placeholder="Milestone deliverable title"
                        className={orbitInputClass}
                      />
                      <input
                        type="number"
                        value={m.amountRupees}
                        onChange={(e) =>
                          setProposedMilestones((prev) =>
                            prev.map((row, rIdx) =>
                              rIdx === idx
                                ? { ...row, amountRupees: e.target.value }
                                : row,
                            ),
                          )
                        }
                        className={`${orbitInputClass} orbit-tabular`}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <OrbitButton onClick={() => setProposalStep(2)}>
                    Continue to Execution Pitch <ArrowRight className="w-3.5 h-3.5" />
                  </OrbitButton>
                </div>
              </div>
            )}

            {proposalStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[var(--orbit-text)]">
                    Execution Plan &amp; Cover Letter
                  </span>
                  <OrbitButton
                    size="sm"
                    variant="secondary"
                    disabled={isDraftingAi}
                    onClick={() => void handleDraftWithAi()}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[var(--orbit-primary)]" />
                    {isDraftingAi ? 'Drafting...' : 'AI Draft Pitch'}
                  </OrbitButton>
                </div>

                <textarea
                  rows={7}
                  required
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Outline your technical architecture, deliverables schedule, and relevant shipped systems..."
                  className={`${orbitInputClass} py-3`}
                />

                <div className="flex items-center justify-between pt-2">
                  <OrbitButton variant="secondary" onClick={() => setProposalStep(1)}>
                    Back
                  </OrbitButton>
                  <OrbitButton onClick={() => setProposalStep(3)}>
                    Review Proposal <ArrowRight className="w-3.5 h-3.5" />
                  </OrbitButton>
                </div>
              </div>
            )}

            {proposalStep === 3 && (
              <div className="space-y-4">
                <OrbitCard subtle padding="p-4" className="space-y-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--orbit-text-secondary)]">Proposed Total</span>
                    <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                      {formatMinorCurrency(bidMinorPreview, applyingJob.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--orbit-text-secondary)]">
                      Estimated Delivery
                    </span>
                    <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                      {deliveryDays} days
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[var(--orbit-border)] text-[var(--orbit-text-muted)]">
                    <span>10% Platform fee on released milestones</span>
                    <span className="orbit-tabular">
                      Net est.{' '}
                      {formatMinorCurrency(
                        Math.round(bidMinorPreview * 0.9),
                        applyingJob.currency,
                      )}
                    </span>
                  </div>
                </OrbitCard>

                <div className="space-y-1">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
                    Pitch Summary
                  </p>
                  <p className="text-[13px] text-[var(--orbit-text-secondary)] whitespace-pre-wrap rounded-xl border border-[var(--orbit-border)] p-3 bg-[var(--orbit-surface)]">
                    {coverLetter || 'No pitch written yet — return to Step 2.'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <OrbitButton variant="secondary" onClick={() => setProposalStep(2)}>
                    Edit Pitch
                  </OrbitButton>
                  <OrbitButton type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : 'Submit proposal'}
                  </OrbitButton>
                </div>
              </div>
            )}
          </form>
        )}
      </OrbitDrawer>
    </div>
  );
}
