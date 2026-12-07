'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Briefcase, Building2, Clock, Plus, TrendingUp, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import type { AgencyOrganization } from '../../types/northstar.types';
import {
  WorkspaceModeSwitcher,
  WORKSPACE_MODE_ROUTES,
  isUserAdminCapable,
} from './WorkspaceModeSwitcher';
import {
  PastelActiveModeCard,
  PastelDesktopIconRail,
  PastelEditorialHero,
  PastelKpiCard,
} from './PastelStudioPrimitives';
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

  const isAdminCapable = isUserAdminCapable(user);

  const handleAgencyModeSwitch = async (mode: 'FREELANCER' | 'CLIENT' | 'AGENCY' | 'ADMIN') => {
    try {
      await switchWorkspaceMode(mode);
      if (mode !== 'AGENCY') {
        router.push(WORKSPACE_MODE_ROUTES[mode]);
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not switch workspace mode.'));
    }
  };

  return (
    <div className="ns-studio-backdrop min-h-[calc(100vh-56px)] text-[#0F1D2E] dark:text-slate-100 transition-colors">
      <div className="flex min-h-[calc(100vh-56px)]">
        <PastelDesktopIconRail
          items={[
            { id: 'agency', label: 'Agency Studio', icon: Building2, active: true, href: '/agency' },
            { id: 'marketplace', label: 'Marketplace', icon: Briefcase, href: '/freelance' },
            { id: 'freelancer', label: 'Freelancer Workspace', icon: Users, href: '/workspace' },
          ]}
        />

        <div className="min-w-0 flex-1">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            <PastelEditorialHero
              title="Agency & Team Studio"
              badge="Team Revenue Splits"
              subtitle="Manage team permissions, project assignments, revenue share basis points, and shared timesheets."
              actions={
                <>
                  <Link
                    href="/dashboard"
                    className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/90 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#0F1D2E] dark:text-slate-100 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    ← Dashboard
                  </Link>
                  <Link
                    href="/freelance"
                    className="rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:border-[#0F9D68]/50 transition shadow-2xs"
                  >
                    Explore Marketplace →
                  </Link>
                </>
              }
            />

            <div className="flex flex-col lg:flex-row items-start gap-6">
              <div className="w-full lg:hidden">
                <WorkspaceModeSwitcher
                  activeMode="AGENCY"
                  isAdminCapable={isAdminCapable}
                  isAgencyCapable
                  onSwitch={handleAgencyModeSwitch}
                />
              </div>

              <aside className="hidden lg:block w-60 shrink-0 space-y-4 lg:sticky lg:top-16">
                <PastelActiveModeCard
                  activeMode="AGENCY"
                  isAdminCapable={isAdminCapable}
                  isAgencyCapable
                  onSwitch={handleAgencyModeSwitch}
                />
              </aside>

              <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleCreateOrg}
                  className="ns-studio-card rounded-3xl p-5 space-y-3"
                >
          <h2 className="font-serif text-base font-semibold text-[#0F1D2E] dark:text-white">
            Create new agency
          </h2>
          <input
            type="text"
            required
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="Agency name (e.g., Northstar Systems Collective)"
            className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs outline-none focus:border-[#0F9D68]"
          />
          <textarea
            rows={3}
            value={orgDesc}
            onChange={(e) => setOrgDesc(e.target.value)}
            placeholder="Capabilities and domain specializations..."
            className="w-full rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs outline-none focus:border-[#0F9D68]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Create organization
          </button>

          {organizations.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-xs font-medium text-[#64748B]">Your organizations</p>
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
                  className={`w-full text-left rounded-2xl border p-3 text-xs cursor-pointer transition ${
                    selectedOrg?.id === org.id
                      ? 'border-[#0F9D68] bg-[#DCFCEB]/60 dark:bg-emerald-950/30'
                      : 'border-[#DDE5F0] dark:border-slate-800 bg-white/70 dark:bg-slate-900/50'
                  }`}
                >
                  <p className="font-semibold text-[#0F1D2E] dark:text-white">{org.name}</p>
                  <p className="text-[#64748B] mt-0.5">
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <PastelKpiCard
                  tone="mint"
                  label="Team members"
                  value={String(overview?.activeMemberCount ?? selectedOrg.members?.length ?? 1)}
                  icon={Users}
                />
                <PastelKpiCard
                  tone="sky"
                  label="Active contracts"
                  value={String(overview?.activeContractCount ?? 0)}
                  icon={Briefcase}
                />
                <PastelKpiCard
                  tone="periwinkle"
                  label="Contract volume"
                  value={formatMinorCurrency(Number(overview?.totalContractValueMinor ?? 0))}
                  icon={TrendingUp}
                />
                <PastelKpiCard
                  tone="lavender"
                  label="Tracked mins"
                  value={String(overview?.totalTrackedMinutes ?? 0)}
                  icon={Clock}
                />
              </div>

              <div className="ns-studio-card rounded-3xl p-5 space-y-4">
                <h3 className="font-serif text-base font-semibold flex items-center gap-2 text-[#0F1D2E] dark:text-white">
                  <Users className="w-4 h-4 text-[#0F9D68]" /> {selectedOrg.name} Roster
                </h3>

                <form onSubmit={handleInviteMember} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Member account email"
                    className="sm:col-span-2 rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as 'MANAGER' | 'MEMBER' | 'FINANCE')
                    }
                    className="rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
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
                      className="w-20 rounded-xl border border-[#DDE5F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Invite
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {(selectedOrg.members ?? []).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-2xl border border-[#DDE5F0] dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#0F1D2E] dark:text-white">
                          {member.user.fullName}
                        </p>
                        <p className="text-[#64748B]">{member.user.email || member.user.username}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-medium">
                          {member.role}
                        </span>
                        <span className="text-[#64748B] tabular-nums">
                          {(member.revenueShareBps / 100).toFixed(1)}% split
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="ns-studio-card rounded-3xl border-dashed p-10 text-center text-sm text-[#64748B]">
              Create your first Agency organization to invite teammates, manage shared contracts, and track collective revenue splits.
            </div>
          )}
        </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
