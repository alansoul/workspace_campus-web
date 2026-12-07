'use client';

import React from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Clock,
  ExternalLink,
  MessageSquare,
  Star,
  TrendingUp,
} from 'lucide-react';
import { formatMinorCurrency } from '../../services/northstar.service';
import { InteractiveTrendGraph } from '@/components/ui/InteractiveTrendGraph';
import type {
  MarketplaceContract,
  ReviewLedgerResponse,
  RoleAnalyticsResponse,
} from '../../types/northstar.types';
import {
  OrbitBadge,
  OrbitCard,
  OrbitEmptyState,
  OrbitSkeleton,
} from '../orbit/OrbitPrimitives';

export function ContractMessagesHub({
  contracts,
  viewerRole,
}: {
  contracts: MarketplaceContract[];
  viewerRole: 'CLIENT' | 'FREELANCER';
}) {
  return (
    <OrbitCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[var(--orbit-primary)]" />
            Contract Workroom Messages ({contracts.length})
          </h2>
          <p className="text-[12.5px] text-[var(--orbit-text-secondary)]">
            Jump directly into encrypted Socket.IO workroom threads tied to active agreements.
          </p>
        </div>
        <Link
          href="/chat"
          className="orbit-focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[var(--orbit-border)] px-3.5 py-2 text-[12px] font-medium text-[var(--orbit-text)] hover:bg-[var(--orbit-surface-2)]"
        >
          Open All Chats <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {contracts.length === 0 ? (
        <OrbitEmptyState
          icon={MessageSquare}
          title="No contract threads active yet"
          description="Dedicated project messaging channels open automatically as soon as a proposal or service order initiates a contract."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {contracts.map((ctr) => {
            const partner = viewerRole === 'CLIENT' ? ctr.freelancer : ctr.client;
            const channelHref = ctr.chatChannelId
              ? `/chat?channel=${ctr.chatChannelId}`
              : '/chat';
            const nextMilestone =
              ctr.milestones?.find((m) => m.status !== 'SETTLED') ??
              ctr.milestones?.[0];

            return (
              <div
                key={ctr.id}
                className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-[var(--orbit-text)] truncate">
                      {ctr.title}
                    </h3>
                    <OrbitBadge tone="indigo">{ctr.status}</OrbitBadge>
                  </div>
                  <p className="text-[12px] text-[var(--orbit-text-secondary)]">
                    {viewerRole === 'CLIENT' ? 'Specialist' : 'Client'}:{' '}
                    <span className="font-medium text-[var(--orbit-text)]">
                      {partner.fullName}
                    </span>{' '}
                    (@{partner.username})
                  </p>
                  {nextMilestone && (
                    <p className="orbit-tabular text-[11.5px] text-[var(--orbit-text-muted)]">
                      Next milestone: {nextMilestone.title} ·{' '}
                      {formatMinorCurrency(nextMilestone.amountMinor, ctr.currency)} (
                      {nextMilestone.status})
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--orbit-border)]">
                  <span className="orbit-tabular text-[13px] font-semibold text-[var(--orbit-text)]">
                    {formatMinorCurrency(ctr.agreedPriceMinor, ctr.currency)}
                  </span>
                  <Link
                    href={channelHref}
                    className="orbit-focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Open Room Chat
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </OrbitCard>
  );
}

export function ReviewsLedgerPanel({
  reviews,
  isLoading,
  roleLabel,
}: {
  reviews: ReviewLedgerResponse | null;
  isLoading?: boolean;
  roleLabel: string;
}) {
  const received = reviews?.received ?? [];
  const authored = reviews?.authored ?? [];
  const avg = reviews?.averageRating ?? 0;

  return (
    <div className="space-y-5">
      <OrbitCard className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            Verified {roleLabel} Reviews &amp; Trust Score
          </h2>
          <p className="text-[12.5px] text-[var(--orbit-text-secondary)]">
            Feedback recorded upon approved or settled milestones shapes your public standing.
          </p>
        </div>
        <div className="text-right">
          <p className="orbit-tabular text-[24px] font-bold text-[var(--orbit-text)]">
            {avg.toFixed(2)} ★
          </p>
          <p className="orbit-tabular text-[12px] text-[var(--orbit-text-muted)]">
            {reviews?.totalReceived ?? 0} received · {authored.length} given
          </p>
        </div>
      </OrbitCard>

      {isLoading ? (
        <OrbitSkeleton rows={2} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <OrbitCard className="space-y-3">
            <h3 className="text-[14px] font-semibold text-[var(--orbit-text)]">
              Feedback Received ({received.length})
            </h3>
            {received.length === 0 ? (
              <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
                Complete an active milestone contract to receive your first verified rating.
              </p>
            ) : (
              <div className="space-y-2.5">
                {received.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/40 p-3.5 space-y-1 text-[12.5px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--orbit-text)]">
                        {rev.author?.fullName || 'Verified Member'}
                      </span>
                      <span className="orbit-tabular font-semibold text-amber-500">
                        {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))} ({rev.rating}/5)
                      </span>
                    </div>
                    {rev.contract?.title && (
                      <p className="text-[11.5px] text-[var(--orbit-primary)]">
                        Contract: {rev.contract.title}
                      </p>
                    )}
                    {rev.comment && (
                      <p className="text-[var(--orbit-text-secondary)]">{rev.comment}</p>
                    )}
                    <p className="text-[11px] text-[var(--orbit-text-muted)]">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </OrbitCard>

          <OrbitCard className="space-y-3">
            <h3 className="text-[14px] font-semibold text-[var(--orbit-text)]">
              Reviews You Authored ({authored.length})
            </h3>
            {authored.length === 0 ? (
              <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
                Publish a review inside any active or settled Contract Room to endorse collaborators.
              </p>
            ) : (
              <div className="space-y-2.5">
                {authored.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/40 p-3.5 space-y-1 text-[12.5px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--orbit-text)]">
                        For {rev.targetUser?.fullName || 'Collaborator'}
                      </span>
                      <span className="orbit-tabular font-semibold text-amber-500">
                        {rev.rating}/5 ★
                      </span>
                    </div>
                    {rev.contract?.title && (
                      <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
                        {rev.contract.title}
                      </p>
                    )}
                    {rev.comment && (
                      <p className="text-[var(--orbit-text-secondary)]">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </OrbitCard>
        </div>
      )}
    </div>
  );
}

export function RoleAnalyticsPanel({
  analytics,
  mode,
  isLoading,
}: {
  analytics: RoleAnalyticsResponse | null;
  mode: 'CLIENT' | 'FREELANCER';
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <OrbitSkeleton rows={3} />;
  }

  const monthly = analytics?.monthlySeries ?? [
    { key: '1', month: 'Jul', earnedMinor: 0, spentMinor: 0, contractsCount: 0, proposalsCount: 0 },
    { key: '2', month: 'Aug', earnedMinor: 0, spentMinor: 0, contractsCount: 0, proposalsCount: 0 },
    { key: '3', month: 'Sep', earnedMinor: 0, spentMinor: 0, contractsCount: 0, proposalsCount: 0 },
    { key: '4', month: 'Oct', earnedMinor: 0, spentMinor: 0, contractsCount: 0, proposalsCount: 0 },
    { key: '5', month: 'Nov', earnedMinor: 0, spentMinor: 0, contractsCount: 0, proposalsCount: 0 },
    { key: '6', month: 'Dec', earnedMinor: 0, spentMinor: 0, contractsCount: 0, proposalsCount: 0 },
  ];

  const renderTrendChart = (field: 'spentMinor' | 'earnedMinor', title: string) => {
    const points = monthly.map((pt) => {
      const val = field === 'spentMinor' ? pt.spentMinor : pt.earnedMinor;
      return {
        key: pt.key,
        label: pt.month,
        value: Math.round(val / 100),
        displayValue: formatMinorCurrency(val, 'INR'),
        meta: `${pt.contractsCount} contract${pt.contractsCount === 1 ? '' : 's'}`,
      };
    });
    return (
      <InteractiveTrendGraph
        title={title}
        subtitle="Inspect monthly trajectories · Switch Area & Bar modes"
        points={points}
        accent="indigo"
        defaultMode="area"
      />
    );
  };

  const renderMilestoneDonut = (
    ms: { funded: number; submitted: number; settled: number; pending: number } | undefined,
    title: string,
  ) => {
    const counts = ms ?? { funded: 0, submitted: 0, settled: 0, pending: 0 };
    const total = Math.max(
      1,
      counts.funded + counts.submitted + counts.settled + counts.pending,
    );
    const items = [
      { label: 'Settled', value: counts.settled, color: '#238A69' },
      { label: 'In Review', value: counts.submitted, color: '#BC7A22' },
      { label: 'Escrow Funded', value: counts.funded, color: '#6558F5' },
      { label: 'Planned', value: counts.pending, color: '#9599AB' },
    ];
    const r = 40;
    const c = 2 * Math.PI * r;
    const segments = items.reduce<
      Array<{ label: string; value: number; color: string; dash: number; offset: number }>
    >((acc, item) => {
      const prevDashSum = acc.reduce((sum, x) => sum + x.dash, 0);
      const dash = (item.value / total) * c;
      acc.push({ ...item, dash, offset: -prevDashSum });
      return acc;
    }, []);
    return (
      <OrbitCard className="space-y-3.5">
        <p className="text-[14px] font-semibold text-[var(--orbit-text)]">{title}</p>
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--orbit-surface-2)]">
          {items.map((item) =>
            item.value > 0 ? (
              <div
                key={`bar-${item.label}`}
                style={{
                  width: `${Math.max(4, (item.value / total) * 100)}%`,
                  backgroundColor: item.color,
                }}
                title={`${item.label}: ${item.value}`}
              />
            ) : null,
          )}
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={title}>
            <circle
              cx="52"
              cy="52"
              r={r}
              fill="none"
              stroke="var(--orbit-surface-2)"
              strokeWidth="14"
            />
            <g transform="rotate(-90 52 52)">
              {segments.map((seg) =>
                seg.value > 0 ? (
                  <circle
                    key={seg.label}
                    cx="52"
                    cy="52"
                    r={r}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${seg.dash} ${c}`}
                    strokeDashoffset={seg.offset}
                  />
                ) : null,
              )}
            </g>
            <text
              x="52"
              y="50"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill="var(--orbit-text)"
            >
              {counts.funded + counts.submitted + counts.settled + counts.pending}
            </text>
            <text
              x="52"
              y="63"
              textAnchor="middle"
              fontSize="9"
              fill="var(--orbit-text-muted)"
            >
              milestones
            </text>
          </svg>
          <div className="flex-1 min-w-[140px] space-y-1.5 text-[12.5px]">
            {items.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[var(--orbit-text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
                <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </OrbitCard>
    );
  };

  if (mode === 'CLIENT') {
    const c = analytics?.client;
    const totalCat = Math.max(
      1,
      (c?.categoryBreakdown ?? []).reduce((sum, item) => sum + item.count, 0),
    );
    const funnelMax = Math.max(1, c?.proposalsReceived ?? 0, c?.jobsPosted ?? 0);
    const funnelRows = [
      { label: 'Briefs Published', value: c?.jobsPosted ?? 0, color: '#6558F5' },
      { label: 'Proposals Received', value: c?.proposalsReceived ?? 0, color: '#3D7BFA' },
      { label: 'Shortlisted', value: c?.shortlistedApplicants ?? 0, color: '#A394FF' },
      { label: 'Hired Contracts', value: c?.hiredContractsCount ?? 0, color: '#238A69' },
    ];
    return (
      <OrbitCard className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[var(--orbit-primary)]" />
            Client Hiring Funnel &amp; Escrow Spend
          </h2>
          <OrbitBadge tone="indigo">
            <span className="orbit-tabular">{c?.conversionRatePct ?? 0}% hire conversion</span>
          </OrbitBadge>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <OrbitCard subtle padding="p-3.5">
            <p className="text-[11.5px] text-[var(--orbit-text-muted)]">Briefs / Open</p>
            <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-text)] mt-0.5">
              {c?.jobsPosted ?? 0} / {c?.openJobs ?? 0}
            </p>
          </OrbitCard>
          <OrbitCard subtle padding="p-3.5">
            <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
              Bids / Shortlisted
            </p>
            <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-text)] mt-0.5">
              {c?.proposalsReceived ?? 0} / {c?.shortlistedApplicants ?? 0}
            </p>
          </OrbitCard>
          <OrbitCard subtle padding="p-3.5">
            <p className="text-[11.5px] text-[var(--orbit-text-muted)]">Escrow Released</p>
            <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-success)] mt-0.5">
              {formatMinorCurrency(c?.totalSpentMinor ?? 0)}
            </p>
          </OrbitCard>
          <OrbitCard subtle padding="p-3.5">
            <p className="text-[11.5px] text-[var(--orbit-text-muted)]">Active Escrow Hold</p>
            <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-text)] mt-0.5">
              {formatMinorCurrency(c?.escrowHeldMinor ?? 0)}
            </p>
          </OrbitCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {renderTrendChart('spentMinor', 'Monthly Escrow Spend Trend')}
          {renderMilestoneDonut(c?.milestoneBreakdown, 'Escrow Milestone Status')}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <OrbitCard subtle padding="p-4" className="space-y-3">
            <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
              Hiring Conversion Pipeline
            </p>
            {funnelRows.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[var(--orbit-text-secondary)]">{row.label}</span>
                  <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                    {row.value}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--orbit-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.max(row.value > 0 ? 8 : 2, Math.round((row.value / funnelMax) * 100))}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </OrbitCard>

          <OrbitCard subtle padding="p-4" className="space-y-2.5">
            <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
              Work Category Distribution
            </p>
            {(c?.categoryBreakdown ?? []).length === 0 ? (
              <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
                Publish briefs across any work track to visualize category demand.
              </p>
            ) : (
              c!.categoryBreakdown.map((item) => {
                const pct = Math.max(6, Math.round((item.count / totalCat) * 100));
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="truncate text-[var(--orbit-text-secondary)]">
                        {item.category}
                      </span>
                      <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--orbit-surface)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--orbit-primary)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </OrbitCard>
        </div>
      </OrbitCard>
    );
  }

  const f = analytics?.freelancer;
  const loggedHours = ((f?.loggedMinutes ?? 0) / 60).toFixed(1);
  const fFunnelMax = Math.max(1, f?.proposalsSent ?? 0);
  const fFunnel = [
    { label: 'Proposals Sent', value: f?.proposalsSent ?? 0, color: '#6558F5' },
    { label: 'Shortlisted', value: f?.shortlistedProposals ?? 0, color: '#3D7BFA' },
    { label: 'Won Contracts', value: f?.acceptedProposals ?? 0, color: '#8177FF' },
    { label: 'Completed Contracts', value: f?.completedContracts ?? 0, color: '#238A69' },
  ];

  return (
    <OrbitCard className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[var(--orbit-primary)]" />
          Specialist Earnings &amp; Win-Rate Telemetry
        </h2>
        <OrbitBadge tone="indigo">
          <span className="orbit-tabular">{f?.winRatePct ?? 0}% win rate</span>
        </OrbitBadge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <OrbitCard subtle padding="p-3.5">
          <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
            Proposals Sent / Won
          </p>
          <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-text)] mt-0.5">
            {f?.proposalsSent ?? 0} / {f?.acceptedProposals ?? 0}
          </p>
        </OrbitCard>
        <OrbitCard subtle padding="p-3.5">
          <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
            Verified Lifetime Earned
          </p>
          <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-success)] mt-0.5">
            {formatMinorCurrency(f?.totalEarnedMinor ?? 0)}
          </p>
        </OrbitCard>
        <OrbitCard subtle padding="p-3.5">
          <p className="text-[11.5px] text-[var(--orbit-text-muted)] flex items-center gap-1">
            <Clock className="w-3 h-3" /> Tracked Time
          </p>
          <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-text)] mt-0.5">
            {loggedHours} hrs
          </p>
        </OrbitCard>
        <OrbitCard subtle padding="p-3.5">
          <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
            Rating ({f?.totalReviewsReceived ?? 0} reviews)
          </p>
          <p className="orbit-tabular text-[19px] font-semibold text-[#BC7A22] mt-0.5">
            {(f?.averageRating ?? 0).toFixed(2)} ★
          </p>
        </OrbitCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderTrendChart('earnedMinor', 'Monthly Earnings Trajectory')}
        {renderMilestoneDonut(
          f?.milestoneBreakdown,
          'Milestone Settlement Distribution',
        )}
      </div>

      <OrbitCard subtle padding="p-4" className="space-y-3">
        <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
          Proposal-to-Contract Conversion Funnel
        </p>
        {fFunnel.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-[12px]">
              <span className="text-[var(--orbit-text-secondary)]">{row.label}</span>
              <span className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                {row.value}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--orbit-surface)] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(row.value > 0 ? 8 : 2, Math.round((row.value / fFunnelMax) * 100))}%`,
                  backgroundColor: row.color,
                }}
              />
            </div>
          </div>
        ))}
      </OrbitCard>
    </OrbitCard>
  );
}
