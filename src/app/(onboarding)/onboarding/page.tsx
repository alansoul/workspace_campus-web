'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Briefcase, Building2, UserCheck } from 'lucide-react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { toast } from 'sonner';

export default function RoleOnboardingPage() {
  const router = useRouter();
  const { isAuthenticated, switchWorkspaceMode } = useAuthSession();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-4 text-center">
        <h1 className="text-2xl font-semibold">Sign in to complete Northstar Onboarding</h1>
        <Link href="/sign-in?redirect=/onboarding" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm text-white">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#070B14] flex items-center justify-center p-6">
      <div className="max-w-3xl w-full space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Choose how you want to start</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your single Northstar account supports Freelancer, Client, and Agency workflows seamlessly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={async () => {
              try {
                await switchWorkspaceMode('FREELANCER');
                router.push('/onboarding/freelancer');
              } catch {
                toast.error('Could not activate Freelancer workspace mode.');
              }
            }}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-2 hover:border-blue-600 cursor-pointer"
          >
            <UserCheck className="w-6 h-6 text-blue-600" />
            <h2 className="font-semibold">I want to deliver work</h2>
            <p className="text-xs text-slate-500">Configure skills, hourly rate, and portfolio.</p>
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                await switchWorkspaceMode('CLIENT');
                router.push('/onboarding/client');
              } catch {
                toast.error('Could not activate Client workspace mode.');
              }
            }}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-2 hover:border-blue-600 cursor-pointer"
          >
            <Briefcase className="w-6 h-6 text-emerald-600" />
            <h2 className="font-semibold">I want to hire specialists</h2>
            <p className="text-xs text-slate-500">Set up your company or campus club hiring profile.</p>
          </button>

          <button
            type="button"
            onClick={async () => {
              toast.info('Let us configure your Agency Studio.');
              router.push('/agency');
            }}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-2 hover:border-blue-600 cursor-pointer"
          >
            <Building2 className="w-6 h-6 text-slate-700 dark:text-slate-300" />
            <h2 className="font-semibold">Create an Agency team</h2>
            <p className="text-xs text-slate-500">Collaborate with teammates and split payouts.</p>
          </button>
        </div>
      </div>
    </div>
  );
}
