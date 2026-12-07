'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Columns3,
  CreditCard,
  FolderOpen,
  List,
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
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import {
  DeliverableAttachmentComposer,
  DeliverableMediaGallery,
  type DeliverableFileRef,
} from './DeliverableMediaGallery';
import type {
  FinancialOverviewResponse,
  MarketplaceContract,
  MilestoneDeliverable,
  MilestoneStatus,
  PaymentProviderType,
} from '../../types/northstar.types';
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitFilterChip,
  OrbitStatusBanner,
  orbitInputClass,
  type OrbitTone,
} from '../orbit/OrbitPrimitives';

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

function milestoneBadgeTone(status: string): OrbitTone {
  switch (status) {
    case 'SETTLED':
    case 'RELEASED':
    case 'APPROVED':
    case 'FUNDED':
      return 'success';
    case 'SUBMITTED':
    case 'UNDER_REVIEW':
    case 'IN_PROGRESS':
      return 'indigo';
    case 'FUNDING_PENDING':
    case 'REVISION_REQUESTED':
    case 'SETTLEMENT_PENDING':
      return 'warning';
    case 'DISPUTED':
    case 'CANCELLED':
    case 'REFUNDED':
      return 'error';
    default:
      return 'neutral';
  }
}

export function ContractRoomPanel({
  contract,
  viewerRole,
  payments = [],
  onRefresh,
}: ContractRoomPanelProps) {
  const [roomTab, setRoomTab] = useState<'all' | 'milestones' | 'tasks' | 'deliverables' | 'reviews'>('all');
  const [taskLayout, setTaskLayout] = useState<'list' | 'kanban'>('list');
  const [deliverableNotes, setDeliverableNotes] = useState<Record<string, string>>({});
  const [deliverableAttachments, setDeliverableAttachments] = useState<
    Record<string, DeliverableFileRef[]>
  >({});
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});
  const [taskTitle, setTaskTitle] = useState('');
  const [timeMinutes, setTimeMinutes] = useState('60');
  const [timeNote, setTimeNote] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeEvidence, setDisputeEvidence] = useState('');
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingPaymentByMilestone, setPendingPaymentByMilestone] = useState<
    Record<
      string,
      {
        id: string;
        provider: PaymentProviderType;
        providerOrderId: string;
        isSandbox: boolean;
      }
    >
  >({});
  const [gatewayMode, setGatewayMode] = useState<'SANDBOX' | 'LIVE' | null>(null);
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
  const [localReviews, setLocalReviews] = useState<
    NonNullable<MarketplaceContract['reviews']>
  >([]);

  const liveContract = useMemo(() => {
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
                status:
                  patch.status === 'APPROVED' ? 'ACCEPTED' : 'REVISION_REQUESTED',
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
        const live = st.razorpay?.mode === 'LIVE' || st.cashfree?.mode === 'LIVE';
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
            toast.success('Payment authorized! Awaiting signed webhook confirmation.');
            void onRefresh();
          },
        });
        if (!opened) {
          toast.error('Unable to open Razorpay Checkout modal.');
        }
      } else {
        toast.success(
          `Initialized ${provider === 'RAZORPAY_ROUTE' ? 'Razorpay Route' : 'Cashfree Easy Split'} order ${res.payment.providerOrderId}. Complete sandbox capture to lock escrow.`,
        );
      }
      await onRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Unable to initialize payment order.'));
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
      toast.success('Webhook verified. Milestone escrow is now FUNDED.');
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
    const rawNotes = (deliverableNotes[milestoneId] || '').trim();
    const attached = deliverableAttachments[milestoneId] || [];
    if (rawNotes.length < 3 && attached.length === 0) {
      toast.error('Add work notes, paste links, or attach deliverables before submitting.');
      return;
    }
    const notes =
      rawNotes.length >= 3
        ? rawNotes
        : `Submitted ${attached.length} deliverable item${attached.length === 1 ? '' : 's'}.`;
    setBusyId(milestoneId);
    try {
      await northstarService.submitDeliverable(
        milestoneId,
        notes,
        attached.length > 0 ? attached : undefined,
      );
      toast.success('Deliverable submitted for client review.');
      setDeliverableNotes((prev) => ({ ...prev, [milestoneId]: '' }));
      setDeliverableAttachments((prev) => ({ ...prev, [milestoneId]: [] }));
      patchLocalMilestone(milestoneId, 'SUBMITTED', {
        newDeliverable: {
          id: `temp-del-${Date.now()}`,
          notes,
          fileRefs: attached,
          status: 'SUBMITTED',
          createdAt: new Date().toISOString(),
        },
      });
      await onRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not submit deliverable.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewDeliverable = async (
    milestoneId: string,
    deliverableId: string,
    decision: 'APPROVE' | 'REQUEST_REVISION',
  ) => {
    setBusyId(deliverableId);
    try {
      const fb = reviewFeedback[deliverableId]?.trim() || undefined;
      await northstarService.reviewDeliverable(milestoneId, {
        deliverableId,
        decision,
        feedback: fb,
      });
      toast.success(
        decision === 'APPROVE'
          ? 'Deliverable approved. You can now release escrow payout.'
          : 'Revision requested from specialist.',
      );
      patchLocalMilestone(
        milestoneId,
        decision === 'APPROVE' ? 'APPROVED' : 'REVISION_REQUESTED',
        fb ? { feedback: fb } : undefined,
      );
      await onRefresh();
    } catch {
      toast.error('Could not record review decision.');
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
      toast.success('Task added to board.');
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
      toast.success('Session minutes logged.');
    } catch {
      toast.error('Could not record work time.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reviewComment.trim();
    if (trimmed.length > 0 && trimmed.length < 5) {
      toast.error('Enter at least 5 characters or leave blank to submit your star rating.');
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
          'Reviews unlock once at least one milestone is approved or settled.',
        ),
      );
    }
  };

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disputeReason.trim().length < 5 || disputeEvidence.trim().length < 10) {
      toast.error('Provide clear reason and evidence notes.');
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
      toast.success('Dispute logged and escalated to arbitration.');
    } catch {
      toast.error('Could not file dispute.');
    }
  };

  const settledMilestones = liveContract.milestones.filter(
    (m) => m.status === 'SETTLED',
  ).length;
  const totalMilestones = liveContract.milestones.length;
  const progressPct =
    totalMilestones > 0 ? Math.round((settledMilestones / totalMilestones) * 100) : 0;

  const allDeliverablesCount = liveContract.milestones.reduce(
    (sum, m) => sum + (m.deliverables?.length ?? 0),
    0,
  );

  return (
    <OrbitCard className="space-y-6">
      {/* Contract Room Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--orbit-border)] pb-5">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <OrbitBadge tone={liveContract.status === 'COMPLETED' ? 'success' : 'indigo'} withDot>
              {liveContract.status}
            </OrbitBadge>
            {gatewayMode && (
              <OrbitBadge tone={gatewayMode === 'LIVE' ? 'success' : 'warning'}>
                {gatewayMode === 'LIVE' ? 'Live Gateway Ready' : 'Sandbox Payment Mode'}
              </OrbitBadge>
            )}
            <span className="text-[12px] text-[var(--orbit-text-secondary)]">
              {liveContract.contractType}
            </span>
          </div>

          <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--orbit-text)] truncate">
            {liveContract.title}
          </h3>

          <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] text-[var(--orbit-text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Client:</span>
              <CircleAvatar
                src={liveContract.client.avatarUrl}
                name={liveContract.client.fullName}
                sizeClass="h-5 w-5 text-[9px]"
              />
              <span className="font-medium text-[var(--orbit-text)]">
                {liveContract.client.fullName}
              </span>
            </span>
            <span className="text-[var(--orbit-text-muted)]">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span>Specialist:</span>
              <CircleAvatar
                src={liveContract.freelancer.avatarUrl}
                name={liveContract.freelancer.fullName}
                sizeClass="h-5 w-5 text-[9px]"
              />
              <span className="font-medium text-[var(--orbit-text)]">
                {liveContract.freelancer.fullName}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/70 px-3.5 py-2 text-right">
            <p className="text-[11px] text-[var(--orbit-text-muted)]">Agreed Value</p>
            <p className="orbit-tabular text-[16px] font-semibold text-[var(--orbit-text)]">
              {formatMinorCurrency(liveContract.agreedPriceMinor, liveContract.currency)}
            </p>
          </div>

          {liveContract.chatChannelId && (
            <Link
              href={`/chat?channel=${encodeURIComponent(liveContract.chatChannelId)}`}
              className="orbit-focus-ring inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] hover:bg-[var(--orbit-surface-2)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--orbit-text)]"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[var(--orbit-primary)]" />
              Workroom Chat
            </Link>
          )}

          {liveContract.status === 'COMPLETED' ? (
            <OrbitBadge tone="success">
              <CheckCircle2 className="w-3.5 h-3.5" /> Settled &amp; Completed
            </OrbitBadge>
          ) : liveContract.status !== 'CANCELLED' ? (
            <OrbitButton
              variant="secondary"
              size="sm"
              onClick={() => setShowDisputeForm((v) => !v)}
              className="border-[#D84F63]/35 text-[var(--orbit-error)] hover:bg-[#D84F63]/10"
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Raise Dispute
            </OrbitButton>
          ) : null}
        </div>
      </div>

      {/* Settlement Progress Bar + Section Filter Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="font-medium text-[var(--orbit-text-secondary)]">
            Milestone Settlement Progress ({settledMilestones}/{totalMilestones})
          </span>
          <span className="orbit-tabular font-semibold text-[var(--orbit-primary)]">
            {progressPct}% settled
          </span>
        </div>
        <div className="h-2 rounded-full bg-[var(--orbit-surface-2)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--orbit-primary)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <OrbitFilterChip
            label="Full Room"
            active={roomTab === 'all'}
            onClick={() => setRoomTab('all')}
          />
          <OrbitFilterChip
            label="Milestones"
            count={totalMilestones}
            active={roomTab === 'milestones'}
            onClick={() => setRoomTab('milestones')}
          />
          <OrbitFilterChip
            label="Tasks"
            count={liveContract.tasks?.length ?? 0}
            active={roomTab === 'tasks'}
            onClick={() => setRoomTab('tasks')}
          />
          <OrbitFilterChip
            label="Deliverables"
            count={allDeliverablesCount}
            active={roomTab === 'deliverables'}
            onClick={() => setRoomTab('deliverables')}
          />
          <OrbitFilterChip
            label="Time & Reviews"
            active={roomTab === 'reviews'}
            onClick={() => setRoomTab('reviews')}
          />
        </div>
      </div>

      {showDisputeForm && (
        <form
          onSubmit={handleOpenDispute}
          className="rounded-2xl border border-[#D84F63]/35 bg-[#D84F63]/8 p-4 space-y-3"
        >
          <h4 className="text-[14px] font-semibold text-[var(--orbit-error)]">
            Escalate Contract to Formal Arbitration
          </h4>
          <input
            type="text"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Reason summary (e.g., deliverable does not match agreed scope)"
            className={orbitInputClass}
          />
          <textarea
            rows={3}
            value={disputeEvidence}
            onChange={(e) => setDisputeEvidence(e.target.value)}
            placeholder="Provide timeline, commit/file references, and unresolved points for governance review..."
            className={`${orbitInputClass} py-2.5`}
          />
          <div className="flex justify-end gap-2">
            <OrbitButton
              variant="secondary"
              size="sm"
              onClick={() => setShowDisputeForm(false)}
            >
              Cancel
            </OrbitButton>
            <OrbitButton variant="danger" size="sm" type="submit">
              Submit Dispute
            </OrbitButton>
          </div>
        </form>
      )}

      {/* Milestones & Escrow Section */}
      {(roomTab === 'all' || roomTab === 'milestones') && (
        <div className="space-y-3">
          <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
            Milestones &amp; Escrow Lifecycle
          </h4>
          <div className="space-y-3">
            {liveContract.milestones.map((ms) => {
              const pendingOrder = resolvePendingOrder(ms.id);
              const latestDeliverable = ms.deliverables?.[0];
              return (
                <div
                  key={ms.id}
                  className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 p-4 space-y-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[var(--orbit-text)]">
                        {ms.sequenceOrder}. {ms.title}
                      </p>
                      {ms.criteria && (
                        <p className="text-[12.5px] text-[var(--orbit-text-secondary)] mt-0.5">
                          {ms.criteria}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="orbit-tabular text-[15px] font-semibold text-[var(--orbit-text)]">
                        {formatMinorCurrency(ms.amountMinor, ms.currency)}
                      </span>
                      <OrbitBadge tone={milestoneBadgeTone(ms.status)}>
                        {ms.status}
                      </OrbitBadge>
                    </div>
                  </div>

                  {/* Client Funding Actions */}
                  {viewerRole === 'CLIENT' &&
                    (ms.status === 'CREATED' || ms.status === 'FUNDING_PENDING') && (
                      <div className="flex flex-wrap items-center gap-2">
                        <OrbitButton
                          size="sm"
                          disabled={busyId === ms.id}
                          onClick={() => handleFundMilestone(ms.id, 'RAZORPAY_ROUTE')}
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Fund via Razorpay Route
                        </OrbitButton>
                        <OrbitButton
                          size="sm"
                          variant="secondary"
                          disabled={busyId === ms.id}
                          onClick={() => handleFundMilestone(ms.id, 'CASHFREE_EASY_SPLIT')}
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Fund via Cashfree Split
                        </OrbitButton>
                        {pendingOrder && (
                          <OrbitButton
                            size="sm"
                            variant="citrus"
                            disabled={busyId === ms.id}
                            onClick={() => handleVerifySandboxPayment(ms.id)}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> Confirm Sandbox Capture (
                            {pendingOrder.providerOrderId})
                          </OrbitButton>
                        )}
                      </div>
                    )}

                  {viewerRole === 'CLIENT' &&
                    (ms.status === 'FUNDED' ||
                      ms.status === 'IN_PROGRESS' ||
                      ms.status === 'REVISION_REQUESTED') && (
                      <OrbitStatusBanner
                        tone={ms.status === 'REVISION_REQUESTED' ? 'warning' : 'info'}
                        title={
                          ms.status === 'FUNDED'
                            ? 'Escrow Funded & Locked'
                            : ms.status === 'IN_PROGRESS'
                              ? 'Work In Progress'
                              : 'Revision Requested'
                        }
                        description={
                          ms.status === 'FUNDED'
                            ? 'Funds are secured in escrow. Waiting for the specialist to begin and upload work.'
                            : ms.status === 'IN_PROGRESS'
                              ? 'Approval and release controls unlock automatically as soon as a deliverable is submitted.'
                              : 'Waiting for the specialist to upload updated work so you can approve and settle.'
                        }
                      />
                    )}

                  {viewerRole === 'FREELANCER' &&
                    (ms.status === 'CREATED' ||
                      ms.status === 'FUNDING_PENDING' ||
                      ms.status === 'APPROVED') && (
                      <OrbitStatusBanner
                        tone={ms.status === 'APPROVED' ? 'success' : 'info'}
                        title={
                          ms.status === 'APPROVED'
                            ? 'Deliverable Approved'
                            : 'Awaiting Client Escrow Funding'
                        }
                        description={
                          ms.status === 'APPROVED'
                            ? 'Approved by client — waiting for final escrow payout release into your settled wallet.'
                            : 'Milestone escrow must be FUNDED before work begins.'
                        }
                      />
                    )}

                  {viewerRole === 'FREELANCER' &&
                    (ms.status === 'FUNDED' ||
                      ms.status === 'IN_PROGRESS' ||
                      ms.status === 'REVISION_REQUESTED') && (
                      <div className="space-y-3">
                        {ms.status === 'REVISION_REQUESTED' && (
                          <OrbitStatusBanner
                            tone="warning"
                            title="Revision Requested"
                            description="Attach updated files, folders, audio, PDFs, or drive links below and resubmit for client approval."
                          />
                        )}
                        {ms.status === 'FUNDED' && (
                          <OrbitButton
                            size="sm"
                            variant="secondary"
                            disabled={busyId === ms.id}
                            onClick={async () => {
                              setBusyId(ms.id);
                              try {
                                await northstarService.startMilestone(ms.id);
                                toast.success('Milestone marked IN_PROGRESS.');
                                patchLocalMilestone(ms.id, 'IN_PROGRESS');
                                await onRefresh();
                              } catch (err: unknown) {
                                toast.error(
                                  getApiErrorMessage(err, 'Could not start milestone.'),
                                );
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Start work on milestone
                          </OrbitButton>
                        )}
                        <div className="space-y-2.5">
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
                              placeholder="Delivery notes or paste Google Drive, Figma, GitHub, YouTube, Dropbox links..."
                              className={orbitInputClass}
                            />
                            <OrbitButton
                              size="sm"
                              disabled={busyId === ms.id}
                              onClick={() => handleSubmitDeliverable(ms.id)}
                              className="shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" /> Submit deliverable
                            </OrbitButton>
                          </div>
                          <DeliverableAttachmentComposer
                            items={deliverableAttachments[ms.id] || []}
                            disabled={busyId === ms.id}
                            onChange={(next) =>
                              setDeliverableAttachments((prev) => ({
                                ...prev,
                                [ms.id]: next,
                              }))
                            }
                          />
                        </div>
                      </div>
                    )}

                  {/* Submitted Deliverable Preview + Client Review Controls */}
                  {latestDeliverable && (
                    <div className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] p-3.5 space-y-3 text-[13px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--orbit-text)]">
                          Latest Deliverable Submission
                        </span>
                        <OrbitBadge
                          tone={
                            latestDeliverable.status === 'ACCEPTED'
                              ? 'success'
                              : latestDeliverable.status === 'REVISION_REQUESTED'
                                ? 'warning'
                                : 'indigo'
                          }
                        >
                          {latestDeliverable.status}
                        </OrbitBadge>
                      </div>

                      <DeliverableMediaGallery
                        notes={latestDeliverable.notes}
                        fileRefs={latestDeliverable.fileRefs}
                      />

                      {latestDeliverable.reviewFeedback && (
                        <p className="rounded-lg bg-[var(--orbit-surface-2)] px-3 py-2 text-[12px] text-[var(--orbit-text-secondary)]">
                          Client note: {latestDeliverable.reviewFeedback}
                        </p>
                      )}

                      {viewerRole === 'CLIENT' &&
                        (ms.status === 'SUBMITTED' ||
                          latestDeliverable.status === 'SUBMITTED') && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <input
                              type="text"
                              value={reviewFeedback[latestDeliverable.id] || ''}
                              onChange={(e) =>
                                setReviewFeedback((prev) => ({
                                  ...prev,
                                  [latestDeliverable.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional feedback for approval or revision..."
                              className={orbitInputClass}
                            />
                            <OrbitButton
                              size="sm"
                              disabled={busyId === latestDeliverable.id}
                              onClick={() =>
                                handleReviewDeliverable(
                                  ms.id,
                                  latestDeliverable.id,
                                  'APPROVE',
                                )
                              }
                            >
                              Approve deliverable
                            </OrbitButton>
                            <OrbitButton
                              size="sm"
                              variant="secondary"
                              disabled={busyId === latestDeliverable.id}
                              onClick={() =>
                                handleReviewDeliverable(
                                  ms.id,
                                  latestDeliverable.id,
                                  'REQUEST_REVISION',
                                )
                              }
                            >
                              Request revision
                            </OrbitButton>
                          </div>
                        )}
                    </div>
                  )}

                  {viewerRole === 'CLIENT' && ms.status === 'APPROVED' && (
                    <OrbitButton
                      disabled={busyId === ms.id}
                      onClick={() => handleReleaseEscrow(ms.id)}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Release Escrow &amp; Settle Net Payout
                    </OrbitButton>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Deliverables Consolidated Vault View */}
      {roomTab === 'deliverables' && (
        <div className="space-y-4">
          <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
            Contract Deliverables Repository
          </h4>
          {allDeliverablesCount === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--orbit-border)] p-8 text-center text-[13px] text-[var(--orbit-text-secondary)]">
              <FolderOpen className="w-7 h-7 mx-auto mb-2 text-[var(--orbit-text-muted)]" />
              No files, folders, audio tracks, or links have been submitted on this contract yet.
            </div>
          ) : (
            <div className="space-y-3">
              {liveContract.milestones.map((ms) =>
                (ms.deliverables ?? []).map((del) => (
                  <OrbitCard key={del.id} padding="p-4" className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--orbit-text)]">
                        {ms.sequenceOrder}. {ms.title}
                      </span>
                      <OrbitBadge tone="indigo">{del.status}</OrbitBadge>
                    </div>
                    <DeliverableMediaGallery
                      notes={del.notes}
                      fileRefs={del.fileRefs}
                    />
                  </OrbitCard>
                )),
              )}
            </div>
          )}
        </div>
      )}

      {/* Tasks & Time/Reviews Grid */}
      {(roomTab === 'all' || roomTab === 'tasks' || roomTab === 'reviews') && (
        <div
          className={`grid gap-6 pt-3 border-t border-[var(--orbit-border)] ${
            roomTab === 'all' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {(roomTab === 'all' || roomTab === 'tasks') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
                  Project Tasks ({liveContract.tasks?.length ?? 0})
                </h4>
                <div className="inline-flex rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTaskLayout('list')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 cursor-pointer ${
                      taskLayout === 'list'
                        ? 'bg-[var(--orbit-surface)] text-[var(--orbit-text)] font-medium'
                        : 'text-[var(--orbit-text-secondary)]'
                    }`}
                  >
                    <List className="w-3 h-3" /> List
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaskLayout('kanban')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 cursor-pointer ${
                      taskLayout === 'kanban'
                        ? 'bg-[var(--orbit-surface)] text-[var(--orbit-text)] font-medium'
                        : 'text-[var(--orbit-text-secondary)]'
                    }`}
                  >
                    <Columns3 className="w-3 h-3" /> Board
                  </button>
                </div>
              </div>

              {liveContract.status !== 'COMPLETED' &&
                liveContract.status !== 'CANCELLED' && (
                  <form onSubmit={handleAddTask} className="flex gap-2">
                    <input
                      type="text"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="Add deliverable task or sub-item..."
                      className={orbitInputClass}
                    />
                    <OrbitButton type="submit" size="sm" variant="secondary">
                      <Plus className="w-3.5 h-3.5" /> Add
                    </OrbitButton>
                  </form>
                )}

              {taskLayout === 'kanban' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const).map((col) => {
                    const colTasks = (liveContract.tasks ?? []).filter(
                      (t) => t.status === col,
                    );
                    return (
                      <div
                        key={col}
                        className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--orbit-text-secondary)]">
                          <span>{col.replace('_', ' ')}</span>
                          <span className="orbit-tabular">{colTasks.length}</span>
                        </div>
                        {colTasks.length === 0 ? (
                          <p className="text-[11px] text-[var(--orbit-text-muted)] py-2">
                            Empty
                          </p>
                        ) : (
                          colTasks.map((t) => (
                            <div
                              key={t.id}
                              className="rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface)] p-2 space-y-1.5 text-[12px]"
                            >
                              <p className="font-medium text-[var(--orbit-text)]">
                                {t.title}
                              </p>
                              {liveContract.status !== 'COMPLETED' &&
                                liveContract.status !== 'CANCELLED' && (
                                  <select
                                    value={t.status}
                                    onChange={async (e) => {
                                      try {
                                        await northstarService.updateTaskStatus(
                                          liveContract.id,
                                          t.id,
                                          e.target.value,
                                        );
                                        await onRefresh();
                                      } catch (err: unknown) {
                                        toast.error(
                                          getApiErrorMessage(err, 'Unable to update task.'),
                                        );
                                      }
                                    }}
                                    aria-label={`Task status for ${t.title}`}
                                    className="w-full rounded-md border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] px-1.5 py-1 text-[11px]"
                                  >
                                    <option value="TODO">TODO</option>
                                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                                    <option value="REVIEW">REVIEW</option>
                                    <option value="DONE">DONE</option>
                                  </select>
                                )}
                            </div>
                          ))
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {(liveContract.tasks ?? []).map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] px-3 py-2 text-[12.5px]"
                    >
                      <span className="font-medium text-[var(--orbit-text)] truncate">
                        {task.title}
                      </span>
                      {liveContract.status === 'COMPLETED' ||
                      liveContract.status === 'CANCELLED' ? (
                        <OrbitBadge tone="neutral">{task.status}</OrbitBadge>
                      ) : (
                        <select
                          value={task.status}
                          onChange={async (e) => {
                            try {
                              await northstarService.updateTaskStatus(
                                liveContract.id,
                                task.id,
                                e.target.value,
                              );
                              await onRefresh();
                            } catch (err: unknown) {
                              toast.error(
                                getApiErrorMessage(err, 'Could not update task status.'),
                              );
                            }
                          }}
                          aria-label={`Task status for ${task.title}`}
                          className="rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] px-2 py-1 text-[11px] font-medium"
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
              )}
            </div>
          )}

          {(roomTab === 'all' || roomTab === 'reviews') && (
            <div className="space-y-4">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
                Time Logs ({liveContract.timeEntries?.reduce((s, t) => s + t.durationMinutes, 0) ?? 0}{' '}
                mins)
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
                      className={`${orbitInputClass} w-20 orbit-tabular`}
                    />
                    <input
                      type="text"
                      value={timeNote}
                      onChange={(e) => setTimeNote(e.target.value)}
                      placeholder="Session focus summary..."
                      className={`${orbitInputClass} flex-1 min-w-[140px]`}
                    />
                    <OrbitButton type="submit" size="sm" variant="secondary">
                      <Clock className="w-3.5 h-3.5" /> Log mins
                    </OrbitButton>
                  </form>
                )}

              {(() => {
                const expectedAuthorId =
                  viewerRole === 'CLIENT'
                    ? liveContract.client?.id
                    : liveContract.freelancer?.id;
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
                  <div className="space-y-2.5 pt-2 border-t border-[var(--orbit-border)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--orbit-text-secondary)]">
                      <span>
                        {myReview
                          ? `Your verified rating for ${targetName}`
                          : `Verified Contract Review (${targetName})`}
                      </span>
                      {myReview ? (
                        <span className="inline-flex items-center gap-0.5 text-[#BC7A22] font-semibold">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= myReview.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[var(--orbit-border)]'
                              }`}
                            />
                          ))}
                          <span className="orbit-tabular ml-1 text-[var(--orbit-text)]">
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
                                      : 'text-[var(--orbit-border)]'
                                  }`}
                                />
                              </button>
                            );
                          })}
                          <span className="orbit-tabular ml-1 text-[11px] font-semibold text-[var(--orbit-text)]">
                            {reviewRating}/5
                          </span>
                        </div>
                      )}
                    </div>

                    {myReview ? (
                      <p className="rounded-xl border border-[#BC7A22]/30 bg-[#BC7A22]/8 px-3 py-2 text-[12.5px] text-[var(--orbit-text)]">
                        &ldquo;{myReview.comment}&rdquo;
                      </p>
                    ) : !canLeaveReview ? (
                      <p className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/60 px-3 py-2 text-[11.5px] text-[var(--orbit-text-secondary)]">
                        Verified 1–5★ review unlocks once at least one milestone is approved or settled.
                      </p>
                    ) : (
                      <form onSubmit={handleSubmitReview} className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder={`Optional review note for ${targetName}...`}
                          className={`${orbitInputClass} flex-1 min-w-[180px]`}
                        />
                        <OrbitButton type="submit" size="sm">
                          <Star className="w-3.5 h-3.5 fill-current" /> Publish Review
                        </OrbitButton>
                      </form>
                    )}
                  </div>
                );
              })()}

              {(liveContract.timeEntries?.length ?? 0) > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--orbit-border)] text-[12px] text-[var(--orbit-text-secondary)]">
                  {liveContract.timeEntries?.slice(0, 3).map((entry) => (
                    <div key={entry.id} className="flex justify-between gap-2">
                      <span className="truncate">{entry.note || 'Tracked work session'}</span>
                      <span className="orbit-tabular shrink-0 font-medium text-[var(--orbit-text)]">
                        {entry.durationMinutes}m
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {(liveContract.reviews?.length ?? 0) > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--orbit-border)] text-[12px]">
                  {liveContract.reviews?.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#BC7A22]/25 bg-[#BC7A22]/8 px-3 py-2"
                    >
                      <span className="font-semibold">{rev.rating}★</span> by{' '}
                      {rev.author?.fullName}: {rev.comment}
                    </div>
                  ))}
                </div>
              )}

              {(liveContract.disputes?.length ?? 0) > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--orbit-border)] text-[12px]">
                  {liveContract.disputes?.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-[#D84F63]/30 bg-[#D84F63]/10 px-3 py-2 text-[var(--orbit-error)]"
                    >
                      <span className="font-semibold">{d.status}:</span> {d.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </OrbitCard>
  );
}
