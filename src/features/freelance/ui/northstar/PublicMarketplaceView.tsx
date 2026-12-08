'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  Globe2,
  MapPin,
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
  const [jobs, setJobs] = useState<MarketplaceJob[]>([]);
  const [talent, setTalent] = useState<PublicTalentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [applyingJob, setApplyingJob] = useState<MarketplaceJob | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(() => new Set());
  const [appliedJobMap, setAppliedJobMap] = useState<Record<string, ProposalStatus>>({});
  const [savedTalentIds, setSavedTalentIds] = useState<Set<string>>(() => new Set());
  const [viewingTalent, setViewingTalent] = useState<PublicTalentDetail | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [bidRupees, setBidRupees] = useState('5000');
  const [deliveryDays, setDeliveryDays] = useState('7');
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
      setErrorMessage('Could not load live marketplace listings right now.');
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
          if (mounted && isAuthenticated && typeof northstarService.listSavedTalent === 'function') {
            const saved = await northstarService.listSavedTalent().catch(() => []);
            if (mounted) {
              setSavedTalentIds(new Set(saved.map((item) => item.userId)));
            }
          }
        }
      } catch {
        if (mounted) setErrorMessage('Could not load live marketplace listings right now.');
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

  const handleToggleSaveTalent = async (person: PublicTalentItem) => {
    if (!isAuthenticated) {
      toast.info('Sign in to bookmark specialists to your hiring shortlist.');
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
        toast.success('Removed from Saved Talent.');
      } else {
        await northstarService.saveTalent(person.userId);
        setSavedTalentIds((prev) => {
          const next = new Set(prev);
          next.add(person.userId);
          return next;
        });
        toast.success('Saved to your hiring shortlist.');
      }
      onSavedTalentChange?.();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not update saved shortlist.'));
    }
  };

  const handleOpenTalentDetail = async (person: PublicTalentItem) => {
    setViewingTalent(person);
    try {
      const detail = await northstarService.getPublicTalentByUserId(person.userId);
      setViewingTalent(detail);
    } catch {
      // Keep base summary card if full detail fetch fails
    }
  };

  const handleSaveJob = async (jobId: string) => {
    if (!isAuthenticated) {
      toast.info('Sign in to bookmark projects to your workspace.');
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
        toast.success('Removed from Saved Jobs.');
      } else {
        await northstarService.saveJob(jobId);
        setSavedJobIds((prev) => {
          const next = new Set(prev);
          next.add(jobId);
          return next;
        });
        toast.success('Project saved to your Saved Jobs list.');
      }
    } catch {
      toast.error('Failed to update saved project.');
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    if (coverLetter.trim().length < 20) {
      toast.error('Please write at least 20 characters explaining your approach.');
      return;
    }
    const bidMinor = Math.max(100, Math.round(Number(bidRupees || 0) * 100));
    setIsSubmitting(true);
    try {
      await northstarService.submitProposal(applyingJob.id, {
        bidAmountMinor: bidMinor,
        coverLetter: coverLetter.trim(),
        deliveryDays: Math.max(1, Number(deliveryDays || 7)),
      });
      setAppliedJobMap((prev) => ({
        ...prev,
        [applyingJob.id]: 'SUBMITTED',
      }));
      toast.success('Proposal submitted cleanly.');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DDE5F0]/80 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F1D2E] dark:text-white">
            {activeTab === 'jobs' ? 'Discover open projects' : 'Hire verified specialists'}
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Milestone-protected freelance collaborations across global clients and verified university campuses.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#DDE5F0] dark:border-slate-800 bg-white/80 dark:bg-slate-900 p-1 self-start shadow-2xs backdrop-blur-sm">
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setActiveTab('jobs');
            }}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'jobs'
                ? 'bg-[#0F1D2E] dark:bg-white text-white dark:text-[#0F1D2E] shadow-xs'
                : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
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
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'talent'
                ? 'bg-[#0F1D2E] dark:bg-white text-white dark:text-[#0F1D2E] shadow-xs'
                : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Hire talent
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={activeTab === 'jobs' ? 'Search jobs or skills...' : 'Search specialists or skills...'}
            className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl border border-[#DDE5F0] dark:border-slate-800 bg-white/90 dark:bg-slate-950 text-sm text-[#0F1D2E] dark:text-slate-100 shadow-2xs focus:outline-none focus:border-[#0F9D68]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          disabled={activeTab === 'talent'}
          aria-label="Filter by category"
          className="rounded-2xl border border-[#DDE5F0] dark:border-slate-800 bg-white/90 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F1D2E] dark:text-slate-200 shadow-2xs disabled:opacity-50"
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
          className="rounded-2xl border border-[#DDE5F0] dark:border-slate-800 bg-white/90 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F1D2E] dark:text-slate-200 shadow-2xs"
        >
          <option value="">All experience levels</option>
          <option value="ENTRY">Entry level</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="EXPERT">Expert</option>
        </select>

        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value as 'ALL' | 'GLOBAL' | 'CAMPUS')}
          aria-label="Filter by scope"
          className="rounded-2xl border border-[#DDE5F0] dark:border-slate-800 bg-white/90 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F1D2E] dark:text-slate-200 shadow-2xs"
        >
          <option value="ALL">All accessible scopes</option>
          <option value="GLOBAL">Global marketplace</option>
          {isAuthenticated && <option value="CAMPUS">Campus verified only</option>}
        </select>
      </div>

      {skillFilter && (
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 font-medium text-blue-700 dark:text-blue-300">
            Skill: {skillFilter}
            <button
              type="button"
              aria-label="Clear skill filter"
              onClick={() => setSkillFilter('')}
              className="hover:text-blue-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/50 animate-pulse"
            />
          ))}
        </div>
      ) : activeTab === 'jobs' ? (
        jobs.length === 0 ? (
          <div className="ns-studio-card rounded-3xl border-dashed p-12 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-semibold text-[#0F1D2E] dark:text-white">
              No matching open projects found
            </h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
              Adjust your search terms or switch between global and campus projects to discover new briefs.
            </p>
            {isAuthenticated && (
              <Link
                href="/client/post-job"
                className="inline-flex items-center justify-center rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-5 py-2 text-xs font-semibold text-white shadow-xs transition"
              >
                Post the first project
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="ns-studio-card rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-700 dark:text-slate-300 font-medium">
                          <Globe2 className="w-3 h-3" />
                          {job.visibilityScope === 'CAMPUS'
                            ? job.university?.shortCode || 'Campus'
                            : 'Global'}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{job.category}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500 dark:text-slate-400">{job.experienceLevel}</span>
                      </div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                        {job.title}
                      </h2>
                    </div>

                    {job.match && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0 tabular-nums">
                        <Sparkles className="w-3 h-3" /> {job.match.score}% match
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {job.description}
                  </p>

                  {job.requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {job.requiredSkills.slice(0, 6).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatMinorCurrency(job.budgetMinMinor, job.currency)} –{' '}
                      {formatMinorCurrency(job.budgetMaxMinor, job.currency)}
                    </div>
                    <div className="flex items-center gap-3">
                      <span>{job.contractType}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {job.estimatedDuration || 'Flexible'}
                      </span>
                      <span>{job.proposalCount} proposals</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {(() => {
                      const isSaved = savedJobIds.has(job.id);
                      const isOwnJob = Boolean(
                        user?.id && (job.clientId === user.id || job.client?.id === user.id),
                      );
                      const appliedStatus = appliedJobMap[job.id];
                      const isClientMode = user?.activeWorkspaceMode === 'CLIENT';
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveJob(job.id)}
                            aria-label={isSaved ? `Unsave ${job.title}` : `Save ${job.title}`}
                            aria-pressed={isSaved}
                            className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                              isSaved
                                ? 'border-[#0F9D68] bg-[#DCFCEB] text-[#0F6E4A]'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${
                                isSaved ? 'fill-[#0F9D68] text-[#0F9D68]' : ''
                              }`}
                            />
                          </button>

                          {!isAuthenticated ? (
                            <Link
                              href="/sign-in?redirect=/find-work"
                              className="rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                            >
                              Sign in to apply
                            </Link>
                          ) : isOwnJob ? (
                            <Link
                              href="/client/proposals"
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#DCFCEB] px-3.5 py-2 text-xs font-semibold text-[#0F6E4A] hover:bg-emerald-100/70 transition-colors"
                            >
                              Your job post · Review applicants
                            </Link>
                          ) : appliedStatus ? (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F9D68]/30 bg-[#DCFCEB] px-3.5 py-2 text-xs font-semibold text-[#0F6E4A]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {appliedStatus === 'ACCEPTED'
                                ? 'Hired'
                                : appliedStatus === 'SHORTLISTED'
                                  ? 'Shortlisted'
                                  : 'Proposal sent'}
                            </span>
                          ) : isClientMode ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await switchWorkspaceMode('FREELANCER').catch(() => null);
                                setBidRupees(
                                  String(Math.max(100, Math.round(job.budgetMinMinor / 100))),
                                );
                                setApplyingJob(job);
                              }}
                              className="rounded-xl border border-zinc-300 bg-white hover:border-[#0F9D68] hover:text-[#0F6E4A] px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                            >
                              Switch to Freelancer &amp; apply
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setBidRupees(
                                  String(Math.max(100, Math.round(job.budgetMinMinor / 100))),
                                );
                                setApplyingJob(job);
                              }}
                              className="rounded-xl bg-[#0F9D68] hover:bg-[#0C8558] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                            >
                              Submit proposal
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : talent.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-medium text-slate-900 dark:text-white">
            No public freelancer profiles match those filters yet
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Specialists who complete their profile appear here automatically without exposing private contact info.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {talent.map((person) => (
            <article
              key={person.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CircleAvatar
                    src={person.user.avatarUrl}
                    name={person.user.fullName}
                    sizeClass="h-10 w-10 text-xs"
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                      {person.user.fullName}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                      {person.headline || 'Verified Specialist'}
                    </p>
                  </div>
                </div>
                {person.kycStatus === 'VERIFIED' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {person.skills.slice(0, 5).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-700 dark:text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMinorCurrency(person.hourlyRateMinor, person.currency)}/hr
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {person.completedJobs} completed ·{' '}
                  {person.averageRating > 0
                    ? `${person.averageRating.toFixed(1)} ★`
                    : 'New'}
                </span>
              </div>
              {person.user.university && (
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {person.user.university.name}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleOpenTalentDetail(person)}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  View profile
                </button>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await workflowV2Service.startPreHireChat(person.userId);
                        router.push(`/chat?channel=${encodeURIComponent(res.channelId)}`);
                      } catch (err) {
                        toast.error(getApiErrorMessage(err, 'Could not start pre-hire chat.'));
                      }
                    }}
                    className="rounded-xl bg-[#0F9D68] hover:bg-[#0C8558] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Message
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleSaveTalent(person)}
                  aria-label={`Save ${person.user.fullName}`}
                  aria-pressed={savedTalentIds.has(person.userId)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    savedTalentIds.has(person.userId)
                      ? 'border-[#0F9D68] bg-[#DCFCEB] text-[#0F6E4A]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      savedTalentIds.has(person.userId) ? 'fill-[#0F9D68] text-[#0F9D68]' : ''
                    }`}
                  />
                  {savedTalentIds.has(person.userId) ? 'Saved' : 'Save'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Specialist Detail Modal */}
      {viewingTalent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <CircleAvatar
                  src={viewingTalent.user.avatarUrl}
                  name={viewingTalent.user.fullName}
                  sizeClass="h-12 w-12 text-sm"
                />
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    {viewingTalent.user.fullName}
                    {viewingTalent.kycStatus === 'VERIFIED' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="w-3 h-3" /> KYC Verified
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {viewingTalent.headline} · {viewingTalent.experienceLevel} ·{' '}
                    {viewingTalent.availability}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingTalent(null)}
                aria-label="Close specialist profile"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {viewingTalent.bio && (
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {viewingTalent.bio}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-slate-500">Hourly rate</p>
                <p className="font-semibold mt-0.5 tabular-nums">
                  {formatMinorCurrency(viewingTalent.hourlyRateMinor, viewingTalent.currency)}/hr
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-slate-500">Completed jobs</p>
                <p className="font-semibold mt-0.5 tabular-nums">{viewingTalent.completedJobs}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-slate-500">Average rating</p>
                <p className="font-semibold mt-0.5 tabular-nums">
                  {viewingTalent.averageRating.toFixed(1)} ★
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {viewingTalent.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-700 dark:text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {Array.isArray(viewingTalent.portfolioItems) && viewingTalent.portfolioItems.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Featured Portfolio Case Studies
                </p>
                <div className="space-y-2">
                  {(viewingTalent.portfolioItems as Array<Record<string, unknown>>).map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs space-y-1"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {String(item.title || 'Project Showcase')}
                      </p>
                      {typeof item.summary === 'string' && item.summary && (
                        <p className="text-slate-600 dark:text-slate-400">{item.summary}</p>
                      )}
                      {typeof item.url === 'string' && item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline inline-block"
                        >
                          {item.url}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                href={`/u/${encodeURIComponent(viewingTalent.profileSlug || viewingTalent.user.username || viewingTalent.userId)}`}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Open Full Portfolio →
              </Link>
              <button
                type="button"
                onClick={() => handleToggleSaveTalent(viewingTalent)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                {savedTalentIds.has(viewingTalent.userId)
                  ? 'Saved in shortlist'
                  : 'Save specialist'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proposal Submission Modal */}
      {applyingJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitProposal}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Submit proposal
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {applyingJob.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Proposed amount ({applyingJob.currency})</span>
                <input
                  type="number"
                  min={10}
                  required
                  value={bidRupees}
                  onChange={(e) => setBidRupees(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Delivery timeline (days)</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Cover letter & execution plan</span>
              <textarea
                rows={5}
                required
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Outline relevant deliverables, technical approach, and milestones..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? 'Submitting...' : 'Send proposal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
