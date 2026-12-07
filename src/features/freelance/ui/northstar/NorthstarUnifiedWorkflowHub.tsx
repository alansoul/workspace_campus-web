'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Compass,
  Globe2,
  GraduationCap,
  Grid,
  LayoutDashboard,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { UNIVERSAL_WORK_CATEGORIES } from '../../constants/workCategories';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import {
  formatDisplayMoney,
  workflowV2Service,
  type DisplayCurrency,
  type ServiceListingItem,
} from '../../services/workflowV2.service';
import type { MarketplaceJob, SavedTalentEntry } from '../../types/northstar.types';
import { PublicMarketplaceView } from './PublicMarketplaceView';
import { ServicesMarketplacePanel } from './ServicesMarketplacePanel';
import {
  PastelDesktopIconRail,
  PastelEditorialHero,
  PastelKpiCard,
} from './PastelStudioPrimitives';

type MarketplaceSection =
  | 'explore'
  | 'browse-services'
  | 'find-talent'
  | 'browse-jobs'
  | 'categories'
  | 'saved';

const MARKETPLACE_NAV: Array<{
  id: MarketplaceSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}> = [
  { id: 'explore', label: 'Explore', icon: Sparkles },
  { id: 'browse-services', label: 'Browse Services', icon: ShoppingBag, badge: '3-TIER' },
  { id: 'find-talent', label: 'Find Talent', icon: Users },
  { id: 'browse-jobs', label: 'Browse Jobs', icon: Compass },
  { id: 'categories', label: 'Categories', icon: Grid },
  { id: 'saved', label: 'Saved Items', icon: Bookmark },
];

/**
 * Shared Public Discovery & Shopping Marketplace at `/freelance`.
 * Dedicated strictly to discovering 3-tier Services, verified Talent, Open Project Briefs,
 * Categories, and Saved discovery items — with direct workspace routing for work execution.
 */
export function NorthstarUnifiedWorkflowHub() {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [section, setSection] = useState<MarketplaceSection>('explore');
  const [currency, setCurrency] = useState<DisplayCurrency>('INR');
  const [scope, setScope] = useState<'GLOBAL' | 'CAMPUS_ONLY'>('GLOBAL');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [savedServices, setSavedServices] = useState<ServiceListingItem[]>([]);
  const [savedJobs, setSavedJobs] = useState<Array<{ id: string; job: MarketplaceJob }>>([]);
  const [savedTalent, setSavedTalent] = useState<SavedTalentEntry[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const loadSavedDiscovery = useCallback(async (showSpinner = false) => {
    if (!user?.id) return;
    if (showSpinner) setLoadingSaved(true);
    try {
      const [svcs, jobs, talent] = await Promise.all([
        workflowV2Service.listSavedServices().catch(() => []),
        northstarService.listSavedJobs().catch(() => []),
        northstarService.listSavedTalent().catch(() => []),
      ]);
      setSavedServices(svcs);
      setSavedJobs(jobs);
      setSavedTalent(talent);
    } finally {
      if (showSpinner) setLoadingSaved(false);
    }
  }, [user?.id]);

  useEffect(() => {
    let mounted = true;
    if (!user?.id) return;
    Promise.all([
      workflowV2Service.listSavedServices().catch(() => []),
      northstarService.listSavedJobs().catch(() => []),
      northstarService.listSavedTalent().catch(() => []),
    ]).then(([svcs, jobs, talent]) => {
      if (!mounted) return;
      setSavedServices(svcs);
      setSavedJobs(jobs);
      setSavedTalent(talent);
    });
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const savedTotal = savedServices.length + savedJobs.length + savedTalent.length;
  const manageWorkHref =
    user?.activeWorkspaceMode === 'CLIENT'
      ? '/client/dashboard'
      : user?.activeWorkspaceMode === 'AGENCY'
        ? '/agency'
        : '/workspace';

  const openWorkspaceIntent = async (targetRole: 'FREELANCER' | 'CLIENT', href: string) => {
    try {
      await switchWorkspaceMode(targetRole);
    } catch {
      // Preserve navigation even if mode endpoint returns transiently
    }
    router.push(href);
  };

  const railItems = [
    {
      id: 'explore',
      label: 'Explore Marketplace',
      icon: Sparkles,
      active: section === 'explore',
      onClick: () => setSection('explore'),
    },
    {
      id: 'browse-services',
      label: 'Browse Services',
      icon: ShoppingBag,
      active: section === 'browse-services',
      onClick: () => setSection('browse-services'),
    },
    {
      id: 'find-talent',
      label: 'Find Talent',
      icon: Users,
      active: section === 'find-talent',
      onClick: () => setSection('find-talent'),
    },
    {
      id: 'browse-jobs',
      label: 'Browse Jobs',
      icon: Compass,
      active: section === 'browse-jobs',
      onClick: () => setSection('browse-jobs'),
    },
    {
      id: 'saved',
      label: 'Saved Items',
      icon: Bookmark,
      active: section === 'saved',
      onClick: () => setSection('saved'),
    },
    {
      id: 'manage-work',
      label: 'Manage Work',
      icon: LayoutDashboard,
      href: manageWorkHref,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      href: '/chat',
    },
  ];

  return (
    <div className="ns-studio-backdrop min-h-[calc(100vh-56px)] text-[#0F1D2E] dark:text-slate-100 transition-colors">
      <div className="flex min-h-[calc(100vh-56px)]">
        <PastelDesktopIconRail items={railItems} />

        <div className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-12 space-y-6">
            <PastelEditorialHero
              title="Northstar Marketplace"
              badge="Services · Jobs · Talent"
              subtitle="Discover 3-tier services, open project briefs, and verified specialists across your campus and globally."
              actions={
                <>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1 rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/90 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#0F1D2E] dark:text-slate-100 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    ← Dashboard
                  </Link>

                  <div className="inline-flex rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 p-0.5 text-xs shadow-2xs backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={() => setScope('GLOBAL')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                        scope === 'GLOBAL'
                          ? 'bg-[#0F1D2E] text-white dark:bg-white dark:text-[#0F1D2E] shadow-2xs'
                          : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
                      }`}
                    >
                      <Globe2 className="h-3.5 w-3.5" /> Global
                    </button>
                    <button
                      type="button"
                      onClick={() => setScope('CAMPUS_ONLY')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                        scope === 'CAMPUS_ONLY'
                          ? 'bg-[#0F1D2E] text-white dark:bg-white dark:text-[#0F1D2E] shadow-2xs'
                          : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
                      }`}
                    >
                      <GraduationCap className="h-3.5 w-3.5" /> My Campus
                    </button>
                  </div>

                  <select
                    aria-label="Display currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
                    className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 outline-none focus:border-[#0F9D68] shadow-2xs"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => void openWorkspaceIntent('FREELANCER', '/workspace')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0F9D68] to-[#0D9488] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition cursor-pointer"
                  >
                    Start Selling <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void openWorkspaceIntent('CLIENT', '/client/dashboard')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1D2E] hover:bg-[#192D45] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition cursor-pointer"
                  >
                    Hire Talent <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              }
            />

            <div className="flex flex-col lg:flex-row items-start gap-6">
              {/* Mobile Discovery Pill Bar */}
              <div className="flex w-full gap-1.5 overflow-x-auto pb-1 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {MARKETPLACE_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSection(item.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                        active
                          ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white shadow-sm'
                          : 'border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-[#111827] text-[#334155] dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Clean Marketplace Discovery Sidebar */}
              <aside className="hidden lg:block w-60 shrink-0 space-y-5 lg:sticky lg:top-16">
                <div className="space-y-1">
                  <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#8A94A6] dark:text-slate-500">
                    Marketplace Discovery
                  </p>
                  {MARKETPLACE_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`flex w-full items-center justify-between rounded-full px-3.5 py-2.5 text-left text-[13px] font-medium transition cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(15,157,104,0.45)]'
                            : 'text-[#475569] dark:text-slate-300 hover:bg-white/80 dark:hover:bg-[#111827] hover:text-[#0F1D2E] dark:hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.id === 'saved' && savedTotal > 0 ? (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              active
                                ? 'bg-white/25 text-white'
                                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {savedTotal}
                          </span>
                        ) : item.badge ? (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              active ? 'bg-white/25 text-white' : 'bg-[#0F9D68] text-white'
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* Clear Workspace Entry Card */}
                <div className="ns-studio-card rounded-3xl p-4 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#0F1D2E] dark:text-white">
                      Ready to manage work?
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                      Jump directly to your operational workspace for contracts, orders, or billing.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 text-xs">
                    <Link
                      href={manageWorkHref}
                      className="inline-flex items-center justify-between rounded-full bg-[#0F1D2E] px-3.5 py-2 font-semibold text-white hover:bg-[#192D45] transition"
                    >
                      <span>Manage Work</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => void openWorkspaceIntent('FREELANCER', '/workspace/my-services')}
                      className="rounded-xl border border-[#DDE5F0] dark:border-white/10 bg-white/75 dark:bg-slate-900/60 px-3 py-2 text-left font-medium text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]/50 cursor-pointer"
                    >
                      Sell a 3-Tier Service →
                    </button>
                    <button
                      type="button"
                      onClick={() => void openWorkspaceIntent('CLIENT', '/client/post-job')}
                      className="rounded-xl border border-[#DDE5F0] dark:border-white/10 bg-white/75 dark:bg-slate-900/60 px-3 py-2 text-left font-medium text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]/50 cursor-pointer"
                    >
                      Post a Project Brief →
                    </button>
                  </div>
                </div>
              </aside>

              {/* Main Discovery Stage */}
              <main className="min-w-0 flex-1 space-y-6">
                {section === 'explore' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <PastelKpiCard
                        tone="mint"
                        label="3-Tier Services"
                        value="Explore"
                        sublabel="Ready-to-buy packages"
                        icon={ShoppingBag}
                        onClick={() => setSection('browse-services')}
                      />
                      <PastelKpiCard
                        tone="sky"
                        label="Open Briefs"
                        value="Projects"
                        sublabel="Submit competitive bids"
                        icon={Briefcase}
                        onClick={() => setSection('browse-jobs')}
                      />
                      <PastelKpiCard
                        tone="periwinkle"
                        label="Verified Specialists"
                        value="Talent"
                        sublabel="Campus & global roster"
                        icon={Users}
                        onClick={() => setSection('find-talent')}
                      />
                      <PastelKpiCard
                        tone="lavender"
                        label="Saved Discovery"
                        value={savedTotal}
                        sublabel="Services, jobs & talent"
                        icon={Bookmark}
                        onClick={() => setSection('saved')}
                      />
                    </div>

                    <div className="ns-studio-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#0F1D2E] dark:text-white">
                          Welcome to Northstar Marketplace, {user?.fullName || user?.name || 'Builder'}
                        </h2>
                        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                          Browse ready-to-buy service packages, open project briefs, or verified talent — then manage active work in your dedicated workspace.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSection('browse-jobs')}
                          className="rounded-full bg-[#0F1D2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#192D45] transition cursor-pointer shadow-xs"
                        >
                          Browse Jobs
                        </button>
                        <button
                          type="button"
                          onClick={() => setSection('find-talent')}
                          className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900 px-5 py-2 text-xs font-semibold text-[#0F1D2E] dark:text-slate-200 hover:border-[#0F9D68]/50 transition cursor-pointer"
                        >
                          Find Talent
                        </button>
                        <Link
                          href={manageWorkHref}
                          className="rounded-full border border-[#0F9D68]/40 bg-[#DCFCEB]/60 dark:bg-emerald-500/15 px-5 py-2 text-xs font-semibold text-[#0F6E4A] dark:text-emerald-300 hover:bg-[#DCFCEB] transition"
                        >
                          Manage Work →
                        </Link>
                      </div>
                    </div>

                    <ServicesMarketplacePanel
                      key={`explore-${selectedCategory}`}
                      mode="explore"
                      initialCategory={selectedCategory}
                      currentUserId={user?.id || ''}
                      currency={currency}
                      scope={scope}
                      universityId={user?.universityId}
                      onRefreshCounts={() => void loadSavedDiscovery()}
                    />
                  </div>
                )}

                {section === 'browse-services' && (
                  <ServicesMarketplacePanel
                    key={`browse-${selectedCategory}`}
                    mode="explore"
                    initialCategory={selectedCategory}
                    currentUserId={user?.id || ''}
                    currency={currency}
                    scope={scope}
                    universityId={user?.universityId}
                    onRefreshCounts={() => void loadSavedDiscovery()}
                  />
                )}

                {section === 'find-talent' && (
                  <PublicMarketplaceView
                    initialTab="talent"
                    isAuthenticated
                    onSavedTalentChange={() => void loadSavedDiscovery()}
                  />
                )}

                {section === 'browse-jobs' && (
                  <PublicMarketplaceView
                    initialTab="jobs"
                    isAuthenticated
                    onApplied={() => void loadSavedDiscovery()}
                  />
                )}

                {section === 'categories' && (
                  <div className="space-y-5">
                    <div className="ns-studio-card rounded-3xl p-6">
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1D2E] dark:text-white">
                        Browse Marketplace Categories
                      </h2>
                      <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                        Pick a discipline to filter ready-to-order service packages immediately.
                      </p>
                      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {UNIVERSAL_WORK_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setSelectedCategory(cat);
                              setSection('browse-services');
                            }}
                            className="ns-studio-well rounded-2xl p-4 text-left hover:border-[#0F9D68]/50 transition cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#0F1D2E] dark:text-white group-hover:text-[#0F9D68] transition">
                                {cat}
                              </span>
                              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#0F9D68] transition shrink-0" />
                            </div>
                            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                              Explore verified packages &amp; fixed-price tiers →
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {section === 'saved' && (
                  <div className="space-y-5">
                    <div className="ns-studio-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
                          Saved Marketplace Items ({savedTotal})
                        </h2>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          Services, project briefs, and specialists bookmarked across Northstar Marketplace.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadSavedDiscovery(true)}
                        className="rounded-full border border-[#DDE5F0] dark:border-slate-700 bg-white/85 dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68] cursor-pointer"
                      >
                        Refresh saved
                      </button>
                    </div>

                    {loadingSaved ? (
                      <div className="ns-studio-card rounded-3xl p-10 text-center text-sm text-[#64748B]">
                        Loading saved items...
                      </div>
                    ) : savedTotal === 0 ? (
                      <div className="ns-studio-card rounded-3xl border-dashed p-10 text-center space-y-3">
                        <Bookmark className="mx-auto h-7 w-7 text-[#0F9D68]" />
                        <p className="text-sm font-medium text-[#0F1D2E] dark:text-white">
                          No saved services, jobs, or talent yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => setSection('browse-services')}
                          className="rounded-full bg-[#0F1D2E] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Explore Marketplace
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="ns-studio-card rounded-3xl p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                            Saved Services ({savedServices.length})
                          </h3>
                          {savedServices.length === 0 ? (
                            <p className="text-xs text-[#64748B]">None bookmarked yet.</p>
                          ) : (
                            savedServices.map((svc) => (
                              <div
                                key={svc.id}
                                className="rounded-2xl border border-[#DDE5F0] dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold truncate">{svc.title}</p>
                                  <p className="text-[#64748B]">
                                    From{' '}
                                    {formatDisplayMoney(
                                      svc.packages?.[0]?.priceMinor ?? 0,
                                      currency,
                                    )}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${svc.title}`}
                                  onClick={async () => {
                                    try {
                                      await workflowV2Service.unsaveService(svc.id);
                                      await loadSavedDiscovery();
                                    } catch (err) {
                                      toast.error(getApiErrorMessage(err, 'Could not remove saved service.'));
                                    }
                                  }}
                                  className="text-rose-600 p-1 hover:bg-rose-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="ns-studio-card rounded-3xl p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                            Saved Jobs ({savedJobs.length})
                          </h3>
                          {savedJobs.length === 0 ? (
                            <p className="text-xs text-[#64748B]">None bookmarked yet.</p>
                          ) : (
                            savedJobs.map((item) => (
                              <div
                                key={item.id}
                                className="rounded-2xl border border-[#DDE5F0] dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold truncate">{item.job.title}</p>
                                  <p className="text-[#64748B] tabular-nums">
                                    {formatMinorCurrency(item.job.budgetMinMinor, item.job.currency)}–
                                    {formatMinorCurrency(item.job.budgetMaxMinor, item.job.currency)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${item.job.title}`}
                                  onClick={async () => {
                                    try {
                                      await northstarService.unsaveJob(item.job.id);
                                      await loadSavedDiscovery();
                                    } catch (err) {
                                      toast.error(getApiErrorMessage(err, 'Could not remove saved job.'));
                                    }
                                  }}
                                  className="text-rose-600 p-1 hover:bg-rose-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="ns-studio-card rounded-3xl p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-[#0F1D2E] dark:text-white">
                            Saved Talent ({savedTalent.length})
                          </h3>
                          {savedTalent.length === 0 ? (
                            <p className="text-xs text-[#64748B]">None bookmarked yet.</p>
                          ) : (
                            savedTalent.map((person) => (
                              <div
                                key={person.savedId}
                                className="rounded-2xl border border-[#DDE5F0] dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold truncate">{person.user.fullName}</p>
                                  <p className="text-[#64748B] truncate">{person.headline}</p>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${person.user.fullName}`}
                                  onClick={async () => {
                                    try {
                                      await northstarService.unsaveTalent(person.userId);
                                      await loadSavedDiscovery();
                                    } catch (err) {
                                      toast.error(getApiErrorMessage(err, 'Could not remove saved talent.'));
                                    }
                                  }}
                                  className="text-rose-600 p-1 hover:bg-rose-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </main>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Dock for Marketplace Discovery */}
      <nav
        aria-label="Mobile Marketplace Navigation"
        className="fixed bottom-3 inset-x-3 z-30 lg:hidden rounded-2xl border border-[#DDE5F0] dark:border-white/15 bg-white/92 dark:bg-[#0D1426]/92 px-2 py-1.5 shadow-[0_12px_32px_-8px_rgba(2,6,23,0.35)] backdrop-blur-xl"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'explore' as MarketplaceSection, label: 'Explore', icon: Sparkles },
            { id: 'browse-services' as MarketplaceSection, label: 'Services', icon: ShoppingBag },
            { id: 'find-talent' as MarketplaceSection, label: 'Talent', icon: Users },
            { id: 'browse-jobs' as MarketplaceSection, label: 'Jobs', icon: Compass },
            { id: 'saved' as MarketplaceSection, label: 'Saved', icon: Bookmark },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white shadow-xs'
                    : 'text-[#55637A] dark:text-slate-400 hover:text-[#0F1D2E] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
