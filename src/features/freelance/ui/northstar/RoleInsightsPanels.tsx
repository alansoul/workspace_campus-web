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
import type {
  MarketplaceContract,
  ReviewLedgerResponse,
  RoleAnalyticsResponse,
} from '../../types/northstar.types';

export function ContractMessagesHub({
  contracts,
  viewerRole,
}: {
  contracts: MarketplaceContract[];
  viewerRole: 'CLIENT' | 'FREELANCER';
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            Contract Workroom Messages ({contracts.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Jump straight into end-to-end Socket.IO contract threads linked with your active agreements.
          </p>
        </div>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Open All Chats <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {contracts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
          Private workroom chat channels open automatically as soon as a proposal is accepted into a contract.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {contracts.map((ctr) => {
            const partner = viewerRole === 'CLIENT' ? ctr.freelancer : ctr.client;
            const channelHref = ctr.chatChannelId ? `/chat?channel=${ctr.chatChannelId}` : '/chat';
            const nextMilestone =
              ctr.milestones?.find((m) => m.status !== 'SETTLED') ?? ctr.milestones?.[0];

            return (
              <div
                key={ctr.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ctr.title}
                    </h3>
                    <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300 shrink-0">
                      {ctr.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {viewerRole === 'CLIENT' ? 'Specialist' : 'Client'}:{' '}
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {partner.fullName}
                    </span>{' '}
                    (@{partner.username})
                  </p>
                  {nextMilestone && (
                    <p className="text-[11px] text-slate-500">
                      Current milestone: {nextMilestone.title} ·{' '}
                      {formatMinorCurrency(nextMilestone.amountMinor, ctr.currency)} (
                      {nextMilestone.status})
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <span className="text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {formatMinorCurrency(ctr.agreedPriceMinor, ctr.currency)}
                  </span>
                  <Link
                    href={channelHref}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Open Room Chat
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            Verified {roleLabel} Reviews & Reputation
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ratings submitted upon milestone completion directly update public marketplace rankings.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {avg.toFixed(2)} ★
            </p>
            <p className="text-[11px] text-slate-500">
              {reviews?.totalReceived ?? 0} received · {authored.length} given
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Feedback Received ({received.length})
            </h3>
            {received.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete a contract to receive your first verified client or specialist rating.
              </p>
            ) : (
              <div className="space-y-2.5">
                {received.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {rev.author?.fullName || 'Verified User'}
                      </span>
                      <span className="font-semibold text-amber-600 tabular-nums">
                        {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))} ({rev.rating}/5)
                      </span>
                    </div>
                    {rev.contract?.title && (
                      <p className="text-[11px] text-blue-600 dark:text-blue-400">
                        Contract: {rev.contract.title}
                      </p>
                    )}
                    {rev.comment && (
                      <p className="text-slate-600 dark:text-slate-300">{rev.comment}</p>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Reviews You Authored ({authored.length})
            </h3>
            {authored.length === 0 ? (
              <p className="text-xs text-slate-500">
                Submit a review inside any active or completed Contract Room to build peer trust.
              </p>
            ) : (
              <div className="space-y-2.5">
                {authored.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        For {rev.targetUser?.fullName || 'Collaborator'}
                      </span>
                      <span className="font-semibold text-amber-600 tabular-nums">
                        {rev.rating}/5 ★
                      </span>
                    </div>
                    {rev.contract?.title && (
                      <p className="text-[11px] text-slate-500">{rev.contract.title}</p>
                    )}
                    {rev.comment && (
                      <p className="text-slate-600 dark:text-slate-300">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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
    return <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />;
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
    const maxVal = Math.max(
      100,
      ...monthly.map((m) => (field === 'spentMinor' ? m.spentMinor : m.earnedMinor)),
    );
    const barW = 36;
    const gap = 22;
    const height = 130;
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-zinc-800">{title}</p>
          <span className="text-[11px] font-medium text-zinc-500">Last 6 months</span>
        </div>
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${monthly.length * (barW + gap)} ${height + 28}`}
            className="w-full h-40 min-w-[300px]"
            role="img"
            aria-label={title}
          >
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = height - ratio * (height - 18);
              return (
                <line
                  key={ratio}
                  x1={0}
                  x2={monthly.length * (barW + gap)}
                  y1={y}
                  y2={y}
                  stroke="#F4F4F5"
                  strokeWidth="1"
                />
              );
            })}
            {monthly.map((pt, i) => {
              const val = field === 'spentMinor' ? pt.spentMinor : pt.earnedMinor;
              const barH = Math.max(val > 0 ? 8 : 3, Math.round((val / maxVal) * (height - 24)));
              const x = i * (barW + gap) + 10;
              const y = height - barH;
              return (
                <g key={pt.key}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={6}
                    fill={val > 0 ? '#14A800' : '#E4E4E7'}
                  />
                  {val > 0 && (
                    <text
                      x={x + barW / 2}
                      y={y - 5}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="600"
                      fill="#0F6E00"
                    >
                      ₹{Math.round(val / 100)}
                    </text>
                  )}
                  <text
                    x={x + barW / 2}
                    y={height + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#71717A"
                  >
                    {pt.month}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const renderMilestoneDonut = (
    ms: { funded: number; submitted: number; settled: number; pending: number } | undefined,
    title: string,
  ) => {
    const counts = ms ?? { funded: 0, submitted: 0, settled: 0, pending: 0 };
    const total = Math.max(1, counts.funded + counts.submitted + counts.settled + counts.pending);
    const items = [
      { label: 'Settled', value: counts.settled, color: '#14A800' },
      { label: 'In Review', value: counts.submitted, color: '#F59E0B' },
      { label: 'Escrow Funded', value: counts.funded, color: '#0284C7' },
      { label: 'Planned', value: counts.pending, color: '#D4D4D8' },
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
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3">
        <p className="text-xs font-semibold text-zinc-800">{title}</p>
        <div className="flex flex-wrap items-center gap-5">
          <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={title}>
            <circle cx="52" cy="52" r={r} fill="none" stroke="#F4F4F5" strokeWidth="14" />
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
            <text x="52" y="50" textAnchor="middle" fontSize="14" fontWeight="700" fill="#18181B">
              {counts.funded + counts.submitted + counts.settled + counts.pending}
            </text>
            <text x="52" y="63" textAnchor="middle" fontSize="9" fill="#71717A">
              milestones
            </text>
          </svg>
          <div className="flex-1 min-w-[140px] space-y-1.5 text-xs">
            {items.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-zinc-600">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
                <span className="font-semibold tabular-nums text-zinc-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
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
      { label: 'Jobs Published', value: c?.jobsPosted ?? 0, color: '#14A800' },
      { label: 'Proposals Received', value: c?.proposalsReceived ?? 0, color: '#16A34A' },
      { label: 'Shortlisted', value: c?.shortlistedApplicants ?? 0, color: '#0284C7' },
      { label: 'Hired Contracts', value: c?.hiredContractsCount ?? 0, color: '#0F6E00' },
    ];
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#14A800]" />
              Client Hiring Funnel &amp; Escrow Spend Analytics
            </h2>
            <span className="rounded-full bg-[#EDF8EB] px-2.5 py-0.5 text-xs font-semibold text-[#0F6E00]">
              {c?.conversionRatePct ?? 0}% hire rate
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
              <p className="text-[11px] text-zinc-500">Jobs / Open</p>
              <p className="text-lg font-semibold tabular-nums mt-0.5 text-zinc-900">
                {c?.jobsPosted ?? 0} / {c?.openJobs ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
              <p className="text-[11px] text-zinc-500">Proposals / Shortlisted</p>
              <p className="text-lg font-semibold tabular-nums mt-0.5 text-zinc-900">
                {c?.proposalsReceived ?? 0} / {c?.shortlistedApplicants ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
              <p className="text-[11px] text-zinc-500">Total Escrow Released</p>
              <p className="text-lg font-semibold tabular-nums text-[#14A800] mt-0.5">
                {formatMinorCurrency(c?.totalSpentMinor ?? 0)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
              <p className="text-[11px] text-zinc-500">Active Escrow Held</p>
              <p className="text-lg font-semibold tabular-nums text-zinc-900 mt-0.5">
                {formatMinorCurrency(c?.escrowHeldMinor ?? 0)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {renderTrendChart('spentMinor', 'Monthly Escrow Spend Trend')}
            {renderMilestoneDonut(c?.milestoneBreakdown, 'Escrow Milestone Status')}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2.5">
              <p className="text-xs font-semibold text-zinc-800">Hiring Conversion Funnel</p>
              {funnelRows.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-600">{row.label}</span>
                    <span className="font-semibold tabular-nums text-zinc-900">{row.value}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-zinc-100 overflow-hidden">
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
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2">
              <p className="text-xs font-semibold text-zinc-800">Work Category Demand Breakdown</p>
              {(c?.categoryBreakdown ?? []).length === 0 ? (
                <p className="text-xs text-zinc-500">Publish projects across any field to see category graphs.</p>
              ) : (
                c!.categoryBreakdown.map((item) => {
                  const pct = Math.max(6, Math.round((item.count / totalCat) * 100));
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="truncate">{item.category}</span>
                        <span className="font-semibold tabular-nums">{item.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#14A800]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const f = analytics?.freelancer;
  const loggedHours = ((f?.loggedMinutes ?? 0) / 60).toFixed(1);
  const fFunnelMax = Math.max(1, f?.proposalsSent ?? 0);
  const fFunnel = [
    { label: 'Proposals Sent', value: f?.proposalsSent ?? 0, color: '#14A800' },
    { label: 'Shortlisted', value: f?.shortlistedProposals ?? 0, color: '#0284C7' },
    { label: 'Won / Contracts', value: f?.acceptedProposals ?? 0, color: '#0F6E00' },
    { label: 'Completed Contracts', value: f?.completedContracts ?? 0, color: '#16A34A' },
  ];

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#14A800]" />
          Specialist Performance &amp; Earnings Analytics
        </h2>
        <span className="rounded-full bg-[#EDF8EB] px-2.5 py-0.5 text-xs font-semibold text-[#0F6E00]">
          {f?.winRatePct ?? 0}% proposal win rate
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
          <p className="text-[11px] text-zinc-500">Proposals Sent / Accepted</p>
          <p className="text-lg font-semibold tabular-nums mt-0.5 text-zinc-900">
            {f?.proposalsSent ?? 0} / {f?.acceptedProposals ?? 0}
          </p>
        </div>
        <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
          <p className="text-[11px] text-zinc-500">Verified Lifetime Earned</p>
          <p className="text-lg font-semibold tabular-nums text-[#14A800] mt-0.5">
            {formatMinorCurrency(f?.totalEarnedMinor ?? 0)}
          </p>
        </div>
        <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
          <p className="text-[11px] text-zinc-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Tracked Contract Time
          </p>
          <p className="text-lg font-semibold tabular-nums mt-0.5 text-zinc-900">{loggedHours} hrs</p>
        </div>
        <div className="rounded-xl bg-[#F7F8FA] border border-zinc-100 p-3.5">
          <p className="text-[11px] text-zinc-500">Rating ({f?.totalReviewsReceived ?? 0} reviews)</p>
          <p className="text-lg font-semibold tabular-nums text-amber-600 mt-0.5">
            {(f?.averageRating ?? 0).toFixed(2)} ★
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderTrendChart('earnedMinor', 'Monthly Earnings Growth')}
        {renderMilestoneDonut(f?.milestoneBreakdown, 'Your Milestone Delivery Breakdown')}
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2.5">
        <p className="text-xs font-semibold text-zinc-800">Proposal-to-Contract Funnel</p>
        {fFunnel.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-600">{row.label}</span>
              <span className="font-semibold tabular-nums text-zinc-900">{row.value}</span>
            </div>
            <div className="h-2.5 rounded-full bg-zinc-100 overflow-hidden">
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
      </div>
    </div>
  );
}
