'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Gavel,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import type { PaymentProviderType } from '../../types/northstar.types';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

export function AdminMarketplaceConsole() {
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [disputes, setDisputes] = useState<Array<Record<string, unknown>>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [reconcileProvider, setReconcileProvider] =
    useState<PaymentProviderType>('RAZORPAY_ROUTE');
  const [settlementDate, setSettlementDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [providerTotalRupees, setProviderTotalRupees] = useState('0');
  const [reconcileNotes, setReconcileNotes] = useState('');

  const loadGovernance = useCallback(async () => {
    const [ov, disp, logs] = await Promise.all([
      northstarService.getAdminMarketplaceOverview().catch(() => null),
      northstarService.listAdminDisputes().catch(() => []),
      northstarService.listAdminAuditLogs().catch(() => []),
    ]);
    setOverview(ov);
    setDisputes(disp);
    setAuditLogs(logs);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadGovernance();
    })();
    return () => {
      mounted = false;
    };
  }, [loadGovernance]);

  useAutoRefresh(loadGovernance, { enabled: true, intervalMs: 15_000 });

  const metrics = (overview?.metrics as Record<string, number> | undefined) ?? {};
  const pendingKyc =
    (overview?.pendingKycProfiles as Array<Record<string, unknown>> | undefined) ?? [];
  const pendingProviderAccounts =
    (overview?.pendingProviderAccounts as Array<Record<string, unknown>> | undefined) ?? [];
  const reconciliations =
    (overview?.reconciliations as Array<Record<string, unknown>> | undefined) ?? [];
  const recentJobs =
    (overview?.recentJobs as Array<Record<string, unknown>> | undefined) ?? [];
  const recentReviews =
    (overview?.recentReviews as Array<Record<string, unknown>> | undefined) ?? [];

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await northstarService.reconcileDailySettlement({
        provider: reconcileProvider,
        settlementDate: `${settlementDate}T00:00:00.000Z`,
        currency: 'INR',
        providerTotalMinor: Math.max(0, Math.round(Number(providerTotalRupees || 0) * 100)),
        notes: reconcileNotes.trim() || undefined,
      });
      setReconcileNotes('');
      toast.success('Daily settlement reconciliation recorded.');
      await loadGovernance();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not record settlement reconciliation.'));
    }
  };

  const handleModerate = async (
    entityType: 'JOB' | 'REVIEW' | 'USER',
    entityId: string,
    isModerated: boolean,
  ) => {
    try {
      await northstarService.moderateEntity({
        entityType,
        entityId,
        action: isModerated ? 'RESTORE' : 'MODERATE',
        reason: isModerated ? 'Restored by Marketplace Admin' : 'Flagged in moderation queue',
      });
      toast.success(`${entityType} ${isModerated ? 'restored' : 'moderated'}.`);
      await loadGovernance();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Moderation update failed.'));
    }
  };

  const handleResolveDispute = async (
    disputeId: string,
    decision: 'RELEASE_TO_FREELANCER' | 'REFUND_TO_CLIENT' | 'CLOSE_NO_TRANSFER',
  ) => {
    const notes =
      (resolutionNotes[disputeId] || '').trim() ||
      `Adjudicated via Admin Governance (${decision})`;
    try {
      await northstarService.resolveAdminDispute(disputeId, {
        decision,
        resolutionNotes: notes,
      });
      toast.success(`Dispute resolved (${decision}).`);
      await loadGovernance();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not resolve dispute.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
          <p className="text-xs text-slate-500">Total accounts</p>
          <p className="text-xl font-semibold mt-1 tabular-nums">{metrics.totalUsers ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
          <p className="text-xs text-slate-500">Open jobs</p>
          <p className="text-xl font-semibold mt-1 tabular-nums">{metrics.openJobs ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
          <p className="text-xs text-slate-500">Active contracts</p>
          <p className="text-xl font-semibold mt-1 tabular-nums">{metrics.activeContracts ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
          <p className="text-xs text-slate-500">Open disputes</p>
          <p className="text-xl font-semibold mt-1 tabular-nums text-rose-600">
            {metrics.openDisputes ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
          <p className="text-xs text-slate-500">Escrow held</p>
          <p className="text-xl font-semibold mt-1 tabular-nums">
            {formatMinorCurrency(metrics.escrowLiabilityMinor ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
          <p className="text-xs text-slate-500">Commission revenue</p>
          <p className="text-xl font-semibold mt-1 tabular-nums text-emerald-600">
            {formatMinorCurrency(metrics.platformFeeRevenueMinor ?? 0)}
          </p>
        </div>
      </div>

      {/* Pending KYC Queue */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-600" /> KYC & Identity Review Queue (
          {pendingKyc.length})
        </h3>
        {pendingKyc.length === 0 ? (
          <p className="text-xs text-slate-500">No pending KYC verification requests.</p>
        ) : (
          <div className="space-y-2">
            {pendingKyc.map((item) => {
              const userObj = (item.user as Record<string, string> | undefined) ?? {};
              const id = String(item.id);
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">{userObj.fullName || 'Applicant'}</p>
                    <p className="text-slate-500">{userObj.email}</p>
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
                          await loadGovernance();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not verify KYC record.'));
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-white cursor-pointer"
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
                          await loadGovernance();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not reject KYC record.'));
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-white cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dispute Adjudication */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Gavel className="w-4 h-4 text-amber-600" /> Dispute Adjudication ({disputes.length})
        </h3>
        {disputes.length === 0 ? (
          <p className="text-xs text-slate-500">No disputes filed.</p>
        ) : (
          <div className="space-y-3">
            {disputes.map((d) => {
              const id = String(d.id);
              const status = String(d.status);
              return (
                <div
                  key={id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{String(d.reason)}</span>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-medium">
                      {status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{String(d.evidenceNotes)}</p>
                  {(status === 'OPEN' || status === 'UNDER_REVIEW') && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        value={resolutionNotes[id] || ''}
                        onChange={(e) =>
                          setResolutionNotes((prev) => ({ ...prev, [id]: e.target.value }))
                        }
                        placeholder="Mediator resolution notes..."
                        className="flex-1 min-w-[180px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() => handleResolveDispute(id, 'RELEASE_TO_FREELANCER')}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white cursor-pointer"
                      >
                        Release to freelancer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveDispute(id, 'REFUND_TO_CLIENT')}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-white cursor-pointer"
                      >
                        Refund client
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Provider Beneficiary Account KYC Queue */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-600" /> Payout Account Beneficiary KYC ({pendingProviderAccounts.length})
        </h3>
        {pendingProviderAccounts.length === 0 ? (
          <p className="text-xs text-slate-500">No pending payout beneficiary accounts awaiting verification.</p>
        ) : (
          <div className="space-y-2">
            {pendingProviderAccounts.map((acc) => {
              const id = String(acc.id);
              const userObj = (acc.user as Record<string, string> | undefined) ?? {};
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {String(acc.provider)} · ****{String(acc.maskedBankLast4 || '0000')}
                    </p>
                    <p className="text-slate-500">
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
                          await loadGovernance();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not verify payout account.'));
                        }
                      }}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white cursor-pointer"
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
                          await loadGovernance();
                        } catch (err: unknown) {
                          toast.error(getApiErrorMessage(err, 'Could not reject payout account.'));
                        }
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-white cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Daily Settlement Reconciliation */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Scale className="w-4 h-4 text-emerald-600" /> Daily Escrow & Settlement Reconciliation
          </h3>
          <button
            type="button"
            onClick={loadGovernance}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        <form onSubmit={handleReconcile} className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
          <select
            value={reconcileProvider}
            onChange={(e) => setReconcileProvider(e.target.value as PaymentProviderType)}
            aria-label="Settlement provider"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="RAZORPAY_ROUTE">Razorpay Route</option>
            <option value="CASHFREE_EASY_SPLIT">Cashfree Easy Split</option>
          </select>
          <input
            type="date"
            value={settlementDate}
            onChange={(e) => setSettlementDate(e.target.value)}
            aria-label="Settlement date"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="number"
            min={0}
            value={providerTotalRupees}
            onChange={(e) => setProviderTotalRupees(e.target.value)}
            placeholder="Gateway total (INR)"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="text"
            value={reconcileNotes}
            onChange={(e) => setReconcileNotes(e.target.value)}
            placeholder="Settlement batch notes"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 dark:bg-blue-600 px-3 py-2 font-medium text-white cursor-pointer"
          >
            Run Reconciliation
          </button>
        </form>

        {reconciliations.length > 0 && (
          <div className="space-y-1.5 text-xs">
            {reconciliations.slice(0, 8).map((rec) => (
              <div
                key={String(rec.id)}
                className="flex flex-wrap items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5"
              >
                <span>
                  {String(rec.provider)} · {String(rec.settlementDate).slice(0, 10)} ·{' '}
                  <span
                    className={
                      String(rec.status) === 'MATCHED' ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'
                    }
                  >
                    {String(rec.status)}
                  </span>
                </span>
                <span className="tabular-nums">
                  Gateway {formatMinorCurrency(String(rec.providerTotalMinor ?? 0))} vs Ledger{' '}
                  {formatMinorCurrency(String(rec.ledgerTotalMinor ?? 0))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Job & Review Moderation Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" /> Job Trust & Safety Queue ({recentJobs.length})
          </h3>
          {recentJobs.length === 0 ? (
            <p className="text-xs text-slate-500">No recent jobs to inspect.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {recentJobs.slice(0, 6).map((j) => {
                const isMod = Boolean(j.isModerated);
                return (
                  <div
                    key={String(j.id)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{String(j.title)}</p>
                      <p className="text-[11px] text-slate-500">
                        {String(j.status)} · {isMod ? 'Moderated/Hidden' : 'Live'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleModerate('JOB', String(j.id), isMod)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer shrink-0 ${
                        isMod ? 'bg-emerald-600 text-white' : 'border border-rose-300 text-rose-600'
                      }`}
                    >
                      {isMod ? 'Restore' : 'Moderate'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Review Moderation Queue ({recentReviews.length})
          </h3>
          {recentReviews.length === 0 ? (
            <p className="text-xs text-slate-500">No marketplace reviews submitted yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {recentReviews.slice(0, 6).map((rev) => {
                const isMod = Boolean(rev.isModerated);
                return (
                  <div
                    key={String(rev.id)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {String(rev.rating)}/5 ★ · {isMod ? 'Hidden' : 'Visible'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {String(rev.comment || 'No comment')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleModerate('REVIEW', String(rev.id), isMod)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer shrink-0 ${
                        isMod ? 'bg-emerald-600 text-white' : 'border border-rose-300 text-rose-600'
                      }`}
                    >
                      {isMod ? 'Restore' : 'Hide'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Immutable Audit Trail */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-600" /> Audit Trail ({auditLogs.length})
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No financial or governance audit events recorded yet.</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            {auditLogs.slice(0, 15).map((log) => (
              <div
                key={String(log.id)}
                className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5"
              >
                <span className="font-medium">
                  {String(log.action)} · {String(log.targetType)} ({String(log.targetId).slice(0, 8)})
                </span>
                <span className="text-slate-500">
                  {new Date(String(log.createdAt)).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
