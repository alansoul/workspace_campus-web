'use client';

import { useEffect, useRef } from 'react';
import type { WorkspaceModeType } from '../northstar/WorkspaceModeSwitcher';

/**
 * Synchronizes backend session `activeWorkspaceMode` with explicit workspace routes
 * (`/workspace`, `/client`, `/agency`) so downstream role-sensitive components never
 * read stale role state when navigating directly via URL or AppLauncher.
 */
export function useSyncWorkspaceMode({
  expectedMode,
  currentMode,
  isAuthenticated,
  organizationId,
  switchWorkspaceMode,
}: {
  expectedMode: WorkspaceModeType;
  currentMode?: string | null;
  isAuthenticated: boolean;
  organizationId?: string;
  switchWorkspaceMode?: (
    mode: WorkspaceModeType,
    organizationId?: string,
  ) => Promise<void>;
}) {
  const attemptedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !switchWorkspaceMode) return;
    if (currentMode === expectedMode) {
      attemptedKeyRef.current = `${expectedMode}:${organizationId ?? ''}`;
      return;
    }
    if (expectedMode === 'AGENCY' && !organizationId) {
      return;
    }
    const syncKey = `${expectedMode}:${organizationId ?? ''}`;
    if (attemptedKeyRef.current === syncKey) return;
    attemptedKeyRef.current = syncKey;

    void switchWorkspaceMode(expectedMode, organizationId).catch(() => {
      // Allow manual retry without blocking route render
    });
  }, [
    expectedMode,
    currentMode,
    isAuthenticated,
    organizationId,
    switchWorkspaceMode,
  ]);
}
