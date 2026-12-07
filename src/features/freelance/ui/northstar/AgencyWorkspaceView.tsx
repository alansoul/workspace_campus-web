'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Compass,
  FolderKanban,
  Home,
  MessageSquare,
  Plus,
  Settings,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import type { AgencyOrganization } from '../../types/northstar.types';
import { type WorkspaceModeType } from './WorkspaceModeSwitcher';
import { useSyncWorkspaceMode } from '../orbit/useSyncWorkspaceMode';
import { OrbitWorkspaceShell } from '../orbit/OrbitWorkspaceShell';
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitEmptyState,
  OrbitSectionHeader,
  OrbitStatTile,
  orbitInputClass,
} from '../orbit/OrbitPrimitives';

const ADMIN_ROLE_SET = new Set([
  'ADMIN',
  'CAMPUS_ADMIN',
  'SUPER_ADMIN',
  'FINANCE_OPERATOR',
  'SUPPORT_OPERATOR',
]);

export function AgencyWorkspaceView({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const { user, switchWorkspaceMode } = useAuthSession();
  const [organizations, setOrganizations] = useState<AgencyOrganization[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<AgencyOrganization | null>(null);
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgDesc, setNewOrgDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'MANAGER' | 'MEMBER' | 'FINANCE'>('MEMBER');
  const [inviteBps, setInviteBps] = useState('2000');

  useSyncWorkspaceMode({
    expectedMode: 'AGENCY',
    currentMode: user?.activeWorkspaceMode,
    isAuthenticated: Boolean(user?.id) && !embedded,
    organizationId: selectedOrg?.id,
    switchWorkspaceMode,
  });

  const loadOrgs = async () => {
    try {
      const list = await northstarService.listMyOrganizations();
      setOrganizations(list);
      if (list[0]) {
        const [detail, metrics] = await Promise.all([
          northstarService.getOrganizationDetail(list[0].id),
          northstarService.getOrganizationOverview(list[0].id),
        ]);
        setSelectedOrg(detail);
        setOverview(metrics);
      }
    } catch {
      toast.error('Could not load agency studios.');
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadOrgs();
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newOrgName.trim().length < 2) {
      toast.error('Agency name must be at least 2 characters.');
      return;
    }
    try {
      const org = await northstarService.createOrganization({
        name: newOrgName.trim(),
        description: newOrgDesc.trim() || undefined,
      });
      toast.success(`Agency studio "${org.name}" launched.`);
      setNewOrgName('');
      setNewOrgDesc('');
      await switchWorkspaceMode('AGENCY', org.id);
      await loadOrgs();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not create agency organization.'));
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg) return;
    try {
      await northstarService.inviteOrgMember(selectedOrg.id, {
        email: inviteEmail.trim(),
        role: inviteRole,
        revenueShareBps: Number(inviteBps || 0),
      });
      toast.success('Member invited cleanly with revenue split.');
      setInviteEmail('');
      const detail = await northstarService.getOrganizationDetail(selectedOrg.id);
      setSelectedOrg(detail);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Member invite failed.'));
    }
  };

  const handleRouteSwitch = async (mode: WorkspaceModeType) => {
    if (mode === 'FREELANCER') {
      await switchWorkspaceMode('FREELANCER').catch(() => null);
      router.push('/workspace');
    } else if (mode === 'CLIENT') {
      await switchWorkspaceMode('CLIENT').catch(() => null);
      router.push('/client/dashboard');
    } else if (mode === 'ADMIN') {
      router.push('/admin');
    }
  };

  const content = (
    <div className="space-y-6">
      <OrbitSectionHeader
        eyebrow="Multi-Seat Collective"
        title="Agency Studio & Team Operations"
        description="Launch multi-seat project studios, configure role permissions, track team contracts, and manage revenue splits."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <OrbitCard className="space-y-5">
          <form onSubmit={handleCreateOrg} className="space-y-3.5">
            <h2 className="text-[15px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--orbit-primary)]" /> Create Studio
            </h2>
            <input
              type="text"
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="Studio or collective name"
              className={orbitInputClass}
            />
            <textarea
              rows={3}
              value={newOrgDesc}
              onChange={(e) => setNewOrgDesc(e.target.value)}
              placeholder="Core technical focus & client sectors..."
              className={`${orbitInputClass} py-2.5`}
            />
            <OrbitButton type="submit" size="sm" className="w-full">
              <Plus className="w-3.5 h-3.5" /> Create Organization
            </OrbitButton>
          </form>

          {organizations.length > 0 && (
            <div className="pt-4 border-t border-[var(--orbit-border)] space-y-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
                Your Studios
              </p>
              {organizations.map((org) => {
                const isSelected = selectedOrg?.id === org.id;
                return (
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
                          getApiErrorMessage(
                            err,
                            'Could not switch active agency studio.',
                          ),
                        );
                      }
                    }}
                    className={`orbit-focus-ring w-full text-left rounded-xl border p-3.5 text-[12.5px] cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)]'
                        : 'border-[var(--orbit-border)] hover:bg-[var(--orbit-surface-2)]/60'
                    }`}
                  >
                    <p className="font-semibold text-[var(--orbit-text)]">{org.name}</p>
                    <p className="text-[var(--orbit-text-secondary)] mt-0.5">
                      Role: {org.myRole} · {org._count?.members ?? 1} seats
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </OrbitCard>

        <div className="lg:col-span-2 space-y-6">
          {selectedOrg ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <OrbitStatTile
                  label="Team Seats"
                  value={String(
                    overview?.activeMemberCount ?? selectedOrg.members?.length ?? 1,
                  )}
                  icon={Users}
                  tone="indigo"
                />
                <OrbitStatTile
                  label="Active Contracts"
                  value={String(overview?.activeContractCount ?? 0)}
                  icon={Briefcase}
                  tone="blue"
                />
                <OrbitStatTile
                  label="Contract Volume"
                  value={formatMinorCurrency(
                    Number(overview?.totalContractValueMinor ?? 0),
                  )}
                  icon={Wallet}
                  tone="success"
                />
                <OrbitStatTile
                  label="Tracked Mins"
                  value={String(overview?.totalTrackedMinutes ?? 0)}
                  icon={FolderKanban}
                  tone="warning"
                />
              </div>

              <OrbitCard className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[16px] font-semibold text-[var(--orbit-text)] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[var(--orbit-primary)]" />{' '}
                    {selectedOrg.name} Roster
                  </h3>
                  <OrbitBadge tone="indigo">Active Agency Context</OrbitBadge>
                </div>

                <form
                  onSubmit={handleInviteMember}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                >
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Collaborator account email"
                    className={`${orbitInputClass} sm:col-span-2`}
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(
                        e.target.value as 'MANAGER' | 'MEMBER' | 'FINANCE',
                      )
                    }
                    className={orbitInputClass}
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
                      className={`${orbitInputClass} w-24 orbit-tabular`}
                    />
                    <OrbitButton type="submit" size="sm">
                      <UserPlus className="w-3.5 h-3.5" /> Invite
                    </OrbitButton>
                  </div>
                </form>

                <div className="space-y-2.5">
                  {(selectedOrg.members ?? []).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 p-3.5 text-[12.5px]"
                    >
                      <div>
                        <p className="font-semibold text-[var(--orbit-text)]">
                          {member.user.fullName}
                        </p>
                        <p className="text-[var(--orbit-text-secondary)]">
                          {member.user.email || member.user.username}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <OrbitBadge tone="neutral">{member.role}</OrbitBadge>
                        <OrbitBadge tone="indigo">
                          <span className="orbit-tabular">
                            {(member.revenueShareBps / 100).toFixed(1)}% split
                          </span>
                        </OrbitBadge>
                      </div>
                    </div>
                  ))}
                </div>
              </OrbitCard>
            </>
          ) : (
            <OrbitEmptyState
              icon={Building2}
              title="No agency studio created yet"
              description="Create your first organization on the left to invite teammates, manage multi-seat contracts, and distribute revenue splits."
            />
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return <div className="northstar-orbit-root">{content}</div>;
  }

  const isAdminCapable = Boolean(
    user?.capabilities?.isAdminCapable ||
      (user?.role && ADMIN_ROLE_SET.has(user.role)),
  );

  return (
    <OrbitWorkspaceShell
      title="Agency Studio"
      subtitle={selectedOrg?.name || 'Multi-Seat Teams'}
      userRole={user?.role || 'STUDENT'}
      activeMode="AGENCY"
      isAdminCapable={isAdminCapable}
      isAgencyCapable
      onSwitchMode={(mode) => void handleRouteSwitch(mode)}
      primaryRail={[
        {
          id: 'hub',
          label: 'Home',
          icon: Home,
          active: false,
          onSelect: () => router.push('/freelance'),
        },
        {
          id: 'discover',
          label: 'Discover',
          icon: Compass,
          active: false,
          onSelect: () => router.push('/workspace/find-work'),
        },
        {
          id: 'contracts',
          label: 'Work',
          icon: Briefcase,
          active: false,
          onSelect: () => router.push('/workspace/contracts'),
        },
        {
          id: 'messages',
          label: 'Messages',
          icon: MessageSquare,
          active: false,
          onSelect: () => router.push('/chat'),
        },
        {
          id: 'teams',
          label: 'Teams',
          icon: Building2,
          active: true,
          onSelect: () => router.push('/agency'),
        },
        {
          id: 'finance',
          label: 'Finance',
          icon: Wallet,
          active: false,
          onSelect: () => router.push('/workspace/earnings'),
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: Settings,
          active: false,
          onSelect: () => router.push('/settings/security'),
        },
      ]}
      secondaryGroups={[
        {
          label: 'Agency Management',
          items: [
            {
              id: 'agency-home',
              label: 'Studios & team seats',
              icon: Building2,
              active: true,
              onSelect: () => undefined,
            },
            {
              id: 'agency-hub',
              label: 'Workflow Hub',
              href: '/freelance',
              icon: Home,
              active: false,
            },
            {
              id: 'agency-client',
              label: 'Client Hiring Desk',
              href: '/client/dashboard',
              icon: Users,
              active: false,
            },
            {
              id: 'agency-freelancer',
              label: 'Specialist Ledger',
              href: '/workspace',
              icon: Wallet,
              active: false,
            },
          ],
        },
      ]}
      mobileDock={[
        {
          id: 'm-agency',
          label: 'Studios',
          icon: Building2,
          active: true,
          onSelect: () => undefined,
        },
        {
          id: 'm-hub',
          label: 'Hub',
          icon: Home,
          active: false,
          onSelect: () => router.push('/freelance'),
        },
        {
          id: 'm-contracts',
          label: 'Contracts',
          icon: Briefcase,
          active: false,
          onSelect: () => router.push('/workspace/contracts'),
        },
        {
          id: 'm-chat',
          label: 'Chat',
          icon: MessageSquare,
          active: false,
          onSelect: () => router.push('/chat'),
        },
      ]}
    >
      {content}
    </OrbitWorkspaceShell>
  );
}
