'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Grid3X3 } from 'lucide-react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';

interface LauncherApp {
  name: string;
  href: string;
  iconSrc: string;
  adminOnly?: boolean;
}

const APPS: LauncherApp[] = [
  { name: 'Overview', href: '/dashboard', iconSrc: '/icons/northstar-campus-icon.svg' },
  { name: 'Mochi AI', href: '/copilot', iconSrc: '/icons/mochi.svg' },
  { name: 'Academics', href: '/academics', iconSrc: '/icons/academics.svg' },
  { name: 'Chat', href: '/chat', iconSrc: '/icons/chat.svg' },
  { name: 'Freelance', href: '/freelance', iconSrc: '/icons/freelance.svg' },
  { name: 'Settings', href: '/settings', iconSrc: '/icons/settings.svg' },
  { name: 'Admin', href: '/admin', iconSrc: '/icons/admin-shield.svg', adminOnly: true },
];

export interface AppLauncherProps {
  userRole?: string;
}

export function AppLauncher({ userRole }: AppLauncherProps = {}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthSession();
  const pathname = usePathname();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const effectiveRole = (userRole ?? user?.role) as string | undefined;
  const isAdmin =
    effectiveRole === 'CAMPUS_ADMIN' ||
    effectiveRole === 'ADMIN' ||
    effectiveRole === 'SUPER_ADMIN';

  const visibleApps = APPS.filter((app) => !app.adminOnly || isAdmin);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Workspace Apps"
        aria-expanded={open}
        className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <Grid3X3 className="w-5 h-5" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-slate-800/80 shadow-2xl p-3 z-50"
        >
          <div className="px-1.5 pb-2 mb-2 border-b border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Northstar Suite
            </span>
            <span className="text-[10px] font-medium text-slate-500">
              {visibleApps.length} apps
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {visibleApps.map((app) => {
              const active = pathname === app.href || pathname?.startsWith(`${app.href}/`);
              return (
                <Link
                  key={app.href}
                  href={app.href}
                  onClick={() => setOpen(false)}
                  role="menuitem"
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-xl p-2.5 text-center transition-all ${
                    active
                      ? 'bg-white/12 ring-1 ring-white/25 text-white'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Image
                    src={app.iconSrc}
                    alt={`${app.name} icon`}
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-xl object-contain shrink-0"
                  />
                  <span className="text-[11px] font-medium leading-tight">{app.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default AppLauncher;
