'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { useMochiConfig } from '@/features/copilot/hooks/useMochiConfig';
import { academicsService } from '@/features/academics/services/academics.service';
import type { CampusNotice } from '@/features/academics/types/academics.types';
import { LinkCampusModal } from './LinkCampusModal';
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
} from 'lucide-react';

const MochiCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/MochiCanvas').then(
      (m) => m.MochiCanvas,
    ),
  { ssr: false },
);

type CategoryFilter = 'All' | 'AI' | 'Academics' | 'Marketplace' | 'Communication';

const ACTIVITY_SERIES: Record<CategoryFilter, number[]> = {
  All: [42, 68, 54, 86, 74, 94, 62],
  AI: [30, 55, 48, 82, 70, 96, 58],
  Academics: [60, 72, 66, 80, 75, 68, 40],
  Marketplace: [25, 40, 62, 58, 84, 78, 52],
  Communication: [48, 64, 70, 90, 82, 88, 74],
};

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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

  const bars = ACTIVITY_SERIES[categoryFilter];
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  })();

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F5F7FB] flex flex-col lg:flex-row text-slate-900 font-['Google_Sans',sans-serif]">
      {/* Left SaaS Sidebar Rail */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 p-4 flex lg:flex-col justify-between gap-4 shrink-0">
        <div className="flex lg:flex-col gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0 ${
              activeTab === 'overview'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Compass className="w-4 h-4" />
              <span>Overview</span>
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                activeTab === 'overview'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Live
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apps')}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0 ${
              activeTab === 'apps'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>App Directory</span>
          </button>

          <div className="hidden lg:block pt-4 pb-1 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Jump
          </div>

          {[
            { label: 'Mochi AI Copilot', href: '/copilot', icon: Sparkles },
            { label: 'Academics & Drive', href: '/academics', icon: BookOpen },
            { label: 'Campus Chat', href: '/chat', icon: MessageSquare },
            { label: 'Freelance Hub', href: '/freelance', icon: Briefcase },
            { label: 'Settings & Mochi', href: '/settings', icon: SlidersHorizontal },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hidden lg:flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <span className="flex items-center gap-2.5">
                <item.icon className="w-4 h-4 text-slate-400" />
                <span>{item.label}</span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300" />
            </Link>
          ))}
        </div>

        {/* Bottom verification pill */}
        <div className="hidden lg:block rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">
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
                    <h2 className="text-base font-bold text-slate-900">
                      Workspace Activity Pulse
                    </h2>
                    <p className="text-xs text-slate-500">
                      Filter across University, AI, Chat, and Freelance focus areas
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
                  {bars.map((val, idx) => (
                    <div key={WEEK_DAYS[idx]} className="flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full max-w-8 rounded-xl bg-slate-200/70 h-24 flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-xl bg-linear-to-t from-blue-600 via-indigo-500 to-purple-500 transition-all duration-500"
                          style={{ height: `${val}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 pb-1.5">
                        {WEEK_DAYS[idx]}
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
                    className="group rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:shadow-md hover:border-blue-300 transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-11 h-11 rounded-2xl bg-linear-to-tr ${app.accent} text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}
                        >
                          <app.icon className="w-5 h-5" />
                        </div>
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
              {/* Interactive Mochi Companion Card */}
              <div className="rounded-3xl border border-purple-200/70 bg-linear-to-b from-purple-50/70 via-white to-pink-50/60 p-5 shadow-2xs space-y-3">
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
                    className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-purple-700 transition"
                    title="Customize Mochi Colors"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </Link>
                </div>

                <div className="h-44 w-full rounded-2xl overflow-hidden border border-white/80 bg-white/60">
                  {mochiConfig.enabled ? (
                    <MochiCanvas
                      config={mochiConfig}
                      mood="happy"
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      Mochi 3D disabled in Settings
                    </div>
                  )}
                </div>

                <Link
                  href="/copilot"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 py-2.5 text-xs font-semibold text-white transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  <span>Open Mochi AI Copilot</span>
                </Link>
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
                className="group rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs hover:shadow-md hover:border-blue-400 transition flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-linear-to-tr ${app.accent} text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0`}
                  >
                    <app.icon className="w-7 h-7" />
                  </div>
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
