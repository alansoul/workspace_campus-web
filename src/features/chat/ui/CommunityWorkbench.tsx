'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  Clock,
  Copy,
  Folder,
  Globe,
  Hash,
  Image as ImageIcon,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  MicOff,
  Plus,
  QrCode,
  Radio,
  Settings2,
  Shield,
  Trash2,
  Unlock,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { circleApi } from '../services/circle.api';
import type {
  Channel,
  CircleChannelType,
  CirclePermission,
  CommunityDetail,
  CommunityInvite,
  CommunityRole,
  CommunitySummary,
  CommunityVisibility,
  EffectiveChannelPermissions,
} from '../types/chat.types';

const CHANNEL_TYPES: { value: CircleChannelType; label: string }[] = [
  { value: 'TEXT', label: 'Text' },
  { value: 'ANNOUNCEMENT', label: 'Announcement' },
  { value: 'FORUM', label: 'Forum' },
  { value: 'MEDIA', label: 'Media' },
  { value: 'VOICE', label: 'Voice' },
  { value: 'STAGE', label: 'Stage' },
  { value: 'EVENT', label: 'Event' },
  { value: 'RESOURCE', label: 'Resource' },
];

const MATRIX_PERMISSIONS: { key: CirclePermission; label: string }[] = [
  { key: 'VIEW_CHANNEL', label: 'View channel' },
  { key: 'SEND_MESSAGES', label: 'Send messages' },
  { key: 'CREATE_THREADS', label: 'Create threads & posts' },
  { key: 'SEND_IN_THREADS', label: 'Reply in threads' },
  { key: 'MANAGE_MESSAGES', label: 'Manage & pin messages' },
  { key: 'MANAGE_CHANNELS', label: 'Manage channels' },
  { key: 'MANAGE_ROLES', label: 'Manage roles & overrides' },
  { key: 'KICK_MEMBERS', label: 'Kick members' },
  { key: 'BAN_MEMBERS', label: 'Ban members' },
  { key: 'MUTE_MEMBERS', label: 'Mute members' },
  { key: 'MANAGE_INVITES', label: 'Manage invites' },
  { key: 'MODERATE_THREADS', label: 'Moderate threads' },
  { key: 'START_CALLS', label: 'Start voice/video calls' },
  { key: 'SPEAK_IN_STAGE', label: 'Speak on stage' },
  { key: 'ADMINISTRATOR', label: 'Administrator' },
];

const ROLE_COLORS = ['#4F46E5', '#7C3AED', '#059669', '#D97706', '#DC2626', '#0284C7'];

export function ChannelTypeIcon({
  type,
  className = 'h-4 w-4',
}: {
  type?: string | null;
  className?: string;
}) {
  switch ((type || 'TEXT').toUpperCase()) {
    case 'ANNOUNCEMENT':
      return <Megaphone className={className} />;
    case 'FORUM':
      return <MessageSquare className={className} />;
    case 'MEDIA':
      return <ImageIcon className={className} />;
    case 'VOICE':
      return <Volume2 className={className} />;
    case 'STAGE':
      return <Radio className={className} />;
    case 'EVENT':
      return <Calendar className={className} />;
    case 'RESOURCE':
      return <Folder className={className} />;
    default:
      return <Hash className={className} />;
  }
}

function DeterministicInviteQr({ value }: { value: string }) {
  const size = 21;
  const cells = useMemo(() => {
    const grid: boolean[] = Array(size * size).fill(false);
    const drawFinder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const border = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[(oy + y) * size + (ox + x)] = border || core;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= size - 8 && y < 8;
        const inBottomLeft = x < 8 && y >= size - 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        grid[y * size + x] = (seed & 1) === 1;
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`QR preview for invite ${value}`}
      className="h-24 w-24 rounded-lg border border-slate-200 bg-white p-1.5"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={idx % size}
            y={Math.floor(idx / size)}
            width={1}
            height={1}
            fill="#0F172A"
          />
        ) : null,
      )}
    </svg>
  );
}

interface CommunityWorkbenchProps {
  channels: Channel[];
  currentUserId?: string;
  externalSelectedId?: string | null;
  onSyncCommunities?: (communities: CommunitySummary[] | null, detail: CommunityDetail | null) => void;
  onOpenChannel: (channel: Channel) => void;
  onOpenCreateChannel: () => void;
}

type WorkbenchTab = 'channels' | 'roles' | 'invites' | 'members';

export function CommunityWorkbench({
  channels,
  currentUserId,
  externalSelectedId,
  onSyncCommunities,
  onOpenChannel,
  onOpenCreateChannel,
}: CommunityWorkbenchProps) {
  const [communities, setCommunities] = useState<CommunitySummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CommunityDetail | null>(null);
  const [invites, setInvites] = useState<CommunityInvite[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [tab, setTab] = useState<WorkbenchTab>('channels');

  // Top modals & forms
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newVisibility, setNewVisibility] = useState<CommunityVisibility>('CAMPUS_ONLY');
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  // Category & channel creators inside community
  const [categoryName, setCategoryName] = useState('');
  const [channelFormOpen, setChannelFormOpen] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelTopic, setChannelTopic] = useState('');
  const [channelType, setChannelType] = useState<CircleChannelType>('TEXT');
  const [channelCatId, setChannelCatId] = useState('');
  const [channelPrivate, setChannelPrivate] = useState(false);
  const [channelSlowMode, setChannelSlowMode] = useState(0);

  // Channel settings editor
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [editSlowMode, setEditSlowMode] = useState(0);
  const [editLocked, setEditLocked] = useState(false);
  const [editPrivate, setEditPrivate] = useState(false);

  // Role creator & channel override conflict engine
  const [roleName, setRoleName] = useState('');
  const [roleColor, setRoleColor] = useState(ROLE_COLORS[0]);
  const [rolePerms, setRolePerms] = useState<CirclePermission[]>([
    'VIEW_CHANNEL',
    'SEND_MESSAGES',
  ]);
  const [overrideChannelId, setOverrideChannelId] = useState('');
  const [overrideRoleId, setOverrideRoleId] = useState('');
  const [overrideAllow, setOverrideAllow] = useState<CirclePermission[]>([]);
  const [overrideDeny, setOverrideDeny] = useState<CirclePermission[]>([]);
  const [effectivePreview, setEffectivePreview] =
    useState<EffectiveChannelPermissions | null>(null);

  // Invite creator
  const [inviteMaxUses, setInviteMaxUses] = useState('25');
  const [inviteHours, setInviteHours] = useState('48');

  const applyLoadedDetail = useCallback(
    async (data: CommunityDetail) => {
      setDetail(data);
      const firstChannel = data.channels[0]?.id || '';
      const defaultRole = data.roles.find((r) => r.isDefault)?.id || data.roles[0]?.id || '';
      setOverrideChannelId((prev) =>
        data.channels.some((c) => c.id === prev) ? prev : firstChannel,
      );
      setOverrideRoleId((prev) =>
        data.roles.some((r) => r.id === prev) ? prev : defaultRole,
      );

      if (
        data.ownerId === currentUserId ||
        data.myPermissions?.isAdmin ||
        data.myPermissions?.permissions.includes('MANAGE_INVITES')
      ) {
        const inv = await circleApi.listInvites(data.id).catch(() => []);
        setInvites(inv);
      } else {
        setInvites([]);
      }
    },
    [currentUserId],
  );

  const refreshDetail = useCallback(
    async (communityId: string) => {
      setLoadingDetail(true);
      try {
        const data = await circleApi.getCommunityDetail(communityId);
        await applyLoadedDetail(data);
        onSyncCommunities?.(null, data);
      } catch {
        toast.error('Failed to load space details.');
      } finally {
        setLoadingDetail(false);
      }
    },
    [applyLoadedDetail, onSyncCommunities],
  );

  const loadCommunities = useCallback(
    async (preferId?: string) => {
      try {
        const list = await circleApi.listCommunities();
        setCommunities(list);
        const target =
          preferId && list.some((c) => c.id === preferId)
            ? preferId
            : selectedId && list.some((c) => c.id === selectedId)
              ? selectedId
              : list[0]?.id || null;
        setSelectedId(target);
        if (target) {
          const data = await circleApi.getCommunityDetail(target);
          await applyLoadedDetail(data);
          onSyncCommunities?.(list, data);
        } else {
          setDetail(null);
          onSyncCommunities?.(list, null);
        }
      } catch {
        setCommunities([]);
      } finally {
        setLoadingList(false);
      }
    },
    [applyLoadedDetail, onSyncCommunities, selectedId],
  );

  useEffect(() => {
    let active = true;
    circleApi
      .listCommunities()
      .then(async (list) => {
        if (!active) return;
        setCommunities(list);
        const firstId =
          externalSelectedId && list.some((c) => c.id === externalSelectedId)
            ? externalSelectedId
            : list[0]?.id || null;
        setSelectedId(firstId);
        if (firstId) {
          const firstDetail = await circleApi.getCommunityDetail(firstId).catch(() => null);
          if (active && firstDetail) {
            await applyLoadedDetail(firstDetail);
            onSyncCommunities?.(list, firstDetail);
          }
        } else if (active) {
          onSyncCommunities?.(list, null);
        }
        if (active) setLoadingList(false);
      })
      .catch(() => {
        if (!active) return;
        setCommunities([]);
        setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoadedDetail, externalSelectedId, onSyncCommunities]);

  useEffect(() => {
    if (!externalSelectedId || externalSelectedId === selectedId) return;
    if (!communities.some((c) => c.id === externalSelectedId)) return;
    let active = true;
    void circleApi
      .getCommunityDetail(externalSelectedId)
      .then(async (data) => {
        if (!active) return;
        setSelectedId(externalSelectedId);
        await applyLoadedDetail(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [externalSelectedId, selectedId, communities, applyLoadedDetail]);

  // Sync selected channel/role override states and live effective permission resolution
  useEffect(() => {
    if (!detail || !overrideChannelId) return;
    const ch = detail.channels.find((c) => c.id === overrideChannelId);
    const ov = ch?.roleOverrides?.find((o) => o.roleId === overrideRoleId);

    const parseJson = (raw?: string | null): CirclePermission[] => {
      if (!raw) return [];
      try {
        return JSON.parse(raw) as CirclePermission[];
      } catch {
        return [];
      }
    };

    const nextAllow = ov?.allow ?? parseJson(ov?.allowJson);
    const nextDeny = ov?.deny ?? parseJson(ov?.denyJson);

    let active = true;
    circleApi
      .getEffectiveChannelPermissions(overrideChannelId)
      .then((res) => {
        if (!active) return;
        setOverrideAllow(nextAllow);
        setOverrideDeny(nextDeny);
        setEffectivePreview(res);
      })
      .catch(() => {
        if (!active) return;
        setOverrideAllow(nextAllow);
        setOverrideDeny(nextDeny);
        setEffectivePreview(null);
      });
    return () => {
      active = false;
    };
  }, [detail, overrideChannelId, overrideRoleId]);

  const canManageChannels = Boolean(
    detail &&
      (detail.ownerId === currentUserId ||
        detail.myPermissions?.isAdmin ||
        detail.myPermissions?.canManageChannels),
  );
  const canManageRoles = Boolean(
    detail &&
      (detail.ownerId === currentUserId ||
        detail.myPermissions?.isAdmin ||
        detail.myPermissions?.canManageRoles),
  );
  const canModerateMembers = Boolean(
    detail &&
      (detail.ownerId === currentUserId ||
        detail.myPermissions?.isAdmin ||
        detail.myPermissions?.canModerateMembers),
  );
  const canManageInvites = Boolean(
    detail &&
      (detail.ownerId === currentUserId ||
        detail.myPermissions?.isAdmin ||
        detail.myPermissions?.permissions.includes('MANAGE_INVITES')),
  );

  const handleCreateCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const created = await circleApi.createCommunity({
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        visibility: newVisibility,
      });
      toast.success(`Created "${created.name}"`);
      setCreateOpen(false);
      setNewName('');
      setNewDesc('');
      setDetail(created);
      setSelectedId(created.id);
      await loadCommunities(created.id);
    } catch {
      toast.error('Unable to create community.');
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    try {
      const joined = await circleApi.joinByInviteCode(inviteCodeInput);
      toast.success(`Joined ${joined.name}`);
      setInviteCodeInput('');
      setDetail(joined);
      setSelectedId(joined.id);
      await loadCommunities(joined.id);
    } catch {
      toast.error('Invite code is invalid, expired, or maxed out.');
    }
  };

  const handleJoinSelected = async (id: string) => {
    try {
      const joined = await circleApi.joinCommunity(id);
      toast.success(`Joined ${joined.name}`);
      setDetail(joined);
      await loadCommunities(id);
    } catch {
      toast.error('Could not join this community.');
    }
  };

  const handleLeaveSelected = async () => {
    if (!detail) return;
    try {
      await circleApi.leaveCommunity(detail.id);
      toast.success(`Left ${detail.name}`);
      await loadCommunities();
    } catch {
      toast.error('Owners cannot leave without transferring ownership.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !categoryName.trim()) return;
    try {
      await circleApi.createCategory(detail.id, { name: categoryName.trim() });
      setCategoryName('');
      toast.success('Category added');
      await refreshDetail(detail.id);
    } catch {
      toast.error('Could not create category.');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !channelName.trim()) return;
    try {
      await circleApi.createCommunityChannel(detail.id, {
        name: channelName.trim(),
        topic: channelTopic.trim() || undefined,
        type: channelType,
        categoryId: channelCatId || undefined,
        isPrivate: channelPrivate,
        slowModeSeconds: channelSlowMode,
      });
      setChannelName('');
      setChannelTopic('');
      setChannelPrivate(false);
      setChannelSlowMode(0);
      setChannelFormOpen(false);
      toast.success('Channel created');
      await refreshDetail(detail.id);
    } catch {
      toast.error('Could not create channel.');
    }
  };

  const handleSaveChannelSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !editingChannel) return;
    try {
      await circleApi.updateChannelSettings(editingChannel.id, {
        slowModeSeconds: editSlowMode,
        isLocked: editLocked,
        isPrivate: editPrivate,
      });
      setEditingChannel(null);
      toast.success('Channel settings updated');
      await refreshDetail(detail.id);
    } catch {
      toast.error('Failed to update channel settings.');
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !roleName.trim()) return;
    try {
      await circleApi.createRole(detail.id, {
        name: roleName.trim(),
        color: roleColor,
        permissions: rolePerms,
      });
      setRoleName('');
      toast.success('Role created');
      await refreshDetail(detail.id);
    } catch {
      toast.error('Failed to create role.');
    }
  };

  const handleToggleRolePerm = async (role: CommunityRole, perm: CirclePermission) => {
    if (!detail || !canManageRoles) return;
    const exists = role.permissions.includes(perm);
    const next = exists
      ? role.permissions.filter((p) => p !== perm)
      : [...role.permissions, perm];
    try {
      await circleApi.updateRole(detail.id, role.id, { permissions: next });
      await refreshDetail(detail.id);
    } catch {
      toast.error('Could not update role permissions.');
    }
  };

  const setTriStateOverride = (perm: CirclePermission, state: 'ALLOW' | 'INHERIT' | 'DENY') => {
    const cleanAllow = overrideAllow.filter((p) => p !== perm);
    const cleanDeny = overrideDeny.filter((p) => p !== perm);
    if (state === 'ALLOW') {
      setOverrideAllow([...cleanAllow, perm]);
      setOverrideDeny(cleanDeny);
    } else if (state === 'DENY') {
      setOverrideAllow(cleanAllow);
      setOverrideDeny([...cleanDeny, perm]);
    } else {
      setOverrideAllow(cleanAllow);
      setOverrideDeny(cleanDeny);
    }
  };

  const handleSaveOverride = async () => {
    if (!detail || !overrideChannelId || !overrideRoleId) return;
    try {
      await circleApi.upsertChannelOverride(overrideChannelId, overrideRoleId, {
        allow: overrideAllow,
        deny: overrideDeny,
      });
      toast.success('Channel permission override saved');
      await refreshDetail(detail.id);
    } catch {
      toast.error('Failed to save channel override.');
    }
  };

  const handleCreateInvite = async () => {
    if (!detail) return;
    try {
      await circleApi.createInvite(detail.id, {
        maxUses: Number(inviteMaxUses) || undefined,
        expiresInHours: Number(inviteHours) || undefined,
      });
      toast.success('Invite created');
      const list = await circleApi.listInvites(detail.id);
      setInvites(list);
    } catch {
      toast.error('Could not create invite.');
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    if (!detail) return;
    try {
      await circleApi.revokeInvite(detail.id, inviteId);
      setInvites((prev) => prev.filter((i) => i.id !== inviteId));
      toast.success('Invite revoked');
    } catch {
      toast.error('Failed to revoke invite.');
    }
  };

  const handleToggleMemberRole = async (
    targetUserId: string,
    currentRoleIds: string[],
    roleId: string,
  ) => {
    if (!detail) return;
    const has = currentRoleIds.includes(roleId);
    const next = has
      ? currentRoleIds.filter((id) => id !== roleId)
      : [...currentRoleIds, roleId];
    try {
      await circleApi.assignMemberRoles(detail.id, targetUserId, next);
      toast.success('Member roles updated');
      await refreshDetail(detail.id);
    } catch {
      toast.error('Failed to update member roles.');
    }
  };

  const groupedChannels = useMemo(() => {
    if (!detail) return { categories: [], uncategorized: [] as Channel[] };
    const byCat = new Map<string, Channel[]>();
    const uncategorized: Channel[] = [];
    for (const ch of detail.channels) {
      if (ch.categoryId) {
        const list = byCat.get(ch.categoryId) || [];
        list.push(ch);
        byCat.set(ch.categoryId, list);
      } else {
        uncategorized.push(ch);
      }
    }
    return {
      categories: detail.categories.map((cat) => ({
        category: cat,
        items: byCat.get(cat.id) || [],
      })),
      uncategorized,
    };
  }, [detail]);

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Campus Communities &amp; Channels</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Structured servers with categorized channels, role permission matrices, invites, and moderation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleJoinByCode} className="flex items-center gap-1.5">
            <input
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="Invite code..."
              aria-label="Community invite code"
              className="w-32 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              disabled={!inviteCodeInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Join code</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Community</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateChannel}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Channel</span>
          </button>
        </div>
      </div>

      {/* Community Directory + Workspace Split */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Server List */}
        <div className="space-y-2 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Spaces ({communities.length})
              </span>
              {loadingList && (
                <span className="text-[11px] text-slate-400">Loading...</span>
              )}
            </div>

            {communities.length === 0 && !loadingList ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800">
                No communities yet. Create your first campus server or join using an invite code.
              </div>
            ) : (
              <div className="space-y-1.5">
                {communities.map((comm) => {
                  const selected = comm.id === selectedId;
                  return (
                    <div
                      key={comm.id}
                      className={`rounded-xl border p-3 transition ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500/60 dark:bg-emerald-500/10'
                          : 'border-slate-200/80 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(comm.id);
                          void refreshDetail(comm.id);
                        }}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">{comm.name}</span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Globe className="h-3 w-3" />
                            {comm.visibility === 'CAMPUS_ONLY'
                              ? 'Campus'
                              : comm.visibility === 'PRIVATE'
                                ? 'Private'
                                : 'Public'}
                          </span>
                        </div>
                        {comm.description && (
                          <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                            {comm.description}
                          </p>
                        )}
                      </button>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {comm.memberCount} members · {comm.channelCount} channels
                        </span>
                        {comm.isMember ? (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Joined
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleJoinSelected(comm.id)}
                            className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                          >
                            Join space
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Community Detail Panel */}
        <div className="lg:col-span-8">
          {!detail ? (
            <div className="rounded-2xl border border-slate-200 p-6 text-center dark:border-slate-800">
              <p className="text-sm font-semibold">Select a community space</p>
              <p className="mt-1 text-xs text-slate-500">
                Inspect categorized channels, configure role overrides, or create invites.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              {/* Server Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold">{detail.name}</h2>
                    {loadingDetail && (
                      <span className="text-[11px] text-slate-400">Syncing...</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {detail.description || 'Structured community server'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!detail.isMember ? (
                    <button
                      type="button"
                      onClick={() => void handleJoinSelected(detail.id)}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Join Space
                    </button>
                  ) : (
                    detail.ownerId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => void handleLeaveSelected()}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Leave</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div className="mt-3 flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
                {(
                  [
                    { id: 'channels', label: `Channels (${detail.channels.length})` },
                    { id: 'roles', label: 'Roles & Overrides' },
                    { id: 'invites', label: 'Invites & QR' },
                    { id: 'members', label: `Members (${detail.members.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      tab === item.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: CHANNELS */}
              {tab === 'channels' && (
                <div className="mt-4 space-y-4">
                  {canManageChannels && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                      <form onSubmit={handleCreateCategory} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={categoryName}
                          onChange={(e) => setCategoryName(e.target.value)}
                          placeholder="New category..."
                          aria-label="New category name"
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                        />
                        <button
                          type="submit"
                          disabled={!categoryName.trim()}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800"
                        >
                          Add Category
                        </button>
                      </form>

                      <button
                        type="button"
                        onClick={() => setChannelFormOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Typed Channel</span>
                      </button>
                    </div>
                  )}

                  {channelFormOpen && (
                    <form
                      onSubmit={handleCreateChannel}
                      className="grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 sm:grid-cols-2 dark:border-emerald-500/30 dark:bg-emerald-950/20"
                    >
                      <input
                        type="text"
                        required
                        value={channelName}
                        onChange={(e) => setChannelName(e.target.value)}
                        placeholder="Channel slug (e.g. demo-day)"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
                      />
                      <select
                        value={channelType}
                        onChange={(e) => setChannelType(e.target.value as CircleChannelType)}
                        aria-label="Channel type"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
                      >
                        {CHANNEL_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={channelCatId}
                        onChange={(e) => setChannelCatId(e.target.value)}
                        aria-label="Channel category"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="">Uncategorized</option>
                        {detail.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={channelSlowMode}
                        onChange={(e) => setChannelSlowMode(Number(e.target.value))}
                        aria-label="Slow mode interval"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value={0}>Slow mode: Off</option>
                        <option value={5}>Slow mode: 5s</option>
                        <option value={15}>Slow mode: 15s</option>
                        <option value={30}>Slow mode: 30s</option>
                        <option value={60}>Slow mode: 60s</option>
                      </select>
                      <input
                        type="text"
                        value={channelTopic}
                        onChange={(e) => setChannelTopic(e.target.value)}
                        placeholder="Topic or guidelines (optional)"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <label className="flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={channelPrivate}
                          onChange={(e) => setChannelPrivate(e.target.checked)}
                        />
                        <span>Private channel (override controlled)</span>
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setChannelFormOpen(false)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Save Channel
                        </button>
                      </div>
                    </form>
                  )}

                  {[
                    ...groupedChannels.categories.map((g) => ({
                      title: g.category.name,
                      items: g.items,
                    })),
                    ...(groupedChannels.uncategorized.length > 0
                      ? [{ title: 'Other Channels', items: groupedChannels.uncategorized }]
                      : []),
                  ].map((group) => (
                    <div key={group.title} className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {group.title}
                      </h3>
                      <div className="space-y-1.5">
                        {group.items.map((ch) => (
                          <div
                            key={ch.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-800"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenChannel(ch)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <ChannelTypeIcon
                                type={ch.type}
                                className="h-4 w-4 shrink-0 text-emerald-500"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-sm font-semibold">
                                    {ch.name}
                                  </span>
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {ch.type || 'TEXT'}
                                  </span>
                                  {ch.isLocked && (
                                    <Lock
                                      aria-label="Channel locked"
                                      className="h-3.5 w-3.5 text-rose-500"
                                    />
                                  )}
                                  {Boolean(ch.slowModeSeconds && ch.slowModeSeconds > 0) && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                      <Clock className="h-2.5 w-2.5" />
                                      {ch.slowModeSeconds}s
                                    </span>
                                  )}
                                </div>
                                {ch.topic && (
                                  <p className="truncate text-[11px] text-slate-500">
                                    {ch.topic}
                                  </p>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {canManageChannels && (
                                <button
                                  type="button"
                                  aria-label={`Settings for ${ch.name}`}
                                  onClick={() => {
                                    setEditingChannel(ch);
                                    setEditSlowMode(ch.slowModeSeconds ?? 0);
                                    setEditLocked(Boolean(ch.isLocked));
                                    setEditPrivate(Boolean(ch.isPrivate));
                                  }}
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                                >
                                  <Settings2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenChannel(ch)}
                                className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                              >
                                Open
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {editingChannel && (
                    <form
                      onSubmit={handleSaveChannelSettings}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-3 dark:border-amber-500/30 dark:bg-amber-950/20"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">
                          Settings for #{editingChannel.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingChannel(null)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-xs">
                          <span>Slow mode</span>
                          <select
                            value={editSlowMode}
                            onChange={(e) => setEditSlowMode(Number(e.target.value))}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value={0}>Off</option>
                            <option value={5}>5s</option>
                            <option value={15}>15s</option>
                            <option value={30}>30s</option>
                            <option value={60}>60s</option>
                          </select>
                        </label>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={editLocked}
                            onChange={(e) => setEditLocked(e.target.checked)}
                          />
                          {editLocked ? (
                            <Lock className="h-3.5 w-3.5 text-rose-500" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5 text-emerald-500" />
                          )}
                          <span>Lock channel</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={editPrivate}
                            onChange={(e) => setEditPrivate(e.target.checked)}
                          />
                          <span>Private</span>
                        </label>
                      </div>
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Save Channel Settings
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* TAB 2: ROLES & CHANNEL OVERRIDE CONFLICT ENGINE */}
              {tab === 'roles' && (
                <div className="mt-4 space-y-5">
                  {canManageRoles && (
                    <form
                      onSubmit={handleCreateRole}
                      className="rounded-xl border border-slate-200 p-3.5 space-y-3 dark:border-slate-800"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={roleName}
                          onChange={(e) => setRoleName(e.target.value)}
                          placeholder="Create role (e.g. Lab Mentor)"
                          aria-label="New role name"
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
                        />
                        <div className="flex items-center gap-1">
                          {ROLE_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              aria-label={`Color ${c}`}
                              onClick={() => setRoleColor(c)}
                              style={{ backgroundColor: c }}
                              className={`h-5 w-5 rounded-full ${
                                roleColor === c ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-white' : ''
                              }`}
                            />
                          ))}
                        </div>
                        <button
                          type="submit"
                          disabled={!roleName.trim()}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                        >
                          Add Role
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {MATRIX_PERMISSIONS.slice(0, 6).map((p) => {
                          const active = rolePerms.includes(p.key);
                          return (
                            <button
                              key={p.key}
                              type="button"
                              onClick={() =>
                                setRolePerms((prev) =>
                                  prev.includes(p.key)
                                    ? prev.filter((item) => item !== p.key)
                                    : [...prev, p.key],
                                )
                              }
                              className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                                active
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </form>
                  )}

                  {/* Role List & Matrix */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500">
                      Community Roles ({detail.roles.length})
                    </h3>
                    <div className="space-y-2">
                      {detail.roles.map((role) => (
                        <div
                          key={role.id}
                          className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3 w-3 rounded-full"
                                style={{ backgroundColor: role.color }}
                              />
                              <span className="text-sm font-semibold">{role.name}</span>
                              {role.isDefault && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800">
                                  Default
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {role.permissions.length} permissions
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {MATRIX_PERMISSIONS.map((perm) => {
                              const has = role.permissions.includes(perm.key);
                              return (
                                <button
                                  key={perm.key}
                                  type="button"
                                  disabled={!canManageRoles}
                                  onClick={() => void handleToggleRolePerm(role, perm.key)}
                                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                    has
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                                  }`}
                                >
                                  {has && <Check className="h-3 w-3" />}
                                  <span>{perm.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Channel Override Conflict Engine */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Shield className="h-4 w-4 text-emerald-500" />
                        <h3 className="text-sm font-bold">
                          Channel Override &amp; Conflict Matrix
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Select channel for override"
                          value={overrideChannelId}
                          onChange={(e) => setOverrideChannelId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          {detail.channels.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              #{ch.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Select role for override"
                          value={overrideRoleId}
                          onChange={(e) => setOverrideRoleId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          {detail.roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {MATRIX_PERMISSIONS.slice(0, 7).map((perm) => {
                        const state = overrideAllow.includes(perm.key)
                          ? 'ALLOW'
                          : overrideDeny.includes(perm.key)
                            ? 'DENY'
                            : 'INHERIT';
                        return (
                          <div
                            key={perm.key}
                            className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-1.5 text-xs dark:border-slate-800"
                          >
                            <span>{perm.label}</span>
                            <div className="flex items-center gap-1">
                              {(['ALLOW', 'INHERIT', 'DENY'] as const).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={!canManageRoles}
                                  onClick={() => setTriStateOverride(perm.key, opt)}
                                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                    state === opt
                                      ? opt === 'ALLOW'
                                        ? 'bg-emerald-600 text-white'
                                        : opt === 'DENY'
                                          ? 'bg-rose-600 text-white'
                                          : 'bg-slate-700 text-white'
                                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {effectivePreview && (
                        <p className="text-[11px] text-slate-500">
                          Effective on channel: View {effectivePreview.canView ? 'Yes' : 'No'} · Send{' '}
                          {effectivePreview.canSend ? 'Yes' : 'No'} · Threads{' '}
                          {effectivePreview.canCreateThread ? 'Yes' : 'No'} · Overrides applied:{' '}
                          {effectivePreview.appliedOverrideRoleIds.length}
                        </p>
                      )}
                      {canManageRoles && (
                        <button
                          type="button"
                          onClick={() => void handleSaveOverride()}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Save Override
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: INVITES & QR */}
              {tab === 'invites' && (
                <div className="mt-4 space-y-4">
                  {canManageInvites ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                        <label className="text-xs">
                          Max uses
                          <input
                            type="number"
                            min={1}
                            value={inviteMaxUses}
                            onChange={(e) => setInviteMaxUses(e.target.value)}
                            className="ml-1.5 w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                        </label>
                        <label className="text-xs">
                          Expires (hours)
                          <input
                            type="number"
                            min={1}
                            value={inviteHours}
                            onChange={(e) => setInviteHours(e.target.value)}
                            className="ml-1.5 w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleCreateInvite()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>Generate Invite</span>
                        </button>
                      </div>

                      {invites.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No active invite codes yet. Generate one above to share via link or QR.
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {invites.map((inv) => (
                            <div
                              key={inv.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                            >
                              <DeterministicInviteQr value={`NORTHSTAR:${inv.code}`} />
                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                  {inv.code}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Uses: {inv.useCount}
                                  {inv.maxUses ? ` / ${inv.maxUses}` : ''}
                                </p>
                                <div className="flex items-center gap-1.5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void navigator.clipboard?.writeText(inv.code);
                                      toast.success('Invite code copied');
                                    }}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700"
                                  >
                                    <Copy className="h-3 w-3" />
                                    <span>Copy</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleRevokeInvite(inv.id)}
                                    aria-label={`Revoke invite ${inv.code}`}
                                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-500/30"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span>Revoke</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Only moderators or community owners with invite permission can manage invite links.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 4: MEMBERS & MODERATION */}
              {tab === 'members' && (
                <div className="mt-4 space-y-2.5">
                  {detail.members.map((member) => {
                    const isOwner = member.userId === detail.ownerId;
                    return (
                      <div
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-slate-400" />
                            <span className="text-sm font-semibold">
                              {member.displayName || member.userId}
                            </span>
                            {isOwner && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                Owner
                              </span>
                            )}
                          </div>
                          {canManageRoles && !isOwner && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {detail.roles
                                .filter((r) => !r.isDefault)
                                .map((role) => {
                                  const assigned = member.roleIds.includes(role.id);
                                  return (
                                    <button
                                      key={role.id}
                                      type="button"
                                      onClick={() =>
                                        void handleToggleMemberRole(
                                          member.userId,
                                          member.roleIds,
                                          role.id,
                                        )
                                      }
                                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                        assigned
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                      }`}
                                    >
                                      {role.name}
                                    </button>
                                  );
                                })}
                            </div>
                          )}
                        </div>

                        {canModerateMembers && !isOwner && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void circleApi
                                  .muteMember(detail.id, {
                                    targetUserId: member.userId,
                                    durationMinutes: 10,
                                  })
                                  .then(() => {
                                    toast.success('Muted member for 10m');
                                    return refreshDetail(detail.id);
                                  })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-amber-50 dark:border-slate-700"
                            >
                              <MicOff className="h-3 w-3 text-amber-500" />
                              <span>Mute 10m</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void circleApi
                                  .kickMember(detail.id, { targetUserId: member.userId })
                                  .then(() => {
                                    toast.success('Member kicked');
                                    return refreshDetail(detail.id);
                                  })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700"
                            >
                              <UserMinus className="h-3 w-3" />
                              <span>Kick</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void circleApi
                                  .banMember(detail.id, { targetUserId: member.userId })
                                  .then(() => {
                                    toast.success('Member banned');
                                    return refreshDetail(detail.id);
                                  })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-500/30"
                            >
                              <Ban className="h-3 w-3" />
                              <span>Ban</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Standalone Global Channels */}
      {channels.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold">Global Campus Channels</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold">
                      <ChannelTypeIcon type={ch.type} className="h-4 w-4 text-emerald-500" />
                      <span>{ch.name}</span>
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {ch.type || 'TEXT'}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                    {ch.topic || ch.description || 'Active campus communication channel'}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800/80">
                  <span className="text-xs text-slate-500">
                    {ch.memberCount !== undefined ? `${ch.memberCount} members` : 'Open room'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenChannel(ch)}
                    className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    Join conversation →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Community Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold">Create Campus Community</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCommunity} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Community name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Robotics & AI Society"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Focus areas, weekly syncs, or project tracks"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Visibility</label>
                <select
                  value={newVisibility}
                  onChange={(e) => setNewVisibility(e.target.value as CommunityVisibility)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="CAMPUS_ONLY">Campus Verified Only</option>
                  <option value="PUBLIC">Open Public Directory</option>
                  <option value="PRIVATE">Private (Invite Code Only)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Create Community
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
