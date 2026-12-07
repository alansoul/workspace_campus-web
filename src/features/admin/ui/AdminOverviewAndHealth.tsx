'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Gavel,
  GraduationCap,
  HeartPulse,
  Layers,
  LifeBuoy,
  Mail,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { formatMinorCurrency } from '@/features/freelance/services/northstar.service';
import type { AdminOverviewResponse, AdminSystemHealthSnapshot } from '../types/admin.types';
import { AdminCard, AdminKpiTile, AdminSectionHeader, AdminStatusBadge } from './AdminPrimitives';

export function AdminOverviewPanel({
  overview,
  legacyMetrics,
}: {
  overview: AdminOverviewResponse | null;
  legacyMetrics?: Record<string, number> | null;
}) {
  if (!overview) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-2xl border border-[#E6E6E6] dark:border-slate-800 bg-white dark:bg-[#0F172A] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const m = overview.metrics;
  const sys = overview.systemHealth;

  const pendingItems = [
    {
      label: 'Pending student verifications',
      count: m.pendingStudents,
      href: '/admin/students',
      icon: GraduationCap,
      tone: m.pendingStudents > 0 ? 'amber' : 'ok',
    },
    {
      label: 'Pending KYC & payout accounts',
      count: legacyMetrics?.pendingKycCount ?? 0,
      href: '/admin/verification',
      icon: ShieldCheck,
      tone: (legacyMetrics?.pendingKycCount ?? 0) > 0 ? 'amber' : 'ok',
    },
    {
      label: 'Open contract disputes',
      count: m.openDisputes,
      href: '/admin/disputes',
      icon: Gavel,
      tone: m.openDisputes > 0 ? 'rose' : 'ok',
    },
    {
      label: 'Pending payouts review',
      count: m.pendingPayoutsCount,
      href: '/admin/payouts',
      icon: Wallet,
      tone: m.pendingPayoutsCount > 0 ? 'amber' : 'ok',
    },
    {
      label: 'Open support tickets',
      count: m.openTickets,
      href: '/admin/tickets',
      icon: LifeBuoy,
      tone: m.openTickets > 0 ? 'amber' : 'ok',
    },
    {
      label: 'Failed payments & webhooks',
      count: m.failedPaymentsCount + m.failedWebhooksCount,
      href: '/admin/reconciliation',
      icon: ShieldAlert,
      tone: m.failedPaymentsCount + m.failedWebhooksCount > 0 ? 'rose' : 'ok',
    },
  ];

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Platform Control Overview"
        subtitle={`Live telemetry (${overview.scope === 'CAMPUS_SCOPED' ? 'Campus Scoped' : 'Global Platform'}) · Last synced ${new Date(overview.generatedAt).toLocaleTimeString()}`}
      />

      {/* Top Primary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <AdminKpiTile
          label="Total users"
          value={m.totalUsers}
          sublabel={`${m.activeUsers30d} active (30d)`}
          icon={Users}
          highlight
        />
        <AdminKpiTile
          label="Verified students"
          value={m.verifiedStudents}
          sublabel={`${m.pendingStudents} pending verification`}
          icon={GraduationCap}
        />
        <AdminKpiTile
          label="Freelancers & Clients"
          value={`${m.freelancersCount} / ${m.clientsCount}`}
          sublabel={`${m.agenciesCount} agencies`}
          icon={Building2}
        />
        <AdminKpiTile
          label="Published listings"
          value={m.publishedJobs + m.publishedServices}
          sublabel={`${m.publishedJobs} jobs · ${m.publishedServices} services`}
          icon={ShoppingBag}
        />
        <AdminKpiTile
          label="Active contracts"
          value={m.activeContracts}
          sublabel={`${m.openDisputes} open disputes`}
          icon={Layers}
          tone={m.openDisputes > 0 ? 'rose' : 'neutral'}
        />
        <AdminKpiTile
          label="Platform fee revenue"
          value={formatMinorCurrency(m.platformFeeRevenueMinor)}
          sublabel={`Escrow held: ${formatMinorCurrency(m.escrowLiabilityMinor)}`}
          icon={CreditCard}
          tone="emerald"
        />
      </div>

      {/* Accounting Separation & Pending Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <AdminCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#101010] dark:text-white">
                Financial Accounting Separation
              </h3>
              <p className="text-[11px] text-[#858585] dark:text-slate-400">
                Transaction volume is kept strictly separate from earned platform fees & escrow liabilities.
              </p>
            </div>
            <Link
              href="/admin/payments"
              className="text-xs font-semibold text-[#101010] dark:text-[#D4FF52] hover:underline shrink-0"
            >
              Open Ledger →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 bg-[#F5F5F5]/70 dark:bg-slate-900/60 p-3">
              <p className="text-[11px] text-[#666666] dark:text-slate-400">Gross transaction volume</p>
              <p className="text-base font-bold tabular-nums mt-1">
                {formatMinorCurrency(m.grossTransactionVolumeMinor)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 bg-[#F5F5F5]/70 dark:bg-slate-900/60 p-3">
              <p className="text-[11px] text-[#666666] dark:text-slate-400">Commission revenue</p>
              <p className="text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {formatMinorCurrency(m.platformFeeRevenueMinor)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 bg-[#F5F5F5]/70 dark:bg-slate-900/60 p-3">
              <p className="text-[11px] text-[#666666] dark:text-slate-400">Escrow liability held</p>
              <p className="text-base font-bold tabular-nums mt-1">
                {formatMinorCurrency(m.escrowLiabilityMinor)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 bg-[#F5F5F5]/70 dark:bg-slate-900/60 p-3">
              <p className="text-[11px] text-[#666666] dark:text-slate-400">Settled payouts</p>
              <p className="text-base font-bold tabular-nums mt-1">
                {formatMinorCurrency(m.settledPayoutsMinor)}
              </p>
            </div>
          </div>
        </AdminCard>

        <AdminCard className="p-5 xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#101010] dark:text-white">
                Pending Action Queues
              </h3>
              <p className="text-[11px] text-[#858585] dark:text-slate-400">
                Operational queues requiring verification, adjudication, or review
              </p>
            </div>
            <AdminStatusBadge status={sys.status === 'ok' ? 'OK' : 'DEGRADED'} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pendingItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-3 hover:border-[#101010]/40 dark:hover:border-slate-600 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F5] dark:bg-slate-800 text-[#101010] dark:text-slate-200">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-medium text-[#101010] dark:text-slate-200 truncate">
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums shrink-0 ${
                      item.count > 0 && item.tone === 'rose'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        : item.count > 0
                          ? 'bg-[#D4FF52] text-[#101010]'
                          : 'bg-[#F5F5F5] text-[#666666] dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                </Link>
              );
            })}
          </div>
        </AdminCard>
      </div>

      {/* Live Activity + System Health Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <AdminCard className="p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#101010] dark:text-[#D4FF52]" />
              Live Platform Activity
            </h3>
            <Link
              href="/admin/activity"
              className="text-xs font-semibold text-[#101010] dark:text-[#D4FF52] hover:underline"
            >
              View stream →
            </Link>
          </div>
          {overview.activityFeed.length === 0 ? (
            <p className="text-xs text-[#858585]">No recent activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
              {overview.activityFeed.slice(0, 8).map((ev) => (
                <Link
                  key={ev.id}
                  href={ev.href}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs hover:bg-[#F5F5F5]/60 dark:hover:bg-slate-900/50 rounded-lg px-2 transition"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#101010] dark:text-white truncate">{ev.title}</p>
                    <p className="text-[11px] text-[#666666] dark:text-slate-400 truncate">
                      {ev.subtitle}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#858585] whitespace-nowrap shrink-0">
                    {new Date(ev.timestamp).toLocaleString()}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-emerald-600" />
              Infrastructure Health
            </h3>
            <Link
              href="/admin/health"
              className="text-xs font-semibold text-[#101010] dark:text-[#D4FF52] hover:underline"
            >
              Diagnostics →
            </Link>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-[#E6E6E6] dark:border-slate-800 px-3 py-2">
              <span className="flex items-center gap-2">
                <Database className="w-3.5 h-3.5" /> PostgreSQL
              </span>
              <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {sys.services.database.ok ? `${sys.services.database.latencyMs}ms OK` : 'DOWN'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#E6E6E6] dark:border-slate-800 px-3 py-2">
              <span className="flex items-center gap-2">
                <Server className="w-3.5 h-3.5" /> Cache / Redis
              </span>
              <span className="font-semibold">
                {sys.services.cache.redisConfigured ? 'Redis L2' : 'Memory L1'} ({sys.services.cache.hitRatePct}%)
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#E6E6E6] dark:border-slate-800 px-3 py-2">
              <span className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" /> Email Transport
              </span>
              <span className="font-semibold">
                {sys.services.mail.configured === false ? 'Console fallback' : sys.services.mail.provider || 'Active'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#E6E6E6] dark:border-slate-800 px-3 py-2">
              <span className="flex items-center gap-2">
                <Briefcase className="w-3.5 h-3.5" /> Payment Gateways
              </span>
              <span className="font-semibold">
                {sys.services.gateways.sandboxMode ? 'Sandbox' : 'Live'}
              </span>
            </div>
          </div>
        </AdminCard>
      </div>
    </div>
  );
}

export function AdminActivityPanel({ overview }: { overview: AdminOverviewResponse | null }) {
  const feed = overview?.activityFeed ?? [];
  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Live Platform Activity"
        subtitle="Real-time chronological stream of registrations, jobs, services, contracts, payments, and payouts."
      />
      <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
        {feed.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#858585]">
            No recent platform events found.
          </div>
        ) : (
          feed.map((ev) => (
            <Link
              key={ev.id}
              href={ev.href}
              className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[#F5F5F5]/60 dark:hover:bg-slate-900/50 transition text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="rounded-full bg-[#D4FF52] text-[#101010] px-2.5 py-0.5 text-[10px] font-bold">
                  {ev.kind.replace(/_/g, ' ')}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-[#101010] dark:text-white truncate">{ev.title}</p>
                  <p className="text-[#666666] dark:text-slate-400 truncate">{ev.subtitle}</p>
                </div>
              </div>
              <span className="text-[11px] text-[#858585] tabular-nums">
                {new Date(ev.timestamp).toLocaleString()}
              </span>
            </Link>
          ))
        )}
      </AdminCard>
    </div>
  );
}

export function AdminSystemHealthPanel({ health }: { health: AdminSystemHealthSnapshot | null }) {
  if (!health) {
    return (
      <AdminCard className="p-8 text-center text-xs text-[#858585]">
        Loading live infrastructure probes...
      </AdminCard>
    );
  }

  const rows = [
    {
      name: 'PostgreSQL Primary',
      status: health.services.database.ok ? 'OK' : 'FAILED',
      detail: `Latency: ${health.services.database.latencyMs}ms`,
    },
    {
      name: 'Redis / Cache Layer',
      status: health.services.cache.redisConfigured ? 'OK' : 'MEMORY FALLBACK',
      detail: `Backend: ${health.services.cache.backend} · Hit rate: ${health.services.cache.hitRatePct}%`,
    },
    {
      name: 'MongoDB Read Store',
      status: health.services.mongo.connected ? 'OK' : health.services.mongo.configured ? 'DEGRADED' : 'OPTIONAL',
      detail: health.services.mongo.lastError || (health.services.mongo.configured ? 'Connected' : 'Not configured'),
    },
    {
      name: 'Object Storage',
      status: health.services.storage.persistent ? 'OK' : 'EPHEMERAL LOCAL',
      detail: `Provider: ${health.services.storage.activeProvider} · R2=${String(health.services.storage.r2Configured)} · Cloudinary=${String(health.services.storage.cloudinaryConfigured)}`,
    },
    {
      name: 'Socket.IO Realtime',
      status: health.services.websocket.ok ? 'OK' : 'FAILED',
      detail: `Adapter: ${health.services.websocket.adapter}`,
    },
    {
      name: 'Razorpay & Cashfree Gateways',
      status: health.services.gateways.razorpayConfigured || health.services.gateways.cashfreeConfigured ? 'CONFIGURED' : health.services.gateways.sandboxMode ? 'SANDBOX' : 'UNCONFIGURED',
      detail: `Sandbox=${String(health.services.gateways.sandboxMode)} · RZP Webhook=${String(health.services.gateways.razorpayWebhookConfigured)} · CF Webhook=${String(health.services.gateways.cashfreeWebhookConfigured)}`,
    },
    {
      name: 'Bot Protection & Telemetry',
      status: health.services.turnstileConfigured && health.services.sentryConfigured ? 'OK' : 'PARTIAL',
      detail: `Turnstile=${String(health.services.turnstileConfigured)} · Sentry=${String(health.services.sentryConfigured)}`,
    },
  ];

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="System Health & Telemetry"
        subtitle={`Environment: ${health.environment} · Uptime: ${Math.floor(health.uptimeSeconds / 60)}m · Memory RSS: ${health.memoryMb.rss}MB (Heap ${health.memoryMb.heapUsed}MB)`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <AdminKpiTile
          label="Service status"
          value={health.status.toUpperCase()}
          sublabel={`Checked ${new Date(health.checkedAt).toLocaleTimeString()}`}
          icon={CheckCircle2}
          highlight={health.status === 'ok'}
        />
        <AdminKpiTile
          label="Failed webhooks (24h)"
          value={health.anomalies24h.failedWebhooks24h}
          icon={AlertTriangle}
          tone={health.anomalies24h.failedWebhooks24h > 0 ? 'rose' : 'emerald'}
        />
        <AdminKpiTile
          label="Failed payments (24h)"
          value={health.anomalies24h.failedPayments24h}
          icon={ShieldAlert}
          tone={health.anomalies24h.failedPayments24h > 0 ? 'rose' : 'emerald'}
        />
      </div>

      <AdminCard className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
        {rows.map((row) => (
          <div key={row.name} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div>
              <p className="font-semibold text-[#101010] dark:text-white">{row.name}</p>
              <p className="text-[#666666] dark:text-slate-400 mt-0.5">{row.detail}</p>
            </div>
            <AdminStatusBadge status={row.status} />
          </div>
        ))}
      </AdminCard>
    </div>
  );
}
