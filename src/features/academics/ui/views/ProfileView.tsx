'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  Code2,
  ExternalLink,
  Eye,
  FileDown,
  FolderGit2,
  Globe,
  GraduationCap,
  Lock,
  Pencil,
  Plus,
  Rocket,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { notifyAvatarUpdated } from '@/features/chat/ui/CircleAvatar';
import { circleApi } from '@/features/chat/services/circle.api';
import { academicsService } from '../../services/academics.service';
import type {
  AchievementEntry,
  ExperienceEntry,
  FullStudentProfile,
  PortfolioProjectEntry,
  SkillEntry,
} from '../../types/academics.types';
import {
  fileToBase64,
  openOrDownloadAcademicFile,
  useResolvedAcademicMediaUrl,
} from '../../utils/academic-file.utils';

type ProfileSectionKey =
  | 'personal'
  | 'academic'
  | 'verification'
  | 'skills'
  | 'portfolio'
  | 'experience'
  | 'achievements'
  | 'socials'
  | 'career'
  | 'privacy';

const SECTION_TABS: Array<{
  key: ProfileSectionKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'personal', label: 'Personal', icon: User },
  { key: 'academic', label: 'Academics', icon: GraduationCap },
  { key: 'verification', label: 'ID Verification', icon: ShieldCheck },
  { key: 'skills', label: 'Skills', icon: Code2 },
  { key: 'portfolio', label: 'Portfolio', icon: FolderGit2 },
  { key: 'experience', label: 'Experience', icon: Briefcase },
  { key: 'achievements', label: 'Achievements', icon: Award },
  { key: 'socials', label: 'Social Links', icon: Globe },
  { key: 'career', label: 'Career & Resume', icon: Rocket },
  { key: 'privacy', label: 'Privacy & Security', icon: Lock },
];

const BANNER_PRESETS: Record<string, string> = {
  'aurora-teal': 'from-teal-700 via-emerald-700 to-cyan-800',
  'amber-dusk': 'from-amber-700 via-orange-700 to-rose-800',
  'slate-executive': 'from-slate-900 via-slate-800 to-teal-900',
  'ocean-cobalt': 'from-sky-700 via-blue-700 to-indigo-800',
  'aurora-indigo': 'from-indigo-700 via-teal-700 to-emerald-700',
};

function isValidHttpUrl(raw?: string | null): boolean {
  if (!raw || !raw.trim()) return true;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/api/')) return true;
  return /^https?:\/\/[^\s]+$/i.test(trimmed);
}

export function ProfileView() {
  const { user, updateSessionProfile } = useAuthSession();

  const [profile, setProfile] = useState<FullStudentProfile | null>(null);
  const resolvedBannerUrl = useResolvedAcademicMediaUrl(profile?.coverBannerUrl);
  const resolvedAvatarUrl = useResolvedAcademicMediaUrl(profile?.avatarUrl);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submittingId, setSubmittingId] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);
  const [isPublicPreview, setIsPublicPreview] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [activeSection, setActiveSection] = useState<ProfileSectionKey>('personal');

  // Small draft inputs for adding items inside lists
  const [langInput, setLangInput] = useState('');
  const [skillCategory, setSkillCategory] = useState<'programming' | 'frameworks' | 'tools' | 'softSkills'>('programming');
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillEntry['proficiency']>('Intermediate');
  const [careerTagInput, setCareerTagInput] = useState('');

  const loadProfile = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const data = await academicsService.getMyStudentProfile();
      const hydrated = {
        ...(data as unknown as FullStudentProfile),
        languages: Array.isArray(data.languages) ? (data.languages as string[]) : ['English'],
        skills: Array.isArray(data.skills) ? (data.skills as string[]) : [],
        skillsJson: (data.skillsJson as FullStudentProfile['skillsJson']) || {
          programming: [],
          frameworks: [],
          tools: [],
          softSkills: [],
        },
        portfolioJson: Array.isArray(data.portfolioJson)
          ? (data.portfolioJson as PortfolioProjectEntry[])
          : [],
        experienceJson: Array.isArray(data.experienceJson)
          ? (data.experienceJson as ExperienceEntry[])
          : [],
        achievementsJson: Array.isArray(data.achievementsJson)
          ? (data.achievementsJson as AchievementEntry[])
          : [],
        socialLinksJson:
          (data.socialLinksJson as FullStudentProfile['socialLinksJson']) || { customUrls: [] },
        careerInterests: Array.isArray(data.careerInterests)
          ? (data.careerInterests as string[])
          : [],
        jobPreferencesJson:
          (data.jobPreferencesJson as FullStudentProfile['jobPreferencesJson']) || {},
      };
      setProfile(hydrated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('academics:profile-synced', {
            detail: {
              ...(hydrated.fullName ? { name: hydrated.fullName } : {}),
              ...(hydrated.enrollmentNumber ? { rollNumber: hydrated.enrollmentNumber } : {}),
              ...(hydrated.avatarUrl ? { avatarUrl: hydrated.avatarUrl } : {}),
              ...(hydrated.semester ? { semester: Number(hydrated.semester) } : {}),
            },
          }),
        );
      }
    } catch {
      toast.error('Failed to load student profile from database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) await loadProfile(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadProfile]);

  const updateField = <K extends keyof FullStudentProfile>(
    key: K,
    value: FullStudentProfile[K],
  ) => {
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleUploadAsset = async (
    kind:
      | 'student_avatar'
      | 'student_banner'
      | 'student_id_front'
      | 'student_id_back'
      | 'student_resume'
      | 'portfolio_screenshot',
    file?: File | null,
    onDone?: (res: { fileUrl: string; fileName: string }) => void,
  ) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds 10MB limit.');
      return;
    }
    setUploadingKind(kind);
    try {
      const base64Data = await fileToBase64(file);
      const uploaded = await academicsService.uploadAsset({
        kind,
        fileName: file.name,
        mimeType: file.type || (kind === 'student_resume' ? 'application/pdf' : 'image/png'),
        base64Data,
      });
      if (onDone) {
        onDone(uploaded);
      } else if (kind === 'student_avatar') {
        updateField('avatarUrl', uploaded.fileUrl);
        try {
          await academicsService.updateMyStudentProfile({ avatarUrl: uploaded.fileUrl });
          await circleApi.updateProfile({ avatarUrl: uploaded.fileUrl }).catch(() => {});
          notifyAvatarUpdated(uploaded.fileUrl);
        } catch {
          // Will persist cleanly on Save Changes too
        }
      } else if (kind === 'student_banner') {
        updateField('coverBannerUrl', uploaded.fileUrl);
        try {
          await academicsService.updateMyStudentProfile({ coverBannerUrl: uploaded.fileUrl });
        } catch {
          // Will persist cleanly on Save Changes too
        }
      } else if (kind === 'student_id_front') {
        updateField('idCardFrontUrl', uploaded.fileUrl);
      } else if (kind === 'student_id_back') {
        updateField('idCardBackUrl', uploaded.fileUrl);
      } else if (kind === 'student_resume') {
        updateField('resumeUrl', uploaded.fileUrl);
        updateField('resumeFileName', uploaded.fileName);
      }
      toast.success(`Uploaded ${uploaded.fileName}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSaveAll = async () => {
    if (!profile) return;
    const urlsToCheck = [
      profile.socialLinksJson?.linkedin,
      profile.socialLinksJson?.github,
      profile.socialLinksJson?.leetcode,
      profile.socialLinksJson?.codeforces,
      profile.socialLinksJson?.youtube,
      profile.socialLinksJson?.instagram,
      profile.socialLinksJson?.website,
    ];
    if (urlsToCheck.some((u) => !isValidHttpUrl(u))) {
      toast.error('All social & external links must start with https:// or http://');
      return;
    }

    setSaving(true);
    try {
      const updated = await academicsService.updateMyStudentProfile({
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl || '',
        coverBannerUrl: profile.coverBannerUrl || '',
        bannerPreset: profile.bannerPreset || 'aurora-teal',
        headline: profile.headline || '',
        bio: profile.bio || '',
        phone: profile.phone || '',
        personalEmail: profile.personalEmail || '',
        address: profile.address || '',
        city: profile.city || '',
        state: profile.state || '',
        country: profile.country || '',
        languages: profile.languages || [],
        universityName: profile.universityName || '',
        department: profile.department || '',
        degree: profile.degree || '',
        branch: profile.branch || 'CSE',
        semester: Number(profile.semester) || 1,
        academicYear: profile.academicYear || '',
        section: profile.section || '',
        enrollmentNumber: profile.enrollmentNumber || '',
        admissionYear: profile.admissionYear ? Number(profile.admissionYear) : undefined,
        graduationYear: profile.graduationYear ? Number(profile.graduationYear) : undefined,
        cgpa:
          profile.cgpa !== null && profile.cgpa !== undefined && !Number.isNaN(Number(profile.cgpa))
            ? Number(profile.cgpa)
            : undefined,
        facultyMentor: profile.facultyMentor || '',
        idCardFrontUrl: profile.idCardFrontUrl || '',
        idCardBackUrl: profile.idCardBackUrl || '',
        skillsJson: profile.skillsJson || {},
        portfolioJson: profile.portfolioJson || [],
        experienceJson: profile.experienceJson || [],
        achievementsJson: profile.achievementsJson || [],
        socialLinksJson: profile.socialLinksJson || {},
        resumeUrl: profile.resumeUrl || '',
        resumeFileName: profile.resumeFileName || '',
        careerInterests: profile.careerInterests || [],
        jobPreferencesJson: profile.jobPreferencesJson || {},
        availability: profile.availability || 'OPEN_TO_OPPORTUNITIES',
        profileVisibility: profile.profileVisibility || 'CAMPUS_ONLY',
        showContactDetails: profile.showContactDetails,
        showAddress: profile.showAddress,
        showAcademicDetails: profile.showAcademicDetails,
        showCgpa: profile.showCgpa,
        allowResumeDownload: profile.allowResumeDownload,
        allowPublicPreview: profile.allowPublicPreview,
      });
      setProfile((prev) => ({ ...(prev as FullStudentProfile), ...(updated as unknown as FullStudentProfile) }));
      const syncedAvatar =
        ((updated as unknown as FullStudentProfile)?.avatarUrl ?? profile.avatarUrl) || null;
      notifyAvatarUpdated(syncedAvatar);
      if (syncedAvatar) {
        void circleApi.updateProfile({ avatarUrl: syncedAvatar }).catch(() => {});
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('academics:profile-synced', {
            detail: {
              name: profile.fullName,
              rollNumber: profile.enrollmentNumber || undefined,
              ...(syncedAvatar ? { avatarUrl: syncedAvatar } : {}),
              semester: Number(profile.semester) || 1,
            },
          }),
        );
      }
      void updateSessionProfile({
        fullName: profile.fullName,
        rollNumber: profile.enrollmentNumber || undefined,
        branch: profile.branch,
        semester: Number(profile.semester) || 1,
      }).catch(() => {});
      setIsEditMode(false);
      toast.success('Student profile saved & synced across devices.');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save student profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (!profile?.idCardFrontUrl) {
      toast.error('Upload the front of your university ID card first.');
      return;
    }
    setSubmittingId(true);
    try {
      const updated = await academicsService.submitStudentVerification({
        idCardFrontUrl: profile.idCardFrontUrl,
        idCardBackUrl: profile.idCardBackUrl || undefined,
        enrollmentNumber: profile.enrollmentNumber || undefined,
        fullName: profile.fullName,
      });
      setProfile((prev) => ({ ...(prev as FullStudentProfile), ...(updated as unknown as FullStudentProfile) }));
      toast.success('ID card uploaded, OCR extracted, and queued for Campus Admin approval.');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 429) {
        toast.error('Server busy right now (rate limit). Wait 15 seconds and try again.');
      } else if (status === 502 || status === 503) {
        toast.error('Backend server is waking up or restarting. Wait 15–20 seconds and retry.');
      } else {
        toast.error(err instanceof Error ? err.message : 'Verification submission failed.');
      }
    } finally {
      setSubmittingId(false);
    }
  };

  const handleSyncProfileNameFromOcr = async (detectedName: string) => {
    const clean = detectedName.trim();
    if (!clean || !profile) return;
    setSaving(true);
    try {
      const updated = await academicsService.updateMyStudentProfile({ fullName: clean });
      setProfile((prev) => ({
        ...(prev as FullStudentProfile),
        ...(updated as unknown as FullStudentProfile),
        fullName: clean,
      }));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('academics:profile-synced', { detail: { name: clean } }),
        );
      }
      void updateSessionProfile({ fullName: clean }).catch(() => {});
      toast.success(`Profile name updated to "${clean}". You can now re-submit if needed.`);
    } catch {
      toast.error('Could not sync profile name right now.');
    } finally {
      setSaving(false);
    }
  };

  const verificationBadge = useMemo(() => {
    const st = profile?.verificationStatus || 'UNVERIFIED';
    if (st === 'APPROVED') {
      return {
        label: 'Verified University Student',
        cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
        pill: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
      };
    }
    if (st === 'PENDING') {
      return {
        label: 'Verification Pending Review',
        cls: 'bg-amber-400/20 text-amber-100 border-amber-300/40',
        pill: 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
      };
    }
    if (st === 'REJECTED' || st === 'EXPIRED') {
      return {
        label: `Verification ${st}`,
        cls: 'bg-rose-500/25 text-rose-100 border-rose-300/40',
        pill: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
      };
    }
    return {
      label: 'Unverified Student',
      cls: 'bg-white/15 text-white border-white/25',
      pill: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    };
  }, [profile?.verificationStatus]);

  if (loading || !profile) {
    return (
      <div className="p-12 text-center bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
        Loading Northstar Student Identity &amp; Portfolio...
      </div>
    );
  }

  const bannerGradient =
    BANNER_PRESETS[profile.bannerPreset || 'aurora-teal'] || BANNER_PRESETS['aurora-teal'];

  return (
    <div className="space-y-6">
      {/* Top Mode & Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Northstar Student Identity &amp; Portfolio
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Student Profile
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsPublicPreview(!isPublicPreview);
              if (!isPublicPreview) setIsEditMode(false);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              isPublicPreview
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white dark:bg-[#0F1626] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {isPublicPreview ? 'Exit Public Preview' : 'Public Preview'}
          </button>

          {!isPublicPreview && (
            <>
              <button
                type="button"
                onClick={() => setIsEditMode(!isEditMode)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626] text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                {isEditMode ? 'View Mode' : 'Edit Profile'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAll()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-xs disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Hero Cover Banner & Identity Card */}
      <div className="bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div
          className={`relative h-40 sm:h-48 bg-gradient-to-r ${bannerGradient} p-5 flex items-start justify-between`}
        >
          {resolvedBannerUrl && (
            <img
              src={resolvedBannerUrl}
              alt="Cover banner"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
          )}

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-xs ${verificationBadge.cls}`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {verificationBadge.label}
            </span>
            {isPublicPreview && (
              <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold">
                Public Privacy Mode ({profile.profileVisibility})
              </span>
            )}
          </div>

          {!isPublicPreview && (
            <label className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/40 hover:bg-black/55 text-white text-xs font-semibold cursor-pointer backdrop-blur-xs">
              <Camera className="w-3.5 h-3.5" />
              {uploadingKind === 'student_banner' ? 'Uploading...' : 'Change Banner'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleUploadAsset('student_banner', e.target.files?.[0])}
              />
            </label>
          )}
        </div>

        <div className="px-6 pb-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-12 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="relative w-24 h-24 rounded-3xl border-4 border-white dark:border-[#0F1626] bg-teal-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-lg overflow-hidden shrink-0">
                {resolvedAvatarUrl ? (
                  <img
                    src={resolvedAvatarUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (profile.fullName || user?.fullName || 'NS')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                )}
                {!isPublicPreview && (
                  <label className="absolute inset-0 bg-black/45 opacity-0 hover:opacity-100 transition flex items-center justify-center text-[11px] font-bold cursor-pointer">
                    <Camera className="w-5 h-5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleUploadAsset('student_avatar', e.target.files?.[0])}
                    />
                  </label>
                )}
              </div>

              <div className="pt-2 sm:pt-0 space-y-1">
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  {profile.fullName || 'Student Name'}
                  {profile.verificationStatus === 'APPROVED' && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  )}
                </h3>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {profile.headline ||
                    `${profile.degree || 'B.Tech'} · ${profile.branch} · Semester ${profile.semester}`}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {profile.universityName || 'Northstar Partner University'}
                  {!isPublicPreview && profile.enrollmentNumber
                    ? ` · Roll / Enrollment: ${profile.enrollmentNumber}`
                    : ''}
                </p>
              </div>
            </div>

            {/* Profile Completeness Meter */}
            <div className="w-full md:w-64 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Profile Strength
                </span>
                <span className="font-extrabold text-teal-600 dark:text-teal-400">
                  {profile.completenessScore || 20}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all"
                  style={{ width: `${profile.completenessScore || 20}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400">
                Complete Verification, Portfolio &amp; Resume to reach 100%.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section Navigation Pills (10 Sections) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SECTION_TABS.filter((t) => !(isPublicPreview && t.key === 'privacy')).map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSection(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition shrink-0 cursor-pointer ${
                active
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Section Card */}
      <div className="bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-6">
        {/* 1. PERSONAL INFORMATION */}
        {activeSection === 'personal' && (
          <div className="space-y-5">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
              1. Personal Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full Name</label>
                <input
                  disabled={isPublicPreview || !isEditMode}
                  value={profile.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Profile Headline</label>
                <input
                  disabled={isPublicPreview || !isEditMode}
                  value={profile.headline || ''}
                  onChange={(e) => updateField('headline', e.target.value)}
                  placeholder="Full-Stack Developer & AI Enthusiast"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Bio</label>
                <textarea
                  rows={3}
                  disabled={isPublicPreview || !isEditMode}
                  value={profile.bio || ''}
                  onChange={(e) => updateField('bio', e.target.value)}
                  placeholder="Share your academic focus, engineering interests, and goals..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                />
              </div>

              {(!isPublicPreview || profile.showContactDetails) && (
                <>
                  <div>
                    <label className="block font-semibold mb-1">Phone Number</label>
                    <input
                      disabled={isPublicPreview || !isEditMode}
                      value={profile.phone || ''}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Personal Email</label>
                    <input
                      disabled={isPublicPreview || !isEditMode}
                      value={profile.personalEmail || ''}
                      onChange={(e) => updateField('personalEmail', e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                </>
              )}

              {(!isPublicPreview || profile.showAddress) && (
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Address / Hostel</label>
                    <input
                      disabled={isPublicPreview || !isEditMode}
                      value={profile.address || ''}
                      onChange={(e) => updateField('address', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">City</label>
                    <input
                      disabled={isPublicPreview || !isEditMode}
                      value={profile.city || ''}
                      onChange={(e) => updateField('city', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Country</label>
                    <input
                      disabled={isPublicPreview || !isEditMode}
                      value={profile.country || ''}
                      onChange={(e) => updateField('country', e.target.value)}
                      placeholder="India"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                </div>
              )}

              {/* Cover Banner Theme Picker */}
              {!isPublicPreview && isEditMode && (
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1.5">Cover Banner Theme</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(BANNER_PRESETS).map(([key, cls]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateField('bannerPreset', key)}
                        className={`h-8 w-20 rounded-xl bg-gradient-to-r ${cls} border-2 cursor-pointer ${
                          profile.bannerPreset === key
                            ? 'border-slate-900 dark:border-white scale-105'
                            : 'border-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Languages */}
              <div className="md:col-span-2 space-y-2">
                <label className="block font-semibold">Languages</label>
                <div className="flex flex-wrap gap-2">
                  {(profile.languages || []).map((lang) => (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold"
                    >
                      {lang}
                      {!isPublicPreview && isEditMode && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'languages',
                              profile.languages.filter((x) => x !== lang),
                            )
                          }
                          className="text-rose-500 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                {!isPublicPreview && isEditMode && (
                  <div className="flex gap-2 max-w-sm">
                    <input
                      value={langInput}
                      onChange={(e) => setLangInput(e.target.value)}
                      placeholder="Add language..."
                      className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!langInput.trim()) return;
                        updateField(
                          'languages',
                          Array.from(new Set([...(profile.languages || []), langInput.trim()])),
                        );
                        setLangInput('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. ACADEMIC DETAILS */}
        {activeSection === 'academic' && (
          <div className="space-y-4">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
              2. Academic Details
            </h4>
            {isPublicPreview && !profile.showAcademicDetails ? (
              <p className="text-xs text-slate-400">
                Academic details are hidden by student privacy preferences.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">University</label>
                  <input
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.universityName || ''}
                    onChange={(e) => updateField('universityName', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Department</label>
                  <input
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.department || ''}
                    onChange={(e) => updateField('department', e.target.value)}
                    placeholder="Computer Science & Engineering"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Degree</label>
                  <input
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.degree || ''}
                    onChange={(e) => updateField('degree', e.target.value)}
                    placeholder="B.Tech"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Branch</label>
                  <input
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.branch}
                    onChange={(e) => updateField('branch', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.semester}
                    onChange={(e) => updateField('semester', Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Academic Year / Section</label>
                  <input
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.academicYear || ''}
                    onChange={(e) => updateField('academicYear', e.target.value)}
                    placeholder="2026-27 · Section A"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>

                {/* Enrollment number STRICTLY NEVER shown in public preview */}
                {!isPublicPreview && (
                  <div>
                    <label className="block font-semibold mb-1">
                      Enrollment Number (Always Private)
                    </label>
                    <input
                      disabled={!isEditMode}
                      value={profile.enrollmentNumber || ''}
                      onChange={(e) => updateField('enrollmentNumber', e.target.value)}
                      placeholder="21CSE1042"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1">Admission Year</label>
                  <input
                    type="number"
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.admissionYear || ''}
                    onChange={(e) => updateField('admissionYear', Number(e.target.value) || null)}
                    placeholder="2024"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Graduation Year</label>
                  <input
                    type="number"
                    disabled={isPublicPreview || !isEditMode}
                    value={profile.graduationYear || ''}
                    onChange={(e) => updateField('graduationYear', Number(e.target.value) || null)}
                    placeholder="2028"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                  />
                </div>
                {(!isPublicPreview || profile.showCgpa) && (
                  <div>
                    <label className="block font-semibold mb-1">CGPA (out of 10)</label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={10}
                      disabled={isPublicPreview || !isEditMode}
                      value={profile.cgpa ?? ''}
                      onChange={(e) =>
                        updateField('cgpa', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#131C31] disabled:opacity-75"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. STUDENT VERIFICATION */}
        {activeSection === 'verification' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                  3. University Student Verification
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ID documents are encrypted &amp; restricted strictly to you and authorized campus administrators.
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${verificationBadge.pill}`}>
                Status: {profile.verificationStatus}
              </span>
            </div>

            {isPublicPreview ? (
              <div className="rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 p-5 text-xs flex items-center gap-3">
                <Lock className="w-5 h-5 text-teal-600 shrink-0" />
                <span>
                  University ID card uploads, OCR outputs, and enrollment numbers are strictly private and never rendered on public profiles. Only the Verified Badge is public.
                </span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Front ID Card */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#131C31]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        University ID Card — Front *
                      </span>
                      {profile.idCardFrontUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            void openOrDownloadAcademicFile(
                              profile.idCardFrontUrl,
                              'student-id-front',
                            ).catch(() => toast.error('Could not open ID document.'))
                          }
                          className="text-xs font-bold text-teal-600 hover:underline cursor-pointer"
                        >
                          View Private File ↗
                        </button>
                      )}
                    </div>
                    <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 cursor-pointer hover:border-teal-500 transition text-xs font-semibold">
                      <Upload className="w-4 h-4 text-teal-600" />
                      {uploadingKind === 'student_id_front'
                        ? 'Uploading securely...'
                        : profile.idCardFrontUrl
                          ? 'Replace Front ID (JPG / PNG / PDF)'
                          : 'Upload Front ID (JPG / PNG / PDF)'}
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadAsset('student_id_front', e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>

                  {/* Back ID Card */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#131C31]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        University ID Card — Back (Optional)
                      </span>
                      {profile.idCardBackUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            void openOrDownloadAcademicFile(
                              profile.idCardBackUrl,
                              'student-id-back',
                            ).catch(() => toast.error('Could not open ID document.'))
                          }
                          className="text-xs font-bold text-teal-600 hover:underline cursor-pointer"
                        >
                          View Private File ↗
                        </button>
                      )}
                    </div>
                    <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 cursor-pointer hover:border-teal-500 transition text-xs font-semibold">
                      <Upload className="w-4 h-4 text-teal-600" />
                      {uploadingKind === 'student_id_back'
                        ? 'Uploading securely...'
                        : profile.idCardBackUrl
                          ? 'Replace Back ID (JPG / PNG / PDF)'
                          : 'Upload Back ID (JPG / PNG / PDF)'}
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadAsset('student_id_back', e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>
                </div>

                {profile.verificationStatus === 'PENDING' && (
                  <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-bold">Why is status PENDING?</p>
                    <p>
                      Student verification requires manual Campus Admin approval after OCR extraction (Admin Console → Student ID Verifications). Uploading &amp; submitting queues your ID once — you don&apos;t need to click Submit repeatedly.
                    </p>
                  </div>
                )}

                {profile.ocrExtractedJson && (() => {
                  const ocrName = String(profile.ocrExtractedJson?.fullName || '').trim();
                  const hasMismatch =
                    Boolean(ocrName) &&
                    Boolean(profile.fullName) &&
                    ocrName.toLowerCase() !== profile.fullName.trim().toLowerCase();
                  return (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-teal-200/70 dark:border-teal-500/30 bg-teal-50/60 dark:bg-teal-500/10 p-4 text-xs space-y-1">
                        <p className="font-bold text-teal-800 dark:text-teal-200 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4" /> OCR Extraction Summary
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          Detected Name on Card:{' '}
                          <strong>{ocrName || 'Not clearly read (Admin will inspect image)'}</strong> · Enrollment:{' '}
                          <strong>{String(profile.ocrExtractedJson?.enrollmentNumber || profile.enrollmentNumber || '—')}</strong>
                          {profile.ocrExtractedJson?.universityName ? (
                            <>
                              {' '}· University: <strong>{String(profile.ocrExtractedJson.universityName)}</strong>
                            </>
                          ) : null}
                        </p>
                      </div>

                      {hasMismatch && (
                        <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 p-3.5 text-xs text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="font-bold">ID Card Name Differs From Logged-In Account</p>
                            <p>
                              Card says <strong>{ocrName}</strong>, while this account is named <strong>{profile.fullName}</strong>. Campus Admin will review manually, or you can update your profile name to match your card:
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleSyncProfileNameFromOcr(ocrName)}
                            className="shrink-0 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer disabled:opacity-60"
                          >
                            Use &ldquo;{ocrName}&rdquo; on Profile
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {profile.verificationNotes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#131C31] p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <strong>Review Notes:</strong> {profile.verificationNotes}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submittingId || !profile.idCardFrontUrl}
                  onClick={() => void handleSubmitVerification()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submittingId ? 'Running OCR & Submitting...' : 'Submit ID Card for Admin Approval'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. SKILLS */}
        {activeSection === 'skills' && (
          <div className="space-y-5">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
              4. Technical &amp; Soft Skills
            </h4>

            {!isPublicPreview && isEditMode && (
              <div className="flex flex-wrap gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-xs">
                <select
                  value={skillCategory}
                  onChange={(e) =>
                    setSkillCategory(e.target.value as 'programming' | 'frameworks' | 'tools' | 'softSkills')
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                >
                  <option value="programming">Programming Languages</option>
                  <option value="frameworks">Frameworks</option>
                  <option value="tools">Tools</option>
                  <option value="softSkills">Soft Skills</option>
                </select>
                <input
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="e.g. TypeScript, Flutter, Docker"
                  className="flex-1 min-w-44 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                />
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as SkillEntry['proficiency'])}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Expert">Expert</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!skillName.trim()) return;
                    const current = profile.skillsJson || {
                      programming: [],
                      frameworks: [],
                      tools: [],
                      softSkills: [],
                    };
                    const updatedCat = [
                      ...(current[skillCategory] || []).filter(
                        (x) => x.name.toLowerCase() !== skillName.trim().toLowerCase(),
                      ),
                      { name: skillName.trim(), proficiency: skillLevel },
                    ];
                    updateField('skillsJson', { ...current, [skillCategory]: updatedCat });
                    setSkillName('');
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
                >
                  Add Skill
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  { key: 'programming', title: 'Programming Languages' },
                  { key: 'frameworks', title: 'Frameworks & Libraries' },
                  { key: 'tools', title: 'Tools & Cloud' },
                  { key: 'softSkills', title: 'Soft Skills' },
                ] as const
              ).map((group) => {
                const items = profile.skillsJson?.[group.key] || [];
                return (
                  <div
                    key={group.key}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {group.title}
                    </p>
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-400">No entries yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {items.map((sk) => (
                          <span
                            key={sk.name}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                          >
                            {sk.name}
                            <span className="text-[10px] text-teal-600 dark:text-teal-400">
                              · {sk.proficiency}
                            </span>
                            {!isPublicPreview && isEditMode && (
                              <button
                                type="button"
                                onClick={() => {
                                  const curr = profile.skillsJson!;
                                  updateField('skillsJson', {
                                    ...curr,
                                    [group.key]: items.filter((x) => x.name !== sk.name),
                                  });
                                }}
                                className="text-rose-500 cursor-pointer"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. PORTFOLIO */}
        {activeSection === 'portfolio' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                5. Portfolio Projects
              </h4>
              {!isPublicPreview && isEditMode && (
                <button
                  type="button"
                  onClick={() =>
                    updateField('portfolioJson', [
                      ...(profile.portfolioJson || []),
                      {
                        id: `proj-${Date.now()}`,
                        title: 'New Campus Project',
                        description: '',
                        technologies: [],
                        githubUrl: '',
                        liveUrl: '',
                        contributions: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              )}
            </div>

            {profile.portfolioJson.length === 0 ? (
              <p className="text-xs text-slate-400">No portfolio projects added yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.portfolioJson.map((proj, idx) => (
                  <div
                    key={proj.id || idx}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-[#131C31]"
                  >
                    {!isPublicPreview && isEditMode ? (
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            value={proj.title}
                            onChange={(e) => {
                              const next = [...profile.portfolioJson];
                              next[idx] = { ...proj, title: e.target.value };
                              updateField('portfolioJson', next);
                            }}
                            placeholder="Project Title"
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626] font-bold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'portfolioJson',
                                profile.portfolioJson.filter((_, i) => i !== idx),
                              )
                            }
                            className="p-1.5 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={proj.description}
                          onChange={(e) => {
                            const next = [...profile.portfolioJson];
                            next[idx] = { ...proj, description: e.target.value };
                            updateField('portfolioJson', next);
                          }}
                          placeholder="Project overview & your contributions..."
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={proj.githubUrl || ''}
                            onChange={(e) => {
                              const next = [...profile.portfolioJson];
                              next[idx] = { ...proj, githubUrl: e.target.value };
                              updateField('portfolioJson', next);
                            }}
                            placeholder="https://github.com/..."
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                          <input
                            value={proj.liveUrl || ''}
                            onChange={(e) => {
                              const next = [...profile.portfolioJson];
                              next[idx] = { ...proj, liveUrl: e.target.value };
                              updateField('portfolioJson', next);
                            }}
                            placeholder="https://demo.app"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                        </div>
                        <input
                          value={(proj.technologies || []).join(', ')}
                          onChange={(e) => {
                            const next = [...profile.portfolioJson];
                            next[idx] = {
                              ...proj,
                              technologies: e.target.value
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean),
                            };
                            updateField('portfolioJson', next);
                          }}
                          placeholder="React, NestJS, PostgreSQL"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                        />
                        <label className="inline-flex items-center gap-1.5 text-teal-600 font-semibold cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          {proj.screenshotUrl ? 'Screenshot attached ✓' : 'Upload Screenshot'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleUploadAsset('portfolio_screenshot', e.target.files?.[0], (res) => {
                                const next = [...profile.portfolioJson];
                                next[idx] = { ...proj, screenshotUrl: res.fileUrl };
                                updateField('portfolioJson', next);
                              })
                            }
                          />
                        </label>
                      </div>
                    ) : (
                      <>
                        <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                          {proj.title}
                        </h5>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {proj.description}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(proj.technologies || []).map((t) => (
                            <span
                              key={t}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-700"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs font-semibold pt-1">
                          {proj.githubUrl && (
                            <a
                              href={proj.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-teal-600"
                            >
                              GitHub <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {proj.liveUrl && (
                            <a
                              href={proj.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-teal-600 hover:underline"
                            >
                              Live Demo <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {proj.screenshotUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                void openOrDownloadAcademicFile(
                                  proj.screenshotUrl,
                                  `${proj.title}-preview.png`,
                                ).catch(() => {})
                              }
                              className="text-indigo-600 hover:underline cursor-pointer"
                            >
                              Screenshot ↗
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. EXPERIENCE */}
        {activeSection === 'experience' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                6. Experience (Internships, Freelance, Research &amp; Leadership)
              </h4>
              {!isPublicPreview && isEditMode && (
                <button
                  type="button"
                  onClick={() =>
                    updateField('experienceJson', [
                      ...(profile.experienceJson || []),
                      {
                        id: `exp-${Date.now()}`,
                        role: 'Software Engineering Intern',
                        organization: '',
                        type: 'Internship',
                        startDate: '2026-05',
                        endDate: '2026-07',
                        description: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              )}
            </div>

            {profile.experienceJson.length === 0 ? (
              <p className="text-xs text-slate-400">No experience entries added yet.</p>
            ) : (
              <div className="space-y-3">
                {profile.experienceJson.map((exp, idx) => (
                  <div
                    key={exp.id || idx}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-[#131C31] space-y-2 text-xs"
                  >
                    {!isPublicPreview && isEditMode ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            value={exp.role}
                            onChange={(e) => {
                              const next = [...profile.experienceJson];
                              next[idx] = { ...exp, role: e.target.value };
                              updateField('experienceJson', next);
                            }}
                            placeholder="Role / Position"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                          <input
                            value={exp.organization}
                            onChange={(e) => {
                              const next = [...profile.experienceJson];
                              next[idx] = { ...exp, organization: e.target.value };
                              updateField('experienceJson', next);
                            }}
                            placeholder="Company / Lab / Club"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                          <div className="flex gap-2">
                            <select
                              value={exp.type}
                              onChange={(e) => {
                                const next = [...profile.experienceJson];
                                next[idx] = {
                                  ...exp,
                                  type: e.target.value as ExperienceEntry['type'],
                                };
                                updateField('experienceJson', next);
                              }}
                              className="flex-1 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                            >
                              <option value="Internship">Internship</option>
                              <option value="Freelance">Freelance</option>
                              <option value="Research">Research</option>
                              <option value="Leadership">Leadership</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                updateField(
                                  'experienceJson',
                                  profile.experienceJson.filter((_, i) => i !== idx),
                                )
                              }
                              className="text-rose-500 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={exp.startDate}
                            onChange={(e) => {
                              const next = [...profile.experienceJson];
                              next[idx] = { ...exp, startDate: e.target.value };
                              updateField('experienceJson', next);
                            }}
                            placeholder="Start (e.g. May 2026)"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                          <input
                            value={exp.endDate}
                            onChange={(e) => {
                              const next = [...profile.experienceJson];
                              next[idx] = { ...exp, endDate: e.target.value };
                              updateField('experienceJson', next);
                            }}
                            placeholder="End (e.g. Present)"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={exp.description}
                          onChange={(e) => {
                            const next = [...profile.experienceJson];
                            next[idx] = { ...exp, description: e.target.value };
                            updateField('experienceJson', next);
                          }}
                          placeholder="Key impact and deliverables..."
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                        />
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                              {exp.role} · {exp.organization}
                            </h5>
                            <p className="text-[11px] text-slate-500">
                              {exp.startDate} – {exp.endDate || 'Present'}
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-bold">
                            {exp.type}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">{exp.description}</p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. ACHIEVEMENTS */}
        {activeSection === 'achievements' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                7. Achievements, Hackathons &amp; Certificates
              </h4>
              {!isPublicPreview && isEditMode && (
                <button
                  type="button"
                  onClick={() =>
                    updateField('achievementsJson', [
                      ...(profile.achievementsJson || []),
                      {
                        id: `ach-${Date.now()}`,
                        title: 'Hackathon Finalist',
                        category: 'Hackathon',
                        issuer: '',
                        date: '2026',
                        credentialUrl: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Achievement
                </button>
              )}
            </div>

            {profile.achievementsJson.length === 0 ? (
              <p className="text-xs text-slate-400">No achievements added yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {profile.achievementsJson.map((ach, idx) => (
                  <div
                    key={ach.id || idx}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-[#131C31] space-y-2 text-xs"
                  >
                    {!isPublicPreview && isEditMode ? (
                      <>
                        <div className="flex gap-2">
                          <input
                            value={ach.title}
                            onChange={(e) => {
                              const next = [...profile.achievementsJson];
                              next[idx] = { ...ach, title: e.target.value };
                              updateField('achievementsJson', next);
                            }}
                            placeholder="Achievement title"
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'achievementsJson',
                                profile.achievementsJson.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-rose-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <select
                            value={ach.category}
                            onChange={(e) => {
                              const next = [...profile.achievementsJson];
                              next[idx] = {
                                ...ach,
                                category: e.target.value as AchievementEntry['category'],
                              };
                              updateField('achievementsJson', next);
                            }}
                            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          >
                            <option value="Hackathon">Hackathon</option>
                            <option value="Award">Award</option>
                            <option value="Competition">Competition</option>
                            <option value="Certificate">Certificate</option>
                          </select>
                          <input
                            value={ach.issuer}
                            onChange={(e) => {
                              const next = [...profile.achievementsJson];
                              next[idx] = { ...ach, issuer: e.target.value };
                              updateField('achievementsJson', next);
                            }}
                            placeholder="Issuer"
                            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                          <input
                            value={ach.date}
                            onChange={(e) => {
                              const next = [...profile.achievementsJson];
                              next[idx] = { ...ach, date: e.target.value };
                              updateField('achievementsJson', next);
                            }}
                            placeholder="Year"
                            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                          />
                        </div>
                        <input
                          value={ach.credentialUrl || ''}
                          onChange={(e) => {
                            const next = [...profile.achievementsJson];
                            next[idx] = { ...ach, credentialUrl: e.target.value };
                            updateField('achievementsJson', next);
                          }}
                          placeholder="https://credential.link"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626]"
                        />
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                            {ach.category}
                          </span>
                          <span className="text-slate-400">{ach.date}</span>
                        </div>
                        <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                          {ach.title}
                        </h5>
                        <p className="text-slate-500">{ach.issuer}</p>
                        {ach.credentialUrl && (
                          <a
                            href={ach.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-teal-600 font-semibold hover:underline"
                          >
                            Verify Credential <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8. SOCIAL LINKS */}
        {activeSection === 'socials' && (
          <div className="space-y-4">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
              8. Social &amp; Coding Profiles
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {(
                [
                  ['linkedin', 'LinkedIn URL'],
                  ['github', 'GitHub URL'],
                  ['leetcode', 'LeetCode URL'],
                  ['codeforces', 'Codeforces URL'],
                  ['youtube', 'YouTube Channel'],
                  ['instagram', 'Instagram URL'],
                  ['website', 'Personal Portfolio Website'],
                ] as const
              ).map(([key, label]) => {
                const val = (profile.socialLinksJson?.[key] as string) || '';
                return (
                  <div key={key}>
                    <label className="block font-semibold mb-1">{label}</label>
                    {!isPublicPreview && isEditMode ? (
                      <input
                        value={val}
                        onChange={(e) =>
                          updateField('socialLinksJson', {
                            ...(profile.socialLinksJson || {}),
                            [key]: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                      />
                    ) : val ? (
                      <a
                        href={val}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 dark:text-teal-400 hover:underline break-all"
                      >
                        {val} <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ) : (
                      <p className="text-slate-400">Not added</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 9. CAREER & RESUME */}
        {activeSection === 'career' && (
          <div className="space-y-5 text-xs">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
              9. Career Preferences &amp; Resume
            </h4>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-[#131C31] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">
                  {profile.resumeFileName || 'Curriculum Vitae / Resume (PDF)'}
                </p>
                <p className="text-slate-500">
                  {profile.resumeUrl
                    ? 'Stored securely in PostgreSQL'
                    : 'Upload a PDF resume (max 10MB)'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {profile.resumeUrl && (!isPublicPreview || profile.allowResumeDownload) && (
                  <button
                    type="button"
                    onClick={() =>
                      void openOrDownloadAcademicFile(
                        profile.resumeUrl,
                        profile.resumeFileName || 'resume.pdf',
                      ).catch(() => toast.error('Unable to open resume PDF.'))
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-bold cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" /> Download Resume PDF
                  </button>
                )}
                {!isPublicPreview && (
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploadingKind === 'student_resume' ? 'Uploading...' : 'Upload PDF'}
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadAsset('student_resume', e.target.files?.[0])
                      }
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1">Availability</label>
                <select
                  disabled={isPublicPreview || !isEditMode}
                  value={profile.availability}
                  onChange={(e) => updateField('availability', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                >
                  <option value="OPEN_TO_OPPORTUNITIES">Open to Internships &amp; Jobs</option>
                  <option value="ACTIVELY_INTERVIEWING">Actively Interviewing</option>
                  <option value="FREELANCE_AVAILABLE">Available for Freelance</option>
                  <option value="NOT_AVAILABLE">Not Currently Looking</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Work Mode Preference</label>
                <select
                  disabled={isPublicPreview || !isEditMode}
                  value={profile.jobPreferencesJson?.workMode || 'Hybrid'}
                  onChange={(e) =>
                    updateField('jobPreferencesJson', {
                      ...(profile.jobPreferencesJson || {}),
                      workMode: e.target.value as 'Remote' | 'Hybrid' | 'On-site' | 'Flexible',
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                >
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                  <option value="Flexible">Flexible</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-semibold">Career Interests</label>
              <div className="flex flex-wrap gap-2">
                {(profile.careerInterests || []).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold"
                  >
                    {tag}
                    {!isPublicPreview && isEditMode && (
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'careerInterests',
                            profile.careerInterests.filter((t) => t !== tag),
                          )
                        }
                        className="text-rose-500 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {!isPublicPreview && isEditMode && (
                <div className="flex gap-2 max-w-sm">
                  <input
                    value={careerTagInput}
                    onChange={(e) => setCareerTagInput(e.target.value)}
                    placeholder="e.g. Backend Engineering, ML Systems"
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!careerTagInput.trim()) return;
                      updateField(
                        'careerInterests',
                        Array.from(
                          new Set([...(profile.careerInterests || []), careerTagInput.trim()]),
                        ),
                      );
                      setCareerTagInput('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 10. PRIVACY & SECURITY */}
        {activeSection === 'privacy' && (
          <div className="space-y-5 text-xs">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
              10. Privacy &amp; Document Security
            </h4>

            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
              <p className="text-emerald-900 dark:text-emerald-200 leading-relaxed">
                <strong>Hard Privacy Guarantee:</strong> Your University ID Card uploads, OCR data, and Enrollment Number are permanently locked from public profile endpoints and restricted strictly to you and verified campus admins.
              </p>
            </div>

            <div>
              <label className="block font-bold mb-1.5">Profile Visibility Scope</label>
              <select
                value={profile.profileVisibility}
                onChange={(e) =>
                  updateField(
                    'profileVisibility',
                    e.target.value as 'PUBLIC' | 'CAMPUS_ONLY' | 'PRIVATE',
                  )
                }
                className="w-full max-w-sm px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
              >
                <option value="PUBLIC">Public (Visible to verified network &amp; recruiters)</option>
                <option value="CAMPUS_ONLY">Campus Only (Same university students only)</option>
                <option value="PRIVATE">Private (Only visible to you)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['showContactDetails', 'Show Contact Details (Phone & Personal Email)'],
                  ['showAddress', 'Show Street Address & Hostel Details'],
                  ['showAcademicDetails', 'Show Branch, Semester & Degree Details'],
                  ['showCgpa', 'Show CGPA on Public Portfolio'],
                  ['allowResumeDownload', 'Allow Public Resume PDF Download'],
                  ['allowPublicPreview', 'Enable Shareable Public Profile View'],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#131C31] cursor-pointer"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {label}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(profile[field])}
                    onChange={(e) => updateField(field, e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                </label>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAll()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving Privacy Preferences...' : 'Save Security & Privacy Settings'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
