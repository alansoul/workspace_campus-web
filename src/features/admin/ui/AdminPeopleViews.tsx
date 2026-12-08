'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  GraduationCap,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldOff,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatMinorCurrency, getApiErrorMessage } from '@/features/freelance/services/northstar.service';
import { adminControlService } from '../services/admin-control.service';
import type { AdminUserListItem } from '../types/admin.types';
import {
  AdminCard,
  AdminEmptyState,
  AdminReasonModal,
  AdminSectionHeader,
  AdminSlideOverDrawer,
  AdminStatusBadge,
} from './AdminPrimitives';
import { AdminStudentVerificationQueue } from './AdminStudentVerificationQueue';

const STAFF_ROLES = [
  'STUDENT',
  'FACULTY',
  'CLUB_HEAD',
  'SUPPORT_OPERATOR',
  'FINANCE_OPERATOR',
  'CAMPUS_ADMIN',
  'ADMIN',
  'SUPER_ADMIN',
];

export function AdminUsersDirectoryView({
  segment,
  title,
  subtitle,
  actorRole,
}: {
  segment: 'ALL' | 'STUDENTS' | 'FREELANCERS' | 'CLIENTS' | 'STAFF';
  title: string;
  subtitle: string;
  actorRole?: string;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminUserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [reasonModal, setReasonModal] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'dark' | 'danger';
    action: (reason: string) => Promise<void>;
  } | null>(null);

  const [nextRole, setNextRole] = useState('STUDENT');
  const [roleReason, setRoleReason] = useState('');
  const [adminNotesDraft, setAdminNotesDraft] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const res = await adminControlService.listUsers({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        segment,
        page,
        limit: 20,
      });
      setItems(res.items ?? []);
      setTotal(res.total ?? 0);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not load accounts directory.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, segment, statusFilter]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listUsers({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        segment,
        page,
        limit: 20,
      })
      .then((res) => {
        if (!mounted) return;
        setItems(res.items ?? []);
        setTotal(res.total ?? 0);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [page, search, segment, statusFilter]);

  const openUserDrawer = async (userId: string) => {
    setSelectedUserId(userId);
    setDetailLoading(true);
    try {
      const detail = await adminControlService.getUserDetail(userId);
      setUserDetail(detail);
      const u = detail.user as Record<string, unknown> | undefined;
      if (u) {
        setNextRole(String(u.role || 'STUDENT'));
        setAdminNotesDraft(String(u.adminNotes || ''));
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not load account details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshAll = async () => {
    await fetchUsers();
    if (selectedUserId) {
      await openUserDrawer(selectedUserId);
    }
  };

  const detailUser = (userDetail?.user as Record<string, unknown> | undefined) ?? null;
  const detailAudits = (userDetail?.recentAudits as Array<Record<string, unknown>> | undefined) ?? [];
  const detailSessions = (detailUser?.sessions as Array<Record<string, unknown>> | undefined) ?? [];
  const detailProviderAccounts =
    (detailUser?.providerAccounts as Array<Record<string, unknown>> | undefined) ?? [];
  const isStaffManager = actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN';

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title={title}
        subtitle={`${subtitle} (${total} matching accounts)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#858585]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search name, email, roll no..."
                className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#101010] w-56"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              aria-label="Filter account status"
              className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs outline-none"
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="RESTRICTED">Restricted</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="BANNED">Banned</option>
            </select>
          </div>
        }
      />

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#858585]">
          Loading accounts directory...
        </AdminCard>
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No matching accounts"
          description="Try clearing your search query or status filter."
        />
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#F5F5F5] dark:bg-slate-900/90 border-b border-[#E6E6E6] dark:border-slate-800 text-[#666666] dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Role & Campus</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Verification / KYC</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E6E6] dark:divide-slate-800">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[#F5F5F5]/60 dark:hover:bg-slate-900/40 transition"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#101010] dark:text-white">{item.fullName}</p>
                      <p className="text-[11px] text-[#666666] dark:text-slate-400">{item.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium">{item.role.replace(/_/g, ' ')}</p>
                      <p className="text-[11px] text-[#858585]">
                        {item.university?.shortCode || 'Global Individual'}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        <AdminStatusBadge status={item.status} />
                        {item.isWithdrawalFrozen && (
                          <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            Payouts frozen
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[11px] font-medium">
                        {item.isEmailVerified ? 'Email Verified' : 'Unverified'}
                        {item.freelancerProfile
                          ? ` · KYC ${item.freelancerProfile.kycStatus} (${item.freelancerProfile.completedJobs} jobs)`
                          : ''}
                        {item.clientProfile
                          ? ` · Spent ${formatMinorCurrency(item.clientProfile.totalSpentMinor)}`
                          : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openUserDrawer(item.id)}
                        className="rounded-full bg-[#101010] hover:bg-black dark:bg-[#D4FF52] dark:text-[#101010] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {total > 20 && (
            <div className="flex items-center justify-between border-t border-[#E6E6E6] dark:border-slate-800 px-4 py-3 text-xs">
              <span className="text-[#666666]">
                Page {page} · {total} total
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page * 20 >= total}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </AdminCard>
      )}

      {/* User Governance Slide-Over Drawer */}
      <AdminSlideOverDrawer
        open={Boolean(selectedUserId)}
        title={String(detailUser?.fullName || 'User Account')}
        subtitle={String(detailUser?.email || '')}
        onClose={() => setSelectedUserId(null)}
      >
        {detailLoading || !detailUser ? (
          <p className="text-xs text-[#858585]">Loading full governance profile...</p>
        ) : (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <AdminStatusBadge status={String(detailUser.status)} />
              <span className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-2.5 py-0.5 font-semibold">
                {String(detailUser.role)}
              </span>
              <span className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-2.5 py-0.5">
                {detailUser.isEmailVerified ? 'Student/Email Verified' : 'Unverified'}
              </span>
            </div>

            {/* Governance Actions */}
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-4 space-y-3">
              <p className="font-semibold text-[#101010] dark:text-white">Account Controls</p>
              <div className="flex flex-wrap gap-2">
                {String(detailUser.status) !== 'ACTIVE' ? (
                  <button
                    type="button"
                    onClick={() =>
                      setReasonModal({
                        title: 'Reactivate Account',
                        description: 'Restores full account access and clears suspension status.',
                        confirmLabel: 'Reactivate',
                        action: async (reason) => {
                          await adminControlService.updateUserGovernance(String(detailUser.id), {
                            status: 'ACTIVE',
                            reason,
                          });
                          toast.success('Account reactivated.');
                          await refreshAll();
                        },
                      })
                    }
                    className="rounded-full bg-emerald-600 px-3.5 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Reactivate Account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setReasonModal({
                        title: 'Suspend Account',
                        description: 'Suspends login and revokes all active sessions immediately.',
                        confirmLabel: 'Suspend & Revoke Sessions',
                        tone: 'danger',
                        action: async (reason) => {
                          await adminControlService.updateUserGovernance(String(detailUser.id), {
                            status: 'SUSPENDED',
                            reason,
                          });
                          toast.success('Account suspended and sessions revoked.');
                          await refreshAll();
                        },
                      })
                    }
                    className="rounded-full bg-amber-600 px-3.5 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Suspend Account
                  </button>
                )}

                {String(detailUser.status) !== 'BANNED' && (
                  <button
                    type="button"
                    onClick={() =>
                      setReasonModal({
                        title: 'Permanently Ban Account',
                        description: 'Blocks account sign-in and revokes all sessions permanently.',
                        confirmLabel: 'Ban Account',
                        tone: 'danger',
                        action: async (reason) => {
                          await adminControlService.updateUserGovernance(String(detailUser.id), {
                            status: 'BANNED',
                            reason,
                          });
                          toast.success('Account banned.');
                          await refreshAll();
                        },
                      })
                    }
                    className="rounded-full bg-rose-600 px-3.5 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Ban Account
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminControlService.verifyStudent(
                        String(detailUser.id),
                        !detailUser.isEmailVerified,
                        'Admin governance verification toggle',
                      );
                      toast.success('Verification badge updated.');
                      await refreshAll();
                    } catch (err: unknown) {
                      toast.error(getApiErrorMessage(err, 'Failed to update verification.'));
                    }
                  }}
                  className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3.5 py-1.5 font-semibold cursor-pointer"
                >
                  {detailUser.isEmailVerified ? 'Revoke Verification' : 'Verify Student/Email'}
                </button>
              </div>

              {/* Granular Restrictions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                {(
                  [
                    { key: 'isMarketplaceRestricted', label: 'Marketplace Restricted' },
                    { key: 'isMessagingRestricted', label: 'Messaging Restricted' },
                    { key: 'isWithdrawalFrozen', label: 'Freeze Withdrawals' },
                  ] as const
                ).map((flag) => {
                  const active = Boolean(detailUser[flag.key]);
                  return (
                    <button
                      key={flag.key}
                      type="button"
                      onClick={() =>
                        setReasonModal({
                          title: `${active ? 'Lift' : 'Enable'} ${flag.label}`,
                          description: `Record an explicit reason for updating ${flag.label}.`,
                          confirmLabel: active ? 'Lift Restriction' : 'Apply Restriction',
                          action: async (reason) => {
                            await adminControlService.updateUserGovernance(String(detailUser.id), {
                              [flag.key]: !active,
                              reason,
                            });
                            toast.success(`${flag.label} updated.`);
                            await refreshAll();
                          },
                        })
                      }
                      className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                        active
                          ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'border-[#E6E6E6] dark:border-slate-700 hover:bg-[#F5F5F5] dark:hover:bg-slate-900'
                      }`}
                    >
                      <span className="block font-semibold">{flag.label}</span>
                      <span className="text-[11px]">{active ? 'Active' : 'Clear'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Staff Role Assignment (Platform Admin / Super Admin only) */}
            {isStaffManager && (
              <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-4 space-y-2.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Assign Role / Staff Permissions
                </p>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={nextRole}
                    onChange={(e) => setNextRole(e.target.value)}
                    aria-label="Staff role"
                    className="rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-1.5"
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={roleReason}
                    onChange={(e) => setRoleReason(e.target.value)}
                    placeholder="Reason for role update..."
                    className="flex-1 min-w-[140px] rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (roleReason.trim().length < 3) {
                        toast.error('Provide an audit reason for assigning a role.');
                        return;
                      }
                      try {
                        await adminControlService.assignStaffRole(String(detailUser.id), {
                          role: nextRole,
                          reason: roleReason.trim(),
                        });
                        setRoleReason('');
                        toast.success(`Role updated to ${nextRole}.`);
                        await refreshAll();
                      } catch (err: unknown) {
                        toast.error(getApiErrorMessage(err, 'Could not assign role.'));
                      }
                    }}
                    className="rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-4 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Update Role
                  </button>
                </div>
              </div>
            )}

            {/* Internal Notes */}
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-4 space-y-2">
              <p className="font-semibold">Internal Moderator Notes</p>
              <textarea
                rows={2}
                value={adminNotesDraft}
                onChange={(e) => setAdminNotesDraft(e.target.value)}
                placeholder="Private notes visible only to verified administrators..."
                className="w-full rounded-xl border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 p-2.5 outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await adminControlService.updateUserGovernance(String(detailUser.id), {
                      adminNotes: adminNotesDraft,
                      reason: 'Updated internal administrator notes',
                    });
                    toast.success('Internal admin notes saved.');
                    await refreshAll();
                  } catch (err: unknown) {
                    toast.error(getApiErrorMessage(err, 'Could not save admin notes.'));
                  }
                }}
                className="rounded-full bg-[#101010] dark:bg-slate-800 px-3.5 py-1.5 font-semibold text-white cursor-pointer"
              >
                Save Note
              </button>
            </div>

            {/* Masked Payout Accounts & Active Sessions */}
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Sessions ({detailSessions.length})</p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminControlService.revokeUserSessions(String(detailUser.id));
                      toast.success('All active sessions revoked.');
                      await refreshAll();
                    } catch (err: unknown) {
                      toast.error(getApiErrorMessage(err, 'Failed to revoke sessions.'));
                    }
                  }}
                  className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Revoke All
                </button>
              </div>
              {detailSessions.slice(0, 5).map((s) => (
                <div key={String(s.id)} className="flex items-center justify-between text-[11px]">
                  <span className="truncate">
                    {String(s.deviceInfo || 'Web / Client')} · {String(s.ipAddress || 'unknown IP')}
                  </span>
                  <AdminStatusBadge status={s.isRevoked ? 'REVOKED' : 'ACTIVE'} />
                </div>
              ))}
              {detailProviderAccounts.length > 0 && (
                <div className="pt-2 border-t border-[#E6E6E6] dark:border-slate-800 space-y-1">
                  <p className="font-semibold">Masked Payout Accounts</p>
                  {detailProviderAccounts.map((pa) => (
                    <p key={String(pa.id)} className="text-[11px] text-[#666666]">
                      {String(pa.provider)} · ****{String(pa.maskedBankLast4 || '0000')} · KYC {String(pa.kycStatus)}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Audit History */}
            <div className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 p-4 space-y-2">
              <p className="font-semibold">Recent Governance Audit Trail</p>
              {detailAudits.length === 0 ? (
                <p className="text-[#858585]">No audit events recorded for this account yet.</p>
              ) : (
                detailAudits.slice(0, 8).map((a) => (
                  <div key={String(a.id)} className="flex justify-between gap-2 text-[11px]">
                    <span className="font-medium truncate">{String(a.action)}</span>
                    <span className="text-[#858585] shrink-0">
                      {new Date(String(a.createdAt)).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </AdminSlideOverDrawer>

      {reasonModal && (
        <AdminReasonModal
          open
          title={reasonModal.title}
          description={reasonModal.description}
          confirmLabel={reasonModal.confirmLabel}
          tone={reasonModal.tone}
          onConfirm={reasonModal.action}
          onClose={() => setReasonModal(null)}
        />
      )}
    </div>
  );
}

export function AdminUniversitiesAndStudentsView({ actorRole }: { actorRole?: string }) {
  const [universities, setUniversities] = useState<Array<Record<string, unknown>>>([]);
  const [domainInput, setDomainInput] = useState<Record<string, string>>({});
  const isPlatformAdmin = actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN';

  const loadUnis = useCallback(async () => {
    const list = await adminControlService.listUniversities().catch(() => []);
    setUniversities(list);
  }, []);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listUniversities()
      .then((list) => {
        if (mounted) setUniversities(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Institutions & Domain Governance"
        subtitle="Verify partner universities, manage allowed institutional domains, and oversee campus student directories."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {universities.map((u) => {
          const id = String(u.id);
          const domains = (u.domains as Array<Record<string, unknown>> | undefined) ?? [];
          const counts = (u._count as Record<string, number> | undefined) ?? {};
          const status = String(u.status || 'ACTIVE');
          return (
            <AdminCard key={id} className="p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#101010] dark:text-white flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" />
                    {String(u.name)} ({String(u.shortCode)})
                  </h3>
                  <p className="text-[#666666] dark:text-slate-400 mt-0.5">
                    Contact: {String(u.contactEmail)} · {counts.users ?? 0} users · {counts.jobs ?? 0} campus jobs
                  </p>
                </div>
                <AdminStatusBadge status={status} />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {domains.map((d) => (
                  <span
                    key={String(d.id)}
                    className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-2.5 py-0.5 text-[11px]"
                  >
                    @{String(d.domain)} {d.isPrimary ? '· Primary' : ''}
                  </span>
                ))}
              </div>

              {isPlatformAdmin && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E6E6E6] dark:border-slate-800">
                  <input
                    type="text"
                    value={domainInput[id] || ''}
                    onChange={(e) => setDomainInput((prev) => ({ ...prev, [id]: e.target.value }))}
                    placeholder="Add domain (e.g. alum.uni.edu)"
                    className="flex-1 min-w-[160px] rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const val = (domainInput[id] || '').trim();
                      if (!val) return;
                      try {
                        await adminControlService.addUniversityDomain(id, val);
                        setDomainInput((prev) => ({ ...prev, [id]: '' }));
                        toast.success(`Added @${val}`);
                        await loadUnis();
                      } catch (err: unknown) {
                        toast.error(getApiErrorMessage(err, 'Could not add domain.'));
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#101010] px-3 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Domain
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                      try {
                        await adminControlService.updateUniversityStatus(
                          id,
                          next,
                          `University status set to ${next} via Admin Control`,
                        );
                        toast.success(`University marked ${next}.`);
                        await loadUnis();
                      } catch (err: unknown) {
                        toast.error(getApiErrorMessage(err, 'Could not update university status.'));
                      }
                    }}
                    className="rounded-full border border-[#E6E6E6] dark:border-slate-700 px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    {status === 'ACTIVE' ? 'Suspend Campus' : 'Activate Campus'}
                  </button>
                </div>
              )}
            </AdminCard>
          );
        })}
      </div>

      <AdminStudentVerificationQueue />

      <AdminUsersDirectoryView
        segment="STUDENTS"
        title="Campus Student Accounts"
        subtitle="Verify student institutional accounts and audit campus activity."
        actorRole={actorRole}
      />
    </div>
  );
}

export function AdminAgenciesDirectoryView({ actorRole }: { actorRole?: string }) {
  const [agencies, setAgencies] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const isPlatformAdmin = actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN';

  const loadAgencies = useCallback(async () => {
    const list = await adminControlService.listAgencies(search.trim() || undefined).catch(() => []);
    setAgencies(list);
  }, [search]);

  useEffect(() => {
    let mounted = true;
    adminControlService
      .listAgencies(search.trim() || undefined)
      .then((list) => {
        if (mounted) setAgencies(list);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [search]);

  return (
    <div className="space-y-4">
      <AdminSectionHeader
        title="Agencies & Collectives"
        subtitle="Inspect agency organizations, team counts, contract activity, and verification badges."
        actions={
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agency name..."
            className="rounded-full border border-[#E6E6E6] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs outline-none w-56"
          />
        }
      />
      {agencies.length === 0 ? (
        <AdminEmptyState
          title="No agencies registered"
          description="Registered multi-member Agency Studio organizations will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agencies.map((org) => {
            const owner = (org.owner as Record<string, string> | undefined) ?? {};
            const counts = (org._count as Record<string, number> | undefined) ?? {};
            const verified = Boolean(org.isVerified);
            return (
              <AdminCard key={String(org.id)} className="p-5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> {String(org.name)}
                    </h3>
                    <p className="text-[#666666] dark:text-slate-400">
                      Owner: {owner.fullName || 'Unknown'} ({owner.email})
                    </p>
                  </div>
                  <AdminStatusBadge status={verified ? 'VERIFIED' : 'PENDING'} />
                </div>
                <p className="text-[#666666] dark:text-slate-400">
                  {counts.members ?? 0} members · {(counts.freelancerContracts ?? 0) + (counts.clientContracts ?? 0)} contracts · {counts.jobs ?? 0} jobs
                </p>
                {isPlatformAdmin && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminControlService.verifyAgency(String(org.id), !verified);
                        toast.success(verified ? 'Agency verification revoked.' : 'Agency verified.');
                        await loadAgencies();
                      } catch (err: unknown) {
                        toast.error(getApiErrorMessage(err, 'Failed to update agency.'));
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] dark:bg-[#D4FF52] dark:text-[#101010] px-3.5 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    {verified ? (
                      <>
                        <ShieldOff className="w-3.5 h-3.5" /> Unverify
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verify Agency
                      </>
                    )}
                  </button>
                )}
              </AdminCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminStaffAccessView({ actorRole }: { actorRole?: string }) {
  return (
    <div className="space-y-6">
      <AdminCard className="p-5 space-y-3 text-xs">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Shield className="w-4 h-4" /> Role Permission Matrix (Server-Enforced RBAC)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { role: 'SUPER_ADMIN', scope: 'Full global control, RBAC delegation, financial & security operations' },
            { role: 'ADMIN', scope: 'Platform operations, KYC, moderation, disputes, payouts, settings' },
            { role: 'CAMPUS_ADMIN', scope: 'Strictly scoped to own university students, jobs, contracts & tickets' },
            { role: 'FINANCE_OPERATOR', scope: 'Escrow, payments, payouts, refunds, disputes, reconciliation, commissions' },
            { role: 'SUPPORT_OPERATOR', scope: 'Users/KYC triage, jobs/services/reviews moderation, tickets (no payouts/refunds)' },
          ].map((entry) => (
            <div
              key={entry.role}
              className="rounded-xl border border-[#E6E6E6] dark:border-slate-800 bg-[#F5F5F5]/70 dark:bg-slate-900/50 p-3"
            >
              <p className="font-semibold flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" /> {entry.role}
              </p>
              <p className="text-[#666666] dark:text-slate-400 mt-1">{entry.scope}</p>
            </div>
          ))}
        </div>
      </AdminCard>

      <AdminUsersDirectoryView
        segment="STAFF"
        title="Admin & Operator Staff"
        subtitle="Inspect privileged operator accounts or use All Users → Inspect to promote/demote roles."
        actorRole={actorRole}
      />
    </div>
  );
}

export function AdminFreelancersAndClientsSummary({
  segment,
  actorRole,
}: {
  segment: 'FREELANCERS' | 'CLIENTS';
  actorRole?: string;
}) {
  return (
    <AdminUsersDirectoryView
      segment={segment}
      title={segment === 'FREELANCERS' ? 'Freelancer Directory' : 'Clients & Organizations'}
      subtitle={
        segment === 'FREELANCERS'
          ? 'Monitor freelancer profiles, KYC status, ratings, and completed contract history.'
          : 'Inspect client profiles, hiring activity, and verified spend metrics.'
      }
      actorRole={actorRole}
    />
  );
}
