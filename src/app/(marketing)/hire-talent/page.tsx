'use client';

import React from 'react';
import { PublicMarketingFrame } from '@/features/marketing/ui/PublicMarketingFrame';
import { PublicMarketplaceView } from '@/features/freelance/ui/northstar/PublicMarketplaceView';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';

export default function HireTalentPage() {
  const { isAuthenticated } = useAuthSession();
  return (
    <PublicMarketingFrame>
      <PublicMarketplaceView initialTab="talent" isAuthenticated={isAuthenticated} />
    </PublicMarketingFrame>
  );
}
