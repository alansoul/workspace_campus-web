'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  FolderKanban,
  Layers,
  LifeBuoy,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatMinorCurrency, getApiErrorMessage } from '@/features/freelance/services/northstar.service';
import { adminControlService } from '../services/admin-control.service';
import {
  AdminCard,
  AdminEmptyState,
  AdminReasonModal,
  AdminSectionHeader,
  AdminSlideOverDrawer,
  AdminStatusBadge,
} from './AdminPrimitives';

export function AdminJobsModerationView() {
  const [jobs, setJobs] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [modalTarget, setModalTarget] = useState<{ id: string; title: string; isMod: boolean } | null>(null);

  const loadJobs = useCallback(async () => {
    const list = await adminControlService
      .listJobs({ search: search.trim() || undefined, status })
      .catch(() => []);
    setJobs(list);
  }, [search, status]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listJobs({ search: search.trim() || undefined, status })
      .then((list) => {
        if (mounted) setJobs(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [search, status]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Jobs & Project Listings"
        subtitle="Inspect marketplace project briefs, visibility scope, and moderate policy violations with full audit trail."
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job title or category..."
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none w-52"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Job status filter"
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
            >
              <option value="ALL">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        }
      />

      {jobs.length === 0 ? (
        <AdminEmptyState
          title="No jobs match this filter"
          description="Published campus and global project briefs will appear here for moderation."
        />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {jobs.map((j) => {
            const client = (j.client as Record<string, string> | undefined) ?? {};
            const isMod = Boolean(j.isModerated);
            return (
              <div key={String(j.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-[#666666] shrink-0" />
                    <p className="font-semibold text-[#101010] dark:text-white truncate">
                      {String(j.title)}
                    </p>
                    <AdminStatusBadge status={isMod ? 'MODERATED' : String(j.status)} />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-1">
                    {String(j.category)} · {String(j.visibilityScope)} · Client: {client.fullName || 'Client'} ·{' '}
                    {formatMinorCurrency(j.budgetMinMinor as string | number)}–
                    {formatMinorCurrency(j.budgetMaxMinor as string | number)} · {String(j.proposalCount ?? 0)} proposals
                  </p>
                  {j.moderationReason ? (
                    <p className="text-[11px] text-rose-600 mt-0.5">
                      Moderation note: {String(j.moderationReason)}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({ id: String(j.id), title: String(j.title), isMod })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    isMod
                      ? 'bg-emerald-600 text-white'
                      : 'border border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300'
                  }`}
                >
                  {isMod ? 'Restore Listing' : 'Moderate / Hide'}
                </button>
              </div>
            );
          })}
        </AdminCard>
      )}

      {modalTarget && (
        <AdminReasonModal
          open
          title={modalTarget.isMod ? 'Restore Job Listing' : 'Moderate Job Listing'}
          description={`Listing: ${modalTarget.title}`}
          confirmLabel={modalTarget.isMod ? 'Restore' : 'Hide Listing'}
          tone={modalTarget.isMod ? 'dark' : 'danger'}
          onConfirm={async (reason) => {
            await adminControlService.moderateMarketplaceEntity({
              entityType: 'JOB',
              entityId: modalTarget.id,
              action: modalTarget.isMod ? 'RESTORE' : 'MODERATE',
              reason,
            });
            toast.success(modalTarget.isMod ? 'Job restored.' : 'Job moderated.');
            await loadJobs();
          }}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}

export function AdminServicesModerationView() {
  const [services, setServices] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [modalTarget, setModalTarget] = useState<{ id: string; title: string; isMod: boolean } | null>(null);

  const loadServices = useCallback(async () => {
    const list = await adminControlService
      .listServices({ search: search.trim() || undefined, status })
      .catch(() => []);
    setServices(list);
  }, [search, status]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listServices({ search: search.trim() || undefined, status })
      .then((list) => {
        if (mounted) setServices(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [search, status]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Services & Package Listings"
        subtitle="Audit seller service packages, pricing tiers, and suspend policy-violating listings."
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none w-52"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Service status filter"
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="MODERATED">Moderated</option>
            </select>
          </div>
        }
      />

      {services.length === 0 ? (
        <AdminEmptyState
          title="No services match this filter"
          description="Published seller services and 3-tier packages will appear here."
        />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {services.map((svc) => {
            const seller = (svc.seller as Record<string, string> | undefined) ?? {};
            const isMod = Boolean(svc.isModerated) || String(svc.status) === 'MODERATED';
            return (
              <div key={String(svc.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#666666] shrink-0" />
                    <p className="font-semibold text-[#101010] dark:text-white truncate">
                      {String(svc.title)}
                    </p>
                    <AdminStatusBadge status={isMod ? 'MODERATED' : String(svc.status)} />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-1">
                    {String(svc.category)} · Seller: {seller.fullName || seller.email || String(svc.sellerId)} · Starts{' '}
                    {formatMinorCurrency(svc.startingPriceMinor as string | number)} · {String(svc.orderCount ?? 0)} orders
                  </p>
                  {svc.moderationReason ? (
                    <p className="text-[11px] text-rose-600 mt-0.5">
                      Moderation note: {String(svc.moderationReason)}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({ id: String(svc.id), title: String(svc.title), isMod })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    isMod
                      ? 'bg-emerald-600 text-white'
                      : 'border border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300'
                  }`}
                >
                  {isMod ? 'Restore Service' : 'Suspend Service'}
                </button>
              </div>
            );
          })}
        </AdminCard>
      )}

      {modalTarget && (
        <AdminReasonModal
          open
          title={modalTarget.isMod ? 'Restore Service Listing' : 'Suspend Service Listing'}
          description={`Service: ${modalTarget.title}`}
          confirmLabel={modalTarget.isMod ? 'Restore' : 'Suspend Service'}
          tone={modalTarget.isMod ? 'dark' : 'danger'}
          onConfirm={async (reason) => {
            await adminControlService.moderateMarketplaceEntity({
              entityType: 'SERVICE',
              entityId: modalTarget.id,
              action: modalTarget.isMod ? 'RESTORE' : 'MODERATE',
              reason,
            });
            toast.success(modalTarget.isMod ? 'Service restored.' : 'Service suspended.');
            await loadServices();
          }}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}

export function AdminCategoriesAndSkillsView({ actorRole }: { actorRole?: string }) {
  const [categories, setCategories] = useState<Array<Record<string, unknown>>>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [skillsCsv, setSkillsCsv] = useState('');
  const isPlatformAdmin = actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN';

  const loadCategories = useCallback(async () => {
    const list = await adminControlService.listCategories().catch(() => []);
    setCategories(list);
  }, []);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listCategories()
      .then((list) => {
        if (mounted) setCategories(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await adminControlService.upsertCategory({
        name: name.trim(),
        description: description.trim() || undefined,
        skills: skillsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setName('');
      setDescription('');
      setSkillsCsv('');
      toast.success('Category & skills saved.');
      await loadCategories();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not save category.'));
    }
  };

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="Categories & Skills Taxonomy"
        subtitle="Manage structured marketplace categories and indexed skill tags."
      />

      {isPlatformAdmin && (
        <AdminCard className="p-5">
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name"
              className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
              className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
            />
            <input
              type="text"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              placeholder="Skills comma-separated"
              className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-4 py-2 font-semibold text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add / Update Category
            </button>
          </form>
        </AdminCard>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const skills = (cat.skills as Array<Record<string, string>> | undefined) ?? [];
          const counts = (cat._count as Record<string, number> | undefined) ?? {};
          return (
            <AdminCard key={String(cat.id)} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm flex items-center gap-1.5">
                  <FolderKanban className="w-4 h-4" /> {String(cat.name)}
                </h3>
                <span className="text-[11px] text-[#858585]">{counts.jobs ?? 0} jobs</span>
              </div>
              {cat.description ? (
                <p className="text-[#666666] dark:text-slate-400">{String(cat.description)}</p>
              ) : null}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {skills.map((sk) => (
                  <span
                    key={sk.id}
                    className="rounded-full bg-[#F5F5F5] dark:bg-slate-800 border border-[#E6E6E6] dark:border-slate-700 px-2.5 py-0.5 text-[11px]"
                  >
                    {sk.name}
                  </span>
                ))}
              </div>
            </AdminCard>
          );
        })}
      </div>
    </div>
  );
}

export function AdminReviewsAndPortfolioView() {
  const [tab, setTab] = useState<'REVIEWS' | 'PORTFOLIOS'>('REVIEWS');
  const [reviews, setReviews] = useState<Array<Record<string, unknown>>>([]);
  const [portfolios, setPortfolios] = useState<Array<Record<string, unknown>>>([]);
  const [modalTarget, setModalTarget] = useState<{
    type: 'REVIEW' | 'PORTFOLIO';
    id: string;
    label: string;
    isMod: boolean;
  } | null>(null);

  const loadAll = useCallback(async () => {
    const [revs, ports] = await Promise.all([
      adminControlService.listReviews().catch(() => []),
      adminControlService.listPortfolios().catch(() => []),
    ]);
    setReviews(revs);
    setPortfolios(ports);
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      adminControlService.listReviews().catch(() => []),
      adminControlService.listPortfolios().catch(() => []),
    ]).then(([revs, ports]) => {
      if (!mounted) return;
      setReviews(revs);
      setPortfolios(ports);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Portfolio & Reputation Moderation"
        subtitle="Hide abusive or fraudulent reviews (recalculating user average ratings automatically) and moderate portfolio items."
        actions={
          <div className="inline-flex rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab('REVIEWS')}
              className={`rounded-full px-3.5 py-1 font-semibold cursor-pointer ${
                tab === 'REVIEWS' ? 'bg-[#D4FF52] text-[#101010]' : 'text-[#666666]'
              }`}
            >
              Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('PORTFOLIOS')}
              className={`rounded-full px-3.5 py-1 font-semibold cursor-pointer ${
                tab === 'PORTFOLIOS' ? 'bg-[#D4FF52] text-[#101010]' : 'text-[#666666]'
              }`}
            >
              Portfolios ({portfolios.length})
            </button>
          </div>
        }
      />

      {tab === 'REVIEWS' ? (
        reviews.length === 0 ? (
          <AdminEmptyState title="No reviews found" description="Submitted contract reviews appear here." />
        ) : (
          <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
            {reviews.map((rev) => {
              const isMod = Boolean(rev.isModerated);
              const author = (rev.author as Record<string, string> | undefined) ?? {};
              const target = (rev.targetUser as Record<string, string> | undefined) ?? {};
              return (
                <div key={String(rev.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      <span className="font-semibold">
                        {String(rev.rating)}/5 ★ · {author.fullName || 'Author'} → {target.fullName || 'Recipient'}
                      </span>
                      <AdminStatusBadge status={isMod ? 'MODERATED' : 'ACTIVE'} />
                    </div>
                    <p className="text-[#666666] dark:text-slate-400 mt-1">{String(rev.comment)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        type: 'REVIEW',
                        id: String(rev.id),
                        label: `${rev.rating}/5 review`,
                        isMod,
                      })
                    }
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      isMod ? 'bg-emerald-600 text-white' : 'border border-rose-300 text-rose-700'
                    }`}
                  >
                    {isMod ? 'Restore' : 'Hide Review'}
                  </button>
                </div>
              );
            })}
          </AdminCard>
        )
      ) : portfolios.length === 0 ? (
        <AdminEmptyState title="No portfolio projects" description="Published freelancer showcase projects appear here." />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {portfolios.map((port) => {
            const isMod = Boolean(port.isModerated);
            const owner = (port.owner as Record<string, string> | undefined) ?? {};
            return (
              <div key={String(port.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{String(port.title)}</span>
                    <AdminStatusBadge status={isMod ? 'MODERATED' : 'ACTIVE'} />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5">
                    By {owner.fullName || owner.email || String(port.userId)} · {String(port.category)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({
                      type: 'PORTFOLIO',
                      id: String(port.id),
                      label: String(port.title),
                      isMod,
                    })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    isMod ? 'bg-emerald-600 text-white' : 'border border-rose-300 text-rose-700'
                  }`}
                >
                  {isMod ? 'Restore' : 'Hide Item'}
                </button>
              </div>
            );
          })}
        </AdminCard>
      )}

      {modalTarget && (
        <AdminReasonModal
          open
          title={`${modalTarget.isMod ? 'Restore' : 'Moderate'} ${modalTarget.type}`}
          description={modalTarget.label}
          confirmLabel={modalTarget.isMod ? 'Restore' : 'Confirm Hide'}
          tone={modalTarget.isMod ? 'dark' : 'danger'}
          onConfirm={async (reason) => {
            await adminControlService.moderateMarketplaceEntity({
              entityType: modalTarget.type,
              entityId: modalTarget.id,
              action: modalTarget.isMod ? 'RESTORE' : 'MODERATE',
              reason,
            });
            toast.success('Moderation updated.');
            await loadAll();
          }}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}

export function AdminReportedContentView() {
  const [reports, setReports] = useState<Array<Record<string, unknown>>>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalTarget, setModalTarget] = useState<{
    id: string;
    nextStatus: 'UNDER_REVIEW' | 'ACTIONED' | 'DISMISSED';
    reason: string;
  } | null>(null);

  const loadReports = useCallback(async () => {
    const list = await adminControlService.listReports(statusFilter).catch(() => []);
    setReports(list);
  }, [statusFilter]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listReports(statusFilter)
      .then((list) => {
        if (mounted) setReports(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [statusFilter]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Reported Content Queue"
        subtitle="Triage user-submitted abuse, spam, or policy violation reports with resolution notes."
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Report status filter"
            className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
          >
            <option value="ALL">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="UNDER_REVIEW">Under review</option>
            <option value="ACTIONED">Actioned</option>
            <option value="DISMISSED">Dismissed</option>
          </select>
        }
      />

      {reports.length === 0 ? (
        <AdminEmptyState
          title="Report queue clear"
          description="Submitted content & user reports will appear here."
        />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {reports.map((rep) => {
            const reporter = (rep.reporter as Record<string, string> | undefined) ?? {};
            return (
              <div key={String(rep.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span className="font-semibold">
                      {String(rep.entityType)} · {String(rep.reason)}
                    </span>
                    <AdminStatusBadge status={String(rep.status)} />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5">
                    Reported by {reporter.fullName || reporter.email || String(rep.reporterId)} · Target ID{' '}
                    {String(rep.entityId).slice(0, 8)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        id: String(rep.id),
                        nextStatus: 'ACTIONED',
                        reason: String(rep.reason),
                      })
                    }
                    className="rounded-full bg-[#101010] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    Mark Actioned
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        id: String(rep.id),
                        nextStatus: 'DISMISSED',
                        reason: String(rep.reason),
                      })
                    }
                    className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            );
          })}
        </AdminCard>
      )}

      {modalTarget && (
        <AdminReasonModal
          open
          title={`Update Report → ${modalTarget.nextStatus}`}
          description={modalTarget.reason}
          confirmLabel="Save Decision"
          onConfirm={async (resolutionNote) => {
            await adminControlService.updateReport(modalTarget.id, {
              status: modalTarget.nextStatus,
              resolutionNote,
            });
            toast.success('Report updated.');
            await loadReports();
          }}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}

export function AdminContractsInspectorView() {
  const [contracts, setContracts] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listContracts({ status, search: search.trim() || undefined })
      .then((list) => {
        if (mounted) setContracts(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [search, status]);

  const openContract = async (id: string) => {
    try {
      const res = await adminControlService.getContractDetail(id);
      setDetail(res);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not load contract details.'));
    }
  };

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Contracts & Milestones Inspector"
        subtitle="Read-only operational overview of agreements, milestones, deliverables, and escrow state."
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contract title..."
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none w-52"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Contract status filter"
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
            >
              <option value="ALL">All contracts</option>
              <option value="ACTIVE">Active</option>
              <option value="DISPUTED">Disputed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        }
      />

      {contracts.length === 0 ? (
        <AdminEmptyState
          title="No contracts match"
          description="Active and completed client-freelancer contracts will appear here."
        />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {contracts.map((c) => {
            const client = (c.client as Record<string, string> | undefined) ?? {};
            const freelancer = (c.freelancer as Record<string, string> | undefined) ?? {};
            const milestones = (c.milestones as Array<Record<string, unknown>> | undefined) ?? [];
            return (
              <div key={String(c.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[#666666]" />
                    <span className="font-semibold text-[#101010] dark:text-white truncate">
                      {String(c.title)}
                    </span>
                    <AdminStatusBadge status={String(c.status)} />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-1">
                    Client: {client.fullName} · Freelancer: {freelancer.fullName} ·{' '}
                    {formatMinorCurrency(c.agreedPriceMinor as string | number, String(c.currency || 'INR'))} ·{' '}
                    {milestones.length} milestones
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openContract(String(c.id))}
                  className="rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-3.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Inspect Contract
                </button>
              </div>
            );
          })}
        </AdminCard>
      )}

      <AdminSlideOverDrawer
        open={Boolean(detail)}
        title={String(detail?.title || 'Contract Details')}
        subtitle={
          detail
            ? `${String((detail.client as Record<string, string> | undefined)?.fullName || '')} ↔ ${String((detail.freelancer as Record<string, string> | undefined)?.fullName || '')}`
            : undefined
        }
        onClose={() => setDetail(null)}
      >
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <AdminStatusBadge status={String(detail.status)} />
              <span className="font-semibold tabular-nums">
                {formatMinorCurrency(
                  detail.agreedPriceMinor as string | number,
                  String(detail.currency || 'INR'),
                )}
              </span>
              <span className="text-[#858585]">
                Fee: {Number(detail.commissionBps ?? 1000) / 100}%
              </span>
            </div>

            <div className="space-y-2">
              <p className="font-semibold">Milestones</p>
              {((detail.milestones as Array<Record<string, unknown>> | undefined) ?? []).map((ms) => (
                <div
                  key={String(ms.id)}
                  className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-3 space-y-1"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">{String(ms.title)}</span>
                    <AdminStatusBadge status={String(ms.status)} />
                  </div>
                  <p className="tabular-nums text-[#666666]">
                    {formatMinorCurrency(ms.amountMinor as string | number, String(ms.currency || 'INR'))}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </AdminSlideOverDrawer>
    </div>
  );
}

export function AdminSupportTicketsView() {
  const [tickets, setTickets] = useState<Array<Record<string, unknown>>>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const loadTickets = useCallback(async () => {
    const list = await adminControlService.listTickets(statusFilter).catch(() => []);
    setTickets(list);
  }, [statusFilter]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listTickets(statusFilter)
      .then((list) => {
        if (mounted) setTickets(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [statusFilter]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Support Tickets & Escalations"
        subtitle="Manage user support requests, assign priority, and record verified resolution notes."
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Ticket status filter"
            className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
          >
            <option value="ALL">All tickets</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>
        }
      />

      {tickets.length === 0 ? (
        <AdminEmptyState
          title="No support tickets found"
          description="Submitted user support tickets will appear here for staff triage."
        />
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => {
            const id = String(t.id);
            const requester = (t.requester as Record<string, string> | undefined) ?? {};
            return (
              <AdminCard key={id} className="p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LifeBuoy className="w-4 h-4 text-[#101010] dark:text-[#D4FF52]" />
                    <span className="font-semibold text-sm">{String(t.subject)}</span>
                    <AdminStatusBadge status={String(t.status)} />
                    <AdminStatusBadge status={String(t.priority)} />
                  </div>
                  <span className="text-[11px] text-[#858585]">
                    {requester.fullName || requester.email || String(t.requesterId)}
                  </span>
                </div>
                <p className="text-[#666666] dark:text-slate-400">{String(t.description)}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    value={notes[id] ?? String(t.resolutionNotes || '')}
                    onChange={(e) => setNotes((p) => ({ ...p, [id]: e.target.value }))}
                    placeholder="Resolution note..."
                    className="flex-1 min-w-[200px] rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-1.5"
                  />
                  {(['IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((nextStatus) => (
                    <button
                      key={nextStatus}
                      type="button"
                      onClick={async () => {
                        try {
                          await adminControlService.updateTicket(id, {
                            status: nextStatus,
                            resolutionNotes: (notes[id] ?? '').trim() || undefined,
                          });
                          toast.success(`Ticket marked ${nextStatus}.`);
                          await loadTickets();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Failed to update ticket.'));
                        }
                      }}
                      className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3 py-1 font-semibold hover:bg-[#101010] hover:text-white transition cursor-pointer"
                    >
                      {nextStatus.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </AdminCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
