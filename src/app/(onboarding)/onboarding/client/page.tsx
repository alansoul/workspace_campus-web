'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { northstarService } from '@/features/freelance/services/northstar.service';

export default function ClientOnboardingPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Software & AI');
  const [location, setLocation] = useState('Remote');
  const [companyDescription, setCompanyDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await northstarService.upsertClientProfile({
        companyName: companyName.trim() || 'Independent Client Studio',
        industry,
        location,
        companyDescription: companyDescription.trim() || undefined,
      });
      toast.success('Client hiring profile configured.');
      router.push('/client/post-job');
    } catch {
      toast.error('Could not save client profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#070B14] flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="max-w-lg w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4"
      >
        <h1 className="text-xl font-semibold">Client Hiring Setup</h1>
        <input
          type="text"
          required
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder="Company, startup, or campus club name"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          placeholder="Industry focus"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Primary location"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <textarea
          rows={3}
          value={companyDescription}
          onChange={(e) => setCompanyDescription(e.target.value)}
          placeholder="Hiring goals & project overview..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-medium text-white cursor-pointer"
        >
          {saving ? 'Saving...' : 'Continue to Post a Job'}
        </button>
      </form>
    </div>
  );
}
