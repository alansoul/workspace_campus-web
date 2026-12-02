'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { northstarService } from '@/features/freelance/services/northstar.service';

export default function FreelancerOnboardingPage() {
  const router = useRouter();
  const [headline, setHeadline] = useState('');
  const [rateRupees, setRateRupees] = useState('1000');
  const [skills, setSkills] = useState('TypeScript, Next.js, Flutter');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await northstarService.upsertFreelancerProfile({
        headline: headline.trim() || 'Software Engineer & Product Builder',
        hourlyRateMinor: Math.max(0, Math.round(Number(rateRupees || 0) * 100)),
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        bio: bio.trim() || undefined,
      });
      toast.success('Freelancer profile saved.');
      router.push('/workspace');
    } catch {
      toast.error('Could not save profile. Check fields and try again.');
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
        <h1 className="text-xl font-semibold">Specialist Profile Setup</h1>
        <input
          type="text"
          required
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          placeholder="Headline (e.g., Fullstack NestJS & Flutter Architect)"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={rateRupees}
          onChange={(e) => setRateRupees(e.target.value)}
          placeholder="Hourly rate (INR)"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          placeholder="Skills (comma-separated)"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Experience & shipped projects..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white cursor-pointer"
        >
          {saving ? 'Saving...' : 'Enter Freelancer Workspace'}
        </button>
      </form>
    </div>
  );
}
