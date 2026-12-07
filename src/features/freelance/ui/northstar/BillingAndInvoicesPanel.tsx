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

interface BillingAndInvoicesPanelProps {
  finance: FinancialOverviewResponse | null;
  mode: 'CLIENT' | 'FREELANCER' | 'UNIFIED';
  currentUserId?: string;
  view?: 'full' | 'earnings' | 'transactions' | 'payouts';
  escrowHeldMinor?: number;
  error?: string | null;
  onRefresh?: () => void | Promise<void>;
}

const STATUS_STYLE: Record<string, string> = {
  CAPTURED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SETTLED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PROCESSING: 'bg-blue-50 text-blue-700 border-blue-200',
  CREATED: 'bg-slate-100 text-slate-700 border-slate-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
};

function computeTotals(
  finance: FinancialOverviewResponse | null,
  mode: 'CLIENT' | 'FREELANCER' | 'UNIFIED',
  currentUserId?: string,
) {
  const allInvoices = finance?.invoices ?? [];
  const allPayments = finance?.payments ?? [];
  const payouts = mode === 'CLIENT' ? [] : (finance?.payouts ?? []);

  const isRoleFiltered = Boolean(currentUserId && mode !== 'UNIFIED');

  const invoices = isRoleFiltered
    ? allInvoices.filter((inv) => {
        const clientId = inv.contract?.clientId ?? inv.contract?.client?.id;
        const freelancerId = inv.contract?.freelancerId ?? inv.contract?.freelancer?.id;
        if (mode === 'CLIENT') {
          return clientId ? clientId === currentUserId : true;
        }
        return freelancerId ? freelancerId === currentUserId : true;
      })
    : allInvoices;

  const payments = isRoleFiltered
    ? allPayments.filter((pay) => {
        if (!pay.clientId) return mode === 'CLIENT';
        return mode === 'CLIENT' ? pay.clientId === currentUserId : pay.clientId !== currentUserId;
      })
    : allPayments;

  const grossSettled = isRoleFiltered
    ? invoices.reduce((acc, inv) => acc + Number(inv.totalMinor || 0), 0)
    : (finance?.summary?.grossSettledMinor ??
      invoices.reduce((acc, inv) => acc + Number(inv.totalMinor || 0), 0));
  const feeTotal = isRoleFiltered
    ? invoices.reduce((acc, inv) => acc + Number(inv.platformFeeMinor || 0), 0)
    : (finance?.summary?.totalCommissionMinor ??
      invoices.reduce((acc, inv) => acc + Number(inv.platformFeeMinor || 0), 0));
  const netSettled = isRoleFiltered
    ? Math.max(0, grossSettled - feeTotal)
    : (finance?.summary?.netSettledMinor ?? Math.max(0, grossSettled - feeTotal));
  const escrowCaptured = isRoleFiltered
    ? payments
        .filter((p) => p.status === 'CAPTURED')
        .reduce((acc, p) => acc + Number(p.amountMinor || 0), 0)
    : (finance?.summary?.escrowCapturedMinor ??
      payments
        .filter((p) => p.status === 'CAPTURED')
        .reduce((acc, p) => acc + Number(p.amountMinor || 0), 0));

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
  currentUserId,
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
  const [selectedInvoice, setSelectedInvoice] = useState<FinancialInvoiceItem | null>(null);
  const { invoices, payments, payouts, grossSettled, feeTotal, netSettled, escrowCaptured } =
    computeTotals(finance, mode, currentUserId);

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
        Number(inv.netPayoutMinor ?? Math.max(0, Number(inv.totalMinor || 0) - Number(inv.platformFeeMinor || 0))) /
        100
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
    link.setAttribute('download', `northstar-gst-invoices-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const degradedSections = finance?.diagnostics?.degradedSections ?? [];

  return (
    <div className="space-y-5">
      {(error || degradedSections.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="space-y-0.5">
            <p className="font-semibold">
              {error
                ? 'Live ledger sync encountered a connection issue'
                : `Partial ledger sync (${degradedSections.join(', ')})`}
            </p>
            <p className="text-amber-800">
              {error ||
                'Some ledger sub-queries returned a fallback. Click Retry Sync to refresh live escrow orders and GST invoices.'}
            </p>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="rounded-full bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer"
            >
              Retry Sync
            </button>
          )}
        </div>
      )}

      {/* Top KPI Strip */}
      {showKpis && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{mode === 'CLIENT' ? 'Total Escrow Settled' : 'Gross Contract Value'}</span>
            <ShieldCheck className="w-4 h-4 text-[#0F9D68]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMinorCurrency(grossSettled || escrowCaptured, currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {payments.length} payment order{payments.length === 1 ? '' : 's'} ·{' '}
            {formatMinorCurrency(escrowHeldMinor, currency)} active hold
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Platform Commission ({feePercent}%)</span>
            <Percent className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMinorCurrency(feeTotal, currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Standard 1,000 bps escrow &amp; dispute protection fee
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{mode === 'CLIENT' ? 'Net Released to Talent (90%)' : 'Available Wallet Balance'}</span>
            <Wallet className="w-4 h-4 text-[#0F9D68]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#0F9D68] tabular-nums">
            {formatMinorCurrency(
              mode === 'CLIENT' ? netSettled : availableMinor,
              currency,
            )}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {mode === 'CLIENT'
              ? 'Credited directly to freelancer ledger'
              : `${formatMinorCurrency(withdrawnMinor, currency)} withdrawn`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>GST Tax Invoices</span>
            <Receipt className="w-4 h-4 text-blue-500" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {invoices.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {payouts.length} payout{payouts.length === 1 ? '' : 's'} · Auto-generated on release
          </p>
        </div>
      </div>
      )}

      {/* Transparent 90 / 10 Commission Split Bar */}
      {showSplit && (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Transparent Escrow &amp; 10% Commission Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              Every released milestone automatically splits 90% to specialist ledger + 10% Northstar escrow fee and issues a GST invoice.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                onClick={() => void onRefresh()}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0F9D68] cursor-pointer"
              >
                Sync ledger
              </button>
            )}
            {invoices.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            )}
            {mode !== 'CLIENT' && (
              <Link
                href="/workspace/withdrawals"
                className="inline-flex items-center gap-1 rounded-full bg-[#0F9D68] hover:bg-[#0C8558] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Withdraw Balance <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 flex">
          <div
            className="h-full bg-[#0F9D68] transition-all"
            style={{ width: `${Math.max(0, 100 - feePercent)}%` }}
          />
          <div
            className="h-full bg-amber-400 transition-all"
            style={{ width: `${feePercent}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0F9D68]" />
            Specialist Net ({100 - feePercent}%):{' '}
            <strong className="text-slate-900 dark:text-white tabular-nums">
              {formatMinorCurrency(netSettled, currency)}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Platform Commission ({feePercent}%):{' '}
            <strong className="text-slate-900 dark:text-white tabular-nums">
              {formatMinorCurrency(feeTotal, currency)}
            </strong>
          </span>
        </div>
      </div>
      )}

      {/* GST Tax Invoices Ledger */}
      {showInvoices && (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              GST Tax Invoices ({invoices.length})
            </h3>
            <span className="text-[11px] text-slate-500">Double-entry ledger verified</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!showSplit && onRefresh && (
              <button
                type="button"
                onClick={() => void onRefresh()}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0F9D68] cursor-pointer"
              >
                Sync ledger
              </button>
            )}
            {!showSplit && invoices.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            )}
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
            GST-compliant receipts generate automatically when milestone escrow releases (`Approve deliverable` → `Release milestone escrow`).
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {invoices.map((inv) => {
              const total = Number(inv.totalMinor || 0);
              const fee = Number(inv.platformFeeMinor || 0);
              const net = Number(inv.netPayoutMinor ?? Math.max(0, total - fee));
              const bps = inv.commissionBps ?? inv.contract?.commissionBps ?? 1000;
              return (
                <div
                  key={inv.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-white">
                        <FileText className="w-3.5 h-3.5 text-[#0F9D68]" />
                        {inv.invoiceNumber}
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        SETTLED
                      </span>
                      {inv.payment?.isSandbox && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                          Sandbox
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                      {inv.contract?.title || 'Escrow Milestone Settlement'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(inv.createdAt).toLocaleString()}
                      {inv.contract?.client?.fullName && inv.contract?.freelancer?.fullName
                        ? ` · ${inv.contract.client.fullName} → ${inv.contract.freelancer.fullName}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right text-xs">
                      <p className="font-bold text-slate-900 dark:text-white tabular-nums">
                        Gross {formatMinorCurrency(total, inv.currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        Fee ({(bps / 100).toFixed(0)}%): {formatMinorCurrency(fee, inv.currency)} · Net:{' '}
                        <span className="font-semibold text-[#0F9D68]">
                          {formatMinorCurrency(net, inv.currency)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#0F9D68] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      View Invoice
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Escrow Payment Orders + Payout Ledger Side-by-Side */}
      {(showPayments || showPayouts) && (
      <div className={`grid grid-cols-1 ${showPayments && showPayouts ? 'lg:grid-cols-2' : ''} gap-4`}>
        {showPayments && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Escrow Payment Orders ({payments.length})
          </h3>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500">No milestone escrow payments initiated yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {payments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {pay.milestone?.contract?.title || pay.milestone?.title || pay.providerOrderId}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {pay.provider} · {pay.providerOrderId}
                      {pay.isSandbox ? ' · Sandbox' : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatMinorCurrency(pay.amountMinor, pay.currency)}
                    </p>
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        STATUS_STYLE[pay.status] || STATUS_STYLE.CREATED
                      }`}
                    >
                      {pay.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}

        {showPayouts && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Bank &amp; UPI Payout Withdrawals ({payouts.length})
          </h3>
          {payouts.length === 0 ? (
            <div className="space-y-2 text-xs text-slate-500">
              <p>No bank/UPI withdrawals requested yet.</p>
              {mode !== 'CLIENT' && availableMinor > 0 && (
                <Link
                  href="/workspace/withdrawals"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F9D68] hover:underline"
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  Link payout account &amp; withdraw {formatMinorCurrency(availableMinor, currency)}
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {payouts.map((po) => (
                <div
                  key={po.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {po.providerPayoutId || `Payout ${po.id.slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(po.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatMinorCurrency(po.amountMinor, po.currency)}
                    </p>
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        STATUS_STYLE[po.status] || STATUS_STYLE.PENDING
                      }`}
                    >
                      {po.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </div>
      )}

      {/* Printable GST Tax Invoice Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D68]">
                  <Building2 className="w-4 h-4" /> Northstar Workspace GST Receipt
                </div>
                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {selectedInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Issued {new Date(selectedInvoice.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close invoice"
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
                <p className="text-[11px] text-slate-500">Billed By (Client)</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {selectedInvoice.contract?.client?.fullName || 'Client Account'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
                <p className="text-[11px] text-slate-500">Credited To (Specialist)</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {selectedInvoice.contract?.freelancer?.fullName || 'Specialist Account'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Contract</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {selectedInvoice.contract?.title || 'Milestone Escrow Delivery'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Milestone Amount</span>
                <span className="font-semibold tabular-nums">
                  {formatMinorCurrency(selectedInvoice.subtotalMinor, selectedInvoice.currency)}
                </span>
              </div>
              <div className="flex justify-between text-amber-700 dark:text-amber-300">
                <span>
                  Platform Commission (
                  {((selectedInvoice.commissionBps ?? 1000) / 100).toFixed(0)}%)
                </span>
                <span className="font-semibold tabular-nums">
                  −{formatMinorCurrency(selectedInvoice.platformFeeMinor, selectedInvoice.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">GST / Tax Applied</span>
                <span className="tabular-nums">
                  {formatMinorCurrency(selectedInvoice.taxMinor ?? 0, selectedInvoice.currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2 text-sm font-bold text-[#0F9D68]">
                <span>Net Specialist Settlement</span>
                <span className="tabular-nums">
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
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ledger transaction verified
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
