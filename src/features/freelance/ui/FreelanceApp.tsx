'use client';

import React from 'react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { FreelancerWorkspaceShell } from './northstar/FreelancerWorkspaceShell';
import { ClientWorkspaceShell } from './northstar/ClientWorkspaceShell';
import { AgencyWorkspaceView } from './northstar/AgencyWorkspaceView';

/**
 * Unified Northstar Workflow workbench rendered at `/freelance`, routing smoothly
 * by the single account's active workspace mode without static demo data.
 */
export function FreelanceApp() {
  const { user } = useAuthSession();
  const mode = user?.activeWorkspaceMode ?? 'FREELANCER';

  if (mode === 'CLIENT') {
    return <ClientWorkspaceShell section="dashboard" />;
  }
  if (mode === 'AGENCY') {
    return <AgencyWorkspaceView />;
  }
  return <FreelancerWorkspaceShell section="overview" />;
}

export default FreelanceApp;
