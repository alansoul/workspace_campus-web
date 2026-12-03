'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { useMochiConfig } from '@/features/copilot/hooks/useMochiConfig';
import { academicsService } from '@/features/academics/services/academics.service';
import type { CampusNotice } from '@/features/academics/types/academics.types';
import { LinkCampusModal } from './LinkCampusModal';
import type { MochiAction } from '@/features/copilot/types/mochi.types';
import type { AtlasActStatus } from '@/features/copilot/ui/components/AtlasCanvas';
import {
  QUESTION_HISTORY_EVENT,
  WORKSPACE_ACTIVITY_EVENT,
  getWeeklyActivitySeries,
  loadActivityStore,
  loadQuestionHistory,
  recordWorkspaceActivity,
  type ActivityFilter,
  type TrackedQuestionEntry,
  type WeeklyActivityStore,
} from '../utils/activityTracker';
import {
  Compass,
  LayoutGrid,
  Search,
  Sparkles,
  BookOpen,
  Briefcase,
  MessageSquare,
  ShieldAlert,
  Users,
  CheckCircle2,
  ArrowRight,
  SlidersHorizontal,
  Bell,
  ArrowUpRight,
  ShieldCheck,
  TrendingUp,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

const MochiCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/MochiCanvas').then(
      (m) => m.MochiCanvas,
    ),
  { ssr: false },
);

const AtlasCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/AtlasCanvas').then(
      (m) => m.AtlasCanvas,
    ),
  { ssr: false },
);

type CategoryFilter = ActivityFilter;

const COMPANION_ACTIONS: Array<{ id: MochiAction; label: string }> = [
  { id: 'wave_tentacles', label: 'Wave' },
  { id: 'swim_pulse', label: 'Swim' },
  { id: 'celebrate_twirl', label: 'Twirl' },
  { id: 'excited_hop', label: 'Hop' },
];

const ATLAS_QUICK_ACTS: Array<{ id: string; label: string }> = [
  { id: 'wave_bounce', label: '👋 Wave' },
  { id: 'happy_spin', label: '🌪️ Spin' },
  { id: 'love_struck_float', label: '😍 Love' },
  { id: 'victory_backflip', label: '🤸 Backflip' },
  { id: 'random_act', label: '🎲 Surprise Me' },
];

function DashboardContent() {
  const { user, isLoading, sessionError, refreshSession } = useAuthSession();
  const { config: mochiConfig } = useMochiConfig();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'overview' | 'apps'>('overview');
  const [appSearch, setAppSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [notices, setNotices] = useState<CampusNotice[]>([]);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activityStore, setActivityStore] = useState<WeeklyActivityStore>(() =>
    loadActivityStore(),
  );
  const [questionHistory, setQuestionHistory] = useState<TrackedQuestionEntry[]>(() =>
    loadQuestionHistory(),
  );
  const [companionAction, setCompanionAction] = useState<MochiAction>('idle');
  const [companionActionTick, setCompanionActionTick] = useState(0);
  const [atlasAction, setAtlasAction] = useState<string>('idle');
  const [atlasActionTick, setAtlasActionTick] = useState(0);
  const [atlasActName, setAtlasActName] = useState<string>('✨ Ready · 56+ Acts');

  const isAtlasPersona = mochiConfig.persona !== 'mochi';

  const triggerCompanionAction = (action: MochiAction) => {
    setCompanionAction(action);
    setCompanionActionTick((t) => t + 1);
  };

  const triggerAtlasAction = (action: string) => {
    setAtlasAction(action);
    setAtlasActionTick((t) => t + 1);
  };

  const urlWantsModal = searchParams.get('modal') === 'link-campus';
  const modalOpen = urlWantsModal || manualModalOpen;

  const isIndividual =
    Boolean(user) && (user?.accountType === 'INDIVIDUAL' || !user?.universityId);
  const showCampusLinkCta = !isLoading && isIndividual;
  const isAdmin =
    user?.role === 'CAMPUS_ADMIN' ||
    (user?.role as string) === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN';

  const resolvedName = user?.name?.trim() || user?.fullName?.trim() || '';
  const firstName = resolvedName ? resolvedName.split(/\s+/)[0] : '';

  useEffect(() => {
    let active = true;
    if (user && !isIndividual) {
      void academicsService.getNotices().then((items) => {
        if (active) setNotices(items.slice(0, 3));
      });
    }
    return () => {
      active = false;
    };
  }, [user, isIndividual]);

  useEffect(() => {
    const onActivityUpdate = (ev: Event) => {
      const custom = ev as CustomEvent<WeeklyActivityStore>;
      if (custom.detail) {
        setActivityStore(custom.detail);
      } else {
        setActivityStore(loadActivityStore());
      }
    };
    const onQuestionUpdate = (ev: Event) => {
      const custom = ev as CustomEvent<TrackedQuestionEntry[]>;
      if (custom.detail) {
        setQuestionHistory(custom.detail);
      } else {
        setQuestionHistory(loadQuestionHistory());
      }
    };
    window.addEventListener(WORKSPACE_ACTIVITY_EVENT, onActivityUpdate);
    window.addEventListener(QUESTION_HISTORY_EVENT, onQuestionUpdate);
    return () => {
      window.removeEventListener(WORKSPACE_ACTIVITY_EVENT, onActivityUpdate);
      window.removeEventListener(QUESTION_HISTORY_EVENT, onQuestionUpdate);
    };
  }, []);

  const closeModal = () => {
    setManualModalOpen(false);
    if (urlWantsModal) {
      router.replace('/dashboard');
    }
  };

  const apps = [
    {
      id: 'copilot',
      name: 'Atlas AI Copilot',
      category: 'AI' as const,
      label: 'AI Assistant',
      href: '/copilot',
      icon: Sparkles,
      iconSrc: '/icons/mochi.svg',
      accent: 'from-purple-600 to-fuchsia-600',
      badgeBg: 'bg-purple-50 text-purple-700',
      desc: '3D Atlas companion with 56+ choreographed acts, research, timetable & multi-agent workflows.',
    },
    {
      id: 'academics',
      name: 'Academics & Drive',
      category: 'Academics' as const,
      label: 'University',
      href: '/academics',
      icon: BookOpen,
      iconSrc: '/icons/academics.svg',
      accent: 'from-blue-600 to-indigo-600',
      badgeBg: 'bg-blue-50 text-blue-700',
      desc: 'Attendance tracker, PYQ notes repository, exams, profile details, and timetable sync.',
    },
    {
      id: 'chat',
      name: 'Campus Chat',
      category: 'Communication' as const,
      label: 'Channels & Calls',
      href: '/chat',
      icon: MessageSquare,
      iconSrc: '/icons/chat.svg',
      accent: 'from-indigo-600 to-cyan-600',
      badgeBg: 'bg-indigo-50 text-indigo-700',
      desc: 'Verified university channels, direct threads, and LiveKit voice/video rooms.',
    },
    {
      id: 'freelance',
      name: 'Freelance Hub',
      category: 'Marketplace' as const,
      label: 'Escrow Gigs',
      href: '/freelance',
      icon: Briefcase,
      iconSrc: '/icons/freelance.svg',
      accent: 'from-emerald-600 to-teal-600',
      badgeBg: 'bg-emerald-50 text-emerald-700',
      desc: 'Peer bounties, UI/dev sprints, and milestone escrow payouts.',
    },
    {
      id: 'settings',
      name: 'Workspace & AI Studio',
      category: 'AI' as const,
      label: 'Personalize',
      href: '/settings',
      icon: SlidersHorizontal,
      iconSrc: '/icons/settings.svg',
      accent: 'from-slate-700 to-slate-900',
      badgeBg: 'bg-slate-100 text-slate-700',
      desc: 'Customize Atlas 3D avatar, accessories, Mochi fur shaders, lighting & campus links.',
    },
    {
      id: 'admin',
      name: 'Admin Console',
      category: 'Academics' as const,
      label: 'Governance',
      href: '/admin',
      icon: ShieldAlert,
      iconSrc: '/icons/admin-shield.svg',
      accent: 'from-amber-600 to-orange-600',
      badgeBg: 'bg-amber-50 text-amber-700',
      desc: 'University member directory, domain allowlists & notices.',
      adminOnly: true,
    },
  ];

  const visibleApps = apps.filter((app) => {
    if (app.adminOnly && !isAdmin) return false;
    const matchesSearch =
      app.name.toLowerCase().includes(appSearch.toLowerCase()) ||
      app.label.toLowerCase().includes(appSearch.toLowerCase()) ||
      app.desc.toLowerCase().includes(appSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (categoryFilter !== 'All' && app.category !== categoryFilter) return false;
    return true;
  });

  const bars = getWeeklyActivitySeries(categoryFilter, activityStore, {
    noticesCount: notices.length,
    isAdmin,
    isMochiEnabled: mochiConfig.enabled,
  });
  const totalWeeklyEvents = bars.reduce((sum, item) => sum + item.count, 0);
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  })();

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F5F7FB] dark:bg-[#0B0F1A] flex flex-col lg:flex-row text-slate-900 dark:text-slate-100 font-sans antialiased">
      {/* Collapsible Left SaaS Sidebar Rail */}
      <aside
        className={`w-full bg-white dark:bg-[#0F1626] border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800/80 flex lg:flex-col justify-between gap-4 shrink-0 transition-[width] duration-200 ease-out ${
          isSidebarCollapsed ? 'lg:w-20 p-3' : 'lg:w-64 p-4'
        }`}
      >
        <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible">
          <div className="hidden lg:flex items-center justify-between px-1 pb-2">
            {!isSidebarCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Workspace
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer ${
                isSidebarCollapsed ? 'mx-auto' : ''
              }`}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            title="Overview"
            className={`flex items-center gap-3 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0 ${
              isSidebarCollapsed ? 'lg:justify-center px-3' : 'justify-between px-4'
            } ${
              activeTab === 'overview'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Compass className="w-4 h-4 shrink-0" />
              {!isSidebarCollapsed && <span>Overview</span>}
            </span>
            {!isSidebarCollapsed && (
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  activeTab === 'overview'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Live
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apps')}
            title="App Directory"
            className={`flex items-center gap-2.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0 ${
              isSidebarCollapsed ? 'lg:justify-center px-3' : 'px-4'
            } ${
              activeTab === 'apps'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span>App Directory</span>}
          </button>

          {!isSidebarCollapsed && (
            <div className="hidden lg:block pt-4 pb-1 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quick Jump
            </div>
          )}

          {[
            { label: 'Atlas AI Copilot', href: '/copilot', iconSrc: '/icons/mochi.svg', category: 'AI' as const },
            { label: 'Academics & Drive', href: '/academics', iconSrc: '/icons/academics.svg', category: 'Academics' as const },
            { label: 'Campus Chat', href: '/chat', iconSrc: '/icons/chat.svg', category: 'Communication' as const },
            { label: 'Freelance Hub', href: '/freelance', iconSrc: '/icons/freelance.svg', category: 'Marketplace' as const },
            { label: 'Settings & Studio', href: '/settings', iconSrc: '/icons/settings.svg', category: 'AI' as const },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              onClick={() => recordWorkspaceActivity(item.category)}
              className={`hidden lg:flex items-center rounded-2xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white transition ${
                isSidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3.5 py-2'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-slate-950/90 dark:bg-slate-800 p-1 ring-1 ring-slate-200/60 dark:ring-white/10 flex items-center justify-center shrink-0">
                  <Image
                    src={item.iconSrc}
                    alt={item.label}
                    width={18}
                    height={18}
                    className="w-full h-full object-contain"
                  />
                </span>
                {!isSidebarCollapsed && <span>{item.label}</span>}
              </span>
              {!isSidebarCollapsed && <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />}
            </Link>
          ))}
        </div>

        {/* Bottom verification pill — hidden cleanly when collapsed */}
        {!isSidebarCollapsed && !isLoading && (
          <div className="hidden lg:block rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5 space-y-2">
            <div className="flex items-start gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
              <span
                className="line-clamp-2 leading-snug"
                title={
                  !user || isIndividual
                    ? 'Individual Account'
                    : user?.universityName || 'Verified Campus'
                }
              >
                {!user || isIndividual
                  ? 'Individual Account'
                  : user?.universityName || 'Verified Campus'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {!user || isIndividual
                ? 'Link your college email to unlock lecture notes & notices.'
                : 'Domain-isolated campus access is active.'}
            </p>
            {showCampusLinkCta ? (
              <button
                type="button"
                onClick={() => setManualModalOpen(true)}
                className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-1.5 text-[11px] font-semibold text-white transition cursor-pointer"
              >
                Link Campus Email
              </button>
            ) : (
              <Link
                href={isAdmin ? '/admin' : '/settings'}
                className="block text-center w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
              >
                {isAdmin ? 'Open Admin Console' : 'Manage Account'}
              </Link>
            )}
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full space-y-5 sm:space-y-6">
        {/* Top Greeting & Search Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400">
              {isLoading
                ? 'Syncing Workspace...'
                : !user || isIndividual
                  ? 'Global Personal Workspace'
                  : user?.universityName || 'Campus Workspace'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              {isLoading
                ? `${greeting}, welcome back`
                : firstName
                  ? `${greeting}, ${firstName}`
                  : greeting}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Filter modules..."
                className="pl-9 pr-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626] text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-full sm:w-56"
              />
            </div>
            <Link
              href="/copilot"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-200" />
              <span>Ask Atlas AI</span>
            </Link>
          </div>
        </div>

        {/* Session sync recovery notice if backend profile request failed */}
        {!isLoading && !user && sessionError && (
          <div
            role="alert"
            className="rounded-3xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-950/35 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
          >
            <p className="text-xs text-rose-800 dark:text-rose-200 font-medium">
              Could not load your profile from the workspace server ({sessionError}).
            </p>
            <button
              type="button"
              onClick={() => void refreshSession()}
              className="shrink-0 rounded-full bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Campus Verification CTA Banner (for Gmail / Global Personal accounts) */}
        {showCampusLinkCta && (
          <div className="rounded-3xl border border-amber-200/80 dark:border-amber-500/30 bg-linear-to-r from-amber-50 via-orange-50/70 to-amber-50 dark:from-amber-950/35 dark:via-[#151828] dark:to-indigo-950/30 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-xl shadow-2xs shrink-0">
                🎓
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                  Link your university email to unlock Institutional Academics & Drive
                </h2>
                <p className="text-xs text-amber-800/90 dark:text-slate-300 mt-0.5">
                  Use Atlas AI, Freelance Hub & Study Tools globally, or verify a university domain for official timetables & circulars.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setManualModalOpen(true)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] px-4 py-2 text-xs font-semibold text-white shadow-xs transition cursor-pointer"
            >
              <span>Link Campus Email</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Top 4 KPI Bento Strip — 2x2 Grid on Mobile, 4-col on XL Desktop */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition hover:shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                Workspace Tier
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {isIndividual ? 'Global User' : 'Verified Student'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {isIndividual ? 'All global tools active' : user?.universityName}
              </p>
            </div>
          </div>

          <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition hover:shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                {isAtlasPersona ? 'Atlas AI Style' : 'Mochi AI Coat'}
              </span>
              <span
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl border border-white dark:border-slate-700 shadow-xs shrink-0"
                style={{
                  background: isAtlasPersona
                    ? `linear-gradient(135deg, ${mochiConfig.atlasBodyColor}, ${mochiConfig.atlasGlowColor})`
                    : `linear-gradient(135deg, ${mochiConfig.baseColor}, ${mochiConfig.tipColor})`,
                }}
              />
            </div>
            <div className="mt-2.5 sm:mt-3">
              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {isAtlasPersona ? mochiConfig.atlasPresetName : mochiConfig.presetName}
              </div>
              <Link
                href="/settings"
                className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline mt-0.5 inline-block truncate max-w-full"
              >
                Customize AI & shaders →
              </Link>
            </div>
          </div>

          <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition hover:shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                Academics & Notices
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {isIndividual ? 'Planner Ready' : `${notices.length} Recent`}
              </div>
              <Link
                href="/academics"
                className="text-[11px] font-semibold text-blue-600 dark:text-sky-400 hover:underline mt-0.5 inline-block truncate max-w-full"
              >
                Open Academics Hub →
              </Link>
            </div>
          </div>

          <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition hover:shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                Workspace Modules
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {visibleApps.length} Active Apps
              </div>
              <Link
                href="/freelance"
                className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mt-0.5 inline-block truncate max-w-full"
              >
                Explore Freelance Escrow →
              </Link>
            </div>
          </div>
        </div>

        {/* Main Bento Workspace Grid */}
        {activeTab === 'overview' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 8 columns */}
            <div className="lg:col-span-8 space-y-6">
              {/* Filter Bar & Activity Chart */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        Workspace Activity Pulse
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {totalWeeklyEvents} live events
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Real usage tracked across AI, Academics, Chat, and Freelance modules
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ['All', 'AI', 'Academics', 'Marketplace', 'Communication'] as const
                    ).map((pill) => (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => setCategoryFilter(pill)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                          categoryFilter === pill
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                        }`}
                      >
                        {pill}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clean Dribbble-style Mini Bar Visualization */}
                <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4 px-2 rounded-2xl bg-slate-50/80 border border-slate-100">
                  {bars.map((bar) => (
                    <div
                      key={bar.day}
                      title={`${bar.day}: ${bar.count} tracked event${bar.count === 1 ? '' : 's'}`}
                      className="flex flex-col items-center gap-1.5 h-full justify-end group"
                    >
                      <span className="text-[10px] font-mono font-medium text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {bar.count}
                      </span>
                      <div
                        className={`w-full max-w-8 rounded-xl bg-slate-200/70 h-24 flex items-end overflow-hidden ${
                          bar.isToday ? 'ring-2 ring-sky-400/60 ring-offset-1' : ''
                        }`}
                      >
                        <div
                          className="w-full rounded-xl bg-linear-to-t from-blue-600 via-indigo-500 to-sky-400 transition-[height] duration-300 ease-out"
                          style={{ height: `${bar.pct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-semibold pb-1.5 ${
                          bar.isToday ? 'text-blue-600' : 'text-slate-500'
                        }`}
                      >
                        {bar.day}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Filtered Domain Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleApps.map((app) => (
                  <Link
                    key={app.id}
                    href={app.href}
                    onClick={() => recordWorkspaceActivity(app.category)}
                    className="group ns-card-interactive rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-5 shadow-2xs hover:shadow-md hover:border-blue-300 dark:hover:border-indigo-500/60 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-12 h-12 rounded-2xl bg-slate-950/90 dark:bg-slate-800/90 p-2 ring-1 ring-slate-200/80 dark:ring-white/10 shadow-xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Image
                            src={app.iconSrc}
                            alt={`${app.name} icon`}
                            width={38}
                            height={38}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${app.badgeBg}`}>
                          {app.label}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-indigo-300 transition">
                          {app.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                          {app.desc}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-blue-600 dark:text-sky-400">
                      <span>Open workspace</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right 4 columns: Live Atlas / Mochi Companion Card + Notices */}
            <div className="lg:col-span-4 space-y-6">
              {/* Interactive Companion Card */}
              <div className="rounded-3xl border border-sky-200/70 dark:border-indigo-500/30 bg-linear-to-b from-sky-50/75 via-white to-indigo-50/55 dark:from-[#12182b] dark:via-[#0f1523] dark:to-[#0c111e] p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {isAtlasPersona ? 'Atlas AI Companion' : 'Mochi Companion'}
                      </h3>
                      {isAtlasPersona && (
                        <span className="rounded-full bg-purple-100 dark:bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300 shrink-0">
                          56+ Acts
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {isAtlasPersona
                        ? `${atlasActName} · ${mochiConfig.atlasPresetName}`
                        : `Pet fur or tap to boop · ${mochiConfig.presetName}`}
                    </p>
                  </div>
                  <Link
                    href="/settings"
                    className="p-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-purple-300 transition shrink-0"
                    title="Customize Companion & Shaders"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </Link>
                </div>

                <div
                  className={`h-64 sm:h-72 w-full ${
                    isAtlasPersona
                      ? 'rounded-2xl overflow-hidden bg-slate-950/5 dark:bg-slate-950/60'
                      : mochiConfig.environment === 'transparent'
                        ? 'bg-transparent overflow-visible'
                        : 'rounded-2xl overflow-hidden bg-slate-950/90'
                  }`}
                >
                  {!mochiConfig.enabled ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      3D Companion disabled in Settings
                    </div>
                  ) : isAtlasPersona ? (
                    <AtlasCanvas
                      config={mochiConfig}
                      mood="happy"
                      activeAction={atlasAction}
                      actionTrigger={atlasActionTick}
                      showActPill={false}
                      onActStatusChange={(status: AtlasActStatus) =>
                        setAtlasActName(`${status.icon} ${status.actName}`)
                      }
                      className="h-full w-full"
                    />
                  ) : (
                    <MochiCanvas
                      config={mochiConfig}
                      mood="happy"
                      activeAction={companionAction}
                      actionTrigger={companionActionTick}
                      className="h-full w-full"
                    />
                  )}
                </div>

                {mochiConfig.enabled && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {isAtlasPersona
                      ? ATLAS_QUICK_ACTS.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => triggerAtlasAction(act.id)}
                            className="rounded-full border border-purple-200/80 dark:border-purple-500/30 bg-white/90 dark:bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-500/20 transition cursor-pointer"
                          >
                            {act.label}
                          </button>
                        ))
                      : COMPANION_ACTIONS.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => triggerCompanionAction(act.id)}
                            className="rounded-full border border-sky-200/80 dark:border-sky-500/30 bg-white/90 dark:bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 transition cursor-pointer"
                          >
                            {act.label}
                          </button>
                        ))}
                  </div>
                )}

                <Link
                  href="/copilot"
                  onClick={() => recordWorkspaceActivity('AI')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 py-2.5 text-xs font-semibold text-white transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-200" />
                  <span>{isAtlasPersona ? 'Open Atlas AI Copilot' : 'Open Mochi AI Copilot'}</span>
                </Link>
              </div>

              {/* Real Tracked User Questions Feed */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Tracked Questions ({questionHistory.length})
                  </h3>
                  <Link
                    href="/copilot"
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    Ask AI →
                  </Link>
                </div>
                {questionHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Every question you ask Atlas AI across Academics, Chat, or Freelance is tracked here for fast follow-ups.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {questionHistory.slice(0, 4).map((q) => (
                      <Link
                        key={q.id}
                        href="/copilot"
                        className="block rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 hover:border-sky-200 transition"
                      >
                        <div className="text-xs font-semibold text-slate-800 line-clamp-1">
                          {q.question}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="font-semibold text-sky-600">{q.category}</span>
                          <span>{new Date(q.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Notices & Onboarding Readiness */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {notices.length > 0 ? 'Latest Campus Notices' : 'Workspace Checklist'}
                  </h3>
                  <Link
                    href="/academics"
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    View all
                  </Link>
                </div>

                {notices.length > 0 ? (
                  <div className="space-y-2.5">
                    {notices.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 space-y-1"
                      >
                        <div className="text-xs font-bold text-slate-800 line-clamp-1">
                          {n.title}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {n.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {[
                      {
                        label: 'Customize your Mochi 3D coat & voice reactions',
                        done: true,
                        href: '/settings',
                      },
                      {
                        label: isIndividual
                          ? 'Link institutional email for Academics'
                          : 'Institutional campus domain verified',
                        done: !isIndividual,
                        href: '/settings',
                      },
                      {
                        label: 'Browse verified Discord/WhatsApp style channels',
                        done: true,
                        href: '/chat',
                      },
                      {
                        label: 'Explore student freelance escrow bounties',
                        done: true,
                        href: '/freelance',
                      },
                    ].map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 hover:border-blue-200 transition"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            item.done ? 'text-emerald-600' : 'text-amber-500'
                          }`}
                        />
                        <span className="text-xs font-medium text-slate-700 leading-snug">
                          {item.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleApps.map((app) => (
              <Link
                key={app.id}
                href={app.href}
                onClick={() => recordWorkspaceActivity(app.category)}
                className="group rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F1626] p-6 shadow-2xs hover:shadow-md hover:border-blue-400 dark:hover:border-indigo-500/60 transition flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-13.5 h-13.5 rounded-2xl bg-slate-950/90 dark:bg-slate-800/90 p-2.5 ring-1 ring-slate-200/80 dark:ring-white/10 shadow-xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Image
                      src={app.iconSrc}
                      alt={`${app.name} icon`}
                      width={40}
                      height={40}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${app.badgeBg}`}>
                      {app.label}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                      {app.name}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{app.desc}</p>
              </Link>
            ))}
          </div>
        )}
      </main>

      <LinkCampusModal open={modalOpen} onClose={closeModal} />
    </div>
  );
}

/** Public export — Suspense required for useSearchParams */
export function DiscoverDashboard() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-400 flex items-center justify-center min-h-[50vh]">
          Loading Dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

export default DiscoverDashboard;
