// campus-web/src/app/(workspace)/settings/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { useMochiConfig } from '@/features/copilot/hooks/useMochiConfig';
import { MochiCustomizationPanel } from '@/features/copilot/ui/components/MochiCustomizationPanel';
import { ObsidianMoonToggle } from '@/components/ui/ObsidianMoonToggle';
import { ACCENT_PALETTES, type ToggleAccent } from '@/features/theme/theme-config';
import { useThemeSettings } from '@/features/theme/ThemeProvider';
import { AvatarDpUploader } from '@/features/chat/ui/CallsAndStatusPanels';
import { notifyAvatarUpdated } from '@/features/chat/ui/CircleAvatar';
import { circleApi } from '@/features/chat/services/circle.api';
import { axiosInstance } from '@/lib/api';
import { toast } from 'sonner';
import {
  Settings,
  ShieldCheck,
  Unlink,
  Users,
  ArrowLeft,
  Mail,
  Building2,
  Sparkles,
  Plus,
  Trash2,
} from 'lucide-react';

const MochiCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/MochiCanvas').then(
      (m) => m.MochiCanvas,
    ),
  { ssr: false },
);

const AtlasCanvas = dynamic(
  () =>
    import('@/features/copilot/ui/components/AtlasCanvas').then(
      (m) => m.AtlasCanvas,
    ),
  { ssr: false },
);

export default function SettingsPage() {
  const { user, refreshSession, isLoading } = useAuthSession();
  const router = useRouter();
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [linkedEmails, setLinkedEmails] = useState<
    Array<{ id: string; email: string; kind: string; createdAt?: string }>
  >([]);
  const [primaryEmail, setPrimaryEmail] = useState<string>('');
  const [newAliasEmail, setNewAliasEmail] = useState('');
  const [aliasOtp, setAliasOtp] = useState('');
  const [aliasStep, setAliasStep] = useState<'input' | 'otp'>('input');
  const [isLinkingAlias, setIsLinkingAlias] = useState(false);

  const loadLinkedEmails = async () => {
    try {
      const { data } = await axiosInstance.get<{
        primaryEmail?: string;
        linkedEmails?: Array<{ id: string; email: string; kind: string; createdAt?: string }>;
      }>('/auth/linked-emails');
      if (data?.primaryEmail) setPrimaryEmail(data.primaryEmail);
      if (Array.isArray(data?.linkedEmails)) setLinkedEmails(data.linkedEmails);
    } catch {
      // Non-fatal on offline load
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    axiosInstance
      .get<{
        primaryEmail?: string;
        linkedEmails?: Array<{ id: string; email: string; kind: string; createdAt?: string }>;
      }>('/auth/linked-emails')
      .then(({ data }) => {
        if (!active) return;
        if (data?.primaryEmail) setPrimaryEmail(data.primaryEmail);
        if (Array.isArray(data?.linkedEmails)) setLinkedEmails(data.linkedEmails);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleRequestAliasOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = newAliasEmail.trim().toLowerCase();
    if (!target) return;
    setIsLinkingAlias(true);
    try {
      const { data } = await axiosInstance.post<{ message?: string; alreadyLinkedToSelf?: boolean }>(
        '/auth/linked-emails/request',
        { email: target },
      );
      if (data?.alreadyLinkedToSelf) {
        toast.info(data.message || 'Already connected to your account.');
        setNewAliasEmail('');
        return;
      }
      toast.success(data?.message || `Verification code sent to ${target}`);
      setAliasStep('otp');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to send verification code.');
    } finally {
      setIsLinkingAlias(false);
    }
  };

  const handleVerifyAliasOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = newAliasEmail.trim().toLowerCase();
    if (!target || aliasOtp.trim().length < 6) return;
    setIsLinkingAlias(true);
    try {
      const { data } = await axiosInstance.post<{
        message?: string;
        linkedEmails?: Array<{ id: string; email: string; kind: string; createdAt?: string }>;
      }>('/auth/linked-emails/verify', {
        email: target,
        otp: aliasOtp.trim(),
      });
      toast.success(data?.message || 'Gmail linked successfully!');
      if (Array.isArray(data?.linkedEmails)) {
        setLinkedEmails(data.linkedEmails);
      } else {
        await loadLinkedEmails();
      }
      setNewAliasEmail('');
      setAliasOtp('');
      setAliasStep('input');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Invalid or expired verification code.');
    } finally {
      setIsLinkingAlias(false);
    }
  };

  const handleRemoveAlias = async (id: string) => {
    try {
      const { data } = await axiosInstance.delete<{
        message?: string;
        linkedEmails?: Array<{ id: string; email: string; kind: string; createdAt?: string }>;
      }>(`/auth/linked-emails/${encodeURIComponent(id)}`);
      toast.success(data?.message || 'Removed linked Gmail.');
      if (Array.isArray(data?.linkedEmails)) {
        setLinkedEmails(data.linkedEmails);
      } else {
        await loadLinkedEmails();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Could not remove linked email.');
    }
  };
  const {
    settings: themeSettings,
    isDark,
    updateSettings: updateThemeSettings,
    resetSettings: resetThemeSettings,
  } = useThemeSettings();
  const {
    config: mochiConfig,
    updateConfig: updateMochiConfig,
    applyPreset: applyMochiPreset,
    applyAtlasPreset,
    resetConfig: resetMochiConfig,
  } = useMochiConfig();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login?redirect=/settings');
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-sm text-slate-400 font-['Google_Sans',sans-serif]">
        Loading settings...
      </div>
    );
  }

  const isInstitutional = Boolean(
    user.universityId || user.accountType === 'INSTITUTIONAL',
  );
  const isAdmin =
    user.role === 'ADMIN' ||
    user.role === 'CAMPUS_ADMIN' ||
    user.role === 'SUPER_ADMIN';

  // Safe fallback to prevent TypeScript error if institutionalEmail is optional
  const institutionalEmail = (user as { institutionalEmail?: string | null })
    .institutionalEmail;

  const handleUnlink = async () => {
    const ok = window.confirm(
      'Unlink university email? You will lose Academics access until you link again.',
    );
    if (!ok) return;

    setIsUnlinking(true);
    try {
      const { data: res } = await axiosInstance.post<{
        accessToken?: string;
        message?: string;
      }>('/auth/campus/unlink');

      // 1. Immediately downgrade cookies on workspace-campus-web.vercel.app
      const isSecure = window.location.protocol === 'https:';
      const flags = `path=/; max-age=604800; SameSite=Lax; ${isSecure ? 'Secure;' : ''}`;

      document.cookie = `account_type=INDIVIDUAL; ${flags}`;
      if (res?.accessToken) {

      }

      toast.success('University email unlinked. Account is Individual again.');

      // 2. Refresh session context
      await refreshSession();

      // 3. 🚨 HARD RELOAD: Instantly locks Academics and resets all workspace menus
      window.location.reload();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to unlink university email.',
      );
      setIsUnlinking(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#F8FAFD] dark:bg-[#070a11] p-6 md:p-10 font-sans antialiased">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-full hover:bg-white border border-transparent hover:border-slate-200 text-slate-500 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 text-slate-700" />
            <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
          </div>
        </div>

        {/* Universal Display Picture (DP) — synced across Chat, Dashboard, Academics & Freelance */}
        <section className="bg-white dark:bg-slate-900/70 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
          <AvatarDpUploader
            userName={user.fullName || user.name || user.email}
            avatarUrl={user.avatarUrl ?? null}
            onSaveAvatarUrl={async (nextUrl) => {
              const updated = await circleApi.updateProfile({ avatarUrl: nextUrl });
              const saved = updated?.user?.avatarUrl ?? (nextUrl || null);
              notifyAvatarUpdated(saved);
              toast.success(
                saved
                  ? 'Display picture updated across the platform.'
                  : 'Display picture removed.',
              );
            }}
          />
        </section>

        {/* Obsidian Chrome Theme & Hardware Toggle Customization Studio */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-500" /> Theme &amp; Obsidian Chrome Toggle Studio
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize workspace Dark/Light mode, electric crescent glow, backdrop, speed, and hardware sound.
              </p>
            </div>
            <button
              type="button"
              onClick={resetThemeSettings}
              className="px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Reset Toggle
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
            <div className="flex flex-col items-center justify-center shrink-0">
              <ObsidianMoonToggle size={118} />
              <span className="mt-1 text-[11px] font-semibold text-slate-500">
                {isDark ? 'Obsidian Dark Active' : 'Brushed Chrome Light Active'}
              </span>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Electric Crescent Glow Accent
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(ACCENT_PALETTES) as ToggleAccent[]).map((key) => {
                    const pal = ACCENT_PALETTES[key];
                    const active = themeSettings.accent === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateThemeSettings({ accent: key })}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-sky-100 ring-1 ring-sky-500'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: pal.glow, boxShadow: `0 0 6px ${pal.glow}` }}
                        />
                        <span>{pal.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Toggle Frame Style
                  </span>
                  <div className="flex gap-1.5">
                    {(['transparent', 'studio'] as const).map((bp) => (
                      <button
                        key={bp}
                        type="button"
                        onClick={() => updateThemeSettings({ backdrop: bp })}
                        className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          themeSettings.backdrop === bp
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {bp === 'transparent' ? 'Transparent Pill' : 'Studio Stage'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <span>Animation Speed</span>
                    <span className="font-mono text-slate-700">{themeSettings.speed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={themeSettings.speed}
                    onChange={(e) => updateThemeSettings({ speed: Number(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer accent-sky-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => updateThemeSettings({ soundEnabled: !themeSettings.soundEnabled })}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    themeSettings.soundEnabled
                      ? 'border-sky-300 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {themeSettings.soundEnabled ? 'Tactile Switch Audio: ON' : 'Tactile Switch Audio: OFF'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateThemeSettings({ mode: isDark ? 'light' : 'dark' })
                  }
                  className="rounded-full bg-slate-900 px-3.5 py-1 text-xs font-semibold text-white cursor-pointer"
                >
                  Switch to {isDark ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Atlas & Mochi AI Companion Customization Studio */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" /> Atlas &amp; Mochi AI Companion Studio
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize Atlas 3D Realistic Bot or Mochi-Puff Fur, orbital rings, 56+ cosmic acts, lighting &amp; reactions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateMochiConfig({ enabled: !mochiConfig.enabled })}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  mochiConfig.enabled
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {mochiConfig.enabled ? '3D Companion ON' : 'Minimal Orb Mode'}
              </button>
              <Link
                href="/copilot"
                className="px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Open Atlas Copilot
              </Link>
            </div>
          </div>

          {mochiConfig.enabled && (
            <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-700/70 bg-transparent">
              {mochiConfig.persona !== 'mochi' ? (
                <AtlasCanvas
                  config={mochiConfig}
                  mood="happy"
                  className="h-full w-full"
                  showActPill
                />
              ) : (
                <MochiCanvas
                  config={mochiConfig}
                  mood="happy"
                  className="h-full w-full"
                  showHint
                />
              )}
            </div>
          )}

          <MochiCustomizationPanel
            config={mochiConfig}
            onUpdate={updateMochiConfig}
            onApplyPreset={applyMochiPreset}
            onApplyAtlasPreset={applyAtlasPreset}
            onReset={resetMochiConfig}
          />
        </section>

        {/* Account card */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-600" /> Account
          </h2>
          <div className="text-sm space-y-2">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Login email</span>
              <span className="font-mono text-slate-900 text-right break-all">
                {user.email}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Name</span>
              <span className="text-slate-900">{user.name || '—'}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Role</span>
              <span className="text-slate-900 font-medium">{user.role}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Account type</span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-bold">
                {user.accountType || (isInstitutional ? 'INSTITUTIONAL' : 'INDIVIDUAL')}
              </span>
            </div>
          </div>
        </section>

        {/* Campus card */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" /> Campus link
          </h2>

          {isInstitutional ? (
            <>
              <p className="text-sm text-slate-800 font-medium flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                {user.universityName || 'Verified campus'}
              </p>
              {institutionalEmail && (
                <p className="text-xs font-mono text-slate-500">
                  Linked: {institutionalEmail}
                </p>
              )}
              <button
                type="button"
                onClick={handleUnlink}
                disabled={isUnlinking}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-500/15 hover:bg-red-100 dark:hover:bg-red-500/25 text-red-700 dark:text-red-300 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition"
              >
                <Unlink className="w-4 h-4" />
                {isUnlinking ? 'Unlinking...' : 'Unlink University Email'}
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                No campus email linked. Link one to unlock Academics.
              </p>
              <Link
                href="/dashboard?modal=link-campus&from=settings"
                className="inline-flex px-4 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-semibold transition"
              >
                Link campus email
              </Link>
            </>
          )}
        </section>

        {/* Connected Sign-In Emails (Multi-Gmail Sync) */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" /> Connected Sign-In Emails
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Connect your additional Gmail accounts so logging in on Web, Mobile, or Desktop with any of them opens this exact same campus workspace &amp; ID verification.
            </p>
          </div>

          <div className="space-y-2">
            {primaryEmail && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                <span className="font-mono text-slate-800 break-all">{primaryEmail}</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold shrink-0">
                  Primary
                </span>
              </div>
            )}
            {linkedEmails
              .filter((le) => le.email !== primaryEmail && le.email !== institutionalEmail)
              .map((le) => (
                <div
                  key={le.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                >
                  <span className="font-mono text-slate-800 break-all">{le.email}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                      {le.kind}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAlias(le.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      aria-label={`Remove ${le.email}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>

          {aliasStep === 'input' ? (
            <form onSubmit={handleRequestAliasOtp} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={newAliasEmail}
                onChange={(e) => setNewAliasEmail(e.target.value)}
                placeholder="Add another Gmail (e.g. backup@gmail.com)"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
              <button
                type="submit"
                disabled={isLinkingAlias || !newAliasEmail.trim()}
                className="px-4 py-2 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition shrink-0"
              >
                <Plus className="w-4 h-4" />
                {isLinkingAlias ? 'Sending...' : 'Connect Gmail'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAliasOtp} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={aliasOtp}
                  onChange={(e) => setAliasOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                />
                <button
                  type="submit"
                  disabled={isLinkingAlias || aliasOtp.length < 6}
                  className="px-4 py-2 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition shrink-0"
                >
                  {isLinkingAlias ? 'Verifying...' : 'Verify & Connect'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAliasStep('input');
                  setAliasOtp('');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Use a different email
              </button>
            </form>
          )}
        </section>

        {/* Admin / management */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" /> Campus management
          </h2>
          {isAdmin ? (
            <>
              <p className="text-xs text-slate-500">
                Manage students, domains, and university settings in Admin Console.
              </p>
              <Link
                href="/admin"
                className="inline-flex px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
              >
                Open Admin Console
              </Link>
            </>
          ) : (
            <p className="text-xs text-slate-500">
              Student management is available only to campus admins. Ask your
              university administrator if you need access.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}