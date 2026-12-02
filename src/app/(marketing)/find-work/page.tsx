'use client';

import React from 'react';
import { PublicMarketingFrame } from '@/features/marketing/ui/PublicMarketingFrame';
import { PublicMarketplaceView } from '@/features/freelance/ui/northstar/PublicMarketplaceView';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';

export default function FindWorkPage() {
  const { isAuthenticated } = useAuthSession();
  return (
    <PublicMarketingFrame>
      <PublicMarketplaceView initialTab="jobs" isAuthenticated={isAuthenticated} />
    </PublicMarketingFrame>
  );
}
