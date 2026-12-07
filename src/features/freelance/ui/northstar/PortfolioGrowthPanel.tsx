'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Award,
  Bell,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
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
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitEmptyState,
  OrbitFilterChip,
  OrbitSectionHeader,
  OrbitSkeleton,
  OrbitStatTile,
  orbitInputClass,
} from '../orbit/OrbitPrimitives';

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

  const [portfolio, setPortfolio] = useState<PortfolioProjectItem[]>([]);
  const [pfTitle, setPfTitle] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [pfGithub, setPfGithub] = useState('');
  const [pfDemo, setPfDemo] = useState('');
  const [pfStack, setPfStack] = useState('React, TypeScript, PostgreSQL');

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

  const [consultations, setConsultations] = useState<ConsultationOfferingItem[]>([]);
  const [bookings, setBookings] = useState<ConsultationBookingItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionContractItem[]>([]);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cPrice, setCPrice] = useState('499');
  const [cDuration, setCDuration] = useState<'30' | '60'>('30');

  const [reputation, setReputation] = useState<ReputationSummary | null>(null);

  const [invitations, setInvitations] = useState<TalentInvitationItem[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [searchLabel, setSearchLabel] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [notifications, setNotifications] = useState<FreelanceNotificationItem[]>([]);

  const [aiMode, setAiMode] = useState<
    | 'JOB_DESCRIPTION'
    | 'PROPOSAL_DRAFT'
    | 'MILESTONE_PLAN'
    | 'SERVICE_COPY'
    | 'PORTFOLIO_POLISH'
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
        <OrbitSectionHeader
          eyebrow="Case Studies"
          title="Portfolio & Verified Credentials"
          description="Highlight shipped engineering work, Figma systems, live demos, and earned trust credentials."
          actions={
            reputation ? (
              <div className="flex flex-wrap gap-1.5">
                <OrbitBadge tone="indigo">
                  <Award className="h-3.5 w-3.5" /> {reputation.levelLabel}
                </OrbitBadge>
                {reputation.badges.map((b) => (
                  <OrbitBadge key={b.id} tone="success">
                    <ShieldCheck className="h-3.5 w-3.5" /> {b.label}
                  </OrbitBadge>
                ))}
              </div>
            ) : undefined
          }
        />

        <OrbitCard>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await workflowV2Service.createPortfolio({
                  title: pfTitle,
                  description: pfDesc,
                  githubUrl: pfGithub || undefined,
                  liveDemoUrl: pfDemo || undefined,
                  techStack: pfStack
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  isPinned: true,
                });
                toast.success('Portfolio case study added.');
                setPfTitle('');
                setPfDesc('');
                setPfGithub('');
                setPfDemo('');
                await loadData();
              } catch (err) {
                toast.error(
                  getApiErrorMessage(err, 'Could not add portfolio project.'),
                );
              }
            }}
            className="space-y-4"
          >
            <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
              Publish New Case Study
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={pfTitle}
                onChange={(e) => setPfTitle(e.target.value)}
                placeholder="Project title (e.g., Campus Logistics Platform)"
                className={orbitInputClass}
              />
              <input
                value={pfStack}
                onChange={(e) => setPfStack(e.target.value)}
                placeholder="Capabilities / stack (comma separated)"
                className={orbitInputClass}
              />
              <input
                value={pfGithub}
                onChange={(e) => setPfGithub(e.target.value)}
                placeholder="Source repository URL (optional)"
                className={orbitInputClass}
              />
              <input
                value={pfDemo}
                onChange={(e) => setPfDemo(e.target.value)}
                placeholder="Live deployment or Figma URL (optional)"
                className={orbitInputClass}
              />
            </div>
            <textarea
              required
              rows={2}
              value={pfDesc}
              onChange={(e) => setPfDesc(e.target.value)}
              placeholder="Summarize client goal, deliverables, and measurable outcome..."
              className={`${orbitInputClass} py-2.5`}
            />
            <OrbitButton type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" /> Add Case Study
            </OrbitButton>
          </form>
        </OrbitCard>

        {loading ? (
          <OrbitSkeleton rows={3} />
        ) : portfolio.length === 0 ? (
          <OrbitEmptyState
            icon={FolderGit2}
            title="No portfolio case studies published yet"
            description="Publish shipped builds, repositories, and demos above to build instant buyer confidence."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portfolio.map((item) => (
              <OrbitCard key={item.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <OrbitBadge tone="neutral">{item.category}</OrbitBadge>
                    <h3 className="mt-2 text-[16px] font-semibold text-[var(--orbit-text)]">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={async () => {
                      await workflowV2Service.deletePortfolio(item.id);
                      toast.success('Case study removed.');
                      await loadData();
                    }}
                    className="orbit-focus-ring rounded-lg p-1.5 text-[var(--orbit-text-muted)] hover:bg-[#D84F63]/10 hover:text-[var(--orbit-error)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-[13px] text-[var(--orbit-text-secondary)] leading-relaxed">
                  {item.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {item.techStack.map((t) => (
                    <OrbitBadge key={t} tone="indigo">
                      {t}
                    </OrbitBadge>
                  ))}
                </div>

                <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--orbit-border)] text-[12.5px] font-medium">
                  {item.githubUrl && (
                    <a
                      href={item.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-primary)]"
                    >
                      <FolderGit2 className="h-3.5 w-3.5" /> Source Repo
                    </a>
                  )}
                  {item.liveDemoUrl && (
                    <a
                      href={item.liveDemoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--orbit-primary)] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Live Showcase
                    </a>
                  )}
                </div>
              </OrbitCard>
            ))}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // HOURLY TRACKER & FORMAL CHANGE ORDERS
  // -------------------------------------------------------------------------
  if (mode === 'tracker') {
    const activeContract = contracts.find((c) => c.id === effectiveContractId);
    const isClient = activeContract?.client?.id === currentUserId;
    return (
      <div className="space-y-6">
        <OrbitSectionHeader
          eyebrow="Time & Scope Ledger"
          title="Work Timer & Change Orders"
          description="Privacy-first session timer (manual log with zero screenshot/keystroke tracking) plus structured contract scope add-ons."
          actions={
            contracts.length > 0 ? (
              <select
                aria-label="Select contract for tracker"
                value={effectiveContractId}
                onChange={(e) => setSelectedContractId(e.target.value)}
                className={`${orbitInputClass} max-w-xs`}
              >
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            ) : undefined
          }
        />

        {!effectiveContractId ? (
          <OrbitEmptyState
            icon={Clock}
            title="No active contracts for time tracking"
            description="Accept or launch an active contract to track manual work sessions and submit formal scope change orders."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Work Diary */}
            <OrbitCard className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[var(--orbit-primary)]" />
                  <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                    Session Timer &amp; Timesheet
                  </h3>
                </div>
                <span className="orbit-tabular text-[12px] font-medium text-[var(--orbit-text-secondary)]">
                  {totalMins}m logged · {approvedMins}m approved
                </span>
              </div>

              {!isClient && (
                <OrbitCard subtle padding="p-4" className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      value={trackerActivity}
                      onChange={(e) => setTrackerActivity(e.target.value)}
                      placeholder="Track (Engineering, UI Design)"
                      className={orbitInputClass}
                    />
                    <input
                      value={trackerMemo}
                      onChange={(e) => setTrackerMemo(e.target.value)}
                      placeholder="Session focus summary"
                      className={orbitInputClass}
                    />
                  </div>
                  {activeSessionId ? (
                    <OrbitButton
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await workflowV2Service.stopWorkSession(
                          activeSessionId,
                          trackerMemo,
                        );
                        toast.success('Work session logged to timesheet.');
                        setTrackerMemo('');
                        await loadData();
                      }}
                    >
                      <Square className="h-3.5 w-3.5" /> Stop &amp; Submit Session
                    </OrbitButton>
                  ) : (
                    <OrbitButton
                      size="sm"
                      onClick={async () => {
                        await workflowV2Service.startWorkSession(
                          effectiveContractId,
                          {
                            activityLabel: trackerActivity,
                            memo: trackerMemo,
                          },
                        );
                        toast.success('Work session timer running.');
                        await loadData();
                      }}
                    >
                      <Play className="h-3.5 w-3.5" /> Start Session Timer
                    </OrbitButton>
                  )}
                </OrbitCard>
              )}

              <div className="space-y-2">
                {sessions.length === 0 ? (
                  <p className="text-[13px] text-[var(--orbit-text-muted)] py-4 text-center">
                    No recorded work sessions on this contract yet.
                  </p>
                ) : (
                  sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 p-3 text-[12.5px]"
                    >
                      <div>
                        <p className="font-semibold text-[var(--orbit-text)]">
                          {s.activityLabel} ·{' '}
                          <span className="orbit-tabular">{s.durationMinutes} min</span>
                        </p>
                        {s.memo && (
                          <p className="text-[var(--orbit-text-secondary)]">{s.memo}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <OrbitBadge
                          tone={
                            s.status === 'APPROVED'
                              ? 'success'
                              : s.status === 'ACTIVE'
                                ? 'citrus'
                                : 'neutral'
                          }
                        >
                          {s.status}
                        </OrbitBadge>
                        {isClient && s.status === 'SUBMITTED' && (
                          <OrbitButton
                            size="sm"
                            onClick={async () => {
                              await workflowV2Service.reviewWorkSession(
                                s.id,
                                'APPROVED',
                              );
                              toast.success('Work session approved.');
                              await loadData();
                            }}
                          >
                            Approve
                          </OrbitButton>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </OrbitCard>

            {/* Change Orders */}
            <OrbitCard className="space-y-4">
              <div className="flex items-center gap-2">
                <FileDiff className="h-4 w-4 text-[var(--orbit-primary)]" />
                <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                  Scope Change Orders
                </h3>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await workflowV2Service.createChangeOrder(effectiveContractId, {
                      title: coTitle,
                      originalScope:
                        coOrig || activeContract?.title || 'Original scope',
                      requestedScope: coReq,
                      additionalPriceMinor:
                        Math.max(0, Number(coPrice) || 0) * 100,
                    });
                    toast.success('Change order proposed — awaiting partner sign-off.');
                    setCoTitle('');
                    setCoOrig('');
                    setCoReq('');
                    await loadData();
                  } catch (err) {
                    toast.error(
                      getApiErrorMessage(err, 'Could not propose change order.'),
                    );
                  }
                }}
                className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 p-4 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    required
                    value={coTitle}
                    onChange={(e) => setCoTitle(e.target.value)}
                    placeholder="Change title (e.g., Export Module)"
                    className={orbitInputClass}
                  />
                  <input
                    required
                    type="number"
                    value={coPrice}
                    onChange={(e) => setCoPrice(e.target.value)}
                    placeholder="Add-on fee (INR)"
                    className={`${orbitInputClass} orbit-tabular`}
                  />
                </div>
                <input
                  required
                  value={coReq}
                  onChange={(e) => setCoReq(e.target.value)}
                  placeholder="Describe expanded scope & delivery impact..."
                  className={orbitInputClass}
                />
                <OrbitButton type="submit" size="sm" variant="secondary">
                  Propose Change Order
                </OrbitButton>
              </form>

              <div className="space-y-2">
                {changeOrders.length === 0 ? (
                  <p className="text-[13px] text-[var(--orbit-text-muted)] py-4 text-center">
                    No change orders proposed on this contract.
                  </p>
                ) : (
                  changeOrders.map((co) => (
                    <div
                      key={co.id}
                      className="rounded-xl border border-[var(--orbit-border)] p-3.5 text-[12.5px] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--orbit-text)]">
                          {co.title}
                        </span>
                        <span className="orbit-tabular font-semibold text-[var(--orbit-primary)]">
                          +{formatDisplayMoney(co.additionalPriceMinor, currency)}
                        </span>
                      </div>
                      <p className="text-[var(--orbit-text-secondary)]">
                        {co.requestedScope}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11.5px] text-[var(--orbit-text-muted)]">
                          {co.status} · Client: {co.clientApproved ? 'Approved' : 'Pending'} · Specialist:{' '}
                          {co.freelancerApproved ? 'Approved' : 'Pending'}
                        </span>
                        {co.status === 'PENDING' && (
                          <OrbitButton
                            size="sm"
                            onClick={async () => {
                              await workflowV2Service.respondChangeOrder(
                                co.id,
                                'APPROVE',
                              );
                              toast.success('Change order approved! Milestone added.');
                              await loadData();
                            }}
                          >
                            Approve Change
                          </OrbitButton>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </OrbitCard>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // CONSULTATIONS & RETAINERS
  // -------------------------------------------------------------------------
  if (mode === 'consultations') {
    return (
      <div className="space-y-6">
        <OrbitSectionHeader
          eyebrow="Advisory & Retainers"
          title="1:1 Consultations & Recurring Retainers"
          description="Schedule 30 or 60-minute LiveKit consultation rooms and manage active weekly/monthly retainers."
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <OrbitCard className="space-y-4">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-[var(--orbit-primary)]" />
              <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                Offer Consultation Session
              </h3>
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
                toast.success('Consultation slot published.');
                setCTitle('');
                setCDesc('');
                await loadData();
              }}
              className="space-y-3"
            >
              <input
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="e.g., 30-Min Architecture & Code Audit"
                className={orbitInputClass}
              />
              <textarea
                required
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="Key outcomes, technical critique, or roadmap review..."
                className={`${orbitInputClass} py-2`}
              />
              <div className="flex flex-wrap gap-2">
                <select
                  value={cDuration}
                  onChange={(e) => setCDuration(e.target.value as '30' | '60')}
                  className={`${orbitInputClass} w-auto`}
                >
                  <option value="30">30 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
                <input
                  type="number"
                  value={cPrice}
                  onChange={(e) => setCPrice(e.target.value)}
                  placeholder="Fee (INR)"
                  className={`${orbitInputClass} w-28 orbit-tabular`}
                />
                <OrbitButton type="submit" size="sm">
                  Publish Slot
                </OrbitButton>
              </div>
            </form>

            <div className="space-y-2.5 pt-3 border-t border-[var(--orbit-border)]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
                Available Specialists ({consultations.length})
              </p>
              {consultations.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] p-3"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
                      {c.title}
                    </p>
                    <p className="orbit-tabular text-[12px] text-[var(--orbit-text-secondary)]">
                      {c.expert?.fullName || 'Expert'} · {c.durationMinutes} min ·{' '}
                      {formatDisplayMoney(c.priceMinor, currency)}
                    </p>
                  </div>
                  {c.expertId !== currentUserId && (
                    <OrbitButton
                      size="sm"
                      onClick={async () => {
                        const tomorrow = new Date(Date.now() + 86400 * 1000).toISOString();
                        await workflowV2Service.bookConsultation(c.id, {
                          scheduledAt: tomorrow,
                          clientNotes: 'Booked via Northstar Orbit',
                        });
                        toast.success('Consultation reserved with LiveKit room code.');
                        await loadData();
                      }}
                    >
                      Book Session
                    </OrbitButton>
                  )}
                </div>
              ))}
            </div>
          </OrbitCard>

          <OrbitCard className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[var(--orbit-primary)]" />
              <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                Booked LiveKit Calls ({bookings.length}) &amp; Retainers ({subscriptions.length})
              </h3>
            </div>

            {bookings.length === 0 ? (
              <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
                No scheduled consultation calls yet.
              </p>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 p-3 text-[12.5px] space-y-1"
                >
                  <p className="font-semibold text-[var(--orbit-text)]">
                    {b.offering?.title || '1:1 Consultation'} ({b.durationMinutes}m)
                  </p>
                  <p className="text-[var(--orbit-text-secondary)]">
                    Scheduled: {new Date(b.scheduledAt).toLocaleString()} · LiveKit room:{' '}
                    <code className="font-mono text-[var(--orbit-primary)]">
                      {b.livekitRoomName}
                    </code>
                  </p>
                </div>
              ))
            )}

            <div className="pt-3 border-t border-[var(--orbit-border)] space-y-2.5">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--orbit-text)]">
                <Repeat className="h-3.5 w-3.5 text-[var(--orbit-primary)]" /> Active Retainers
              </div>
              {subscriptions.length === 0 ? (
                <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
                  No recurring weekly or monthly retainers active yet.
                </p>
              ) : (
                subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--orbit-border)] p-3 text-[12.5px]"
                  >
                    <div>
                      <p className="font-semibold text-[var(--orbit-text)]">
                        {sub.title}
                      </p>
                      <p className="orbit-tabular text-[var(--orbit-text-secondary)]">
                        {sub.billingCycle} ·{' '}
                        {formatDisplayMoney(sub.priceMinor, currency)} · {sub.status}
                      </p>
                    </div>
                    {sub.status === 'ACTIVE' && (
                      <OrbitButton
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await workflowV2Service.updateSubscription(
                            sub.id,
                            'PAUSED',
                          );
                          toast.success('Retainer paused.');
                          await loadData();
                        }}
                      >
                        Pause
                      </OrbitButton>
                    )}
                  </div>
                ))
              )}
            </div>
          </OrbitCard>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // REPUTATION STANDING
  // -------------------------------------------------------------------------
  if (mode === 'reputation') {
    const tiers = [
      'Newcomer',
      'Rising Talent',
      'Established Professional',
      'Expert Professional',
      'Top Professional',
      'Northstar Verified Pro',
    ];
    return (
      <div className="space-y-5">
        <OrbitSectionHeader
          eyebrow="Verified Trust"
          title="Reputation & Standing"
          description="Transparent merit progression driven by settled milestones, on-time delivery, and verified client ratings."
        />
        {loading || !reputation ? (
          <OrbitSkeleton rows={2} />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <OrbitStatTile
                label="Current Tier"
                value={reputation.levelLabel}
                tone="indigo"
                icon={Award}
              />
              <OrbitStatTile
                label="Reliability Score"
                value={`${reputation.reliabilityScore}%`}
                tone="success"
                icon={ShieldCheck}
              />
              <OrbitStatTile
                label="Completed Projects"
                value={String(reputation.completedProjects)}
                tone="blue"
                icon={CheckCircle2}
              />
              <OrbitStatTile
                label="Average Rating"
                value={`${reputation.averageRating.toFixed(1)} ★ (${reputation.reviewCount})`}
                tone="warning"
                icon={Sparkles}
              />
            </div>

            <OrbitCard className="space-y-3">
              <p className="text-[14px] font-semibold text-[var(--orbit-text)]">
                Milestone Progression Ladder
              </p>
              <div className="flex flex-wrap gap-2">
                {tiers.map((tier) => (
                  <OrbitFilterChip
                    key={tier}
                    label={tier}
                    active={reputation.levelLabel === tier}
                    onClick={() => undefined}
                  />
                ))}
              </div>
              <p className="text-[13px] text-[var(--orbit-text-secondary)] leading-relaxed">
                {reputation.criteriaExplanation}
              </p>
            </OrbitCard>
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
        <OrbitCard className="space-y-4">
          <h3 className="text-[16px] font-semibold text-[var(--orbit-text)]">
            Direct Project Invitations
          </h3>
          {invitations.length === 0 ? (
            <p className="text-[13px] text-[var(--orbit-text-muted)]">
              No direct client invitations right now.
            </p>
          ) : (
            invitations.map((inv) => (
              <div
                key={inv.id}
                className="rounded-xl border border-[var(--orbit-border)] p-3.5 text-[12.5px] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[var(--orbit-text)]">
                    {inv.job?.title || 'Project Invitation'}
                  </p>
                  <OrbitBadge tone={inv.status === 'ACCEPTED' ? 'success' : 'neutral'}>
                    {inv.status}
                  </OrbitBadge>
                </div>
                <p className="text-[var(--orbit-text-secondary)]">{inv.message}</p>
                {inv.freelancerId === currentUserId && inv.status === 'PENDING' && (
                  <div className="flex gap-2 pt-1">
                    <OrbitButton
                      size="sm"
                      onClick={async () => {
                        await workflowV2Service.respondInvitation(inv.id, 'ACCEPTED');
                        toast.success('Invitation accepted.');
                        await loadData();
                      }}
                    >
                      Accept Invite
                    </OrbitButton>
                    <OrbitButton
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await workflowV2Service.respondInvitation(inv.id, 'DECLINED');
                        await loadData();
                      }}
                    >
                      Decline
                    </OrbitButton>
                  </div>
                )}
              </div>
            ))
          )}
        </OrbitCard>

        <OrbitCard className="space-y-4">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-[var(--orbit-primary)]" />
            <h3 className="text-[16px] font-semibold text-[var(--orbit-text)]">
              Saved Brief Searches &amp; Alerts
            </h3>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await workflowV2Service.createSavedSearch({
                kind: 'JOBS',
                label: searchLabel,
                query: searchQuery,
              });
              toast.success('Search alert enabled.');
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
              placeholder="Alert label (e.g., Next.js + Prisma)"
              className={`${orbitInputClass} flex-1 min-w-[140px]`}
            />
            <input
              required
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Keywords"
              className={`${orbitInputClass} flex-1 min-w-[120px]`}
            />
            <OrbitButton type="submit" size="sm">
              Save Alert
            </OrbitButton>
          </form>

          <div className="space-y-2">
            {savedSearches.map((ss) => (
              <div
                key={ss.id}
                className="flex items-center justify-between rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 px-3.5 py-2.5 text-[12.5px]"
              >
                <div>
                  <p className="font-semibold text-[var(--orbit-text)]">{ss.label}</p>
                  <p className="text-[var(--orbit-text-secondary)]">
                    Query: &ldquo;{ss.query}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete saved alert ${ss.label}`}
                  onClick={async () => {
                    await workflowV2Service.deleteSavedSearch(ss.id);
                    await loadData();
                  }}
                  className="text-[var(--orbit-text-muted)] hover:text-[var(--orbit-error)] cursor-pointer p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </OrbitCard>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // NOTIFICATIONS CENTER
  // -------------------------------------------------------------------------
  if (mode === 'notifications') {
    return (
      <div className="space-y-5">
        <OrbitSectionHeader
          eyebrow="Inbox"
          title="Workflow Notifications"
          description="Real-time order events, milestone escrow transitions, review alerts, and team invites."
          actions={
            <OrbitButton
              variant="secondary"
              size="sm"
              onClick={async () => {
                await workflowV2Service.markAllNotificationsRead();
                toast.success('All notifications marked read.');
                await loadData();
              }}
            >
              Mark all read
            </OrbitButton>
          }
        />
        {notifications.length === 0 ? (
          <OrbitEmptyState
            icon={Bell}
            title="All caught up"
            description="Orders, milestone updates, invitations, and dispute alerts will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  n.isRead
                    ? 'border-[var(--orbit-border)] bg-[var(--orbit-surface)]'
                    : 'border-[var(--orbit-primary)]/40 bg-[var(--orbit-primary-soft)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-semibold text-[var(--orbit-text)]">
                    {n.title}
                  </p>
                  {!n.isRead && <OrbitBadge tone="indigo">Unread</OrbitBadge>}
                </div>
                <p className="mt-1 text-[13px] text-[var(--orbit-text-secondary)]">
                  {n.body}
                </p>
                <p className="mt-1.5 text-[11.5px] text-[var(--orbit-text-muted)]">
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
  // WORKFLOW AI COPILOT (Split Workspace)
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-5">
      <OrbitSectionHeader
        eyebrow="Copilot Studio"
        title="Workflow AI Assistant"
        description="Draft structured client project briefs, tailored proposal pitches, milestone schedules, and 3-tier service listings."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-5 items-start">
        <OrbitCard>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAiRunning(true);
              try {
                const res = await workflowV2Service.runAiAssist({
                  mode: aiMode,
                  prompt: aiPrompt,
                  budgetRupees: Number(aiBudget) || 5000,
                  skills: aiSkills
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                });
                setAiOutput(res.output);
              } catch (err) {
                toast.error(getApiErrorMessage(err, 'AI generation failed.'));
              } finally {
                setAiRunning(false);
              }
            }}
            className="space-y-4"
          >
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['JOB_DESCRIPTION', 'Project Brief'],
                  ['PROPOSAL_DRAFT', 'Proposal Pitch'],
                  ['MILESTONE_PLAN', 'Milestone Schedule'],
                  ['SERVICE_COPY', 'Service Tiers'],
                  ['PORTFOLIO_POLISH', 'Case Study Polish'],
                ] as const
              ).map(([id, label]) => (
                <OrbitFilterChip
                  key={id}
                  label={label}
                  active={aiMode === id}
                  onClick={() => setAiMode(id)}
                />
              ))}
            </div>

            <textarea
              required
              rows={4}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Describe scope, target deliverables, or client constraints..."
              className={`${orbitInputClass} py-2.5`}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="number"
                value={aiBudget}
                onChange={(e) => setAiBudget(e.target.value)}
                placeholder="Target budget (INR)"
                className={`${orbitInputClass} orbit-tabular`}
              />
              <input
                value={aiSkills}
                onChange={(e) => setAiSkills(e.target.value)}
                placeholder="Core stack / skills"
                className={orbitInputClass}
              />
            </div>

            <OrbitButton type="submit" disabled={aiRunning}>
              {aiRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{aiRunning ? 'Synthesizing...' : 'Generate Structured Draft'}</span>
            </OrbitButton>
          </form>
        </OrbitCard>

        <OrbitCard subtle className="space-y-3 min-h-[260px] flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--orbit-primary)]">
              <CheckCircle2 className="h-4 w-4" /> Structured Draft Preview
            </span>
            {aiOutput && (
              <OrbitButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  void navigator.clipboard?.writeText(aiOutput);
                  toast.success('Draft copied to clipboard.');
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </OrbitButton>
            )}
          </div>

          {aiOutput ? (
            <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-[var(--orbit-text)] rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] p-4 flex-1">
              {aiOutput}
            </pre>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[13px] text-[var(--orbit-text-muted)]">
              <Sparkles className="w-6 h-6 mb-2 text-[var(--orbit-primary)] opacity-70" />
              Select a drafting preset on the left and enter your context to synthesize a ready-to-use deliverable.
            </div>
          )}
        </OrbitCard>
      </div>
    </div>
  );
}
