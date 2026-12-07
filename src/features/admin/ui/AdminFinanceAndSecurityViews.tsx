'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Gavel,
  Percent,
  RefreshCw,
  RotateCcw,
  Scale,
  Settings,
  Shield,
  ShieldCheck,
  Wallet,
  Webhook,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '@/features/freelance/services/northstar.service';
import type { PaymentProviderType } from '@/features/freelance/types/northstar.types';
import { adminControlService } from '../services/admin-control.service';
import type { AdminPlatformSetting } from '../types/admin.types';
import {
  AdminCard,
  AdminEmptyState,
  AdminKpiTile,
  AdminReasonModal,
  AdminSectionHeader,
  AdminStatusBadge,
} from './AdminPrimitives';

export function AdminKycVerificationView({
  pendingKycProfiles,
  pendingProviderAccounts,
  onRefresh,
}: {
  pendingKycProfiles: Array<Record<string, unknown>>;
  pendingProviderAccounts: Array<Record<string, unknown>>;
  onRefresh: () => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="KYC & Beneficiary Identity Reviews"
        subtitle="Verify freelancer identity documents and beneficiary bank/UPI payout accounts before withdrawals unlock."
      />

      <AdminCard className="p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Freelancer Identity KYC ({pendingKycProfiles.length})
        </h3>
        {pendingKycProfiles.length === 0 ? (
          <p className="text-xs text-[#858585]">No pending freelancer KYC verification requests.</p>
        ) : (
          <div className="space-y-2">
            {pendingKycProfiles.map((item) => {
              const userObj = (item.user as Record<string, string> | undefined) ?? {};
              const id = String(item.id);
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">{userObj.fullName || 'Applicant'}</p>
                    <p className="text-[#666666] dark:text-slate-400">{userObj.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await northstarService.reviewAdminKyc({
                            targetType: 'FREELANCER',
                            targetId: id,
                            status: 'VERIFIED',
                          });
                          toast.success('KYC verified.');
                          await onRefresh();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not verify KYC record.'));
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await northstarService.reviewAdminKyc({
                            targetType: 'FREELANCER',
                            targetId: id,
                            status: 'REJECTED',
                          });
                          toast.success('KYC rejected.');
                          await onRefresh();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not reject KYC record.'));
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminCard>

      <AdminCard className="p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[#101010] dark:text-[#D4FF52]" /> Payout Beneficiary Bank/UPI KYC (
          {pendingProviderAccounts.length})
        </h3>
        {pendingProviderAccounts.length === 0 ? (
          <p className="text-xs text-[#858585]">No pending payout beneficiary accounts awaiting verification.</p>
        ) : (
          <div className="space-y-2">
            {pendingProviderAccounts.map((acc) => {
              const id = String(acc.id);
              const userObj = (acc.user as Record<string, string> | undefined) ?? {};
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {String(acc.provider)} · ****{String(acc.maskedBankLast4 || '0000')}
                    </p>
                    <p className="text-[#666666] dark:text-slate-400">
                      {userObj.fullName || userObj.email || String(acc.externalAccountId)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await northstarService.reviewAdminKyc({
                            targetType: 'PROVIDER_ACCOUNT',
                            targetId: id,
                            status: 'VERIFIED',
                          });
                          toast.success('Beneficiary account verified.');
                          await onRefresh();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not verify payout account.'));
                        }
                      }}
                      className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                    >
                      Verify Account
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await northstarService.reviewAdminKyc({
                            targetType: 'PROVIDER_ACCOUNT',
                            targetId: id,
                            status: 'REJECTED',
                          });
                          toast.success('Beneficiary account rejected.');
                          await onRefresh();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not reject payout account.'));
                        }
                      }}
                      className="rounded-full bg-rose-600 px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function AdminDisputesCentreView({
  disputes,
  actorRole,
  onRefresh,
}: {
  disputes: Array<Record<string, unknown>>;
  actorRole?: string;
  onRefresh: () => Promise<void>;
}) {
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const canAdjudicate =
    actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN' || actorRole === 'FINANCE_OPERATOR';

  const handleResolve = async (
    disputeId: string,
    decision: 'RELEASE_TO_FREELANCER' | 'REFUND_TO_CLIENT' | 'CLOSE_NO_TRANSFER',
  ) => {
    const notes = (resolutionNotes[disputeId] || '').trim();
    if (notes.length < 5) {
      toast.error('Please enter at least 5 characters explaining the adjudication decision.');
      return;
    }
    try {
      await northstarService.resolveAdminDispute(disputeId, {
        decision,
        resolutionNotes: notes,
      });
      toast.success(`Dispute resolved (${decision.replace(/_/g, ' ')}).`);
      await onRefresh();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not adjudicate dispute.'));
    }
  };

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Dispute Adjudication Centre"
        subtitle="Inspect disputed contracts & evidence, and release or refund milestone escrow through the double-entry ledger."
      />
      {disputes.length === 0 ? (
        <AdminEmptyState
          title="No disputes filed"
          description="Contract and milestone disputes requiring arbitration will appear here."
        />
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => {
            const id = String(d.id);
            const status = String(d.status);
            const contract = (d.contract as Record<string, string> | undefined) ?? {};
            const milestone = (d.milestone as Record<string, unknown> | undefined) ?? {};
            return (
              <AdminCard key={id} className="p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gavel className="w-4 h-4 text-amber-600" />
                    <span className="font-semibold text-sm">{String(d.reason)}</span>
                    <AdminStatusBadge status={status} />
                  </div>
                  <span className="text-[#858585]">
                    {contract.title || 'Contract'}
                    {milestone.amountMinor
                      ? ` · ${formatMinorCurrency(milestone.amountMinor as string | number)}`
                      : ''}
                  </span>
                </div>
                <p className="text-[#666666] dark:text-slate-400">{String(d.evidenceNotes)}</p>
                {d.resolutionNotes ? (
                  <p className="rounded-xl bg-[#F5F5F5] dark:bg-slate-900 p-2.5 text-[#101010] dark:text-slate-200">
                    Resolution: {String(d.resolutionNotes)}
                  </p>
                ) : null}
                {(status === 'OPEN' || status === 'UNDER_REVIEW') && canAdjudicate && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      value={resolutionNotes[id] || ''}
                      onChange={(e) =>
                        setResolutionNotes((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                      placeholder="Mandatory mediator resolution notes (5+ chars)..."
                      className="flex-1 min-w-[200px] rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => handleResolve(id, 'RELEASE_TO_FREELANCER')}
                      className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                    >
                      Release to Freelancer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolve(id, 'REFUND_TO_CLIENT')}
                      className="rounded-full bg-rose-600 px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                    >
                      Refund Client
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolve(id, 'CLOSE_NO_TRANSFER')}
                      className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3.5 py-1.5 font-semibold cursor-pointer"
                    >
                      Close (No Transfer)
                    </button>
                  </div>
                )}
              </AdminCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminPaymentsAndEscrowView() {
  const [data, setData] = useState<{
    summary: { escrowLiabilityMinor: number | string; platformFeeRevenueMinor: number | string };
    items: Array<Record<string, unknown>>;
  } | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refundTarget, setRefundTarget] = useState<{ id: string; orderId: string } | null>(null);

  const loadPayments = useCallback(async () => {
    const res = await adminControlService.listPayments({ status: statusFilter }).catch(() => null);
    if (res) setData(res);
  }, [statusFilter]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listPayments({ status: statusFilter })
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [statusFilter]);

  const items = data?.items ?? [];

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="Escrow & Payment Orders"
        subtitle="Live milestone funding orders, captured escrow liabilities, and ledger-safe administrative refunds."
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Payment order status"
            className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
          >
            <option value="ALL">All payments</option>
            <option value="CAPTURED">Captured (In Escrow / Settled)</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        }
      />

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <AdminKpiTile
            label="Active escrow liability held"
            value={formatMinorCurrency(data.summary.escrowLiabilityMinor)}
            icon={CreditCard}
            highlight
          />
          <AdminKpiTile
            label="Platform commission earned"
            value={formatMinorCurrency(data.summary.platformFeeRevenueMinor)}
            icon={Percent}
            tone="emerald"
          />
        </div>
      )}

      {items.length === 0 ? (
        <AdminEmptyState title="No payments found" description="Escrow funding orders appear here." />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {items.map((p) => {
            const client = (p.client as Record<string, string> | undefined) ?? {};
            const milestone = (p.milestone as Record<string, unknown> | undefined) ?? {};
            const msStatus = String(milestone.status || '');
            const canRefund =
              String(p.status) === 'CAPTURED' &&
              msStatus !== 'SETTLED' &&
              msStatus !== 'REFUNDED' &&
              msStatus !== 'SETTLEMENT_PENDING';

            return (
              <div key={String(p.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">
                      {formatMinorCurrency(p.amountMinor as string | number, String(p.currency || 'INR'))}
                    </span>
                    <AdminStatusBadge status={String(p.status)} />
                    <span className="text-[11px] text-[#858585]">{String(p.provider)}</span>
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5">
                    Order {String(p.providerOrderId)} · Client: {client.fullName || client.email} · Milestone:{' '}
                    {String(milestone.title || '')} ({msStatus})
                  </p>
                </div>
                {canRefund && (
                  <button
                    type="button"
                    onClick={() =>
                      setRefundTarget({ id: String(p.id), orderId: String(p.providerOrderId) })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 text-rose-700 px-3 py-1 text-[11px] font-semibold hover:bg-rose-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Issue Refund
                  </button>
                )}
              </div>
            );
          })}
        </AdminCard>
      )}

      {refundTarget && (
        <AdminReasonModal
          open
          title="Issue Administrative Escrow Refund"
          description={`Payment order ${refundTarget.orderId}. Calls gateway refund adapter and posts balanced ledger reversal.`}
          confirmLabel="Execute Refund"
          tone="danger"
          onConfirm={async (reason) => {
            await adminControlService.issueRefund(refundTarget.id, reason);
            toast.success('Escrow refunded to client.');
            await loadPayments();
          }}
          onClose={() => setRefundTarget(null)}
        />
      )}
    </div>
  );
}

export function AdminPayoutsReviewView() {
  const [payouts, setPayouts] = useState<Array<Record<string, unknown>>>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalTarget, setModalTarget] = useState<{
    id: string;
    action: 'MARK_SETTLED' | 'MARK_FAILED_REVERSE';
    label: string;
  } | null>(null);

  const loadPayouts = useCallback(async () => {
    const list = await adminControlService.listPayouts(statusFilter).catch(() => []);
    setPayouts(list);
  }, [statusFilter]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listPayouts(statusFilter)
      .then((list) => {
        if (mounted) setPayouts(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [statusFilter]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Payouts & Withdrawals Review"
        subtitle="Inspect withdrawal requests and mark async bank transfers settled or reverse failed transfers back into ledger available balance."
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Payout status filter"
            className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
          >
            <option value="ALL">All payouts</option>
            <option value="REQUESTED">Requested</option>
            <option value="PROCESSING">Processing</option>
            <option value="SETTLED">Settled</option>
            <option value="FAILED">Failed</option>
          </select>
        }
      />

      {payouts.length === 0 ? (
        <AdminEmptyState title="No payouts recorded" description="Freelancer withdrawals appear here." />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {payouts.map((po) => {
            const userObj = (po.user as Record<string, string> | undefined) ?? {};
            const acc = (po.providerAccount as Record<string, string> | undefined) ?? {};
            const status = String(po.status);
            const actionable = status === 'REQUESTED' || status === 'PROCESSING';
            return (
              <div key={String(po.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">
                      {formatMinorCurrency(po.amountMinor as string | number, String(po.currency || 'INR'))}
                    </span>
                    <AdminStatusBadge status={status} />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5">
                    {userObj.fullName || userObj.email} · {acc.provider || 'Gateway'} ****{acc.maskedBankLast4 || '0000'}
                  </p>
                </div>
                {actionable && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setModalTarget({
                          id: String(po.id),
                          action: 'MARK_SETTLED',
                          label: formatMinorCurrency(po.amountMinor as string | number),
                        })
                      }
                      className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Mark Settled
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setModalTarget({
                          id: String(po.id),
                          action: 'MARK_FAILED_REVERSE',
                          label: formatMinorCurrency(po.amountMinor as string | number),
                        })
                      }
                      className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Fail & Reverse to Wallet
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </AdminCard>
      )}

      {modalTarget && (
        <AdminReasonModal
          open
          title={
            modalTarget.action === 'MARK_SETTLED'
              ? 'Mark Withdrawal Settled'
              : 'Fail & Reverse Withdrawal to Wallet'
          }
          description={`Payout ${modalTarget.label}. ${
            modalTarget.action === 'MARK_FAILED_REVERSE'
              ? 'Credits user available ledger balance back atomically.'
              : 'Confirms bank settlement.'
          }`}
          confirmLabel={modalTarget.action === 'MARK_SETTLED' ? 'Mark Settled' : 'Reverse Payout'}
          tone={modalTarget.action === 'MARK_FAILED_REVERSE' ? 'danger' : 'dark'}
          onConfirm={async (reason) => {
            await adminControlService.reviewPayout(modalTarget.id, {
              action: modalTarget.action,
              reason,
            });
            toast.success('Payout updated.');
            await loadPayouts();
          }}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}

export function AdminRefundsView() {
  const [refunds, setRefunds] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listRefunds()
      .then((list) => {
        if (mounted) setRefunds(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Refund Management"
        subtitle="Audit all gateway & ledger-backed client refunds initiated via Dispute Centre or Escrow Operations."
      />
      {refunds.length === 0 ? (
        <AdminEmptyState title="No refunds recorded" description="Issued client refunds appear here." />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {refunds.map((r) => (
            <div key={String(r.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums">
                    {formatMinorCurrency(r.amountMinor as string | number, String(r.currency || 'INR'))}
                  </span>
                  <AdminStatusBadge status={String(r.status)} />
                </div>
                <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5">
                  Reason: {String(r.reason)} · Ref {String(r.providerRefundId || r.id)}
                </p>
              </div>
              <span className="text-[11px] text-[#858585]">
                {new Date(String(r.createdAt)).toLocaleString()}
              </span>
            </div>
          ))}
        </AdminCard>
      )}
    </div>
  );
}

export function AdminInvoicesAndCommissionsView() {
  const [data, setData] = useState<{
    summary: {
      invoiceCount: number;
      grossSettledMinor: number | string;
      platformFeeMinor: number | string;
      ledgerFeeRevenueMinor: number | string;
    };
    items: Array<Record<string, unknown>>;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listInvoicesAndCommissions()
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const items = data?.items ?? [];

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="Invoices & Platform Commission Revenue"
        subtitle="Generated GST settlement invoices and 10% platform commission ledger accounting."
      />
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <AdminKpiTile label="Generated invoices" value={data.summary.invoiceCount} icon={FileText} />
          <AdminKpiTile
            label="Gross settled volume"
            value={formatMinorCurrency(data.summary.grossSettledMinor)}
            icon={CreditCard}
          />
          <AdminKpiTile
            label="Ledger commission revenue"
            value={formatMinorCurrency(data.summary.ledgerFeeRevenueMinor)}
            icon={Percent}
            highlight
          />
        </div>
      )}
      {items.length === 0 ? (
        <AdminEmptyState title="No invoices generated yet" description="Invoices appear upon milestone release." />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {items.map((inv) => {
            const c = (inv.contract as Record<string, unknown> | undefined) ?? {};
            return (
              <div key={String(inv.id)} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div>
                  <p className="font-semibold">
                    {String(inv.invoiceNumber)} · {String(c.title || 'Contract')}
                  </p>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400">
                    Total {formatMinorCurrency(inv.totalMinor as string | number)} · Platform Fee{' '}
                    {formatMinorCurrency(inv.platformFeeMinor as string | number)} ({Number(c.commissionBps ?? 1000) / 100}%)
                  </p>
                </div>
                <span className="text-[11px] text-[#858585]">
                  {new Date(String(inv.createdAt)).toLocaleDateString()}
                </span>
              </div>
            );
          })}
        </AdminCard>
      )}
    </div>
  );
}

export function AdminReconciliationAndWebhooksView({
  reconciliations,
  onRefresh,
}: {
  reconciliations: Array<Record<string, unknown>>;
  onRefresh: () => Promise<void>;
}) {
  const [provider, setProvider] = useState<PaymentProviderType>('RAZORPAY_ROUTE');
  const [settlementDate, setSettlementDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [providerTotalRupees, setProviderTotalRupees] = useState('0');
  const [notes, setNotes] = useState('');
  const [webhooks, setWebhooks] = useState<Array<Record<string, unknown>>>([]);

  const loadWebhooks = useCallback(async () => {
    const list = await adminControlService.listWebhooks().catch(() => []);
    setWebhooks(list);
  }, []);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listWebhooks()
      .then((list) => {
        if (mounted) setWebhooks(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminControlService.reconcileSettlement({
        provider,
        settlementDate: `${settlementDate}T00:00:00.000Z`,
        currency: 'INR',
        providerTotalMinor: Math.max(0, Math.round(Number(providerTotalRupees || 0) * 100)),
        notes: notes.trim() || undefined,
      });
      setNotes('');
      toast.success('Daily settlement reconciliation recorded.');
      await Promise.all([onRefresh(), loadWebhooks()]);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not record settlement reconciliation.'));
    }
  };

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Settlement Reconciliation & Gateway Webhooks"
        subtitle="Verify Razorpay Route & Cashfree Easy Split settlement totals against PostgreSQL ledger totals."
      />

      <AdminCard className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Scale className="w-4 h-4 text-emerald-600" /> Run Daily Settlement Reconciliation
          </h3>
          <button
            type="button"
            onClick={() => Promise.all([onRefresh(), loadWebhooks()])}
            className="inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        <form onSubmit={handleReconcile} className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as PaymentProviderType)}
            aria-label="Settlement provider"
            className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
          >
            <option value="RAZORPAY_ROUTE">Razorpay Route</option>
            <option value="CASHFREE_EASY_SPLIT">Cashfree Easy Split</option>
          </select>
          <input
            type="date"
            value={settlementDate}
            onChange={(e) => setSettlementDate(e.target.value)}
            aria-label="Settlement date"
            className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
          />
          <input
            type="number"
            min={0}
            value={providerTotalRupees}
            onChange={(e) => setProviderTotalRupees(e.target.value)}
            placeholder="Gateway total (INR)"
            className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Batch notes..."
            className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-4 py-2 font-semibold text-white cursor-pointer"
          >
            Run Reconciliation
          </button>
        </form>

        {reconciliations.length > 0 && (
          <div className="space-y-1.5 text-xs pt-2 border-t border-[#E6E6E6] dark:border-slate-800">
            {reconciliations.map((rec) => (
              <div key={String(rec.id)} className="flex flex-wrap justify-between py-1">
                <span>
                  {String(rec.provider)} · {String(rec.settlementDate).slice(0, 10)}{' '}
                  <AdminStatusBadge status={String(rec.status)} />
                </span>
                <span className="tabular-nums">
                  Gateway {formatMinorCurrency(String(rec.providerTotalMinor ?? 0))} vs Ledger{' '}
                  {formatMinorCurrency(String(rec.ledgerTotalMinor ?? 0))}
                </span>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <AdminCard className="p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Webhook className="w-4 h-4" /> Gateway Webhook Events ({webhooks.length})
        </h3>
        {webhooks.length === 0 ? (
          <p className="text-xs text-[#858585]">No webhook events ingested yet.</p>
        ) : (
          <div className="divide-y divide-[#E6E6E6] dark:divide-slate-800 text-xs">
            {webhooks.map((wh) => (
              <div key={String(wh.id)} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold">
                    {String(wh.provider)} · {String(wh.eventType)}
                  </span>{' '}
                  <AdminStatusBadge status={String(wh.processingState)} />
                  <p className="text-[11px] text-[#858585]">
                    Event ID: {String(wh.externalEventId)} · Signature:{' '}
                    {wh.signatureVerified ? 'Verified' : 'Unverified'}
                  </p>
                </div>
                <span className="text-[11px] text-[#858585]">
                  {new Date(String(wh.createdAt)).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

export function AdminAuditLogsView() {
  const [search, setSearch] = useState('');
  const [targetType, setTargetType] = useState('ALL');
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listAuditLogs({
        search: search.trim() || undefined,
        targetType: targetType === 'ALL' ? undefined : targetType,
        limit: 50,
      })
      .then((res) => {
        if (!mounted) return;
        setItems(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [search, targetType]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Immutable Audit Log Ledger"
        subtitle={`Chronological append-only log of all governance, moderation, KYC, payout, refund, and role changes (${total} total).`}
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action or target..."
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none w-52"
            />
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              aria-label="Target type filter"
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
            >
              <option value="ALL">All targets</option>
              <option value="User">Users</option>
              <option value="Dispute">Disputes</option>
              <option value="Payout">Payouts</option>
              <option value="Refund">Refunds</option>
              <option value="JOB">Jobs</option>
              <option value="SERVICE">Services</option>
              <option value="PlatformSetting">Settings</option>
            </select>
          </div>
        }
      />

      {items.length === 0 ? (
        <AdminEmptyState title="No audit events match" description="Audit entries appear automatically as actions occur." />
      ) : (
        <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
          {items.map((log) => {
            const actor = (log.actor as Record<string, string> | undefined) ?? {};
            return (
              <div key={String(log.id)} className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                <div>
                  <p className="font-semibold text-[#101010] dark:text-white">
                    {String(log.action)} · {String(log.targetType)} ({String(log.targetId).slice(0, 10)})
                  </p>
                  <p className="text-[11px] text-[#666666] dark:text-slate-400 mt-0.5">
                    Actor: {actor.fullName || actor.email || 'System'} ({actor.role || 'AUTO'})
                  </p>
                </div>
                <span className="text-[11px] text-[#858585]">
                  {new Date(String(log.createdAt)).toLocaleString()}
                </span>
              </div>
            );
          })}
        </AdminCard>
      )}
    </div>
  );
}

export function AdminSecurityCentreView() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  const loadSecurity = useCallback(async () => {
    const res = await adminControlService.getSecurityOverview().catch(() => null);
    setData(res);
  }, []);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .getSecurityOverview()
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const activeSessions = (data?.activeSessions as Array<Record<string, unknown>> | undefined) ?? [];
  const failedWebhooks = (data?.failedWebhooks as Array<Record<string, unknown>> | undefined) ?? [];
  const restrictedUsers = (data?.restrictedUsers as Array<Record<string, unknown>> | undefined) ?? [];

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Security Centre & Active Sessions"
        subtitle="Inspect active user sessions, restricted/frozen accounts, and failed gateway webhook anomalies."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AdminCard className="p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Shield className="w-4 h-4" /> Active Sessions ({activeSessions.length})
          </h3>
          {activeSessions.length === 0 ? (
            <p className="text-[#858585]">No active sessions found.</p>
          ) : (
            <div className="space-y-2">
              {activeSessions.slice(0, 12).map((s) => {
                const u = (s.user as Record<string, string> | undefined) ?? {};
                return (
                  <div
                    key={String(s.id)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{u.fullName || u.email}</p>
                      <p className="text-[11px] text-[#858585] truncate">
                        {String(s.deviceInfo || 'Session')} · {String(s.ipAddress || 'unknown IP')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminControlService.revokeUserSessions(String(s.userId), String(s.id));
                          toast.success('Session revoked.');
                          await loadSecurity();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not revoke session.'));
                        }
                      }}
                      className="rounded-full border border-rose-300 text-rose-700 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </AdminCard>

        <AdminCard className="p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-rose-600" /> Restricted & Suspended Accounts ({restrictedUsers.length})
          </h3>
          {restrictedUsers.length === 0 ? (
            <p className="text-[#858585]">No accounts currently under suspension or restriction.</p>
          ) : (
            <div className="space-y-2">
              {restrictedUsers.map((u) => (
                <div
                  key={String(u.id)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-2.5"
                >
                  <div>
                    <p className="font-semibold">{String(u.fullName)}</p>
                    <p className="text-[11px] text-[#858585]">{String(u.email)}</p>
                  </div>
                  <AdminStatusBadge status={String(u.status)} />
                </div>
              ))}
            </div>
          )}
          {failedWebhooks.length > 0 && (
            <div className="pt-3 border-t border-[#E6E6E6] dark:border-slate-800 space-y-1.5">
              <p className="font-semibold text-rose-600">
                Recent Failed Webhooks ({failedWebhooks.length})
              </p>
              {failedWebhooks.slice(0, 5).map((wh) => (
                <p key={String(wh.id)} className="text-[11px] text-[#666666]">
                  {String(wh.provider)} · {String(wh.eventType)} — {String(wh.errorMessage || 'Signature/parse failure')}
                </p>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}

export function AdminPlatformSettingsView({ actorRole }: { actorRole?: string }) {
  const [settings, setSettings] = useState<AdminPlatformSetting[]>([]);
  const [commissionBps, setCommissionBps] = useState('1000');
  const [minWithdrawalInr, setMinWithdrawalInr] = useState('100');
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [bannerMessage, setBannerMessage] = useState('');
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const isPlatformAdmin = actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN';

  const applySettings = (list: AdminPlatformSetting[]) => {
    setSettings(list);
    const fin = list.find((s) => s.key === 'finance.commission_rules')?.valueJson;
    if (fin) {
      setCommissionBps(String(fin.defaultCommissionBps ?? 1000));
      setMinWithdrawalInr(String(Math.round(Number(fin.minWithdrawalMinor ?? 10000) / 100)));
    }
    const maint = list.find((s) => s.key === 'platform.maintenance')?.valueJson;
    if (maint) {
      setMaintenanceEnabled(Boolean(maint.enabled));
      setBannerMessage(String(maint.bannerMessage || ''));
    }
    const fl = list.find((s) => s.key === 'platform.feature_flags')?.valueJson;
    if (fl) {
      const nextFlags: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(fl)) {
        nextFlags[k] = Boolean(v);
      }
      setFlags(nextFlags);
    }
  };

  useEffect(() => {
    let mounted = true;
    adminControlService
      .getSettings()
      .then((list) => {
        if (mounted) applySettings(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const saveKey = async (
    key: string,
    category: string,
    valueJson: Record<string, unknown>,
    reason: string,
  ) => {
    try {
      await adminControlService.upsertSetting({ key, category, valueJson, reason });
      toast.success(`Saved ${key}`);
      const refreshed = await adminControlService.getSettings();
      applySettings(refreshed);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not save setting.'));
    }
  };

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Platform Configuration & Feature Flags"
        subtitle={`Manage commission defaults, operational banners, and feature flags in PostgreSQL (${settings.length} groups).`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <AdminCard className="p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4" /> Commission & Withdrawal Rules
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[#666666]">Default Commission (bps, 1000 = 10%)</span>
              <input
                type="number"
                disabled={!isPlatformAdmin}
                value={commissionBps}
                onChange={(e) => setCommissionBps(e.target.value)}
                className="w-full rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#666666]">Minimum Withdrawal (INR)</span>
              <input
                type="number"
                disabled={!isPlatformAdmin}
                value={minWithdrawalInr}
                onChange={(e) => setMinWithdrawalInr(e.target.value)}
                className="w-full rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
              />
            </label>
          </div>
          {isPlatformAdmin && (
            <button
              type="button"
              onClick={() =>
                saveKey(
                  'finance.commission_rules',
                  'FINANCE',
                  {
                    defaultCommissionBps: Math.max(0, Math.min(3000, Number(commissionBps || 1000))),
                    minWithdrawalMinor: Math.max(100, Number(minWithdrawalInr || 100) * 100),
                    currency: 'INR',
                  },
                  'Updated financial commission and withdrawal bounds',
                )
              }
              className="rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-4 py-2 font-semibold text-white cursor-pointer"
            >
              Save Commission Rules
            </button>
          )}
        </AdminCard>

        <AdminCard className="p-5 space-y-3">
          <h3 className="text-sm font-semibold">Maintenance Banner</h3>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!isPlatformAdmin}
              checked={maintenanceEnabled}
              onChange={(e) => setMaintenanceEnabled(e.target.checked)}
            />
            <span>Display scheduled maintenance notice across platform</span>
          </label>
          <input
            type="text"
            disabled={!isPlatformAdmin}
            value={bannerMessage}
            onChange={(e) => setBannerMessage(e.target.value)}
            placeholder="Optional notice banner message..."
            className="w-full rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-2"
          />
          {isPlatformAdmin && (
            <button
              type="button"
              onClick={() =>
                saveKey(
                  'platform.maintenance',
                  'OPERATIONS',
                  { enabled: maintenanceEnabled, bannerMessage: bannerMessage.trim() },
                  'Updated maintenance banner configuration',
                )
              }
              className="rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-4 py-2 font-semibold text-white cursor-pointer"
            >
              Save Maintenance State
            </button>
          )}
        </AdminCard>
      </div>

      <AdminCard className="p-5 space-y-3 text-xs">
        <h3 className="text-sm font-semibold">Feature Flags</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {Object.entries(flags).map(([flagKey, enabled]) => (
            <button
              key={flagKey}
              type="button"
              disabled={!isPlatformAdmin}
              onClick={() => {
                const next = { ...flags, [flagKey]: !enabled };
                setFlags(next);
              }}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition cursor-pointer ${
                enabled
                  ? 'border-[#101010] bg-[#D4FF52]/40 dark:border-[#D4FF52]/40 dark:bg-[#D4FF52]/10'
                  : 'border-[#E6E6E6] dark:border-slate-800'
              }`}
            >
              <span className="font-semibold">{flagKey}</span>
              <AdminStatusBadge status={enabled ? 'ACTIVE' : 'PAUSED'} />
            </button>
          ))}
        </div>
        {isPlatformAdmin && (
          <button
            type="button"
            onClick={() =>
              saveKey(
                'platform.feature_flags',
                'FEATURES',
                flags,
                'Updated platform feature flags',
              )
            }
            className="rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-4 py-2 font-semibold text-white cursor-pointer"
          >
            Persist Feature Flags
          </button>
        )}
      </AdminCard>
    </div>
  );
}
