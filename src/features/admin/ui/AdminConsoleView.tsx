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
  const { user } = useAuthSession();
  const [campusMetrics, setCampusMetrics] = useState<{
    totalStudents?: number;
    totalNotes?: number;
    totalGigs?: number;
    pendingComplaints?: number;
  } | null>(null);

  useEffect(() => {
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
  }, []);

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#F8FAFD] dark:bg-[#070B14] flex flex-col lg:flex-row text-slate-900 dark:text-slate-100">
      <aside className="lg:w-64 bg-white dark:bg-[#0B101E] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="px-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Governance Console
            </span>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 text-xs font-medium">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-slate-200 dark:border-slate-800 pt-4 px-2 space-y-2">
          <Link
            href="/workspace"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-between hover:underline"
          >
            <span>Return to Workspace</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
              {user?.universityName || 'Northstar Platform Administration'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Financial reconciliation, KYC verification, dispute arbitration, and multi-tenant directory telemetry.
            </p>
          </div>
          {campusMetrics && (
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5">
                Campus students: <strong>{campusMetrics.totalStudents ?? 0}</strong>
              </span>
              <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5">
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
