'use client';

import React, { use } from 'react';
import { PublicFreelancerProfileView } from '@/features/freelance/ui/northstar/PublicFreelancerProfileView';

export default function PublicFreelancerPortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolved = use(params);
  return <PublicFreelancerProfileView slug={resolved.slug} />;
}
