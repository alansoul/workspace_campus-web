'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PublicMarketingFrame } from '@/features/marketing/ui/PublicMarketingFrame';
import { northstarService } from '@/features/freelance/services/northstar.service';
import type { MarketplaceCategory } from '@/features/freelance/types/northstar.types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const list = await northstarService.listCategories().catch(() => []);
      if (mounted) setCategories(list);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <PublicMarketingFrame>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold">Service categories</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Explore specialized engineering, mobile, AI, design, and security tracks across Northstar Workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3"
            >
              <h2 className="text-base font-semibold">{cat.name}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{cat.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {cat.skills.map((skill) => (
                  <Link
                    key={skill.id}
                    href={`/find-work?skill=${encodeURIComponent(skill.name)}`}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs hover:text-blue-600"
                  >
                    {skill.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PublicMarketingFrame>
  );
}
