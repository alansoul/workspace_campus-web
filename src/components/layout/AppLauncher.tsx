// src/components/layout/AppLauncher.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';

interface LauncherApp {
  name: string;
  subtitle: string;
  href: string;
  iconSrc: string;
  adminOnly?: boolean;
}

const APPS: LauncherApp[] = [
  { name: 'Overview', subtitle: 'Workspace Home', href: '/dashboard', iconSrc: '/icons/northstar-campus-icon.svg' },
  { name: 'Atlas AI', subtitle: 'Multimodal Copilot', href: '/copilot', iconSrc: '/icons/atlas.svg' },
  { name: 'Academics', subtitle: 'Attendance & Notes', href: '/academics', iconSrc: '/icons/academics.svg' },
  { name: 'Chat', subtitle: 'Channels & Calls', href: '/chat', iconSrc: '/icons/chat.svg' },
  { name: 'Marketplace', subtitle: 'Services & Jobs', href: '/freelance', iconSrc: '/icons/northstar-workflow-icon.svg' },
  { name: 'Freelancer', subtitle: 'Seller & Work Hub', href: '/workspace', iconSrc: '/icons/freelance.svg' },
  { name: 'Client Hub', subtitle: 'Post Jobs & Hire', href: '/client/dashboard', iconSrc: '/icons/northstar-workflow-icon.svg' },
  { name: 'Agency', subtitle: 'Team & Splits', href: '/agency', iconSrc: '/icons/freelance.svg' },
  { name: 'Settings', subtitle: 'Theme & Security', href: '/settings/security', iconSrc: '/icons/settings.svg' },
  { name: 'Admin', subtitle: 'Governance & Disputes', href: '/admin', iconSrc: '/icons/admin-shield.svg', adminOnly: true },
];

const ADMIN_OPERATOR_ROLES = new Set([
  'ADMIN',
  'CAMPUS_ADMIN',
  'SUPER_ADMIN',
  'FINANCE_OPERATOR',
  'SUPPORT_OPERATOR',
]);

export function AppLauncher({ userRole }: { userRole?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const visibleApps = APPS.filter(
    (app) => !app.adminOnly || (userRole ? ADMIN_OPERATOR_ROLES.has(userRole) : false),
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Workspace App Switcher"
        aria-expanded={isOpen}
        title="Switch Workspace Apps"
        className={`group relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer ${
          isOpen
            ? 'border-purple-400/70 bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200 shadow-sm shadow-purple-500/15'
            : 'border-slate-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/75 text-slate-600 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-500/50 hover:bg-purple-50/70 dark:hover:bg-slate-800/90 hover:text-purple-700 dark:hover:text-white'
        }`}
      >
        {/* Crisp 9-box rounded Bento Matrix */}
        <svg
          width="17"
          height="17"
          viewBox="0 0 18 18"
          fill="none"
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:scale-105"
        >
          <rect x="1.25" y="1.25" width="4.1" height="4.1" rx="1.2" fill="currentColor" />
          <rect x="6.95" y="1.25" width="4.1" height="4.1" rx="1.2" fill="currentColor" fillOpacity="0.72" />
          <rect x="12.65" y="1.25" width="4.1" height="4.1" rx="1.2" fill="currentColor" />
          <rect x="1.25" y="6.95" width="4.1" height="4.1" rx="1.2" fill="currentColor" fillOpacity="0.72" />
          <rect x="6.95" y="6.95" width="4.1" height="4.1" rx="1.2" className="text-purple-600 dark:text-purple-400" fill="currentColor" />
          <rect x="12.65" y="6.95" width="4.1" height="4.1" rx="1.2" fill="currentColor" fillOpacity="0.72" />
          <rect x="1.25" y="12.65" width="4.1" height="4.1" rx="1.2" fill="currentColor" />
          <rect x="6.95" y="12.65" width="4.1" height="4.1" rx="1.2" fill="currentColor" fillOpacity="0.72" />
          <rect x="12.65" y="12.65" width="4.1" height="4.1" rx="1.2" fill="currentColor" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2.5 w-80 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/98 dark:bg-[#0B111E]/98 backdrop-blur-xl p-3.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-1 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Northstar Suite Apps
                </span>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300">
                {visibleApps.length} modules
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {visibleApps.map((app) => {
                const active = pathname.startsWith(app.href);
                return (
                  <Link
                    key={app.name}
                    href={app.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all text-center group cursor-pointer border ${
                      active
                        ? 'bg-purple-50/90 dark:bg-purple-500/15 border-purple-300/70 dark:border-purple-500/40 shadow-2xs'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:border-slate-200/70 dark:hover:border-slate-700/60'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center p-0.5 transition-transform duration-200 group-hover:scale-105 group-hover:-translate-y-0.5 shadow-xs bg-slate-900/5 dark:bg-white/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={app.iconSrc}
                        alt={app.name}
                        className="w-full h-full object-contain rounded-xl"
                      />
                    </div>
                    <div className="min-w-0 w-full">
                      <span
                        className={`block text-[11px] font-semibold truncate ${
                          active
                            ? 'text-purple-700 dark:text-purple-200'
                            : 'text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white'
                        }`}
                      >
                        {app.name}
                      </span>
                      <span className="block text-[9.5px] text-slate-400 dark:text-slate-500 truncate">
                        {app.subtitle}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
