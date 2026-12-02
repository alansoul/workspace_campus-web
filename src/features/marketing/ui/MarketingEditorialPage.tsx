'use client';

import React from 'react';
import Link from 'next/link';
import { PublicMarketingFrame } from './PublicMarketingFrame';

export function MarketingEditorialPage({
  title,
  subtitle,
  sections,
}: {
  title: string;
  subtitle: string;
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <PublicMarketingFrame>
      <div className="max-w-4xl space-y-8">
        <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-base text-slate-600 dark:text-slate-400">{subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-2"
            >
              <h2 className="text-base font-semibold">{sec.heading}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {sec.body}
              </p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/find-work"
            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white"
          >
            Browse open projects
          </Link>
          <Link
            href="/hire-talent"
            className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium"
          >
            Explore verified specialists
          </Link>
        </div>
      </div>
    </PublicMarketingFrame>
  );
}
