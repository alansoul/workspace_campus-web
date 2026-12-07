'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Laptop, Shield, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { authService } from '@/features/auth/services/auth.service';
import type { SessionDeviceRecord } from '@/features/auth/types/auth.types';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';

export function SecuritySettingsView() {
  const { user, logout } = useAuthSession();
  const [sessions, setSessions] = useState<SessionDeviceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadSessions = useCallback(async () => {
    try {
      const list = await authService.listSessions();
      setSessions(list);
    } catch {
      setSessions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) await loadSessions();
    })();
    return () => {
      mounted = false;
    };
  }, [loadSessions]);

  const handleRevoke = async (sessionId: string) => {
    try {
      await authService.revokeSession(sessionId);
      toast.success('Device session revoked.');
      await loadSessions();
    } catch {
      toast.error('Could not revoke session.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1 border-b border-[var(--orbit-border)] pb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-blue-600" /> Security, Sessions & Access Controls
        </h1>
        <p className="text-sm text-slate-500">
          Review active refresh sessions, account capabilities, and revoke untrusted devices immediately.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-5 space-y-2 text-sm">
        <p>
          <strong>Account email:</strong> {user?.email}
        </p>
        <p>
          <strong>Active workspace mode:</strong> {user?.activeWorkspaceMode || 'FREELANCER'}
        </p>
        <p>
          <strong>Two-factor readiness:</strong>{' '}
          {user?.isTwoFactorEnabled ? 'Enabled' : 'Protected via signed OTP + Argon2id session rotation'}
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--orbit-border)] bg-[var(--orbit-surface)] text-[var(--orbit-text)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Active & Recent Device Sessions ({sessions.length})</h2>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-rose-200 dark:border-rose-800 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 cursor-pointer"
          >
            Sign out current session
          </button>
        </div>

        {isLoading ? (
          <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
        ) : sessions.length === 0 ? (
          <p className="text-xs text-slate-500">No session records found.</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <Laptop className="w-4 h-4 text-slate-500 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {sess.deviceInfo || 'Web / Desktop Browser'}
                    </p>
                    <p className="text-slate-500">
                      IP: {sess.ipAddress || 'Unknown'} · Issued{' '}
                      {new Date(sess.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                {sess.isRevoked ? (
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-slate-500">
                    Revoked
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRevoke(sess.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900 px-2.5 py-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
