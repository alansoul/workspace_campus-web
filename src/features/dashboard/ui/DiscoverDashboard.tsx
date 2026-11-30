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

type CategoryFilter = ActivityFilter;

const COMPANION_ACTIONS: Array<{ id: MochiAction; label: string }> = [
  { id: 'wave_tentacles', label: 'Wave' },
  { id: 'swim_pulse', label: 'Swim' },
  { id: 'celebrate_twirl', label: 'Twirl' },
  { id: 'excited_hop', label: 'Hop' },
];

function DashboardContent() {
  const { user } = useAuthSession();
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

  const triggerCompanionAction = (action: MochiAction) => {
    setCompanionAction(action);
    setCompanionActionTick((t) => t + 1);
  };

  const urlWantsModal = searchParams.get('modal') === 'link-campus';
  const modalOpen = urlWantsModal || manualModalOpen;

  const isIndividual =
    user?.accountType === 'INDIVIDUAL' || !user?.universityId;
  const isAdmin =
    user?.role === 'CAMPUS_ADMIN' ||
    (user?.role as string) === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN';

  const fullName = user?.name || 'there';
  const firstName = fullName.trim().split(/\s+/)[0] || 'there';

  useEffect(() => {
    let active = true;
    if (!isIndividual) {
      void academicsService.getNotices().then((items) => {
        if (active) setNotices(items.slice(0, 3));
      });
    }
    return () => {
      active = false;
    };
  }, [isIndividual]);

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
      name: 'Mochi AI Copilot',
      category: 'AI' as const,
      label: 'AI Assistant',
      href: '/copilot',
      icon: Sparkles,
      iconSrc: '/icons/mochi.svg',
      accent: 'from-purple-600 to-fuchsia-600',
      badgeBg: 'bg-purple-50 text-purple-700',
      desc: '3D Mochi companion for research, timetable queries & multi-agent workflows.',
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
      desc: 'Attendance tracker, PYQ notes repository, exams, and timetable sync.',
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
      name: 'Workspace & Mochi Settings',
      category: 'AI' as const,
      label: 'Personalize',
      href: '/settings',
      icon: SlidersHorizontal,
      iconSrc: '/icons/settings.svg',
      accent: 'from-slate-700 to-slate-900',
      badgeBg: 'bg-slate-100 text-slate-700',
      desc: 'Customize Mochi fur shaders, colors, lighting & campus links.',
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
    <div className="min-h-[calc(100vh-56px)] bg-[#F5F7FB] flex flex-col lg:flex-row text-slate-900 font-sans antialiased">
      {/* Collapsible Left SaaS Sidebar Rail */}
      <aside
        className={`w-full bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 flex lg:flex-col justify-between gap-4 shrink-0 transition-all duration-300 ${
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
            { label: 'Mochi AI Copilot', href: '/copilot', iconSrc: '/icons/mochi.svg', category: 'AI' as const },
            { label: 'Academics & Drive', href: '/academics', iconSrc: '/icons/academics.svg', category: 'Academics' as const },
            { label: 'Campus Chat', href: '/chat', iconSrc: '/icons/chat.svg', category: 'Communication' as const },
            { label: 'Freelance Hub', href: '/freelance', iconSrc: '/icons/freelance.svg', category: 'Marketplace' as const },
            { label: 'Settings & Mochi', href: '/settings', iconSrc: '/icons/settings.svg', category: 'AI' as const },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              onClick={() => recordWorkspaceActivity(item.category)}
              className={`hidden lg:flex items-center rounded-2xl text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition ${
                isSidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3.5 py-2'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Image
                  src={item.iconSrc}
                  alt={item.label}
                  width={22}
                  height={22}
                  className="w-5.5 h-5.5 rounded-md object-contain shrink-0"
                />
                {!isSidebarCollapsed && <span>{item.label}</span>}
              </span>
              {!isSidebarCollapsed && <ArrowUpRight className="w-3.5 h-3.5 text-slate-300" />}
            </Link>
          ))}
        </div>

        {/* Bottom verification pill — hidden cleanly when collapsed */}
        {!isSidebarCollapsed && (
          <div className="hidden lg:block rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-2">
            <div className="flex items-start gap-2 text-xs font-bold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span
                className="line-clamp-2 leading-snug"
                title={
                  isIndividual
                    ? 'Individual Account'
                    : user?.universityName || 'Verified Campus'
                }
              >
                {isIndividual
                  ? 'Individual Account'
                  : user?.universityName || 'Verified Campus'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              {isIndividual
                ? 'Link your college email to unlock lecture notes & notices.'
                : 'Domain-isolated campus access is active.'}
            </p>
            {isIndividual ? (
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
                className="block text-center w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-100 py-1.5 text-[11px] font-semibold text-slate-700 transition"
              >
                {isAdmin ? 'Open Admin Console' : 'Manage Account'}
              </Link>
            )}
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Top Greeting & Search Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              {isIndividual
                ? 'Personal Workspace'
                : user?.universityName || 'Campus Workspace'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-0.5">
              {greeting}, {firstName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Filter modules..."
                className="pl-9 pr-3.5 py-2 rounded-full border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-44 sm:w-56"
              />
            </div>
            <Link
              href="/copilot"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-300" />
              <span>Ask Mochi AI</span>
            </Link>
          </div>
        </div>

        {/* Campus Verification CTA Banner (for Gmail accounts) */}
        {isIndividual && (
          <div className="rounded-3xl border border-amber-200/80 bg-linear-to-r from-amber-50 via-orange-50/70 to-amber-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white border border-amber-200 flex items-center justify-center text-xl shadow-2xs shrink-0">
                🎓
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-950">
                  Link your university email to unlock Academics & Notes
                </h2>
                <p className="text-xs text-amber-800/90 mt-0.5">
                  Keep your Gmail login while verifying institutional access for syllabus drive & campus notices.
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

        {/* Top 4 KPI Bento Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Campus Status</span>
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="text-lg font-bold text-slate-900 truncate">
                {isIndividual ? 'Individual Tier' : 'Verified Student'}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {isIndividual ? 'Personal Google account' : user?.universityName}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Mochi AI Coat</span>
              <span
                className="w-8 h-8 rounded-xl border border-white shadow-xs"
                style={{
                  background: `linear-gradient(135deg, ${mochiConfig.baseColor}, ${mochiConfig.tipColor})`,
                }}
              />
            </div>
            <div className="mt-3">
              <div className="text-lg font-bold text-slate-900 truncate">
                {mochiConfig.presetName}
              </div>
              <Link
                href="/settings"
                className="text-[11px] font-semibold text-purple-600 hover:underline mt-0.5 inline-block"
              >
                Customize coat & shaders →
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Campus Notices</span>
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="text-lg font-bold text-slate-900">
                {isIndividual ? 'Link required' : `${notices.length} Recent`}
              </div>
              <Link
                href="/academics"
                className="text-[11px] font-semibold text-blue-600 hover:underline mt-0.5 inline-block"
              >
                Open Academics Hub →
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Workspace Modules</span>
              <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="text-lg font-bold text-slate-900">
                {visibleApps.length} Active Apps
              </div>
              <Link
                href="/freelance"
                className="text-[11px] font-semibold text-emerald-600 hover:underline mt-0.5 inline-block"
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
                          className="w-full rounded-xl bg-linear-to-t from-blue-600 via-indigo-500 to-sky-400 transition-all duration-500"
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
                    className="group rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:shadow-md hover:border-blue-300 transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Image
                          src={app.iconSrc}
                          alt={`${app.name} icon`}
                          width={46}
                          height={46}
                          className="w-11.5 h-11.5 rounded-2xl object-contain shadow-xs group-hover:scale-105 transition-transform shrink-0"
                        />
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${app.badgeBg}`}>
                          {app.label}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition">
                          {app.name}
                        </h3>
                        <p className="text-xs text-slate-500 leading-relaxed mt-1">
                          {app.desc}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-semibold text-blue-600">
                      <span>Open workspace</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right 4 columns: Live Mochi Card + Notices */}
            <div className="lg:col-span-4 space-y-6">
              {/* Interactive Mochi Companion Card — Large Seamless Blender Surface */}
              <div className="rounded-3xl border border-sky-200/70 dark:border-sky-900/40 bg-linear-to-b from-sky-50/75 via-white to-indigo-50/55 dark:from-slate-900 dark:via-[#0f1523] dark:to-slate-950 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Mochi Companion
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Pet fur or tap to boop · {mochiConfig.presetName}
                    </p>
                  </div>
                  <Link
                    href="/settings"
                    className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-sky-700 transition"
                    title="Customize Mochi Colors"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </Link>
                </div>

                <div
                  className={`h-64 sm:h-72 w-full ${
                    mochiConfig.environment === 'transparent'
                      ? 'bg-transparent overflow-visible'
                      : 'rounded-2xl overflow-hidden bg-slate-950/90'
                  }`}
                >
                  {mochiConfig.enabled ? (
                    <MochiCanvas
                      config={mochiConfig}
                      mood="happy"
                      activeAction={companionAction}
                      actionTrigger={companionActionTick}
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      Mochi 3D disabled in Settings
                    </div>
                  )}
                </div>

                {mochiConfig.enabled && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {COMPANION_ACTIONS.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => triggerCompanionAction(act.id)}
                        className="rounded-full border border-sky-200/80 bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 hover:bg-sky-50 transition cursor-pointer"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}

                <Link
                  href="/copilot"
                  onClick={() => recordWorkspaceActivity('AI')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 py-2.5 text-xs font-semibold text-white transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>Open Mochi AI Copilot</span>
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
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Every question you ask Mochi AI across Academics, Chat, or Freelance is tracked here for fast follow-ups.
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
                className="group rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs hover:shadow-md hover:border-blue-400 transition flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <Image
                    src={app.iconSrc}
                    alt={`${app.name} icon`}
                    width={54}
                    height={54}
                    className="w-13.5 h-13.5 rounded-2xl object-contain shadow-xs group-hover:scale-105 transition-transform shrink-0"
                  />
                  <div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${app.badgeBg}`}>
                      {app.label}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      {app.name}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{app.desc}</p>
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
