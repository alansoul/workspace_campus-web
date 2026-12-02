// campus-web/src/app/(workspace)/layout.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { AppLauncher } from '@/components/layout/AppLauncher';
import { UserProfileMenu } from '@/components/layout/UserProfileMenu';
import { CallProvider } from '@/features/chat/context/CallContext';
import { NorthstarLogo } from '@/components/ui/NorthstarLogo';
import { ObsidianMoonToggle } from '@/components/ui/ObsidianMoonToggle';

// Self-contained loader: mounts & unmounts with isLoading (No cascading setState)
function WorkspaceLoader() {
  const [showWakingNotice, setShowWakingNotice] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowWakingNotice(true), 3500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFD] flex flex-col items-center justify-center select-none font-sans antialiased p-4 text-center">
      <div className="flex flex-col items-center gap-4 animate-in fade-in duration-300 max-w-sm">
        <NorthstarLogo size={76} mode="signature" interactive3d />
        <div className="space-y-2 w-full">
          <h3 className="text-base font-semibold text-slate-800 tracking-tight">
            Northstar Workspace
          </h3>
          <p className="text-xs text-slate-500 font-medium transition-all">
            {showWakingNotice
              ? '⚡ Backend server is waking up from idle sleep (Render free tier), almost ready...'
              : 'Initializing workspace session...'}
          </p>
          {showWakingNotice && (
            <div className="w-48 mx-auto bg-slate-200 h-1 rounded-full overflow-hidden mt-3">
              <div className="bg-blue-600 h-full w-2/3 animate-pulse rounded-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SuiteLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading, isAuthenticated } = useAuthSession();

  // 1. Smart Branded Loading Screen (Mounts/Unmounts cleanly)
  if (isLoading) {
    return <WorkspaceLoader />;
  }

  // 2. Unauthenticated Visitor -> Render child page without app shell
  if (!isAuthenticated || !user) {
    return <>{children}</>;
  }

  // 3. Resolve Current App Name for Top Breadcrumb
  const currentApp =
    pathname.startsWith('/copilot') ? 'Atlas AI Copilot' :
    pathname.startsWith('/academics') ? 'Academics & Drive' :
    pathname.startsWith('/workspace') ? 'Freelancer Workspace' :
    pathname.startsWith('/client') ? 'Client Workspace' :
    pathname.startsWith('/agency') ? 'Agency Studio' :
    pathname.startsWith('/freelance') ? 'Northstar Workflow' :
    pathname.startsWith('/chat') ? 'Campus Chat' :
    pathname.startsWith('/admin') ? 'Admin Console' :
    pathname.startsWith('/settings') ? 'Settings & Security' :
    'Dashboard';

  const universityTitle = user.universityName || 'Campus Workspace';

  return (
    <CallProvider>
      <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased overflow-x-clip">
        {/* Universal Workspace Header Bar — Responsive & Collision-Free */}
        <header className="h-14 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B101E]/95 backdrop-blur-md text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2 px-3 sm:px-6 sticky top-0 z-40 select-none shadow-xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
            <Link href="/dashboard" className="flex items-center gap-2 min-w-0 group cursor-pointer">
              <span className="shrink-0">
                <NorthstarLogo size={34} mode="signature" interactive3d />
              </span>
              <span className="font-semibold text-xs sm:text-sm tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                {universityTitle}
              </span>
            </Link>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700 shrink-0">/</span>
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 font-medium truncate">{currentApp}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* 3D Obsidian Chrome Dark/Light Theme Switch (Tight pill crop avoids shrinking & title overlap) */}
            <span className="inline-flex sm:hidden items-center">
              <ObsidianMoonToggle size={54} />
            </span>
            <span className="hidden sm:inline-flex items-center">
              <ObsidianMoonToggle size={62} />
            </span>

            {/* 9-Dot App Launcher */}
            <AppLauncher userRole={user.role || 'STUDENT'} />

            {/* User Profile Avatar & Dropdown Menu */}
            <UserProfileMenu />
          </div>
        </header>

        {/* Main Workspace Page View */}
        <main className="min-h-0 flex-1">{children}</main>
      </div>
    </CallProvider>
  );
}