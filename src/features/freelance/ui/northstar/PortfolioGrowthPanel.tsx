'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Award,
  Bell,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileDiff,
  FolderGit2,
  Loader2,
  Play,
  Plus,
  Repeat,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  workflowV2Service,
  formatDisplayMoney,
  type DisplayCurrency,
  type PortfolioProjectItem,
  type ReputationSummary,
  type WorkSessionItem,
  type ChangeOrderItem,
  type ConsultationOfferingItem,
  type ConsultationBookingItem,
  type SubscriptionContractItem,
  type TalentInvitationItem,
  type SavedSearchItem,
  type FreelanceNotificationItem,
} from '../../services/workflowV2.service';
import type { MarketplaceContract } from '../../types/northstar.types';
import { getApiErrorMessage } from '../../services/northstar.service';

interface PortfolioGrowthPanelProps {
  mode:
    | 'portfolio'
    | 'tracker'
    | 'consultations'
    | 'reputation'
    | 'ai'
    | 'invitations'
    | 'notifications';
  currentUserId: string;
  currency: DisplayCurrency;
  contracts: MarketplaceContract[];
}

export function PortfolioGrowthPanel({
  mode,
  currentUserId,
  currency,
  contracts,
}: PortfolioGrowthPanelProps) {
  const [loading, setLoading] = useState(false);

  // Portfolio
  const [portfolio, setPortfolio] = useState<PortfolioProjectItem[]>([]);
  const [pfTitle, setPfTitle] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [pfGithub, setPfGithub] = useState('');
  const [pfDemo, setPfDemo] = useState('');
  const [pfStack, setPfStack] = useState('React, TypeScript, PostgreSQL');

  // Tracker & Change Orders
  const [selectedContractId, setSelectedContractId] = useState(contracts[0]?.id || '');
  const [sessions, setSessions] = useState<WorkSessionItem[]>([]);
  const [totalMins, setTotalMins] = useState(0);
  const [approvedMins, setApprovedMins] = useState(0);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [trackerMemo, setTrackerMemo] = useState('');
  const [trackerActivity, setTrackerActivity] = useState('Development');
  const [changeOrders, setChangeOrders] = useState<ChangeOrderItem[]>([]);
  const [coTitle, setCoTitle] = useState('');
  const [coOrig, setCoOrig] = useState('');
  const [coReq, setCoReq] = useState('');
  const [coPrice, setCoPrice] = useState('1500');

  // Consultations & Subscriptions
  const [consultations, setConsultations] = useState<ConsultationOfferingItem[]>([]);
  const [bookings, setBookings] = useState<ConsultationBookingItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionContractItem[]>([]);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cPrice, setCPrice] = useState('499');
  const [cDuration, setCDuration] = useState<'30' | '60'>('30');

  // Reputation
  const [reputation, setReputation] = useState<ReputationSummary | null>(null);

  // Invitations & Saved Searches
  const [invitations, setInvitations] = useState<TalentInvitationItem[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [searchLabel, setSearchLabel] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Notifications
  const [notifications, setNotifications] = useState<FreelanceNotificationItem[]>([]);

  // AI Copilot
  const [aiMode, setAiMode] = useState<
    'JOB_DESCRIPTION' | 'PROPOSAL_DRAFT' | 'MILESTONE_PLAN' | 'SERVICE_COPY' | 'PORTFOLIO_POLISH'
  >('JOB_DESCRIPTION');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBudget, setAiBudget] = useState('5000');
  const [aiSkills, setAiSkills] = useState('Next.js, TypeScript, Tailwind');
  const [aiOutput, setAiOutput] = useState('');
  const [aiRunning, setAiRunning] = useState(false);

  const effectiveContractId = selectedContractId || contracts[0]?.id || '';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'portfolio') {
        const [pf, rep] = await Promise.all([
          workflowV2Service.listPortfolio(currentUserId),
          workflowV2Service.getMyReputation().catch(() => null),
        ]);
        setPortfolio(pf);
        setReputation(rep);
      } else if (mode === 'tracker' && effectiveContractId) {
        const [ws, cos] = await Promise.all([
          workflowV2Service.listWorkSessions(effectiveContractId),
          workflowV2Service.listChangeOrders(effectiveContractId),
        ]);
        setSessions(ws.sessions);
        setTotalMins(ws.totalMinutes);
        setApprovedMins(ws.approvedMinutes);
        setActiveSessionId(ws.sessions.find((s) => s.status === 'ACTIVE')?.id ?? null);
        setChangeOrders(cos);
      } else if (mode === 'consultations') {
        const [offs, bks, subs] = await Promise.all([
          workflowV2Service.listConsultations(),
          workflowV2Service.listConsultationBookings(),
          workflowV2Service.listSubscriptions(),
        ]);
        setConsultations(offs);
        setBookings(bks);
        setSubscriptions(subs);
      } else if (mode === 'reputation') {
        const rep = await workflowV2Service.getMyReputation();
        setReputation(rep);
      } else if (mode === 'invitations') {
        const [invs, searches] = await Promise.all([
          workflowV2Service.listInvitations(),
          workflowV2Service.listSavedSearches(),
        ]);
        setInvitations(invs);
        setSavedSearches(searches);
      } else if (mode === 'notifications') {
        const res = await workflowV2Service.listNotifications();
        setNotifications(res.items);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load module data.'));
    } finally {
      setLoading(false);
    }
  }, [mode, currentUserId, effectiveContractId]);

  useEffect(() => {
    if (mode === 'ai') return;
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [mode, loadData]);

  // -------------------------------------------------------------------------
  // PORTFOLIO & VERIFIED BADGES
  // -------------------------------------------------------------------------
  if (mode === 'portfolio') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">Portfolio & Verified Credentials</h2>
            <p className="text-sm text-zinc-500">
              Showcase live demos, GitHub repositories, and verified university badges to clients worldwide.
            </p>
          </div>
          {reputation && (
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF8EB] px-3 py-1 text-xs font-semibold text-[#0F6E00]">
                <Award className="h-3.5 w-3.5" /> {reputation.levelLabel}
              </span>
              {reputation.badges.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> {b.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await workflowV2Service.createPortfolio({
                title: pfTitle,
                description: pfDesc,
                githubUrl: pfGithub || undefined,
                liveDemoUrl: pfDemo || undefined,
                techStack: pfStack.split(',').map((s) => s.trim()).filter(Boolean),
                isPinned: true,
              });
              toast.success('Portfolio project added!');
              setPfTitle('');
              setPfDesc('');
              setPfGithub('');
              setPfDemo('');
              await loadData();
            } catch (err) {
              toast.error(getApiErrorMessage(err, 'Could not add portfolio project.'));
            }
          }}
          className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-zinc-900">Add Featured Portfolio Project</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={pfTitle}
              onChange={(e) => setPfTitle(e.target.value)}
              placeholder="Project title (e.g. Realtime Campus Escrow Platform)"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#14A800]"
            />
            <input
              value={pfStack}
              onChange={(e) => setPfStack(e.target.value)}
              placeholder="Tech stack (comma separated)"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#14A800]"
            />
            <input
              value={pfGithub}
              onChange={(e) => setPfGithub(e.target.value)}
              placeholder="GitHub repository URL (optional)"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#14A800]"
            />
            <input
              value={pfDemo}
              onChange={(e) => setPfDemo(e.target.value)}
              placeholder="Live demo URL (optional)"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#14A800]"
            />
          </div>
          <textarea
            required
            rows={2}
            value={pfDesc}
            onChange={(e) => setPfDesc(e.target.value)}
            placeholder="Describe the problem solved, your role, and measurable outcome..."
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#14A800]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#14A800] px-5 py-2 text-xs font-semibold text-white hover:bg-[#108A00] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add to Portfolio
          </button>
        </form>

        {loading ? (
          <div className="py-10 text-center text-sm text-zinc-500">Loading portfolio...</div>
        ) : portfolio.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            Add your best GitHub repos & live demos above to stand out to global clients.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portfolio.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                      {item.category}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-zinc-900">{item.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await workflowV2Service.deletePortfolio(item.id);
                      toast.success('Removed project.');
                      await loadData();
                    }}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">{item.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {item.techStack.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-[#EDF8EB] px-2 py-0.5 text-[11px] font-medium text-[#0F6E00]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium">
                  {item.githubUrl && (
                    <a
                      href={item.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-700 hover:text-[#14A800]"
                    >
                      <FolderGit2 className="h-3.5 w-3.5" /> GitHub Repo
                    </a>
                  )}
                  {item.liveDemoUrl && (
                    <a
                      href={item.liveDemoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#14A800] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // PRIVACY-FIRST HOURLY WORK TRACKER & FORMAL CHANGE ORDERS
  // -------------------------------------------------------------------------
  if (mode === 'tracker') {
    const activeContract = contracts.find((c) => c.id === effectiveContractId);
    const isClient = activeContract?.client?.id === currentUserId;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              Hourly Work Tracker & Contract Change Orders
            </h2>
            <p className="text-sm text-zinc-500">
              Privacy-first session timer (zero keystroke surveillance) and dual-approval scope change orders.
            </p>
          </div>
          {contracts.length > 0 && (
            <select
              value={effectiveContractId}
              onChange={(e) => setSelectedContractId(e.target.value)}
              className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-800 outline-none focus:border-[#14A800]"
            >
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {!effectiveContractId ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            Open or accept a contract first to track hourly work sessions and manage change orders.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Hourly Work Diary */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#14A800]" />
                  <h3 className="text-sm font-semibold text-zinc-900">Work Diary & Timer</h3>
                </div>
                <span className="text-xs font-medium text-zinc-500 tabular-nums">
                  {totalMins}m logged · {approvedMins}m approved
                </span>
              </div>

              {!isClient && (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={trackerActivity}
                      onChange={(e) => setTrackerActivity(e.target.value)}
                      placeholder="Activity label (Development, Design)"
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs outline-none"
                    />
                    <input
                      value={trackerMemo}
                      onChange={(e) => setTrackerMemo(e.target.value)}
                      placeholder="Work memo (what you're shipping)"
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs outline-none"
                    />
                  </div>
                  {activeSessionId ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await workflowV2Service.stopWorkSession(activeSessionId, trackerMemo);
                        toast.success('Work session stopped & added to weekly timesheet.');
                        setTrackerMemo('');
                        await loadData();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5" /> Stop & Submit Session
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await workflowV2Service.startWorkSession(effectiveContractId, {
                          activityLabel: trackerActivity,
                          memo: trackerMemo,
                        });
                        toast.success('Work timer started.');
                        await loadData();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#14A800] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#108A00] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" /> Start Work Timer
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2">
                {sessions.length === 0 ? (
                  <p className="text-xs text-zinc-500">No work sessions recorded yet.</p>
                ) : (
                  sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-zinc-800">
                          {s.activityLabel} · {s.durationMinutes} min
                        </p>
                        {s.memo && <p className="text-zinc-500">{s.memo}</p>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-700 border border-zinc-200">
                          {s.status}
                        </span>
                        {isClient && s.status === 'SUBMITTED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await workflowV2Service.reviewWorkSession(s.id, 'APPROVED');
                              toast.success('Time entry approved.');
                              await loadData();
                            }}
                            className="rounded-full bg-[#14A800] px-2.5 py-0.5 text-[10px] font-semibold text-white cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Formal Change Orders */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2">
                <FileDiff className="h-4 w-4 text-[#14A800]" />
                <h3 className="text-sm font-semibold text-zinc-900">
                  Change Orders (Scope & Budget Add-ons)
                </h3>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await workflowV2Service.createChangeOrder(effectiveContractId, {
                      title: coTitle,
                      originalScope: coOrig || activeContract?.title || 'Original scope',
                      requestedScope: coReq,
                      additionalPriceMinor: Math.max(0, Number(coPrice) || 0) * 100,
                    });
                    toast.success('Change order proposed — awaiting counterparty approval.');
                    setCoTitle('');
                    setCoOrig('');
                    setCoReq('');
                    await loadData();
                  } catch (err) {
                    toast.error(getApiErrorMessage(err, 'Could not create change order.'));
                  }
                }}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    required
                    value={coTitle}
                    onChange={(e) => setCoTitle(e.target.value)}
                    placeholder="Change title (e.g. Add Admin Export)"
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                  <input
                    required
                    type="number"
                    value={coPrice}
                    onChange={(e) => setCoPrice(e.target.value)}
                    placeholder="Additional budget (₹)"
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                </div>
                <input
                  required
                  value={coReq}
                  onChange={(e) => setCoReq(e.target.value)}
                  placeholder="Describe the added deliverables & timeline..."
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
                >
                  Propose Change Order
                </button>
              </form>

              <div className="space-y-2">
                {changeOrders.length === 0 ? (
                  <p className="text-xs text-zinc-500">No scope change orders on this contract.</p>
                ) : (
                  changeOrders.map((co) => (
                    <div
                      key={co.id}
                      className="rounded-xl border border-zinc-200 p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-900">{co.title}</span>
                        <span className="font-semibold text-[#14A800] tabular-nums">
                          +{formatDisplayMoney(co.additionalPriceMinor, currency)}
                        </span>
                      </div>
                      <p className="text-zinc-600">{co.requestedScope}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-zinc-500">
                          Status: <strong>{co.status}</strong> (Client: {co.clientApproved ? 'Yes' : 'Pending'} · Specialist: {co.freelancerApproved ? 'Yes' : 'Pending'})
                        </span>
                        {co.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await workflowV2Service.respondChangeOrder(co.id, 'APPROVE');
                              toast.success('Change order approved! New milestone added.');
                              await loadData();
                            }}
                            className="rounded-full bg-[#14A800] px-3 py-1 text-[10px] font-semibold text-white cursor-pointer"
                          >
                            Approve Change
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // PAID LIVEKIT CONSULTATIONS & RECURRING SUBSCRIPTIONS
  // -------------------------------------------------------------------------
  if (mode === 'consultations') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">
            Paid 1:1 Consultations & Recurring Subscriptions
          </h2>
          <p className="text-sm text-zinc-500">
            Book 30 or 60-minute LiveKit expert sessions or set up monthly retainers with specialists.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-[#14A800]" />
              <h3 className="text-sm font-semibold text-zinc-900">Offer a Paid Consultation</h3>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await workflowV2Service.createConsultation({
                  title: cTitle,
                  description: cDesc,
                  durationMinutes: Number(cDuration),
                  priceMinor: Math.max(100, Number(cPrice) || 499) * 100,
                });
                toast.success('Consultation offering published!');
                setCTitle('');
                setCDesc('');
                await loadData();
              }}
              className="space-y-2.5"
            >
              <input
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="e.g. 30-Min Full-Stack Architecture & Code Review"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#14A800]"
              />
              <textarea
                required
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="What will clients walk away with?"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#14A800]"
              />
              <div className="flex gap-2">
                <select
                  value={cDuration}
                  onChange={(e) => setCDuration(e.target.value as '30' | '60')}
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                >
                  <option value="30">30 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
                <input
                  type="number"
                  value={cPrice}
                  onChange={(e) => setCPrice(e.target.value)}
                  placeholder="Fee (₹)"
                  className="w-28 rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#14A800] px-4 py-2 text-xs font-semibold text-white hover:bg-[#108A00] cursor-pointer"
                >
                  Publish
                </button>
              </div>
            </form>

            <div className="space-y-2.5 pt-2 border-t border-zinc-100">
              <p className="text-xs font-semibold text-zinc-700">Available Experts ({consultations.length})</p>
              {consultations.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 p-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">{c.title}</p>
                    <p className="text-[11px] text-zinc-500">
                      {c.expert?.fullName || 'Expert'} · {c.durationMinutes} min ·{' '}
                      {formatDisplayMoney(c.priceMinor, currency)}
                    </p>
                  </div>
                  {c.expertId !== currentUserId && (
                    <button
                      type="button"
                      onClick={async () => {
                        const tomorrow = new Date(Date.now() + 86400 * 1000).toISOString();
                        await workflowV2Service.bookConsultation(c.id, {
                          scheduledAt: tomorrow,
                          clientNotes: 'Booked via Northstar Workflow',
                        });
                        toast.success('Consultation booked with LiveKit video room!');
                        await loadData();
                      }}
                      className="rounded-full bg-[#14A800] px-3.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Book Session
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#14A800]" />
              <h3 className="text-sm font-semibold text-zinc-900">
                Booked LiveKit Calls ({bookings.length}) & Retainers ({subscriptions.length})
              </h3>
            </div>
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-zinc-900">
                  {b.offering?.title || '1:1 Consultation'} ({b.durationMinutes}m)
                </p>
                <p className="text-zinc-500">
                  Scheduled: {new Date(b.scheduledAt).toLocaleString()} · Room: <code>{b.livekitRoomName}</code>
                </p>
              </div>
            ))}
            <div className="pt-2 border-t border-zinc-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                <Repeat className="h-3.5 w-3.5 text-[#14A800]" /> Active Recurring Subscriptions
              </div>
              {subscriptions.length === 0 ? (
                <p className="text-xs text-zinc-500">No recurring monthly/weekly retainers active yet.</p>
              ) : (
                subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-zinc-900">{sub.title}</p>
                      <p className="text-zinc-500">
                        {sub.billingCycle} · {formatDisplayMoney(sub.priceMinor, currency)} · {sub.status}
                      </p>
                    </div>
                    {sub.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await workflowV2Service.updateSubscription(sub.id, 'PAUSED');
                          toast.success('Subscription paused.');
                          await loadData();
                        }}
                        className="rounded-full border border-zinc-300 px-3 py-1 text-[11px] font-medium cursor-pointer"
                      >
                        Pause
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // TRANSPARENT REPUTATION LEVELS
  // -------------------------------------------------------------------------
  if (mode === 'reputation') {
    const tiers = ['Newcomer', 'Rising Talent', 'Established Professional', 'Expert Professional', 'Top Professional', 'Northstar Verified Pro'];
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">Reputation & Professional Levels</h2>
          <p className="text-sm text-zinc-500">
            Transparent, earned performance tiers — never pay-to-win badges.
          </p>
        </div>
        {loading || !reputation ? (
          <div className="py-10 text-center text-sm text-zinc-500">Calculating reputation...</div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                <p className="text-xs text-zinc-500">Current Level</p>
                <p className="mt-1 text-lg font-bold text-[#14A800]">{reputation.levelLabel}</p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                <p className="text-xs text-zinc-500">Reliability Score</p>
                <p className="mt-1 text-lg font-bold text-zinc-900 tabular-nums">
                  {reputation.reliabilityScore}%
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                <p className="text-xs text-zinc-500">Completed Projects</p>
                <p className="mt-1 text-lg font-bold text-zinc-900 tabular-nums">
                  {reputation.completedProjects}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                <p className="text-xs text-zinc-500">Client Rating</p>
                <p className="mt-1 text-lg font-bold text-zinc-900 tabular-nums">
                  {reputation.averageRating.toFixed(1)} ★ ({reputation.reviewCount})
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
              <p className="text-sm font-semibold text-zinc-900">Progression Ladder</p>
              <div className="flex flex-wrap gap-2">
                {tiers.map((tier) => (
                  <span
                    key={tier}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      reputation.levelLabel === tier
                        ? 'bg-[#14A800] text-white'
                        : 'border border-zinc-200 bg-zinc-50 text-zinc-600'
                    }`}
                  >
                    {tier}
                  </span>
                ))}
              </div>
              <p className="text-xs text-zinc-500">{reputation.criteriaExplanation}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // INVITATIONS & SAVED SEARCH ALERTS
  // -------------------------------------------------------------------------
  if (mode === 'invitations') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-zinc-900">Direct Talent Invitations</h3>
          {invitations.length === 0 ? (
            <p className="text-xs text-zinc-500">No invitations yet.</p>
          ) : (
            invitations.map((inv) => (
              <div key={inv.id} className="rounded-xl border border-zinc-200 p-3 text-xs space-y-1.5">
                <p className="font-semibold text-zinc-900">{inv.job?.title || 'Project Invitation'}</p>
                <p className="text-zinc-600">{inv.message}</p>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-zinc-500">{inv.status}</span>
                  {inv.freelancerId === currentUserId && inv.status === 'PENDING' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await workflowV2Service.respondInvitation(inv.id, 'ACCEPTED');
                          toast.success('Invitation accepted!');
                          await loadData();
                        }}
                        className="rounded-full bg-[#14A800] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await workflowV2Service.respondInvitation(inv.id, 'DECLINED');
                          await loadData();
                        }}
                        className="rounded-full border border-zinc-300 px-3 py-1 text-[11px] cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-[#14A800]" />
            <h3 className="text-base font-semibold text-zinc-900">Saved Searches & Job Alerts</h3>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await workflowV2Service.createSavedSearch({
                kind: 'JOBS',
                label: searchLabel,
                query: searchQuery,
              });
              toast.success('Saved search alert enabled!');
              setSearchLabel('');
              setSearchQuery('');
              await loadData();
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              required
              value={searchLabel}
              onChange={(e) => setSearchLabel(e.target.value)}
              placeholder="Alert label (e.g. React + Next.js)"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs outline-none focus:border-[#14A800]"
            />
            <input
              required
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Keywords"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs outline-none focus:border-[#14A800]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#14A800] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Save Alert
            </button>
          </form>
          <div className="space-y-2">
            {savedSearches.map((ss) => (
              <div
                key={ss.id}
                className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-zinc-900">{ss.label}</p>
                  <p className="text-zinc-500">Query: &ldquo;{ss.query}&rdquo;</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await workflowV2Service.deleteSavedSearch(ss.id);
                    await loadData();
                  }}
                  className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // NOTIFICATIONS CENTER
  // -------------------------------------------------------------------------
  if (mode === 'notifications') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#14A800]" />
            <h2 className="text-xl font-semibold text-zinc-900">Marketplace Notifications</h2>
          </div>
          <button
            type="button"
            onClick={async () => {
              await workflowV2Service.markAllNotificationsRead();
              toast.success('All notifications marked read.');
              await loadData();
            }}
            className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            Mark all read
          </button>
        </div>
        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            All caught up! Orders, invitations, deliveries, and milestone alerts appear here.
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 ${
                  n.isRead
                    ? 'border-zinc-200 bg-white'
                    : 'border-[#14A800]/30 bg-[#EDF8EB]/40'
                }`}
              >
                <p className="text-sm font-semibold text-zinc-900">{n.title}</p>
                <p className="mt-0.5 text-xs text-zinc-600">{n.body}</p>
                <p className="mt-1 text-[11px] text-zinc-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // CONTEXT-AWARE WORKFLOW AI ASSISTANT (Uma-inspired)
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#14A800]" /> Northstar Workflow AI Assistant
        </h2>
        <p className="text-sm text-zinc-500">
          Generate crisp job briefs, milestone plans, winning proposals, and 3-tier service listings in seconds.
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setAiRunning(true);
          try {
            const res = await workflowV2Service.runAiAssist({
              mode: aiMode,
              prompt: aiPrompt,
              budgetRupees: Number(aiBudget) || 5000,
              skills: aiSkills.split(',').map((s) => s.trim()).filter(Boolean),
            });
            setAiOutput(res.output);
          } catch (err) {
            toast.error(getApiErrorMessage(err, 'AI generation failed.'));
          } finally {
            setAiRunning(false);
          }
        }}
        className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4"
      >
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['JOB_DESCRIPTION', 'Job Brief'],
              ['PROPOSAL_DRAFT', 'Proposal Draft'],
              ['MILESTONE_PLAN', 'Milestone Plan'],
              ['SERVICE_COPY', '3-Tier Service Copy'],
              ['PORTFOLIO_POLISH', 'Portfolio Polish'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAiMode(id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                aiMode === id
                  ? 'bg-[#14A800] text-white'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <textarea
          required
          rows={3}
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="Describe your project, job brief, or service idea..."
          className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#14A800]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="number"
            value={aiBudget}
            onChange={(e) => setAiBudget(e.target.value)}
            placeholder="Target budget (₹)"
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#14A800]"
          />
          <input
            value={aiSkills}
            onChange={(e) => setAiSkills(e.target.value)}
            placeholder="Skills (comma separated)"
            className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#14A800]"
          />
        </div>

        <button
          type="submit"
          disabled={aiRunning}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#14A800] px-5 py-2 text-xs font-semibold text-white hover:bg-[#108A00] disabled:opacity-50 cursor-pointer"
        >
          {aiRunning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          <span>{aiRunning ? 'Generating...' : 'Generate with Workflow AI'}</span>
        </button>

        {aiOutput && (
          <div className="rounded-xl border border-[#14A800]/30 bg-[#EDF8EB]/40 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6E00]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Generated Draft
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(aiOutput);
                  toast.success('Copied to clipboard!');
                }}
                className="text-xs font-semibold text-[#14A800] hover:underline cursor-pointer"
              >
                Copy
              </button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-800">
              {aiOutput}
            </pre>
          </div>
        )}
      </form>
    </div>
  );
}
