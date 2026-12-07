'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  FileText,
  Gavel,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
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
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitStatTile,
  orbitInputClass,
} from '../orbit/OrbitPrimitives';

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
    (overview?.pendingProviderAccounts as Array<Record<string, unknown>> | undefined) ??
    [];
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
        providerTotalMinor: Math.max(
          0,
          Math.round(Number(providerTotalRupees || 0) * 100),
        ),
        notes: reconcileNotes.trim() || undefined,
      });
      setReconcileNotes('');
      toast.success('Daily settlement reconciliation recorded.');
      await loadGovernance();
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err, 'Could not record settlement reconciliation.'),
      );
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
        reason: isModerated
          ? 'Restored by Marketplace Admin'
          : 'Flagged in moderation queue',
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <OrbitStatTile
          label="Total Accounts"
          value={String(metrics.totalUsers ?? 0)}
          icon={Users}
          tone="indigo"
        />
        <OrbitStatTile
          label="Open Briefs"
          value={String(metrics.openJobs ?? 0)}
          icon={Briefcase}
          tone="blue"
        />
        <OrbitStatTile
          label="Active Contracts"
          value={String(metrics.activeContracts ?? 0)}
          icon={Scale}
          tone="indigo"
        />
        <OrbitStatTile
          label="Open Disputes"
          value={String(metrics.openDisputes ?? 0)}
          icon={Gavel}
          tone="error"
        />
        <OrbitStatTile
          label="Escrow Liability"
          value={formatMinorCurrency(metrics.escrowLiabilityMinor ?? 0)}
          icon={ShieldCheck}
          tone="warning"
        />
        <OrbitStatTile
          label="Fee Revenue"
          value={formatMinorCurrency(metrics.platformFeeRevenueMinor ?? 0)}
          icon={Wallet}
          tone="success"
        />
      </div>

      {/* Pending KYC Queue */}
      <OrbitCard className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--orbit-primary)]" /> KYC &amp; Identity Review Queue (
            {pendingKyc.length})
          </h3>
        </div>

        {pendingKyc.length === 0 ? (
          <p className="text-[13px] text-[var(--orbit-text-muted)]">
            No pending KYC verification requests.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingKyc.map((item) => {
              const userObj = (item.user as Record<string, string> | undefined) ?? {};
              const id = String(item.id);
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/40 p-3.5 text-[12.5px]"
                >
                  <div>
                    <p className="font-semibold text-[var(--orbit-text)]">
                      {userObj.fullName || 'Applicant'}
                    </p>
                    <p className="text-[var(--orbit-text-secondary)]">{userObj.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <OrbitButton
                      size="sm"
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
                          toast.error(
                            getApiErrorMessage(err, 'Could not verify KYC record.'),
                          );
                        }
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                    </OrbitButton>
                    <OrbitButton
                      size="sm"
                      variant="danger"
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
                          toast.error(
                            getApiErrorMessage(err, 'Could not reject KYC record.'),
                          );
                        }
                      }}
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </OrbitButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </OrbitCard>

      {/* Dispute Adjudication */}
      <OrbitCard className="space-y-4">
        <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
          <Gavel className="w-4 h-4 text-[var(--orbit-warning)]" /> Dispute Adjudication (
          {disputes.length})
        </h3>
        {disputes.length === 0 ? (
          <p className="text-[13px] text-[var(--orbit-text-muted)]">No disputes filed.</p>
        ) : (
          <div className="space-y-3">
            {disputes.map((d) => {
              const id = String(d.id);
              const status = String(d.status);
              return (
                <div
                  key={id}
                  className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/40 p-4 space-y-2.5 text-[12.5px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14px] text-[var(--orbit-text)]">
                      {String(d.reason)}
                    </span>
                    <OrbitBadge tone={status === 'OPEN' ? 'error' : 'neutral'}>
                      {status}
                    </OrbitBadge>
                  </div>
                  <p className="text-[var(--orbit-text-secondary)]">
                    {String(d.evidenceNotes)}
                  </p>
                  {(status === 'OPEN' || status === 'UNDER_REVIEW') && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        value={resolutionNotes[id] || ''}
                        onChange={(e) =>
                          setResolutionNotes((prev) => ({ ...prev, [id]: e.target.value }))
                        }
                        placeholder="Arbitrator decision rationale..."
                        className={`${orbitInputClass} flex-1 min-w-[200px]`}
                      />
                      <OrbitButton
                        size="sm"
                        onClick={() =>
                          handleResolveDispute(id, 'RELEASE_TO_FREELANCER')
                        }
                      >
                        Release to Specialist
                      </OrbitButton>
                      <OrbitButton
                        size="sm"
                        variant="danger"
                        onClick={() => handleResolveDispute(id, 'REFUND_TO_CLIENT')}
                      >
                        Refund Client
                      </OrbitButton>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </OrbitCard>

      {/* Provider Beneficiary Account KYC Queue */}
      <OrbitCard className="space-y-4">
        <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--orbit-primary)]" /> Payout Beneficiary KYC ({pendingProviderAccounts.length})
        </h3>
        {pendingProviderAccounts.length === 0 ? (
          <p className="text-[13px] text-[var(--orbit-text-muted)]">
            No pending beneficiary accounts awaiting verification.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingProviderAccounts.map((acc) => {
              const id = String(acc.id);
              const userObj = (acc.user as Record<string, string> | undefined) ?? {};
              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/40 p-3.5 text-[12.5px]"
                >
                  <div>
                    <p className="font-semibold text-[var(--orbit-text)]">
                      {String(acc.provider)} · ****
                      {String(acc.maskedBankLast4 || '0000')}
                    </p>
                    <p className="text-[var(--orbit-text-secondary)]">
                      {userObj.fullName || userObj.email || String(acc.externalAccountId)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <OrbitButton
                      size="sm"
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
                          toast.error(
                            getApiErrorMessage(err, 'Could not verify payout account.'),
                          );
                        }
                      }}
                    >
                      Verify Account
                    </OrbitButton>
                    <OrbitButton
                      size="sm"
                      variant="danger"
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
                          toast.error(
                            getApiErrorMessage(err, 'Could not reject payout account.'),
                          );
                        }
                      }}
                    >
                      Reject
                    </OrbitButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </OrbitCard>

      {/* Daily Settlement Reconciliation */}
      <OrbitCard className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[var(--orbit-success)]" /> Daily Escrow &amp; Settlement Reconciliation
          </h3>
          <OrbitButton size="sm" variant="ghost" onClick={loadGovernance}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </OrbitButton>
        </div>

        <form
          onSubmit={handleReconcile}
          className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-[12.5px]"
        >
          <select
            value={reconcileProvider}
            onChange={(e) =>
              setReconcileProvider(e.target.value as PaymentProviderType)
            }
            aria-label="Settlement provider"
            className={orbitInputClass}
          >
            <option value="RAZORPAY_ROUTE">Razorpay Route</option>
            <option value="CASHFREE_EASY_SPLIT">Cashfree Easy Split</option>
          </select>
          <input
            type="date"
            value={settlementDate}
            onChange={(e) => setSettlementDate(e.target.value)}
            aria-label="Settlement date"
            className={orbitInputClass}
          />
          <input
            type="number"
            min={0}
            value={providerTotalRupees}
            onChange={(e) => setProviderTotalRupees(e.target.value)}
            placeholder="Gateway total (INR)"
            className={`${orbitInputClass} orbit-tabular`}
          />
          <input
            type="text"
            value={reconcileNotes}
            onChange={(e) => setReconcileNotes(e.target.value)}
            placeholder="Settlement batch notes"
            className={orbitInputClass}
          />
          <OrbitButton type="submit">Run Reconciliation</OrbitButton>
        </form>

        {reconciliations.length > 0 && (
          <div className="space-y-2 text-[12.5px] pt-2">
            {reconciliations.slice(0, 8).map((rec) => (
              <div
                key={String(rec.id)}
                className="flex flex-wrap items-center justify-between border-b border-[var(--orbit-border)] pb-2"
              >
                <span>
                  {String(rec.provider)} · {String(rec.settlementDate).slice(0, 10)} ·{' '}
                  <OrbitBadge
                    tone={String(rec.status) === 'MATCHED' ? 'success' : 'error'}
                  >
                    {String(rec.status)}
                  </OrbitBadge>
                </span>
                <span className="orbit-tabular text-[var(--orbit-text-secondary)]">
                  Gateway {formatMinorCurrency(String(rec.providerTotalMinor ?? 0))} vs Ledger{' '}
                  {formatMinorCurrency(String(rec.ledgerTotalMinor ?? 0))}
                </span>
              </div>
            ))}
          </div>
        )}
      </OrbitCard>

      {/* Moderation Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OrbitCard className="space-y-3">
          <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--orbit-warning)]" /> Brief Moderation ({recentJobs.length})
          </h3>
          {recentJobs.length === 0 ? (
            <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
              No recent project briefs to review.
            </p>
          ) : (
            <div className="space-y-2 text-[12.5px]">
              {recentJobs.slice(0, 6).map((j) => {
                const isMod = Boolean(j.isModerated);
                return (
                  <div
                    key={String(j.id)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--orbit-text)] truncate">
                        {String(j.title)}
                      </p>
                      <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
                        {String(j.status)} · {isMod ? 'Moderated' : 'Live'}
                      </p>
                    </div>
                    <OrbitButton
                      size="sm"
                      variant={isMod ? 'primary' : 'danger'}
                      onClick={() => handleModerate('JOB', String(j.id), isMod)}
                    >
                      {isMod ? 'Restore' : 'Moderate'}
                    </OrbitButton>
                  </div>
                );
              })}
            </div>
          )}
        </OrbitCard>

        <OrbitCard className="space-y-3">
          <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--orbit-error)]" /> Review Moderation ({recentReviews.length})
          </h3>
          {recentReviews.length === 0 ? (
            <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
              No marketplace reviews submitted yet.
            </p>
          ) : (
            <div className="space-y-2 text-[12.5px]">
              {recentReviews.slice(0, 6).map((rev) => {
                const isMod = Boolean(rev.isModerated);
                return (
                  <div
                    key={String(rev.id)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--orbit-text)] truncate">
                        {String(rev.rating)}/5 ★ · {isMod ? 'Hidden' : 'Visible'}
                      </p>
                      <p className="text-[11.5px] text-[var(--orbit-text-secondary)] truncate">
                        {String(rev.comment || 'No comment')}
                      </p>
                    </div>
                    <OrbitButton
                      size="sm"
                      variant={isMod ? 'primary' : 'danger'}
                      onClick={() => handleModerate('REVIEW', String(rev.id), isMod)}
                    >
                      {isMod ? 'Restore' : 'Hide'}
                    </OrbitButton>
                  </div>
                );
              })}
            </div>
          )}
        </OrbitCard>
      </div>

      {/* Audit Trail */}
      <OrbitCard className="space-y-3">
        <h3 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
          <FileText className="w-4 h-4 text-[var(--orbit-text-muted)]" /> Governance Audit Trail ({auditLogs.length})
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
            No financial or moderation audit events recorded yet.
          </p>
        ) : (
          <div className="space-y-2 text-[12.5px]">
            {auditLogs.slice(0, 15).map((log) => (
              <div
                key={String(log.id)}
                className="flex items-center justify-between border-b border-[var(--orbit-border)] pb-2"
              >
                <span className="font-medium text-[var(--orbit-text)]">
                  {String(log.action)} · {String(log.targetType)} (
                  {String(log.targetId).slice(0, 8)})
                </span>
                <span className="text-[var(--orbit-text-muted)] orbit-tabular">
                  {new Date(String(log.createdAt)).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </OrbitCard>
    </div>
  );
}
