'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Percent,
  Printer,
  Receipt,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { formatMinorCurrency } from '../../services/northstar.service';
import type {
  FinancialInvoiceItem,
  FinancialOverviewResponse,
} from '../../types/northstar.types';
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitStatTile,
  OrbitStatusBanner,
  type OrbitTone,
} from '../orbit/OrbitPrimitives';

interface BillingAndInvoicesPanelProps {
  finance: FinancialOverviewResponse | null;
  mode: 'CLIENT' | 'FREELANCER' | 'UNIFIED';
  view?: 'full' | 'earnings' | 'transactions' | 'payouts';
  escrowHeldMinor?: number;
  error?: string | null;
  onRefresh?: () => void | Promise<void>;
}

function statusTone(status: string): OrbitTone {
  switch (status) {
    case 'CAPTURED':
    case 'SETTLED':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'PROCESSING':
      return 'blue';
    case 'FAILED':
      return 'error';
    default:
      return 'neutral';
  }
}

function computeTotals(finance: FinancialOverviewResponse | null) {
  const invoices = finance?.invoices ?? [];
  const payments = finance?.payments ?? [];
  const payouts = finance?.payouts ?? [];

  const grossSettled =
    finance?.summary?.grossSettledMinor ??
    invoices.reduce((acc, inv) => acc + Number(inv.totalMinor || 0), 0);
  const feeTotal =
    finance?.summary?.totalCommissionMinor ??
    invoices.reduce((acc, inv) => acc + Number(inv.platformFeeMinor || 0), 0);
  const netSettled =
    finance?.summary?.netSettledMinor ?? Math.max(0, grossSettled - feeTotal);
  const escrowCaptured =
    finance?.summary?.escrowCapturedMinor ??
    payments
      .filter((p) => p.status === 'CAPTURED')
      .reduce((acc, p) => acc + Number(p.amountMinor || 0), 0);

  return {
    invoices,
    payments,
    payouts,
    grossSettled,
    feeTotal,
    netSettled,
    escrowCaptured,
  };
}

export function BillingAndInvoicesPanel({
  finance,
  mode,
  view = 'full',
  escrowHeldMinor = 0,
  error = null,
  onRefresh,
}: BillingAndInvoicesPanelProps) {
  const showKpis = view === 'full' || view === 'earnings';
  const showSplit = view === 'full' || view === 'earnings';
  const showInvoices = view === 'full' || view === 'transactions';
  const showPayments = view === 'full' || view === 'transactions';
  const showPayouts = view === 'full' || view === 'payouts';
  const [selectedInvoice, setSelectedInvoice] = useState<FinancialInvoiceItem | null>(
    null,
  );
  const {
    invoices,
    payments,
    payouts,
    grossSettled,
    feeTotal,
    netSettled,
    escrowCaptured,
  } = computeTotals(finance);

  const currency = finance?.balances?.currency || invoices[0]?.currency || 'INR';
  const availableMinor = Number(finance?.balances?.availableBalanceMinor ?? 0);
  const withdrawnMinor = Number(finance?.balances?.withdrawnTotalMinor ?? 0);
  const feePercent =
    grossSettled > 0 ? Math.round((feeTotal / grossSettled) * 1000) / 10 : 10;

  const handleExportCsv = () => {
    const header = [
      'Invoice Number',
      'Date',
      'Contract',
      'Client',
      'Specialist',
      'Gross Amount',
      'Platform Commission (10%)',
      'Net Specialist Payout (90%)',
      'Tax',
      'Currency',
    ].join(',');

    const rows = invoices.map((inv) => {
      const gross = (Number(inv.totalMinor || 0) / 100).toFixed(2);
      const fee = (Number(inv.platformFeeMinor || 0) / 100).toFixed(2);
      const net = (
        Number(
          inv.netPayoutMinor ??
            Math.max(
              0,
              Number(inv.totalMinor || 0) - Number(inv.platformFeeMinor || 0),
            ),
        ) / 100
      ).toFixed(2);
      const tax = (Number(inv.taxMinor || 0) / 100).toFixed(2);
      const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
      return [
        esc(inv.invoiceNumber),
        esc(new Date(inv.createdAt).toISOString().slice(0, 10)),
        esc(inv.contract?.title || 'Milestone Contract'),
        esc(inv.contract?.client?.fullName || 'Client'),
        esc(inv.contract?.freelancer?.fullName || 'Specialist'),
        gross,
        fee,
        net,
        tax,
        inv.currency || currency,
      ].join(',');
    });

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `northstar-gst-invoices-${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const degradedSections = finance?.diagnostics?.degradedSections ?? [];

  return (
    <div className="space-y-5">
      {(error || degradedSections.length > 0) && (
        <OrbitStatusBanner
          tone="warning"
          title={
            error
              ? 'Live ledger sync encountered a connection issue'
              : `Partial ledger sync (${degradedSections.join(', ')})`
          }
          description={
            error ||
            'Some ledger sub-queries returned a fallback. Retry sync to refresh live escrow orders and GST invoices.'
          }
          action={
            onRefresh ? (
              <OrbitButton size="sm" onClick={() => void onRefresh()}>
                Retry Sync
              </OrbitButton>
            ) : undefined
          }
        />
      )}

      {/* Top Financial Summary Strip */}
      {showKpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <OrbitStatTile
            label={
              mode === 'CLIENT' ? 'Total Escrow Settled' : 'Gross Contract Value'
            }
            value={formatMinorCurrency(grossSettled || escrowCaptured, currency)}
            hint={`${payments.length} order${payments.length === 1 ? '' : 's'} · ${formatMinorCurrency(escrowHeldMinor, currency)} held`}
            icon={ShieldCheck}
            tone="indigo"
          />
          <OrbitStatTile
            label={`Platform Commission (${feePercent}%)`}
            value={formatMinorCurrency(feeTotal, currency)}
            hint="Standard 1,000 bps escrow & arbitration fee"
            icon={Percent}
            tone="warning"
          />
          <OrbitStatTile
            label={
              mode === 'CLIENT'
                ? 'Net Released to Talent (90%)'
                : 'Settled Wallet Balance'
            }
            value={formatMinorCurrency(
              mode === 'CLIENT' ? netSettled : availableMinor,
              currency,
            )}
            hint={
              mode === 'CLIENT'
                ? 'Credited directly to specialist ledger'
                : `${formatMinorCurrency(withdrawnMinor, currency)} withdrawn`
            }
            icon={Wallet}
            tone="success"
          />
          <OrbitStatTile
            label="GST Tax Invoices"
            value={String(invoices.length)}
            hint={`${payouts.length} payout${payouts.length === 1 ? '' : 's'} · Issued on settlement`}
            icon={Receipt}
            tone="blue"
          />
        </div>
      )}

      {/* 90 / 10 Escrow Split Visualization */}
      {showSplit && (
        <OrbitCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                Escrow Settlement &amp; 10% Commission Split
              </h3>
              <p className="text-[12.5px] text-[var(--orbit-text-secondary)]">
                Released milestones allocate 90% net payout to specialist ledger + 10% platform protection fee and auto-generate GST receipts. Sandbox captures and gateway orders remain explicitly tagged below.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onRefresh && (
                <OrbitButton
                  size="sm"
                  variant="secondary"
                  onClick={() => void onRefresh()}
                >
                  Sync ledger
                </OrbitButton>
              )}
              {invoices.length > 0 && (
                <OrbitButton
                  size="sm"
                  variant="secondary"
                  onClick={handleExportCsv}
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </OrbitButton>
              )}
              {mode !== 'CLIENT' && (
                <Link
                  href="/workspace/withdrawals"
                  className="orbit-focus-ring inline-flex items-center gap-1.5 min-h-[36px] rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-3.5 py-1.5 text-[12px] font-medium text-white"
                >
                  Withdraw Balance <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--orbit-surface-2)] flex">
            <div
              className="h-full bg-[var(--orbit-primary)] transition-all"
              style={{ width: `${Math.max(0, 100 - feePercent)}%` }}
            />
            <div
              className="h-full bg-[var(--orbit-warning)] transition-all"
              style={{ width: `${feePercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[var(--orbit-text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--orbit-primary)]" />
              Specialist Net ({100 - feePercent}%):{' '}
              <strong className="orbit-tabular text-[var(--orbit-text)]">
                {formatMinorCurrency(netSettled, currency)}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--orbit-warning)]" />
              Platform Commission ({feePercent}%):{' '}
              <strong className="orbit-tabular text-[var(--orbit-text)]">
                {formatMinorCurrency(feeTotal, currency)}
              </strong>
            </span>
          </div>
        </OrbitCard>
      )}

      {/* GST Tax Invoices Ledger */}
      {showInvoices && (
        <OrbitCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-semibold text-[var(--orbit-text)]">
                GST Tax Invoices ({invoices.length})
              </h3>
              <span className="text-[12px] text-[var(--orbit-text-muted)]">
                Immutable double-entry settlement records
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!showSplit && onRefresh && (
                <OrbitButton
                  size="sm"
                  variant="secondary"
                  onClick={() => void onRefresh()}
                >
                  Sync ledger
                </OrbitButton>
              )}
              {!showSplit && invoices.length > 0 && (
                <OrbitButton
                  size="sm"
                  variant="secondary"
                  onClick={handleExportCsv}
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </OrbitButton>
              )}
            </div>
          </div>

          {invoices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--orbit-border)] p-8 text-center text-[13px] text-[var(--orbit-text-secondary)]">
              GST tax receipts are generated automatically as soon as milestone escrow settles.
            </div>
          ) : (
            <div className="divide-y divide-[var(--orbit-border)]">
              {invoices.map((inv) => {
                const total = Number(inv.totalMinor || 0);
                const fee = Number(inv.platformFeeMinor || 0);
                const net = Number(inv.netPayoutMinor ?? Math.max(0, total - fee));
                const bps = inv.commissionBps ?? inv.contract?.commissionBps ?? 1000;
                return (
                  <div
                    key={inv.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--orbit-text)]">
                          <FileText className="w-3.5 h-3.5 text-[var(--orbit-primary)]" />
                          {inv.invoiceNumber}
                        </span>
                        <OrbitBadge tone="success">SETTLED</OrbitBadge>
                        {inv.payment?.isSandbox && (
                          <OrbitBadge tone="warning">Sandbox Test</OrbitBadge>
                        )}
                      </div>
                      <p className="text-[13px] font-medium text-[var(--orbit-text)] truncate">
                        {inv.contract?.title || 'Escrow Milestone Settlement'}
                      </p>
                      <p className="text-[11.5px] text-[var(--orbit-text-muted)]">
                        {new Date(inv.createdAt).toLocaleString()}
                        {inv.contract?.client?.fullName &&
                        inv.contract?.freelancer?.fullName
                          ? ` · ${inv.contract.client.fullName} → ${inv.contract.freelancer.fullName}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-right text-[12.5px]">
                        <p className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                          Gross {formatMinorCurrency(total, inv.currency)}
                        </p>
                        <p className="orbit-tabular text-[11.5px] text-[var(--orbit-text-secondary)]">
                          Fee ({(bps / 100).toFixed(0)}%):{' '}
                          {formatMinorCurrency(fee, inv.currency)} · Net:{' '}
                          <span className="font-semibold text-[var(--orbit-success)]">
                            {formatMinorCurrency(net, inv.currency)}
                          </span>
                        </p>
                      </div>
                      <OrbitButton
                        size="sm"
                        variant="secondary"
                        onClick={() => setSelectedInvoice(inv)}
                      >
                        View Invoice
                      </OrbitButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </OrbitCard>
      )}

      {/* Payment Orders & Payout Withdrawals */}
      {(showPayments || showPayouts) && (
        <div
          className={`grid grid-cols-1 ${
            showPayments && showPayouts ? 'lg:grid-cols-2' : ''
          } gap-4`}
        >
          {showPayments && (
            <OrbitCard className="space-y-3">
              <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                Escrow Funding Orders ({payments.length})
              </h3>
              {payments.length === 0 ? (
                <p className="text-[12.5px] text-[var(--orbit-text-muted)]">
                  No milestone funding orders initiated yet.
                </p>
              ) : (
                <div className="space-y-2.5 text-[12.5px]">
                  {payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--orbit-text)] truncate">
                          {pay.milestone?.contract?.title ||
                            pay.milestone?.title ||
                            pay.providerOrderId}
                        </p>
                        <p className="text-[11.5px] text-[var(--orbit-text-secondary)] truncate">
                          {pay.provider} · {pay.providerOrderId}
                          {pay.isSandbox ? ' · Sandbox Mode' : ' · Gateway Live'}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                          {formatMinorCurrency(pay.amountMinor, pay.currency)}
                        </p>
                        <OrbitBadge tone={statusTone(pay.status)}>
                          {pay.status}
                        </OrbitBadge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </OrbitCard>
          )}

          {showPayouts && (
            <OrbitCard className="space-y-3">
              <h3 className="text-[15px] font-semibold text-[var(--orbit-text)]">
                Bank &amp; UPI Payout Withdrawals ({payouts.length})
              </h3>
              {payouts.length === 0 ? (
                <div className="space-y-2 text-[12.5px] text-[var(--orbit-text-secondary)]">
                  <p>No bank or UPI payouts requested yet.</p>
                  {mode !== 'CLIENT' && availableMinor > 0 && (
                    <Link
                      href="/workspace/withdrawals"
                      className="inline-flex items-center gap-1 font-semibold text-[var(--orbit-primary)] hover:underline"
                    >
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      Configure beneficiary &amp; withdraw{' '}
                      {formatMinorCurrency(availableMinor, currency)}
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 text-[12.5px]">
                  {payouts.map((po) => (
                    <div
                      key={po.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--orbit-border)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--orbit-text)] truncate">
                          {po.providerPayoutId || `Payout ${po.id.slice(0, 8)}`}
                        </p>
                        <p className="text-[11.5px] text-[var(--orbit-text-secondary)]">
                          {new Date(po.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p className="orbit-tabular font-semibold text-[var(--orbit-text)]">
                          {formatMinorCurrency(po.amountMinor, po.currency)}
                        </p>
                        <OrbitBadge tone={statusTone(po.status)}>
                          {po.status}
                        </OrbitBadge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </OrbitCard>
          )}
        </div>
      )}

      {/* Printable GST Tax Invoice Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg orbit-card-elevated rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--orbit-border)] pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--orbit-primary)]">
                  <Building2 className="w-4 h-4" /> Northstar Orbit GST Tax Receipt
                </div>
                <h3 className="mt-1 text-[18px] font-bold text-[var(--orbit-text)]">
                  {selectedInvoice.invoiceNumber}
                </h3>
                <p className="text-[12px] text-[var(--orbit-text-secondary)]">
                  Issued {new Date(selectedInvoice.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close invoice"
                className="rounded-xl p-1.5 text-[var(--orbit-text-muted)] hover:bg-[var(--orbit-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[12.5px]">
              <OrbitCard subtle padding="p-3">
                <p className="text-[11px] text-[var(--orbit-text-muted)]">Billed By (Client)</p>
                <p className="font-semibold text-[var(--orbit-text)] mt-0.5">
                  {selectedInvoice.contract?.client?.fullName || 'Client Account'}
                </p>
              </OrbitCard>
              <OrbitCard subtle padding="p-3">
                <p className="text-[11px] text-[var(--orbit-text-muted)]">Credited To (Specialist)</p>
                <p className="font-semibold text-[var(--orbit-text)] mt-0.5">
                  {selectedInvoice.contract?.freelancer?.fullName || 'Specialist Account'}
                </p>
              </OrbitCard>
            </div>

            <div className="rounded-xl border border-[var(--orbit-border)] p-4 space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-[var(--orbit-text-secondary)]">Contract</span>
                <span className="font-medium text-[var(--orbit-text)]">
                  {selectedInvoice.contract?.title || 'Milestone Escrow Delivery'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--orbit-text-secondary)]">Gross Amount</span>
                <span className="orbit-tabular font-semibold">
                  {formatMinorCurrency(
                    selectedInvoice.subtotalMinor,
                    selectedInvoice.currency,
                  )}
                </span>
              </div>
              <div className="flex justify-between text-[var(--orbit-warning)]">
                <span>
                  Platform Fee ({((selectedInvoice.commissionBps ?? 1000) / 100).toFixed(0)}%)
                </span>
                <span className="orbit-tabular font-semibold">
                  −{formatMinorCurrency(
                    selectedInvoice.platformFeeMinor,
                    selectedInvoice.currency,
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--orbit-text-secondary)]">GST / Tax Applied</span>
                <span className="orbit-tabular">
                  {formatMinorCurrency(
                    selectedInvoice.taxMinor ?? 0,
                    selectedInvoice.currency,
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--orbit-border)] pt-2 text-[14px] font-bold text-[var(--orbit-success)]">
                <span>Net Specialist Settlement</span>
                <span className="orbit-tabular">
                  {formatMinorCurrency(
                    selectedInvoice.netPayoutMinor ??
                      Math.max(
                        0,
                        Number(selectedInvoice.totalMinor) -
                          Number(selectedInvoice.platformFeeMinor),
                      ),
                    selectedInvoice.currency,
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--orbit-success)] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ledger entry verified
              </span>
              <OrbitButton size="sm" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </OrbitButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
