'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, Gavel, ShieldCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';

export function AdminMarketplaceConsole() {
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [disputes, setDisputes] = useState<Array<Record<string, unknown>>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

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

  const metrics = (overview?.metrics as Record<string, number> | undefined) ?? {};
  const pendingKyc =
    (overview?.pendingKycProfiles as Array<Record<string, unknown>> | undefined) ?? [];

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
