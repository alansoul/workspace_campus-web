'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Plus, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import type { AgencyOrganization } from '../../types/northstar.types';
import { WorkspaceModeSwitcher } from './WorkspaceModeSwitcher';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

export function AgencyWorkspaceView() {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [organizations, setOrganizations] = useState<AgencyOrganization[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<AgencyOrganization | null>(null);
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [orgName, setOrgName] = useState('');
  const [orgDesc, setOrgDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'MANAGER' | 'MEMBER' | 'FINANCE'>('MEMBER');
  const [inviteBps, setInviteBps] = useState('2500');

  const activeOrgId = user?.activeOrganizationId;
  const loadOrganizations = useCallback(async () => {
    const list = await northstarService.listMyOrganizations().catch(() => []);
    setOrganizations(list);
    if (list.length > 0) {
      const targetId = activeOrgId && list.some((o) => o.id === activeOrgId)
        ? activeOrgId
        : list[0].id;
      const [detail, metrics] = await Promise.all([
        northstarService.getOrganizationDetail(targetId).catch(() => null),
        northstarService.getOrganizationOverview(targetId).catch(() => null),
      ]);
      setSelectedOrg(detail);
      setOverview(metrics);
    }
  }, [activeOrgId]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadOrganizations();
    })();
    return () => {
      mounted = false;
    };
  }, [loadOrganizations]);

  useAutoRefresh(loadOrganizations, { enabled: true, intervalMs: 15_000 });

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orgName.trim().length < 2) return;
    try {
      const created = await northstarService.createOrganization({
        name: orgName.trim(),
        description: orgDesc.trim() || undefined,
      });
      await switchWorkspaceMode('AGENCY', created.id);
      toast.success(`Agency ${created.name} created and activated.`);
      setOrgName('');
      setOrgDesc('');
      await loadOrganizations();
    } catch {
      toast.error('Could not create agency organization.');
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg || !inviteEmail.trim()) return;
    try {
      await northstarService.inviteOrgMember(selectedOrg.id, {
        email: inviteEmail.trim(),
        role: inviteRole,
        revenueShareBps: Math.min(10000, Math.max(0, Number(inviteBps || 0))),
      });
      toast.success('Team member added to agency roster.');
      setInviteEmail('');
      await loadOrganizations();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not invite member.'));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" /> Agency & Team Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage team permissions, project assignments, revenue share basis points, and shared timesheets.
          </p>
        </div>
        <WorkspaceModeSwitcher
          activeMode={
            (user?.activeWorkspaceMode as 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN') ||
            'AGENCY'
          }
          isAdminCapable={Boolean(
            user?.capabilities?.isAdminCapable ||
              ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR', 'SUPPORT_OPERATOR'].includes(
                user?.role || '',
              ),
          )}
          isAgencyCapable
          onSwitch={async (mode) => {
            try {
              await switchWorkspaceMode(mode);
              if (mode === 'CLIENT') router.push('/client/dashboard');
              else if (mode === 'FREELANCER') router.push('/workspace');
              else if (mode === 'ADMIN') router.push('/admin');
            } catch (err: unknown) {
              toast.error(getApiErrorMessage(err, 'Could not switch workspace mode.'));
            }
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreateOrg}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Create new agency
          </h2>
          <input
            type="text"
            required
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="Agency name (e.g., Northstar Systems Collective)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            value={orgDesc}
            onChange={(e) => setOrgDesc(e.target.value)}
            placeholder="Capabilities and domain specializations..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Create organization
          </button>

          {organizations.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-xs font-medium text-slate-500">Your organizations</p>
              {organizations.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={async () => {
                    try {
                      await switchWorkspaceMode('AGENCY', org.id);
                      const [detail, metrics] = await Promise.all([
                        northstarService.getOrganizationDetail(org.id),
                        northstarService.getOrganizationOverview(org.id),
                      ]);
                      setSelectedOrg(detail);
                      setOverview(metrics);
                    } catch (err: unknown) {
                      toast.error(
                        getApiErrorMessage(err, 'Could not switch active agency organization.'),
                      );
                    }
                  }}
                  className={`w-full text-left rounded-xl border p-3 text-xs cursor-pointer ${
                    selectedOrg?.id === org.id
                      ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{org.name}</p>
                  <p className="text-slate-500 mt-0.5">
                    Role: {org.myRole} · {org._count?.members ?? 1} members
                  </p>
                </button>
              ))}
            </div>
          )}
        </form>

        <div className="lg:col-span-2 space-y-6">
          {selectedOrg ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
                  <p className="text-xs text-slate-500">Team members</p>
                  <p className="text-xl font-semibold mt-1 tabular-nums">
                    {String(overview?.activeMemberCount ?? selectedOrg.members?.length ?? 1)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
                  <p className="text-xs text-slate-500">Active contracts</p>
                  <p className="text-xl font-semibold mt-1 tabular-nums">
                    {String(overview?.activeContractCount ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
                  <p className="text-xs text-slate-500">Contract volume</p>
                  <p className="text-xl font-semibold mt-1 tabular-nums">
                    {formatMinorCurrency(Number(overview?.totalContractValueMinor ?? 0))}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-4">
                  <p className="text-xs text-slate-500">Tracked mins</p>
                  <p className="text-xl font-semibold mt-1 tabular-nums">
                    {String(overview?.totalTrackedMinutes ?? 0)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-4">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" /> {selectedOrg.name} Roster
                </h3>

                <form onSubmit={handleInviteMember} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Member account email"
                    className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as 'MANAGER' | 'MEMBER' | 'FINANCE')
                    }
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="MEMBER">MEMBER</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="FINANCE">FINANCE</option>
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={inviteBps}
                      onChange={(e) => setInviteBps(e.target.value)}
                      placeholder="bps"
                      className="w-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-blue-600 px-3 py-2 text-xs font-medium text-white cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Invite
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {(selectedOrg.members ?? []).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {member.user.fullName}
                        </p>
                        <p className="text-slate-500">{member.user.email || member.user.username}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-medium">
                          {member.role}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {(member.revenueShareBps / 100).toFixed(1)}% split
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
              Create your first Agency organization to invite teammates, manage shared contracts, and track collective revenue splits.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
