'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { NorthstarLogo } from '@/components/ui/NorthstarLogo';
import { ObsidianMoonToggle } from '@/components/ui/ObsidianMoonToggle';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';

export function PublicMarketingFrame({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthSession();

  return (
    <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased">
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B101E]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <NorthstarLogo size={32} mode="signature" />
              <span className="font-semibold text-sm tracking-tight text-slate-900 dark:text-white">
                Northstar Workflow
              </span>
            </Link>
            <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Link href="/find-work" className="hover:text-blue-600">Find work</Link>
              <Link href="/hire-talent" className="hover:text-blue-600">Hire talent</Link>
              <Link href="/categories" className="hover:text-blue-600">Categories</Link>
              <Link href="/how-it-works" className="hover:text-blue-600">How it works</Link>
              <Link href="/pricing" className="hover:text-blue-600">Pricing</Link>
              <Link href="/trust-and-safety" className="hover:text-blue-600">Trust & safety</Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ObsidianMoonToggle size={54} />
            {isAuthenticated ? (
              <Link
                href="/workspace"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-medium text-white"
              >
                Open workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-white"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{children}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101E] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Northstar Workflow · Milestone-protected global & campus marketplace</span>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/about" className="hover:underline">About</Link>
            <Link href="/help" className="hover:underline">Help center</Link>
            <Link href="/contact" className="hover:underline">Contact</Link>
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/privacy" className="hover:underline">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
