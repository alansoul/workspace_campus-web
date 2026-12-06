'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import { openRazorpayCheckout } from '../../services/gatewayCheckout';
import { workflowV2Service } from '../../services/workflowV2.service';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import type {
  FinancialOverviewResponse,
  MarketplaceContract,
  MilestoneDeliverable,
  MilestoneStatus,
  PaymentProviderType,
} from '../../types/northstar.types';

interface ParsedDeliverableLink {
  label: string;
  url: string;
  isImage: boolean;
}

const SAFE_URL_PREFIX = /^https?:\/\//i;
const IMAGE_URL_HINT = /(\.(?:png|jpe?g|webp|gif|svg)(?:[?#].*)?$|\/image\/upload\/)/i;

function parseDeliverableContent(rawNotes: string): {
  summaryText: string;
  links: ParsedDeliverableLink[];
} {
  const links: ParsedDeliverableLink[] = [];
  const seenUrls = new Set<string>();

  const withoutMd = rawNotes.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (_, label: string, url: string) => {
    if (SAFE_URL_PREFIX.test(url) && !seenUrls.has(url)) {
      seenUrls.add(url);
      links.push({
        label: label.trim() || 'Attached file',
        url,
        isImage: IMAGE_URL_HINT.test(url) || IMAGE_URL_HINT.test(label),
      });
    }
    return '';
  });

  const summaryText = withoutMd
    .replace(/https?:\/\/[^\s)]+/gi, (url: string) => {
      if (SAFE_URL_PREFIX.test(url) && !seenUrls.has(url)) {
        seenUrls.add(url);
        const tail = url.split('/').pop()?.split('?')[0] || 'Open link';
        links.push({
          label: decodeURIComponent(tail).slice(0, 48),
          url,
          isImage: IMAGE_URL_HINT.test(url),
        });
      }
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();

  return { summaryText, links };
}

interface ContractRoomPanelProps {
  contract: MarketplaceContract;
  viewerRole: 'CLIENT' | 'FREELANCER';
  payments?: FinancialOverviewResponse['payments'];
  onRefresh: () => void | Promise<void>;
}

const MILESTONE_STAGE_ORDER: Record<string, number> = {
  CREATED: 0,
  FUNDING_PENDING: 1,
  FUNDED: 2,
  IN_PROGRESS: 3,
  SUBMITTED: 4,
  REVISION_REQUESTED: 4,
  APPROVED: 5,
  SETTLED: 6,
  RELEASED: 6,
  DISPUTED: 7,
  REFUNDED: 7,
};

export function ContractRoomPanel({
  contract,
  viewerRole,
  payments = [],
  onRefresh,
}: ContractRoomPanelProps) {
  const [deliverableNotes, setDeliverableNotes] = useState<Record<string, string>>({});
  const [revisionFeedback, setRevisionFeedback] = useState<Record<string, string>>({});
  const [taskTitle, setTaskTitle] = useState('');
  const [timeMinutes, setTimeMinutes] = useState('60');
  const [timeNote, setTimeNote] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeEvidence, setDisputeEvidence] = useState('');
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [pendingPaymentByMilestone, setPendingPaymentByMilestone] = useState<
    Record<
      string,
      { id: string; provider: PaymentProviderType; providerOrderId: string; isSandbox?: boolean }
    >
  >({});
  const [gatewayMode, setGatewayMode] = useState<'LIVE' | 'SANDBOX' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [localMilestonePatches, setLocalMilestonePatches] = useState<
    Record<
      string,
      {
        status: MilestoneStatus;
        newDeliverable?: MilestoneDeliverable;
        feedback?: string;
      }
    >
  >({});
  const [localReviews, setLocalReviews] = useState<NonNullable<MarketplaceContract['reviews']>>([]);

  const liveContract = useMemo<MarketplaceContract>(() => {
    const updatedMilestones = contract.milestones.map((ms) => {
      const patch = localMilestonePatches[ms.id];
      if (!patch) return ms;
      const serverRank = MILESTONE_STAGE_ORDER[ms.status] ?? 0;
      const patchRank = MILESTONE_STAGE_ORDER[patch.status] ?? 0;
      const serverBehind =
        serverRank < patchRank ||
        (serverRank === patchRank && ms.status !== patch.status);
      if (!serverBehind) {
        return ms;
      }
      const existing = ms.deliverables ?? [];
      const nextDeliverables = patch.newDeliverable
        ? [patch.newDeliverable, ...existing]
        : patch.feedback !== undefined && existing[0]
          ? [
              {
                ...existing[0],
                reviewFeedback: patch.feedback,
                status: patch.status === 'APPROVED' ? 'ACCEPTED' : 'REVISION_REQUESTED',
              },
              ...existing.slice(1),
            ]
          : existing;
      return {
        ...ms,
        status: patch.status,
        deliverables: nextDeliverables,
      };
    });
    const allSettled =
      updatedMilestones.length > 0 &&
      updatedMilestones.every((m) => m.status === 'SETTLED');
    const existingReviews = contract.reviews ?? [];
    const mergedReviews = [
      ...localReviews.filter(
        (lr) =>
          !existingReviews.some(
            (sr) =>
              (sr.authorId && lr.authorId && sr.authorId === lr.authorId) ||
              (sr.author?.id && lr.author?.id && sr.author.id === lr.author.id),
          ),
      ),
      ...existingReviews,
    ];
    return {
      ...contract,
      status: allSettled ? 'COMPLETED' : contract.status,
      milestones: updatedMilestones,
      reviews: mergedReviews,
    };
  }, [contract, localMilestonePatches, localReviews]);

  const patchLocalMilestone = (
    milestoneId: string,
    status: MilestoneStatus,
    extra?: { newDeliverable?: MilestoneDeliverable; feedback?: string },
  ) => {
    setLocalMilestonePatches((prev) => ({
      ...prev,
      [milestoneId]: {
        status,
        newDeliverable: extra?.newDeliverable,
        feedback: extra?.feedback,
      },
    }));
  };

  useEffect(() => {
    if (typeof northstarService.getGatewayStatus !== 'function') return;
    let active = true;
    void northstarService
      .getGatewayStatus()
      .then((st) => {
        if (!active) return;
        const live =
          st.razorpay?.mode === 'LIVE' || st.cashfree?.mode === 'LIVE';
        setGatewayMode(live ? 'LIVE' : 'SANDBOX');
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const resolvePendingOrder = (milestoneId: string) => {
    const liveMs = liveContract.milestones.find((m) => m.id === milestoneId);
    if (liveMs && liveMs.status !== 'CREATED' && liveMs.status !== 'FUNDING_PENDING') {
      return undefined;
    }
    const localPending = pendingPaymentByMilestone[milestoneId];
    if (localPending) return localPending;
    const hydrated = payments.find(
      (p) =>
        (p.status === 'PENDING' || p.status === 'CREATED') &&
        (p.milestoneId === milestoneId || p.milestone?.id === milestoneId),
    );
    if (!hydrated) return undefined;
    return {
      id: hydrated.id,
      provider: hydrated.provider,
      providerOrderId: hydrated.providerOrderId,
      isSandbox: gatewayMode !== 'LIVE',
    };
  };

  const handleFundMilestone = async (milestoneId: string, provider: PaymentProviderType) => {
    setBusyId(milestoneId);
    try {
      const res = await northstarService.createFundingOrder(milestoneId, provider);
      patchLocalMilestone(milestoneId, 'FUNDING_PENDING');
      setPendingPaymentByMilestone((prev) => ({
        ...prev,
        [milestoneId]: {
          id: res.payment.id,
          provider: res.payment.provider,
          providerOrderId: res.payment.providerOrderId,
          isSandbox: res.payment.isSandbox,
        },
      }));

      if (!res.payment.isSandbox && provider === 'RAZORPAY_ROUTE') {
        const keyId = String(res.checkout?.keyId || '');
        const amountMinor = Number(res.checkout?.amountMinor || 0);
        const opened = await openRazorpayCheckout({
          keyId,
          orderId: res.payment.providerOrderId,
          amountMinor,
          currency: String(res.checkout?.currency || 'INR'),
          name: 'Northstar Escrow',
          description: `Milestone funding for ${contract.title}`,
          onSuccess: () => {
            toast.success('Payment authorized! Waiting for verified webhook settlement…');
            void onRefresh();
          },
        });
        if (!opened) {
          toast.error('Could not open Razorpay Checkout popup.');
        }
      } else {
        toast.success(
          `Created ${provider === 'RAZORPAY_ROUTE' ? 'Razorpay Route' : 'Cashfree Easy Split'} order ${res.payment.providerOrderId}. Complete sandbox confirmation to lock escrow.`,
        );
      }
      await onRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not initialize payment order.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifySandboxPayment = async (milestoneId: string) => {
    const pending = resolvePendingOrder(milestoneId);
    if (!pending) return;
    setBusyId(milestoneId);
    try {
      await northstarService.verifySandboxPayment(pending.id);
      toast.success('Signed webhook verified. Milestone escrow is now FUNDED.');
      setPendingPaymentByMilestone((prev) => {
        const next = { ...prev };
        delete next[milestoneId];
        return next;
      });
      patchLocalMilestone(milestoneId, 'FUNDED');
      await onRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Sandbox capture verification failed.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitDeliverable = async (milestoneId: string) => {
    const notes = (deliverableNotes[milestoneId] || '').trim();
    if (notes.length < 5) {
      toast.error('Enter deliverable notes describing the completed work.');
      return;
    }
    setBusyId(milestoneId);
    try {
      await northstarService.submitDeliverable(milestoneId, notes);
      toast.success('Deliverable submitted for client review.');
      setDeliverableNotes((prev) => ({ ...prev, [milestoneId]: '' }));
      patchLocalMilestone(milestoneId, 'SUBMITTED', {
        newDeliverable: {
          id: `temp-${Date.now()}`,
          notes,
          status: 'SUBMITTED',
          createdAt: new Date().toISOString(),
        },
      });
      await onRefresh();
    } catch {
      toast.error('Could not submit deliverable.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewDeliverable = async (
    milestoneId: string,
    deliverableId: string | undefined,
    decision: 'APPROVE' | 'REQUEST_REVISION',
  ) => {
    setBusyId(milestoneId);
    try {
      const fb = revisionFeedback[milestoneId]?.trim();
      await northstarService.reviewDeliverable(milestoneId, {
        deliverableId,
        decision,
        feedback: fb,
      });
      toast.success(
        decision === 'APPROVE'
          ? 'Deliverable approved. Ready for escrow release.'
          : 'Revision requested.',
      );
      patchLocalMilestone(
        milestoneId,
        decision === 'APPROVE' ? 'APPROVED' : 'REVISION_REQUESTED',
        fb ? { feedback: fb } : undefined,
      );
      await onRefresh();
    } catch {
      toast.error('Could not submit review decision.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReleaseEscrow = async (milestoneId: string) => {
    setBusyId(milestoneId);
    try {
      await northstarService.releaseMilestoneEscrow(milestoneId);
      toast.success('Escrow released and ledger settled cleanly.');
      patchLocalMilestone(milestoneId, 'SETTLED');
      await onRefresh();
    } catch {
      toast.error('Escrow release failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (taskTitle.trim().length < 2) return;
    try {
      await northstarService.createTask(contract.id, { title: taskTitle.trim() });
      setTaskTitle('');
      await onRefresh();
      toast.success('Task added.');
    } catch {
      toast.error('Could not create task.');
    }
  };

  const handleLogTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(timeMinutes || 0);
    if (mins < 1) return;
    try {
      await northstarService.logTimeEntry(contract.id, {
        startedAt: new Date().toISOString(),
        durationMinutes: mins,
        note: timeNote.trim() || undefined,
      });
      setTimeNote('');
      await onRefresh();
      toast.success('Work time logged.');
    } catch {
      toast.error('Could not log time entry.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reviewComment.trim();
    if (trimmed.length > 0 && trimmed.length < 5) {
      toast.error('Enter at least 5 characters of feedback, or leave blank to publish your star rating.');
      return;
    }
    const comment =
      trimmed.length >= 5
        ? trimmed
        : `Rated ${reviewRating}/5 stars for verified contract delivery.`;
    try {
      await northstarService.submitReview(liveContract.id, {
        rating: reviewRating,
        comment,
      });
      setReviewComment('');
      const authorObj =
        viewerRole === 'CLIENT' ? liveContract.client : liveContract.freelancer;
      setLocalReviews((prev) => [
        {
          id: `temp-rev-${Date.now()}`,
          authorId: authorObj?.id,
          rating: reviewRating,
          comment,
          createdAt: new Date().toISOString(),
          author: { id: authorObj?.id || 'me', fullName: authorObj?.fullName || 'You' },
        },
        ...prev,
      ]);
      await onRefresh();
      toast.success('Verified review published.');
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          'Reviews require at least one approved or settled milestone.',
        ),
      );
    }
  };

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disputeReason.trim().length < 5 || disputeEvidence.trim().length < 10) {
      toast.error('Provide clear reason and evidence details.');
      return;
    }
    try {
      await northstarService.openDispute(contract.id, {
        reason: disputeReason.trim(),
        evidenceNotes: disputeEvidence.trim(),
      });
      setShowDisputeForm(false);
      setDisputeReason('');
      setDisputeEvidence('');
      await onRefresh();
      toast.success('Dispute opened and contract escalated to governance.');
    } catch {
      toast.error('Could not open dispute.');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-6 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
              {liveContract.status}
            </span>
            {gatewayMode && (
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  gatewayMode === 'LIVE'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {gatewayMode === 'LIVE' ? 'Live Gateway Ready' : 'Sandbox Payment Mode'}
              </span>
            )}
            <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>{liveContract.contractType} · Client:</span>
              <CircleAvatar
                src={liveContract.client.avatarUrl}
                name={liveContract.client.fullName}
                sizeClass="h-5 w-5 text-[9px]"
              />
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {liveContract.client.fullName}
              </span>
              <span>· Specialist:</span>
              <CircleAvatar
                src={liveContract.freelancer.avatarUrl}
                name={liveContract.freelancer.fullName}
                sizeClass="h-5 w-5 text-[9px]"
              />
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {liveContract.freelancer.fullName}
              </span>
            </span>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
            {liveContract.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums mr-2">
            {formatMinorCurrency(liveContract.agreedPriceMinor, liveContract.currency)}
          </span>
          {liveContract.chatChannelId && (
            <Link
              href={`/chat?channel=${encodeURIComponent(liveContract.chatChannelId)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Contract chat
            </Link>
          )}
          {liveContract.status === 'COMPLETED' ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> Settled &amp; Completed
            </span>
          ) : liveContract.status !== 'CANCELLED' ? (
            <button
              type="button"
              onClick={() => setShowDisputeForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Dispute
            </button>
          ) : null}
        </div>
      </div>

      {showDisputeForm && (
        <form
          onSubmit={handleOpenDispute}
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-4 space-y-3"
        >
          <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            Open formal dispute
          </h4>
          <input
            type="text"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Reason (e.g., missed acceptance criteria)"
            className="w-full rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            value={disputeEvidence}
            onChange={(e) => setDisputeEvidence(e.target.value)}
            placeholder="Detailed evidence timeline for mediator review..."
            className="w-full rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-950 p-3 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDisputeForm(false)}
              className="rounded-lg px-3 py-1.5 text-xs text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              Submit dispute
            </button>
          </div>
        </form>
      )}

      {/* Milestones Schedule */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Milestones & Escrow Lifecycle
        </h4>
        <div className="space-y-3">
          {liveContract.milestones.map((ms) => {
            const pendingOrder = resolvePendingOrder(ms.id);
            const latestDeliverable = ms.deliverables?.[0];
            return (
              <div
                key={ms.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {ms.sequenceOrder}. {ms.title}
                    </p>
                    {ms.criteria && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {ms.criteria}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatMinorCurrency(ms.amountMinor, ms.currency)}
                    </span>
                    <span className="rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {ms.status}
                    </span>
                  </div>
                </div>

                {/* Role-specific Escrow Actions */}
                {viewerRole === 'CLIENT' &&
                  (ms.status === 'CREATED' || ms.status === 'FUNDING_PENDING') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === ms.id}
                        onClick={() => handleFundMilestone(ms.id, 'RAZORPAY_ROUTE')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Fund via Razorpay Route
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ms.id}
                        onClick={() => handleFundMilestone(ms.id, 'CASHFREE_EASY_SPLIT')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Fund via Cashfree Split
                      </button>
                      {pendingOrder && (
                        <button
                          type="button"
                          disabled={busyId === ms.id}
                          onClick={() => handleVerifySandboxPayment(ms.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" /> Confirm Sandbox Capture (
                          {pendingOrder.providerOrderId})
                        </button>
                      )}
                    </div>
                  )}

                {viewerRole === 'CLIENT' &&
                  (ms.status === 'FUNDED' ||
                    ms.status === 'IN_PROGRESS' ||
                    ms.status === 'REVISION_REQUESTED') && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        ms.status === 'REVISION_REQUESTED'
                          ? 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                          : 'border-slate-200 bg-white/80 text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300'
                      }`}
                    >
                      {ms.status === 'FUNDED' &&
                        'Escrow funded — waiting for the specialist to start work and submit a deliverable.'}
                      {ms.status === 'IN_PROGRESS' &&
                        'Specialist is working — Approve deliverable and Release Escrow buttons will appear here once work is submitted.'}
                      {ms.status === 'REVISION_REQUESTED' &&
                        'Revision requested — waiting for specialist to submit updated work. Once they submit, Approve deliverable will appear here.'}
                    </div>
                  )}

                {viewerRole === 'FREELANCER' &&
                  (ms.status === 'CREATED' ||
                    ms.status === 'FUNDING_PENDING' ||
                    ms.status === 'APPROVED') && (
                    <div className="rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                      {(ms.status === 'CREATED' || ms.status === 'FUNDING_PENDING') &&
                        'Waiting for client to fund milestone escrow before work begins.'}
                      {ms.status === 'APPROVED' &&
                        'Deliverable approved by client — waiting for final escrow payout release to your Available Balance.'}
                    </div>
                  )}

                {viewerRole === 'FREELANCER' &&
                  (ms.status === 'FUNDED' ||
                    ms.status === 'IN_PROGRESS' ||
                    ms.status === 'REVISION_REQUESTED') && (
                    <div className="space-y-2">
                      {ms.status === 'REVISION_REQUESTED' && (
                        <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                          Revision requested — upload your updated file or summary below and click Submit deliverable so the client can approve &amp; release escrow.
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {ms.status === 'FUNDED' && (
                          <button
                            type="button"
                            disabled={busyId === ms.id}
                            onClick={async () => {
                              setBusyId(ms.id);
                              try {
                                await northstarService.startMilestone(ms.id);
                                toast.success('Milestone marked IN_PROGRESS.');
                                patchLocalMilestone(ms.id, 'IN_PROGRESS');
                                await onRefresh();
                              } catch (err: unknown) {
                                toast.error(getApiErrorMessage(err, 'Could not start milestone work.'));
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                          >
                            Start work
                          </button>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={deliverableNotes[ms.id] || ''}
                          onChange={(e) =>
                            setDeliverableNotes((prev) => ({
                              ...prev,
                              [ms.id]: e.target.value,
                            }))
                          }
                          placeholder="Deliverable summary, PR link, or test evidence..."
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                        <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50">
                          <span>Attach file</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              setBusyId(ms.id);
                              try {
                                const uploaded = await workflowV2Service.uploadAttachment(f);
                                setDeliverableNotes((prev) => ({
                                  ...prev,
                                  [ms.id]: `${prev[ms.id] ? `${prev[ms.id]} ` : ''}[${uploaded.fileName}](${uploaded.fileUrl})`,
                                }));
                                toast.success(`Attached ${uploaded.fileName}`);
                              } catch (err) {
                                toast.error(getApiErrorMessage(err, 'File upload failed.'));
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          disabled={busyId === ms.id}
                          onClick={() => handleSubmitDeliverable(ms.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> Submit deliverable
                        </button>
                      </div>
                    </div>
                  )}

                {viewerRole === 'FREELANCER' && ms.status === 'SUBMITTED' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800">
                    <span>
                      7-day anti-ghosting protection active: if client does not respond or dispute within 7 days, you can claim auto-approval.
                    </span>
                    <button
                      type="button"
                      disabled={busyId === ms.id}
                      onClick={async () => {
                        setBusyId(ms.id);
                        try {
                          await workflowV2Service.autoApproveMilestone(ms.id);
                          toast.success('Milestone auto-approved!');
                          await onRefresh();
                        } catch (err) {
                          toast.error(getApiErrorMessage(err, 'Auto-approve window not elapsed yet.'));
                          await onRefresh();
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="rounded-full border border-emerald-600 px-2.5 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      Check Auto-Approve
                    </button>
                  </div>
                )}

                {latestDeliverable && (() => {
                  const parsedDeliverable = parseDeliverableContent(latestDeliverable.notes || '');
                  return (
                    <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                          Latest Submitted Work
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {latestDeliverable.status}
                        </span>
                      </div>
                      {parsedDeliverable.summaryText && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                          {parsedDeliverable.summaryText}
                        </p>
                      )}
                      {parsedDeliverable.links.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {parsedDeliverable.links.map((item) => (
                            <a
                              key={item.url}
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 hover:underline"
                            >
                              {item.isImage ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.url}
                                  alt={item.label}
                                  className="h-5 w-5 rounded object-cover border border-blue-200"
                                />
                              ) : (
                                <FileText className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{item.label}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                      {latestDeliverable.reviewFeedback && (
                        <p className="rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 text-xs text-amber-800 dark:text-amber-200">
                          <strong>Client review note:</strong> {latestDeliverable.reviewFeedback}
                        </p>
                      )}
                    </div>
                  );
                })()}

                {viewerRole === 'CLIENT' &&
                  (ms.status === 'SUBMITTED' || ms.status === 'UNDER_REVIEW') && (
                    <div className="space-y-2 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-3">
                      <input
                        type="text"
                        value={revisionFeedback[ms.id] || ''}
                        onChange={(e) =>
                          setRevisionFeedback((prev) => ({
                            ...prev,
                            [ms.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional review feedback..."
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === ms.id}
                          onClick={() =>
                            handleReviewDeliverable(ms.id, latestDeliverable?.id, 'APPROVE')
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve deliverable
                        </button>
                        <button
                          type="button"
                          disabled={busyId === ms.id}
                          onClick={() =>
                            handleReviewDeliverable(
                              ms.id,
                              latestDeliverable?.id,
                              'REQUEST_REVISION',
                            )
                          }
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                        >
                          Request revision
                        </button>
                      </div>
                    </div>
                  )}

                {viewerRole === 'CLIENT' && ms.status === 'APPROVED' && (
                  <button
                    type="button"
                    disabled={busyId === ms.id}
                    onClick={() => handleReleaseEscrow(ms.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Release milestone escrow to freelancer
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Kanban Tasks & Time Entries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Delivery Tasks ({liveContract.tasks?.length ?? 0})
          </h4>
          {liveContract.status !== 'COMPLETED' && liveContract.status !== 'CANCELLED' ? (
            <form onSubmit={handleAddTask} className="flex gap-2">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Add project task..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-blue-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>
          ) : (liveContract.tasks?.length ?? 0) === 0 ? (
            <p className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 px-3 py-2 text-xs text-slate-500">
              Contract completed — sprint tasks are archived.
            </p>
          ) : null}
          <div className="space-y-1.5">
            {(liveContract.tasks ?? []).map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {task.title}
                </span>
                {liveContract.status === 'COMPLETED' || liveContract.status === 'CANCELLED' ? (
                  <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {task.status}
                  </span>
                ) : (
                  <select
                    value={task.status}
                    onChange={async (e) => {
                      try {
                        await northstarService.updateTaskStatus(liveContract.id, task.id, e.target.value);
                        await onRefresh();
                      } catch (err: unknown) {
                        toast.error(getApiErrorMessage(err, 'Could not update task status.'));
                      }
                    }}
                    aria-label={`Task status for ${task.title}`}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px]"
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="REVIEW">REVIEW</option>
                    <option value="DONE">DONE</option>
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Time Logs ({liveContract.timeEntries?.reduce((s, t) => s + t.durationMinutes, 0) ?? 0} mins)
          </h4>
          {viewerRole === 'FREELANCER' &&
            liveContract.status !== 'COMPLETED' &&
            liveContract.status !== 'CANCELLED' && (
            <form onSubmit={handleLogTime} className="flex flex-wrap gap-2">
              <input
                type="number"
                min={1}
                max={1440}
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(e.target.value)}
                className="w-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={timeNote}
                onChange={(e) => setTimeNote(e.target.value)}
                placeholder="Work log note..."
                className="flex-1 min-w-[140px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" /> Log mins
              </button>
            </form>
          )}

          {/* Verified Review Box */}
          {(() => {
            const expectedAuthorId =
              viewerRole === 'CLIENT' ? liveContract.client?.id : liveContract.freelancer?.id;
            const targetName =
              viewerRole === 'CLIENT'
                ? liveContract.freelancer?.fullName || 'specialist'
                : liveContract.client?.fullName || 'client';
            const myReview = (liveContract.reviews ?? []).find(
              (r) =>
                (r.authorId && r.authorId === expectedAuthorId) ||
                r.author?.id === expectedAuthorId,
            );
            const canLeaveReview =
              liveContract.status === 'COMPLETED' ||
              liveContract.milestones.some(
                (m) => m.status === 'APPROVED' || m.status === 'SETTLED',
              );
            const activeStar = hoverRating ?? reviewRating;

            return (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span>
                    {myReview
                      ? `Your verified rating for ${targetName}`
                      : `Verified Contract Review (${targetName})`}
                  </span>
                  {myReview ? (
                    <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= myReview.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-slate-700 dark:text-slate-300">
                        {myReview.rating}/5
                      </span>
                    </span>
                  ) : (
                    <div
                      className="inline-flex items-center gap-1"
                      role="group"
                      aria-label="Star rating selector"
                      onMouseLeave={() => setHoverRating(null)}
                    >
                      {[1, 2, 3, 4, 5].map((n) => {
                        const filled = n <= activeStar;
                        return (
                          <button
                            key={n}
                            type="button"
                            disabled={!canLeaveReview}
                            onMouseEnter={() => canLeaveReview && setHoverRating(n)}
                            onClick={() => setReviewRating(n)}
                            aria-label={`Rate ${n} ${n === 1 ? 'star' : 'stars'}`}
                            aria-pressed={reviewRating === n}
                            className={`p-0.5 rounded transition-transform ${
                              canLeaveReview
                                ? 'cursor-pointer hover:scale-110'
                                : 'cursor-not-allowed opacity-50'
                            }`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                filled
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        {reviewRating}/5
                      </span>
                    </div>
                  )}
                </div>

                {myReview ? (
                  <p className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
                    “{myReview.comment}”
                  </p>
                ) : !canLeaveReview ? (
                  <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-[11px] text-slate-500">
                    Verified 1–5★ review unlocks once at least one milestone is approved or settled.
                  </p>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder={`Optional note for ${targetName} (or click Publish Review with stars)...`}
                        className="flex-1 min-w-[180px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-500 hover:bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-current" /> Publish Review
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })()}

          {(liveContract.timeEntries?.length ?? 0) > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              {liveContract.timeEntries?.slice(0, 3).map((entry) => (
                <div key={entry.id} className="flex justify-between gap-2">
                  <span className="truncate">{entry.note || 'Tracked session'}</span>
                  <span className="shrink-0 font-medium">{entry.durationMinutes}m</span>
                </div>
              ))}
            </div>
          )}

          {(liveContract.reviews?.length ?? 0) > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              {liveContract.reviews?.map((rev) => (
                <div key={rev.id} className="rounded-lg bg-amber-50/60 dark:bg-amber-950/20 px-2.5 py-1.5">
                  <span className="font-semibold">{rev.rating}★</span> by {rev.author?.fullName}: {rev.comment}
                </div>
              ))}
            </div>
          )}

          {(liveContract.disputes?.length ?? 0) > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              {liveContract.disputes?.map((d) => (
                <div key={d.id} className="rounded-lg bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1.5 text-rose-700 dark:text-rose-300">
                  <span className="font-semibold">{d.status}:</span> {d.reason}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
