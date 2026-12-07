'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  ClientWorkspaceShell,
  type ClientSection,
} from '@/features/freelance/ui/northstar/ClientWorkspaceShell';

const ALLOWED_CLIENT_SECTIONS = new Set<ClientSection>([
  'dashboard',
  'notifications',
  'services',
  'orders',
  'offers',
  'consultations',
  'post-job',
  'jobs',
  'proposals',
  'talent',
  'saved-talent',
  'contracts',
  'projects',
  'milestones',
  'messages',
  'billing',
  'reviews',
  'analytics',
  'ai',
]);

const CLIENT_SECTION_ALIASES: Record<string, ClientSection> = {
  'browse-services': 'services',
  'service-orders': 'orders',
  'custom-offers': 'offers',
};

export default function ClientWorkspaceRoute({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { isAuthenticated, isLoading } = useAuthSession();
  const resolved = use(params);
  const rawSlug = resolved.slug?.[0];
  const normalized = rawSlug ? CLIENT_SECTION_ALIASES[rawSlug] ?? rawSlug : undefined;
  const section: ClientSection =
    normalized && ALLOWED_CLIENT_SECTIONS.has(normalized as ClientSection)
      ? (normalized as ClientSection)
      : 'dashboard';

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">Sign in to open your Northstar Client Workspace</h1>
        <Link
          href={`/sign-in?redirect=/client/${rawSlug || 'dashboard'}`}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return <ClientWorkspaceShell section={section} />;
}
