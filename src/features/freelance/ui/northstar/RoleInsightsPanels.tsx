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

  if (mode === 'CLIENT') {
    const c = analytics?.client;
    const totalCat = Math.max(
      1,
      (c?.categoryBreakdown ?? []).reduce((sum, item) => sum + item.count, 0),
    );
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              Client Hiring Funnel & Escrow Spend
            </h2>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {c?.conversionRatePct ?? 0}% hire rate
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
              <p className="text-[11px] text-slate-500">Jobs / Open</p>
              <p className="text-lg font-semibold tabular-nums mt-0.5">
                {c?.jobsPosted ?? 0} / {c?.openJobs ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
              <p className="text-[11px] text-slate-500">Proposals / Shortlisted</p>
              <p className="text-lg font-semibold tabular-nums mt-0.5">
                {c?.proposalsReceived ?? 0} / {c?.shortlistedApplicants ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
              <p className="text-[11px] text-slate-500">Total Escrow Released</p>
              <p className="text-lg font-semibold tabular-nums text-emerald-600 mt-0.5">
                {formatMinorCurrency(c?.totalSpentMinor ?? 0)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
              <p className="text-[11px] text-slate-500">Active Escrow Held</p>
              <p className="text-lg font-semibold tabular-nums text-blue-600 mt-0.5">
                {formatMinorCurrency(c?.escrowHeldMinor ?? 0)}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category Demand Breakdown
            </p>
            {(c?.categoryBreakdown ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">Publish projects to see category analytics.</p>
            ) : (
              c!.categoryBreakdown.map((item) => {
                const pct = Math.max(6, Math.round((item.count / totalCat) * 100));
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{item.category}</span>
                      <span className="font-semibold tabular-nums">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600"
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
    );
  }

  const f = analytics?.freelancer;
  const loggedHours = ((f?.loggedMinutes ?? 0) / 60).toFixed(1);
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600" />
          Specialist Performance & Earnings Analytics
        </h2>
        <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {f?.winRatePct ?? 0}% proposal win rate
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
          <p className="text-[11px] text-slate-500">Proposals Sent / Accepted</p>
          <p className="text-lg font-semibold tabular-nums mt-0.5">
            {f?.proposalsSent ?? 0} / {f?.acceptedProposals ?? 0}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
          <p className="text-[11px] text-slate-500">Verified Lifetime Earned</p>
          <p className="text-lg font-semibold tabular-nums text-emerald-600 mt-0.5">
            {formatMinorCurrency(f?.totalEarnedMinor ?? 0)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Tracked Contract Time
          </p>
          <p className="text-lg font-semibold tabular-nums mt-0.5">{loggedHours} hrs</p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5">
          <p className="text-[11px] text-slate-500">Rating ({f?.totalReviewsReceived ?? 0} reviews)</p>
          <p className="text-lg font-semibold tabular-nums text-amber-600 mt-0.5">
            {(f?.averageRating ?? 0).toFixed(2)} ★
          </p>
        </div>
      </div>
    </div>
  );
}
