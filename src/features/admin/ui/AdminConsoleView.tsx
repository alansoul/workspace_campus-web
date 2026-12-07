'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Users,
  CreditCard,
  Gavel,
  ShieldCheck,
  LayoutDashboard,
  Shield,
  Layers,
  FileText,
  ExternalLink,
  Briefcase,
} from 'lucide-react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { axiosInstance } from '@/lib/api';
import { AdminMarketplaceConsole } from '@/features/freelance/ui/northstar/AdminMarketplaceConsole';

const ADMIN_NAV = [
  { href: '/admin', label: 'Platform overview', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users & accounts', icon: Users },
  { href: '/admin/verification', label: 'KYC verification', icon: ShieldCheck },
  { href: '/admin/jobs', label: 'Jobs moderation', icon: Briefcase },
  { href: '/admin/contracts', label: 'Contracts', icon: Layers },
  { href: '/admin/payments', label: 'Payments & escrow', icon: CreditCard },
  { href: '/admin/commissions', label: 'Commissions', icon: CreditCard },
  { href: '/admin/disputes', label: 'Disputes', icon: Gavel },
  { href: '/admin/reports', label: 'Audit reports', icon: FileText },
  { href: '/admin/settings', label: 'Platform settings', icon: Shield },
];

export function AdminConsoleView() {
  const pathname = usePathname();
  const { user, isLoading: authLoading } = useAuthSession();
  const allowedAdminRoles = new Set([
    'ADMIN',
    'CAMPUS_ADMIN',
    'SUPER_ADMIN',
    'FINANCE_OPERATOR',
    'SUPPORT_OPERATOR',
  ]);
  const hasAdminAccess = Boolean(user?.role && allowedAdminRoles.has(user.role));
  const [campusMetrics, setCampusMetrics] = useState<{
    totalStudents?: number;
    totalNotes?: number;
    totalGigs?: number;
    pendingComplaints?: number;
  } | null>(null);

  useEffect(() => {
    if (!hasAdminAccess) return;
    let mounted = true;
    (async () => {
      try {
        const { data } = await axiosInstance.get<{
          metrics?: {
            totalStudents?: number;
            totalNotes?: number;
            totalGigs?: number;
            pendingComplaints?: number;
          };
        }>('/admin/overview');
        if (mounted && data?.metrics) setCampusMetrics(data.metrics);
      } catch {
        // Admin marketplace overview remains active independently
      }
    })();
    return () => {
      mounted = false;
    };
  }, [hasAdminAccess]);

  if (!authLoading && !hasAdminAccess) {
    return (
      <div className="northstar-orbit-root min-h-[calc(100vh-56px)] flex items-center justify-center p-6">
        <div className="orbit-card rounded-2xl p-8 max-w-md w-full text-center space-y-3">
          <Shield className="w-8 h-8 text-[var(--orbit-error)] mx-auto" />
          <h1 className="text-[20px] font-semibold text-[var(--orbit-text)]">
            Governance access required
          </h1>
          <p className="text-[13px] text-[var(--orbit-text-secondary)]">
            This console is restricted to verified platform administrators, finance operators, and support arbitrators.
          </p>
          <Link
            href="/freelance"
            className="inline-flex items-center justify-center rounded-xl bg-[var(--orbit-primary)] px-4 py-2 text-[13px] font-medium text-white"
          >
            Return to Northstar Workflow
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="northstar-orbit-root min-h-[calc(100vh-56px)] flex flex-col lg:flex-row">
      <aside className="lg:w-64 bg-[var(--orbit-surface)] border-b lg:border-b-0 lg:border-r border-[var(--orbit-border)] p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="px-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-primary)]">
              Governance Console
            </span>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 text-[13px] font-medium">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`orbit-focus-ring flex items-center gap-2.5 px-3 py-2 rounded-xl whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--orbit-primary)] text-white'
                      : 'text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] hover:text-[var(--orbit-text)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-[var(--orbit-border)] pt-4 px-2 space-y-2">
          <Link
            href="/freelance"
            className="text-[12.5px] font-semibold text-[var(--orbit-primary)] flex items-center justify-between hover:underline"
          >
            <span>Return to Workflow Hub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
        <div className="border-b border-[var(--orbit-border)] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[24px] font-semibold text-[var(--orbit-text)]">
              {user?.universityName || 'Northstar Governance Console'}
            </h1>
            <p className="text-[13px] text-[var(--orbit-text-secondary)] mt-1">
              Settlement reconciliation, KYC approval, dispute arbitration, and moderation telemetry.
            </p>
          </div>
          {campusMetrics && (
            <div className="flex flex-wrap gap-2 text-[12px]">
              <span className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] px-3 py-1.5 orbit-tabular">
                Campus accounts: <strong>{campusMetrics.totalStudents ?? 0}</strong>
              </span>
              <span className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] px-3 py-1.5 orbit-tabular">
                Open complaints: <strong>{campusMetrics.pendingComplaints ?? 0}</strong>
              </span>
            </div>
          )}
        </div>

        <AdminMarketplaceConsole />
      </main>
    </div>
  );
}

export default AdminConsoleView;
