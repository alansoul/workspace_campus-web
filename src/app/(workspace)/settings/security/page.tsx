'use client';

import React from 'react';
import Link from 'next/link';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { SecuritySettingsView } from '@/features/freelance/ui/northstar/SecuritySettingsView';

export default function SecuritySettingsPage() {
  const { isAuthenticated, isLoading } = useAuthSession();
  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">Sign in to manage active device sessions</h1>
        <Link
          href="/sign-in?redirect=/settings/security"
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }
  return <SecuritySettingsView />;
}
