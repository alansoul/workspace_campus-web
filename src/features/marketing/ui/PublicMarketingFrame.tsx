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
    <div className="northstar-orbit-root min-h-screen flex flex-col font-sans antialiased">
      <header className="sticky top-0 z-40 h-16 border-b border-[var(--orbit-border)] bg-[var(--orbit-surface)]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-5 min-w-0 flex-1 overflow-hidden">
            <Link href="/" className="flex items-center gap-2 min-w-0">
              <span className="shrink-0">
                <NorthstarLogo size={30} mode="signature" />
              </span>
              <span className="font-semibold text-sm tracking-tight text-[var(--orbit-text)] truncate">
                <span className="sm:hidden">Northstar</span>
                <span className="hidden sm:inline">Northstar Workflow</span>
              </span>
            </Link>
            <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-[var(--orbit-text-secondary)] shrink-0">
              <Link href="/find-work" className="hover:text-[var(--orbit-primary)] whitespace-nowrap">Find work</Link>
              <Link href="/hire-talent" className="hover:text-[var(--orbit-primary)] whitespace-nowrap">Hire talent</Link>
              <Link href="/categories" className="hover:text-[var(--orbit-primary)] whitespace-nowrap">Categories</Link>
              <Link href="/how-it-works" className="hover:text-[var(--orbit-primary)] whitespace-nowrap">How it works</Link>
              <Link href="/pricing" className="hover:text-[var(--orbit-primary)] whitespace-nowrap">Pricing</Link>
              <Link href="/trust-and-safety" className="hover:text-[var(--orbit-primary)] whitespace-nowrap">Trust &amp; safety</Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ObsidianMoonToggle size={50} className="w-[56px] sm:w-[62px]" />
            {isAuthenticated ? (
              <Link
                href="/workspace"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
              >
                Open workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="rounded-xl px-2.5 sm:px-3 py-2 text-xs font-medium text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="rounded-xl bg-[var(--orbit-primary)] hover:bg-[var(--orbit-primary-hover)] px-3 sm:px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{children}</main>

      <footer className="border-t border-[var(--orbit-border)] bg-[var(--orbit-surface)] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--orbit-text-secondary)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--orbit-primary)]" />
            <span>Northstar Workflow · Milestone-protected global &amp; campus marketplace</span>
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
