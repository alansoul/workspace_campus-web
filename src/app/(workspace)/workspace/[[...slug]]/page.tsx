'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  FreelancerWorkspaceShell,
  type FreelancerSection,
} from '@/features/freelance/ui/northstar/FreelancerWorkspaceShell';

const ALLOWED_SECTIONS = new Set<FreelancerSection>([
  'overview',
  'notifications',
  'find-work',
  'search',
  'saved-jobs',
  'proposals',
  'invitations',
  'my-services',
  'service-orders',
  'custom-offers',
  'consultations',
  'contracts',
  'milestones',
  'time-tracker',
  'messages',
  'earnings',
  'transactions',
  'withdrawals',
  'analytics',
  'portfolio',
  'profile',
  'reviews',
  'reputation',
  'ai',
]);

const SECTION_ALIASES: Record<string, FreelancerSection> = {
  services: 'my-services',
  orders: 'service-orders',
  offers: 'custom-offers',
};

export default function FreelancerWorkspaceRoute({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { isAuthenticated, isLoading } = useAuthSession();
  const resolved = use(params);
  const rawSlug = resolved.slug?.[0];
  const normalized = rawSlug ? SECTION_ALIASES[rawSlug] ?? rawSlug : undefined;
  const section: FreelancerSection =
    normalized && ALLOWED_SECTIONS.has(normalized as FreelancerSection)
      ? (normalized as FreelancerSection)
      : 'overview';

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">Sign in to open your Northstar Freelancer Workspace</h1>
        <Link
          href={`/sign-in?redirect=/workspace${rawSlug ? `/${rawSlug}` : ''}`}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return <FreelancerWorkspaceShell section={section} />;
}
