'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { UNIVERSAL_WORK_CATEGORIES } from '../../constants/workCategories';
import {
  ACHIEVEMENT_TYPE_OPTIONS,
  BANNER_PRESET_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  SKILL_CATEGORY_OPTIONS,
  SKILL_PROFICIENCY_OPTIONS,
  SOCIAL_PLATFORM_OPTIONS,
  isValidExternalProfileUrl,
  sanitizeExternalProfileUrl,
} from '../../constants/profileCatalog';
import { getApiErrorMessage, northstarService } from '../../services/northstar.service';
import { workflowV2Service } from '../../services/workflowV2.service';
import type {
  FreelancerCertificationItem,
  FreelancerEducationItem,
  FreelancerPortfolioProjectItem,
  FreelancerProfileCompleteness,
  FreelancerSkillItem,
  FreelancerSocialLink,
  FreelancerWorkHistoryItem,
  PublicTalentDetail,
} from '../../types/northstar.types';

type EditorTabId =
  | 'identity'
  | 'overview'
  | 'skills'
  | 'portfolio'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'links'
  | 'business'
  | 'privacy';

const EDITOR_TABS: Array<{
  id: EditorTabId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'identity', label: 'Identity & Banner', subtitle: 'Photo, cover, handle', icon: User },
  { id: 'overview', label: 'About & Story', subtitle: 'Bio, niche, tools', icon: Sparkles },
  { id: 'skills', label: 'Skills Matrix', subtitle: 'Proficiency & evidence', icon: Layers },
  { id: 'portfolio', label: 'Portfolio & Projects', subtitle: 'Case studies & demos', icon: FolderGit2 },
  { id: 'experience', label: 'Work History', subtitle: 'Jobs & internships', icon: Briefcase },
  { id: 'education', label: 'Education', subtitle: 'Campus & academics', icon: GraduationCap },
  { id: 'certifications', label: 'Certifications', subtitle: 'Awards & credentials', icon: Award },
  { id: 'links', label: 'Social & Web Links', subtitle: '24+ developer & design', icon: Link2 },
  { id: 'business', label: 'Rates & Resume', subtitle: 'Availability & CV', icon: Wallet },
  { id: 'privacy', label: 'Visibility & Publish', subtitle: 'Public, campus, private', icon: Lock },
];

export function FreelancerProfileEditor({
  onSaved,
}: {
  onSaved?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingRole, setUploadingRole] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTabId>('identity');

  // Account context (read-only verification facts)
  const [userId, setUserId] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [universityInfo, setUniversityInfo] = useState<{
    id: string;
    name: string;
    shortCode: string;
  } | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [completeness, setCompleteness] = useState<FreelancerProfileCompleteness | null>(null);

  // 1. Personal Identity & Appearance
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerPreset, setBannerPreset] = useState('obsidian-lime');
  const [bannerFocalY, setBannerFocalY] = useState(50);
  const [displayName, setDisplayName] = useState('');
  const [profileSlug, setProfileSlug] = useState('');
  const [headline, setHeadline] = useState('');
  const [shortIntro, setShortIntro] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState<string>(UNIVERSAL_WORK_CATEGORIES[0]);
  const [experienceLevel, setExperienceLevel] = useState<'ENTRY' | 'INTERMEDIATE' | 'EXPERT'>('INTERMEDIATE');
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('India');
  const [timezone, setTimezone] = useState('Asia/Kolkata (IST)');
  const [languagesText, setLanguagesText] = useState('English');

  // 2. Professional Overview
  const [bio, setBio] = useState('');
  const [mainSpecialization, setMainSpecialization] = useState('');
  const [secondarySpecialization, setSecondarySpecialization] = useState('');
  const [yearsExperience, setYearsExperience] = useState('1');
  const [industriesText, setIndustriesText] = useState('');
  const [workTypesText, setWorkTypesText] = useState('MVP Build, Full-Stack Delivery, UI Redesign');
  const [toolsText, setToolsText] = useState('TypeScript, Flutter, Figma, PostgreSQL');
  const [achievementsSummary, setAchievementsSummary] = useState('');
  const [differentiators, setDifferentiators] = useState('');
  const [servicesOfferedSummary, setServicesOfferedSummary] = useState('');

  // 3. Structured Skills
  const [skillsList, setSkillsList] = useState<FreelancerSkillItem[]>([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState(SKILL_CATEGORY_OPTIONS[0]);
  const [newSkillLevel, setNewSkillLevel] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'>('INTERMEDIATE');
  const [newSkillYears, setNewSkillYears] = useState('2');
  const [newSkillEvidence, setNewSkillEvidence] = useState('');

  // 4. Portfolio Projects (persisted in PortfolioProject table)
  const [portfolioProjects, setPortfolioProjects] = useState<FreelancerPortfolioProjectItem[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projRole, setProjRole] = useState('');
  const [projType, setProjType] = useState('FREELANCE');
  const [projCategory, setProjCategory] = useState<string>(UNIVERSAL_WORK_CATEGORIES[0]);
  const [projSummary, setProjSummary] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projProblem, setProjProblem] = useState('');
  const [projSolution, setProjSolution] = useState('');
  const [projOutcome, setProjOutcome] = useState('');
  const [projCoverUrl, setProjCoverUrl] = useState('');
  const [projGithub, setProjGithub] = useState('');
  const [projDemo, setProjDemo] = useState('');
  const [projVideo, setProjVideo] = useState('');
  const [projFigma, setProjFigma] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projDuration, setProjDuration] = useState('');
  const [projPinned, setProjPinned] = useState(true);
  const [projSaving, setProjSaving] = useState(false);

  // 5. Work Experience
  const [workHistory, setWorkHistory] = useState<FreelancerWorkHistoryItem[]>([]);
  const [expCompany, setExpCompany] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expType, setExpType] = useState(EMPLOYMENT_TYPE_OPTIONS[0]);
  const [expLocation, setExpLocation] = useState('');
  const [expWorkMode, setExpWorkMode] = useState<'Remote' | 'Hybrid' | 'On-site'>('Remote');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [expCurrent, setExpCurrent] = useState(false);
  const [expResp, setExpResp] = useState('');
  const [expAch, setExpAch] = useState('');
  const [expTech, setExpTech] = useState('');
  const [expUrl, setExpUrl] = useState('');

  // 6. Education
  const [educationList, setEducationList] = useState<FreelancerEducationItem[]>([]);
  const [eduInst, setEduInst] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduDept, setEduDept] = useState('');
  const [eduStart, setEduStart] = useState('');
  const [eduGrad, setEduGrad] = useState('');
  const [eduCoursework, setEduCoursework] = useState('');
  const [eduAch, setEduAch] = useState('');

  // 7. Certifications & Achievements
  const [certifications, setCertifications] = useState<FreelancerCertificationItem[]>([]);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certType, setCertType] = useState('CERTIFICATION');
  const [certDate, setCertDate] = useState('');
  const [certCredId, setCertCredId] = useState('');
  const [certCredUrl, setCertCredUrl] = useState('');
  const [certAttachmentUrl, setCertAttachmentUrl] = useState('');
  const [certSkills, setCertSkills] = useState('');

  // 8. Social & External Links
  const [socialLinks, setSocialLinks] = useState<FreelancerSocialLink[]>([]);
  const [linkPlatform, setLinkPlatform] = useState('github');
  const [linkLabel, setLinkLabel] = useState('GitHub');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkHandle, setLinkHandle] = useState('');

  // 9. Business Preferences & Resume
  const [availability, setAvailability] = useState<'AVAILABLE' | 'FULL_TIME' | 'PART_TIME' | 'UNAVAILABLE'>('AVAILABLE');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [hourlyRateMajor, setHourlyRateMajor] = useState('1200');
  const [minBudgetMajor, setMinBudgetMajor] = useState('2500');
  const [workPreference, setWorkPreference] = useState<'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY'>('REMOTE');
  const [employmentPref, setEmploymentPref] = useState<'FREELANCE' | 'PART_TIME' | 'FULL_TIME' | 'INTERNSHIP' | 'CONTRACT'>('FREELANCE');
  const [weeklyHours, setWeeklyHours] = useState('25');
  const [earliestStartDate, setEarliestStartDate] = useState('Immediately');
  const [preferredDuration, setPreferredDuration] = useState('1–3 months');
  const [preferredClientType, setPreferredClientType] = useState('Startups, SaaS & Campus Teams');
  const [resumeUrl, setResumeUrl] = useState('');
  const [allowResumeDownload, setAllowResumeDownload] = useState(true);

  // 10. Visibility & Privacy
  const [profileVisibility, setProfileVisibility] = useState<'PUBLIC' | 'CAMPUS_ONLY' | 'PRIVATE'>('PUBLIC');
  const [isPublished, setIsPublished] = useState(true);
  const [showLocation, setShowLocation] = useState(true);
  const [showSocialLinks, setShowSocialLinks] = useState(true);
  const [showAvailabilityBadge, setShowAvailabilityBadge] = useState(true);
  const [showUniversityBadge, setShowUniversityBadge] = useState(true);
  const [sectionVisibility, setSectionVisibility] = useState<Record<string, boolean>>({
    overview: true,
    skills: true,
    portfolio: true,
    experience: true,
    education: true,
    certifications: true,
    services: true,
    reviews: true,
    socialLinks: true,
  });

  const hydrate = useCallback(async () => {
    try {
      const data = await northstarService.getMyProfiles();
      setUserId(data.id);
      setUsername(data.username || '');
      setFullName(data.fullName || '');
      setAvatarUrl(data.avatarUrl || '');
      setUniversityInfo(data.university || null);
      setIsEmailVerified(Boolean(data.isEmailVerified));
      setCompleteness(data.completeness || null);

      const fp = (data.freelancerProfile || {}) as Partial<PublicTalentDetail>;
      setDisplayName(fp.displayName || data.fullName || '');
      setProfileSlug(fp.profileSlug || data.username || '');
      setBannerUrl(fp.bannerUrl || '');
      setBannerPreset(fp.bannerPreset || 'obsidian-lime');
      setBannerFocalY(typeof fp.bannerFocalY === 'number' ? fp.bannerFocalY : 50);
      setLocation(fp.location || '');
      setCountry(fp.country || 'India');
      setTimezone(fp.timezone || 'Asia/Kolkata (IST)');
      setShortIntro(fp.shortIntro || '');
      setPrimaryCategory(fp.primaryCategory || UNIVERSAL_WORK_CATEGORIES[0]);
      setHeadline(fp.headline || '');
      setBio(fp.bio || data.bio || '');
      setMainSpecialization(fp.mainSpecialization || '');
      setSecondarySpecialization(fp.secondarySpecialization || '');
      setYearsExperience(String(fp.yearsExperience ?? 1));
      setIndustriesText(Array.isArray(fp.preferredIndustries) ? fp.preferredIndustries.join(', ') : '');
      setWorkTypesText(Array.isArray(fp.workTypes) && fp.workTypes.length ? fp.workTypes.join(', ') : 'MVP Build, Full-Stack Delivery');
      setToolsText(Array.isArray(fp.tools) && fp.tools.length ? fp.tools.join(', ') : '');
      setAchievementsSummary(fp.achievementsSummary || '');
      setDifferentiators(fp.differentiators || '');
      setServicesOfferedSummary(fp.servicesOfferedSummary || '');

      const structuredSkills = Array.isArray(fp.skillsDetailJson)
        ? (fp.skillsDetailJson as FreelancerSkillItem[])
        : (Array.isArray(fp.skills) ? (fp.skills as string[]) : []).map((name) => ({
            name,
            category: 'General',
            proficiency: 'INTERMEDIATE' as const,
            yearsUsed: 2,
            featured: true,
          }));
      setSkillsList(structuredSkills);

      setWorkHistory(Array.isArray(fp.workHistory) ? (fp.workHistory as FreelancerWorkHistoryItem[]) : []);
      setEducationList(Array.isArray(fp.education) ? (fp.education as FreelancerEducationItem[]) : []);
      setCertifications(Array.isArray(fp.certificationsJson) ? (fp.certificationsJson as FreelancerCertificationItem[]) : []);
      setSocialLinks(Array.isArray(fp.socialLinksJson) ? (fp.socialLinksJson as FreelancerSocialLink[]) : []);

      setAvailability((fp.availability as typeof availability) || 'AVAILABLE');
      setExperienceLevel((fp.experienceLevel as typeof experienceLevel) || 'INTERMEDIATE');
      setCurrency(fp.currency === 'USD' ? 'USD' : 'INR');
      setHourlyRateMajor(String(Math.round((fp.hourlyRateMinor || 120000) / 100)));
      setMinBudgetMajor(String(Math.round((fp.minBudgetMinor || 0) / 100)));
      setWorkPreference((fp.workPreference as typeof workPreference) || 'REMOTE');
      setEmploymentPref((fp.employmentPref as typeof employmentPref) || 'FREELANCE');
      setWeeklyHours(String(fp.weeklyHours ?? 25));
      setEarliestStartDate(fp.earliestStartDate || 'Immediately');
      setPreferredDuration(fp.preferredDuration || '1–3 months');
      setPreferredClientType(fp.preferredClientType || 'Startups & Campus Builders');
      setLanguagesText(Array.isArray(fp.languages) && fp.languages.length ? fp.languages.join(', ') : 'English');
      setResumeUrl(fp.resumeUrl || '');
      setAllowResumeDownload(fp.allowResumeDownload !== false);

      setProfileVisibility(fp.profileVisibility || 'PUBLIC');
      setIsPublished(fp.isPublished !== false);
      setShowLocation(fp.showLocation !== false);
      setShowSocialLinks(fp.showSocialLinks !== false);
      setShowAvailabilityBadge(fp.showAvailabilityBadge !== false);
      setShowUniversityBadge(fp.showUniversityBadge !== false);
      if (fp.sectionVisibilityJson && typeof fp.sectionVisibilityJson === 'object') {
        setSectionVisibility((prev) => ({ ...prev, ...(fp.sectionVisibilityJson as Record<string, boolean>) }));
      }

      if (Array.isArray(data.portfolioProjects)) {
        setPortfolioProjects(data.portfolioProjects);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load full profile details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (!cancelled) {
        await hydrate();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hydrate]);

  const publicProfilePath = useMemo(() => {
    const handle = (profileSlug || username || userId).trim();
    return handle ? `/u/${encodeURIComponent(handle)}` : '/workspace/profile';
  }, [profileSlug, username, userId]);

  const handleUploadFile = async (
    file: File | undefined,
    mediaRole: 'avatar' | 'banner' | 'portfolio' | 'certificate' | 'resume',
    onSuccess: (url: string) => void,
  ) => {
    if (!file) return;
    setUploadingRole(mediaRole);
    try {
      const uploaded = await northstarService.uploadProfileMedia(file, mediaRole);
      onSuccess(uploaded.fileUrl);
      toast.success(`Uploaded ${file.name}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'File upload failed.'));
    } finally {
      setUploadingRole(null);
    }
  };

  const persistProfile = async (overridePublish?: boolean) => {
    if (headline.trim().length < 3) {
      toast.error('Please enter a professional headline (at least 3 characters).');
      setActiveTab('identity');
      return;
    }
    const nextPublished = overridePublish ?? isPublished;
    setSaving(true);
    try {
      const splitCsv = (val: string) =>
        val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const saved = await northstarService.upsertFreelancerProfile({
        displayName: displayName.trim() || fullName.trim(),
        profileSlug: profileSlug.trim() || undefined,
        avatarUrl: avatarUrl.trim(),
        bannerUrl: bannerUrl.trim(),
        bannerPreset,
        bannerFocalY,
        location: location.trim(),
        country: country.trim(),
        timezone: timezone.trim(),
        shortIntro: shortIntro.trim(),
        primaryCategory,
        headline: headline.trim(),
        bio: bio.trim(),
        mainSpecialization: mainSpecialization.trim(),
        secondarySpecialization: secondarySpecialization.trim(),
        yearsExperience: Number(yearsExperience) || 0,
        preferredIndustries: splitCsv(industriesText),
        workTypes: splitCsv(workTypesText),
        tools: splitCsv(toolsText),
        achievementsSummary: achievementsSummary.trim(),
        differentiators: differentiators.trim(),
        servicesOfferedSummary: servicesOfferedSummary.trim(),
        hourlyRateMinor: Math.max(0, Math.round((Number(hourlyRateMajor) || 0) * 100)),
        currency,
        availability,
        experienceLevel,
        workPreference,
        employmentPref,
        minBudgetMinor: Math.max(0, Math.round((Number(minBudgetMajor) || 0) * 100)),
        weeklyHours: Number(weeklyHours) || 20,
        earliestStartDate: earliestStartDate.trim(),
        preferredDuration: preferredDuration.trim(),
        preferredClientType: preferredClientType.trim(),
        languages: splitCsv(languagesText),
        skills: skillsList.map((s) => s.name),
        skillsDetailJson: skillsList,
        workHistory,
        education: educationList,
        certificationsJson: certifications,
        socialLinksJson: socialLinks,
        resumeUrl: resumeUrl.trim(),
        allowResumeDownload,
        profileVisibility,
        isPublished: nextPublished,
        sectionVisibilityJson: sectionVisibility,
        showLocation,
        showSocialLinks,
        showAvailabilityBadge,
        showUniversityBadge,
      });

      setIsPublished(nextPublished);
      if (saved && typeof saved === 'object' && 'completeness' in saved) {
        setCompleteness((saved as { completeness: FreelancerProfileCompleteness }).completeness);
      }
      toast.success(nextPublished ? 'Profile saved & published live!' : 'Profile draft saved.');
      onSaved?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save profile changes.'));
    } finally {
      setSaving(false);
    }
  };

  const resetProjectForm = () => {
    setEditingProjectId(null);
    setProjTitle('');
    setProjRole('');
    setProjType('FREELANCE');
    setProjCategory(UNIVERSAL_WORK_CATEGORIES[0]);
    setProjSummary('');
    setProjDesc('');
    setProjProblem('');
    setProjSolution('');
    setProjOutcome('');
    setProjCoverUrl('');
    setProjGithub('');
    setProjDemo('');
    setProjVideo('');
    setProjFigma('');
    setProjStack('');
    setProjDuration('');
    setProjPinned(true);
  };

  const handleSaveProject = async () => {
    if (!projTitle.trim() || !projDesc.trim()) {
      toast.error('Project title and description are required.');
      return;
    }
    setProjSaving(true);
    try {
      const payload = {
        title: projTitle.trim(),
        role: projRole.trim() || undefined,
        projectType: projType,
        category: projCategory,
        summary: projSummary.trim() || undefined,
        description: projDesc.trim(),
        problem: projProblem.trim() || undefined,
        solution: projSolution.trim() || undefined,
        outcome: projOutcome.trim() || undefined,
        coverImageUrl: projCoverUrl.trim() || undefined,
        githubUrl: projGithub.trim() || undefined,
        liveDemoUrl: projDemo.trim() || undefined,
        videoUrl: projVideo.trim() || undefined,
        figmaUrl: projFigma.trim() || undefined,
        techStack: projStack
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        durationText: projDuration.trim() || undefined,
        isPinned: projPinned,
      };

      if (editingProjectId) {
        const updated = await northstarService.updatePortfolioProject(editingProjectId, payload);
        setPortfolioProjects((prev) =>
          prev.map((p) => (p.id === editingProjectId ? updated : p)),
        );
        toast.success('Portfolio case study updated.');
      } else {
        const created = await workflowV2Service.createPortfolio(payload);
        setPortfolioProjects((prev) => [created as unknown as FreelancerPortfolioProjectItem, ...prev]);
        toast.success('Portfolio case study published to your showcase.');
      }
      resetProjectForm();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save portfolio project.'));
    } finally {
      setProjSaving(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await workflowV2Service.deletePortfolio(id);
      setPortfolioProjects((prev) => prev.filter((p) => p.id !== id));
      if (editingProjectId === id) resetProjectForm();
      toast.success('Removed project from showcase.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete portfolio project.'));
    }
  };

  const activePreset =
    BANNER_PRESET_OPTIONS.find((b) => b.id === bannerPreset) ?? BANNER_PRESET_OPTIONS[0];

  if (loading) {
    return (
      <div className="ns-studio-card rounded-3xl p-12 flex items-center justify-center gap-3 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-[#0F9D68]" />
        Loading your Northstar Professional Profile workspace...
      </div>
    );
  }

  const scorePct = completeness?.score ?? 25;

  return (
    <div className="space-y-5">
      {/* Sticky Command Header */}
      <div className="ns-studio-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-2.5 py-0.5 text-[11px] font-semibold text-[#D4FF52]">
              <Sparkles className="h-3 w-3" />
              Northstar Studio Profile
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isPublished
                  ? 'bg-[#DCFCEB] text-[#0F6E4A]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isPublished ? `Live · ${profileVisibility}` : 'Saved as Draft'}
            </span>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {scorePct}% Complete
            </span>
          </div>
          <h2 className="font-serif text-xl font-semibold text-[#0F1D2E] dark:text-white">
            Professional Freelancer Profile &amp; Portfolio Editor
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Build a complete portfolio with cover banner, rich bio, structured skills, case studies, work history, credentials, and 24+ social links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const url =
                typeof window !== 'undefined'
                  ? `${window.location.origin}${publicProfilePath}`
                  : publicProfilePath;
              await navigator.clipboard?.writeText(url);
              toast.success('Public portfolio URL copied!');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy URL
          </button>
          <Link
            href={publicProfilePath}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            View Public Portfolio
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => void persistProfile(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0F1D2E] dark:border-slate-600 px-4 py-2 text-xs font-semibold text-[#0F1D2E] dark:text-white hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void persistProfile(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] hover:bg-black px-5 py-2 text-xs font-semibold text-[#D4FF52] disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            Save &amp; Publish
          </button>
        </div>
      </div>

      {/* 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Section Nav */}
        <aside className="xl:col-span-3 ns-studio-card rounded-3xl p-3 space-y-1">
          {EDITOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#101010] text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    active ? 'bg-[#D4FF52] text-[#101010]' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold truncate">{tab.label}</span>
                  <span
                    className={`block text-[10px] truncate ${
                      active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tab.subtitle}
                  </span>
                </span>
              </button>
            );
          })}

          <div className="mt-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Profile strength</span>
              <span className="text-[#0F9D68] tabular-nums">{scorePct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F9D68] transition-all"
                style={{ width: `${scorePct}%` }}
              />
            </div>
            <Link
              href="/settings/security"
              className="block text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white pt-1"
            >
              Passwords, MFA &amp; KYC live in Security Settings →
            </Link>
          </div>
        </aside>

        {/* Central Active Section Form */}
        <section className="xl:col-span-6 ns-studio-card rounded-3xl p-6 space-y-5">
          {activeTab === 'identity' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Personal Identity &amp; Banner Appearance
                </h3>
                <p className="text-xs text-slate-500">
                  Upload your cover banner and photo, pick a studio preset, and configure your public URL handle.
                </p>
              </div>

              {/* Banner Preview + Controls */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <div className={`relative h-40 w-full ${!bannerUrl ? activePreset.gradientClass : 'bg-slate-900'}`}>
                  {bannerUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bannerUrl}
                      alt="Profile cover banner"
                      className="h-full w-full object-cover"
                      style={{ objectPosition: `50% ${bannerFocalY}%` }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute right-3 bottom-3 flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-900 cursor-pointer shadow-sm">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingRole === 'banner' ? 'Uploading...' : 'Upload Banner'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadFile(e.target.files?.[0], 'banner', setBannerUrl)
                        }
                      />
                    </label>
                    {bannerUrl && (
                      <button
                        type="button"
                        onClick={() => setBannerUrl('')}
                        className="rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-4 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CircleAvatar
                      src={avatarUrl || null}
                      name={displayName || fullName || 'User'}
                      sizeClass="h-14 w-14 text-base"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-[11px] font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900">
                          <ImageIcon className="h-3 w-3" />
                          {uploadingRole === 'avatar' ? 'Uploading...' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleUploadFile(e.target.files?.[0], 'avatar', setAvatarUrl)
                            }
                          />
                        </label>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            className="text-[11px] text-rose-600 font-medium cursor-pointer"
                          >
                            Use Initials Fallback
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">JPG, PNG, or WebP · initials fallback always enabled</p>
                    </div>
                  </div>
                  {bannerUrl && (
                    <label className="flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      <span>Crop vertical position ({bannerFocalY}%)</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={bannerFocalY}
                        onChange={(e) => setBannerFocalY(Number(e.target.value))}
                        className="w-28 accent-[#0F9D68]"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Studio Banner Presets */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Studio Banner Presets
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {BANNER_PRESET_OPTIONS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setBannerPreset(preset.id);
                        setBannerUrl('');
                      }}
                      className={`rounded-xl p-1.5 border text-left transition cursor-pointer ${
                        bannerPreset === preset.id && !bannerUrl
                          ? 'border-[#101010] ring-2 ring-[#D4FF52]'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className={`h-7 w-full rounded-lg ${preset.gradientClass}`} />
                      <span className="mt-1 block truncate text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Display name *</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Unique profile URL (/u/slug) *</span>
                  <input
                    type="text"
                    value={profileSlug}
                    onChange={(e) => setProfileSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))}
                    placeholder="your-handle"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium">
                <span>Professional headline *</span>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Full-Stack Next.js, NestJS & Flutter Architect"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium">
                <span>Short introduction (1–2 sentences shown in cards)</span>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={shortIntro}
                  onChange={(e) => setShortIntro(e.target.value)}
                  placeholder="Helping founders ship reliable web and mobile products on clean escrow milestones."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Primary category</span>
                  <select
                    value={primaryCategory}
                    onChange={(e) => setPrimaryCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {UNIVERSAL_WORK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Experience level</span>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as 'ENTRY' | 'INTERMEDIATE' | 'EXPERT')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="ENTRY">Entry / Student Builder</option>
                    <option value="INTERMEDIATE">Intermediate Specialist</option>
                    <option value="EXPERT">Senior / Expert</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>City / State</span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Bengaluru, Karnataka"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Country</span>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Time zone</span>
                  <input
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium">
                <span>Languages spoken (comma-separated)</span>
                <input
                  type="text"
                  value={languagesText}
                  onChange={(e) => setLanguagesText(e.target.value)}
                  placeholder="English, Hindi"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </label>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Professional Overview &amp; Positioning
                </h3>
                <p className="text-xs text-slate-500">
                  Explain your core craft, specializations, tools, differentiators, and what clients can hire you for.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Main specialization</span>
                  <input
                    type="text"
                    value={mainSpecialization}
                    onChange={(e) => setMainSpecialization(e.target.value)}
                    placeholder="Full-Stack SaaS"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Secondary specialization</span>
                  <input
                    type="text"
                    value={secondarySpecialization}
                    onChange={(e) => setSecondarySpecialization(e.target.value)}
                    placeholder="Flutter Mobile Apps"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Years of experience</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Detailed About Me ({bio.length}/8000)</span>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setBio((v) => `${v}${v ? '\n' : ''}• `)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-50 cursor-pointer"
                    >
                      + Bullet
                    </button>
                    <button
                      type="button"
                      onClick={() => setBio((v) => `${v}${v ? '\n' : ''}1. `)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-50 cursor-pointer"
                    >
                      1. List
                    </button>
                    <button
                      type="button"
                      onClick={() => setBio((v) => `${v}**highlight**`)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      B
                    </button>
                  </div>
                </div>
                <textarea
                  rows={6}
                  maxLength={8000}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your engineering approach, past results, communication cadence, and how you partner with clients..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Preferred industries (comma-separated)</span>
                  <input
                    type="text"
                    value={industriesText}
                    onChange={(e) => setIndustriesText(e.target.value)}
                    placeholder="EdTech, FinTech, AI Tools, SaaS"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Preferred work types (comma-separated)</span>
                  <input
                    type="text"
                    value={workTypesText}
                    onChange={(e) => setWorkTypesText(e.target.value)}
                    placeholder="MVP Build, API Integration, UI Audit"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium">
                <span>Tools &amp; platforms used daily (comma-separated)</span>
                <input
                  type="text"
                  value={toolsText}
                  onChange={(e) => setToolsText(e.target.value)}
                  placeholder="VS Code, Figma, Docker, PostgreSQL, Firebase, Vercel"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium">
                <span>Key career or student achievements</span>
                <textarea
                  rows={2}
                  value={achievementsSummary}
                  onChange={(e) => setAchievementsSummary(e.target.value)}
                  placeholder="Shipped 6 client platforms with 100% milestone approval, Smart India Hackathon finalist..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>What makes you different?</span>
                  <textarea
                    rows={3}
                    value={differentiators}
                    onChange={(e) => setDifferentiators(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>What clients can hire you for</span>
                  <textarea
                    rows={3}
                    value={servicesOfferedSummary}
                    onChange={(e) => setServicesOfferedSummary(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
                  />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Structured Skills &amp; Expertise Manager ({skillsList.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Tag each skill by category, proficiency, years used, and optional project evidence URL.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="Skill name (e.g., React, Flutter, Premiere Pro)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <select
                    value={newSkillCategory}
                    onChange={(e) => setNewSkillCategory(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {SKILL_CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(e.target.value as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {SKILL_PROFICIENCY_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={newSkillYears}
                    onChange={(e) => setNewSkillYears(e.target.value)}
                    placeholder="Years used"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={newSkillEvidence}
                    onChange={(e) => setNewSkillEvidence(e.target.value)}
                    placeholder="Evidence URL (optional)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const clean = newSkillName.trim();
                    if (!clean) {
                      toast.error('Enter a skill name first.');
                      return;
                    }
                    if (skillsList.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
                      toast.error('That skill is already added.');
                      return;
                    }
                    setSkillsList((prev) => [
                      ...prev,
                      {
                        name: clean,
                        category: newSkillCategory,
                        proficiency: newSkillLevel,
                        yearsUsed: Number(newSkillYears) || 1,
                        lastUsedYear: new Date().getFullYear(),
                        featured: prev.filter((x) => x.featured).length < 6,
                        evidenceUrl: isValidExternalProfileUrl(newSkillEvidence)
                          ? newSkillEvidence.trim()
                          : undefined,
                      },
                    ]);
                    setNewSkillName('');
                    setNewSkillEvidence('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Skill
                </button>
              </div>

              {skillsList.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-300 rounded-2xl">
                  Add your top skills above to showcase them on your public portfolio.
                </p>
              ) : (
                <div className="space-y-2">
                  {skillsList.map((skill, idx) => (
                    <div
                      key={`${skill.name}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{skill.name}</span>
                          <span className="rounded-full bg-[#DCFCEB] px-2 py-0.5 text-[10px] font-semibold text-[#0F6E4A]">
                            {skill.proficiency}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {skill.category} · {skill.yearsUsed} yr{skill.yearsUsed === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSkillsList((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, featured: !item.featured } : item,
                              ),
                            )
                          }
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                            skill.featured
                              ? 'bg-[#D4FF52] text-[#101010]'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {skill.featured ? '★ Top Skill' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSkillsList((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-600 p-1 hover:bg-rose-50 rounded-lg cursor-pointer"
                          aria-label={`Remove ${skill.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'portfolio' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Portfolio Projects &amp; Case Studies ({portfolioProjects.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Publish unlimited projects with cover images, Problem/Solution/Outcome notes, GitHub repos, Figma links, and live demos.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    {editingProjectId ? 'Editing Case Study' : 'New Case Study'}
                  </span>
                  {editingProjectId && (
                    <button
                      type="button"
                      onClick={resetProjectForm}
                      className="text-xs text-slate-500 hover:underline cursor-pointer"
                    >
                      Cancel edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="Project title *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={projRole}
                    onChange={(e) => setProjRole(e.target.value)}
                    placeholder="Your role (e.g., Lead Full-Stack Dev)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={projType}
                    onChange={(e) => setProjType(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="FREELANCE">Freelance Client</option>
                    <option value="PERSONAL">Personal Project</option>
                    <option value="ACADEMIC">Academic / Campus</option>
                    <option value="OPEN_SOURCE">Open Source</option>
                    <option value="INTERNSHIP">Internship</option>
                  </select>
                  <select
                    value={projCategory}
                    onChange={(e) => setProjCategory(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {UNIVERSAL_WORK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={projDuration}
                    onChange={(e) => setProjDuration(e.target.value)}
                    placeholder="Duration (e.g., 4 weeks)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <input
                  type="text"
                  value={projSummary}
                  onChange={(e) => setProjSummary(e.target.value)}
                  placeholder="One-line elevator summary"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />

                <textarea
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Detailed description of what you built *"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <textarea
                    rows={2}
                    value={projProblem}
                    onChange={(e) => setProjProblem(e.target.value)}
                    placeholder="Problem solved"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={projSolution}
                    onChange={(e) => setProjSolution(e.target.value)}
                    placeholder="Technical solution"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={projOutcome}
                    onChange={(e) => setProjOutcome(e.target.value)}
                    placeholder="Measured outcome"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="url"
                    value={projGithub}
                    onChange={(e) => setProjGithub(e.target.value)}
                    placeholder="GitHub repo URL (https://...)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={projDemo}
                    onChange={(e) => setProjDemo(e.target.value)}
                    placeholder="Live demo URL (https://...)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={projFigma}
                    onChange={(e) => setProjFigma(e.target.value)}
                    placeholder="Figma design URL (optional)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={projVideo}
                    onChange={(e) => setProjVideo(e.target.value)}
                    placeholder="Video walkthrough URL (optional)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={projStack}
                    onChange={(e) => setProjStack(e.target.value)}
                    placeholder="Tech stack (comma-separated: Next.js, NestJS, Prisma)"
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-[11px] font-semibold cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingRole === 'portfolio' ? 'Uploading...' : projCoverUrl ? 'Cover Ready ✓' : 'Upload Thumbnail'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadFile(e.target.files?.[0], 'portfolio', setProjCoverUrl)
                      }
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={projPinned}
                      onChange={(e) => setProjPinned(e.target.checked)}
                    />
                    Pin to featured top row
                  </label>
                  <button
                    type="button"
                    disabled={projSaving}
                    onClick={() => void handleSaveProject()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52] disabled:opacity-50 cursor-pointer"
                  >
                    {projSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                    {editingProjectId ? 'Update Project' : 'Publish Project'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {portfolioProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-2"
                  >
                    {proj.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proj.coverImageUrl}
                        alt={proj.title}
                        className="h-28 w-full rounded-xl object-cover"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{proj.title}</p>
                        <p className="text-[11px] text-slate-500">{proj.category} · {proj.projectType || 'FREELANCE'}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProjectId(proj.id);
                            setProjTitle(proj.title);
                            setProjRole(proj.role || '');
                            setProjType(proj.projectType || 'FREELANCE');
                            setProjCategory(proj.category || UNIVERSAL_WORK_CATEGORIES[0]);
                            setProjSummary(proj.summary || '');
                            setProjDesc(proj.description || '');
                            setProjProblem(proj.problem || '');
                            setProjSolution(proj.solution || '');
                            setProjOutcome(proj.outcome || '');
                            setProjCoverUrl(proj.coverImageUrl || '');
                            setProjGithub(proj.githubUrl || '');
                            setProjDemo(proj.liveDemoUrl || '');
                            setProjVideo(proj.videoUrl || '');
                            setProjFigma(proj.figmaUrl || '');
                            setProjStack((proj.techStack || []).join(', '));
                            setProjDuration(proj.durationText || '');
                            setProjPinned(proj.isPinned);
                          }}
                          className="text-[11px] font-semibold text-[#0F9D68] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProject(proj.id)}
                          className="text-rose-600 p-1 cursor-pointer"
                          aria-label={`Delete ${proj.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Work Experience &amp; Internships ({workHistory.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Add internships, freelance contracts, open-source teams, or full-time engineering roles.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Role / Title *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={expCompany}
                    onChange={(e) => setExpCompany(e.target.value)}
                    placeholder="Organization / Company *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={expType}
                    onChange={(e) => setExpType(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <select
                    value={expWorkMode}
                    onChange={(e) => setExpWorkMode(e.target.value as 'Remote' | 'Hybrid' | 'On-site')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                  <input
                    type="text"
                    value={expLocation}
                    onChange={(e) => setExpLocation(e.target.value)}
                    placeholder="Location"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                  <input
                    type="text"
                    value={expStart}
                    onChange={(e) => setExpStart(e.target.value)}
                    placeholder="Start (e.g., May 2025)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    disabled={expCurrent}
                    value={expCurrent ? 'Present' : expEnd}
                    onChange={(e) => setExpEnd(e.target.value)}
                    placeholder="End (e.g., Aug 2026)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs disabled:opacity-60"
                  />
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={expCurrent}
                      onChange={(e) => setExpCurrent(e.target.checked)}
                    />
                    Currently working here
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={expResp}
                  onChange={(e) => setExpResp(e.target.value)}
                  placeholder="Key responsibilities & technical achievements"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={expTech}
                    onChange={(e) => setExpTech(e.target.value)}
                    placeholder="Technologies (comma-separated)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={expUrl}
                    onChange={(e) => setExpUrl(e.target.value)}
                    placeholder="Company website (optional)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!expTitle.trim() || !expCompany.trim()) {
                      toast.error('Role title and company name are required.');
                      return;
                    }
                    setWorkHistory((prev) => [
                      {
                        id: `exp-${Date.now()}`,
                        title: expTitle.trim(),
                        company: expCompany.trim(),
                        employmentType: expType,
                        workMode: expWorkMode,
                        location: expLocation.trim() || undefined,
                        startDate: expStart.trim() || undefined,
                        endDate: expCurrent ? 'Present' : expEnd.trim() || undefined,
                        current: expCurrent,
                        responsibilities: expResp.trim() || undefined,
                        achievements: expAch.trim() || undefined,
                        technologies: expTech.split(',').map((t) => t.trim()).filter(Boolean),
                        companyUrl: isValidExternalProfileUrl(expUrl) ? expUrl.trim() : undefined,
                      },
                      ...prev,
                    ]);
                    setExpTitle('');
                    setExpCompany('');
                    setExpResp('');
                    setExpAch('');
                    setExpTech('');
                    setExpUrl('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Experience
                </button>
              </div>

              {workHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {item.title} · {item.company}
                    </p>
                    <p className="text-slate-500">
                      {item.employmentType} · {item.workMode || 'Remote'} · {item.startDate || 'N/A'} – {item.current ? 'Present' : item.endDate || 'N/A'}
                    </p>
                    {item.responsibilities && <p className="text-slate-600 dark:text-slate-300">{item.responsibilities}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setWorkHistory((prev) => prev.filter((x) => x.id !== item.id))}
                    className="text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'education' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Education &amp; Northstar Campus Academics
                </h3>
                <p className="text-xs text-slate-500">
                  Institutional verification badges come strictly from your verified Northstar Campus university record. Roll numbers and private academic IDs are never shown publicly.
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#0F9D68] shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {universityInfo ? `${universityInfo.name} (${universityInfo.shortCode})` : 'No institutional verification linked yet'}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {universityInfo && isEmailVerified
                        ? 'Authoritative Campus Verified Badge active on public profile (roll numbers kept private).'
                        : 'Link & verify your institutional email in Account Settings to unlock the Campus Verified badge.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={eduInst}
                    onChange={(e) => setEduInst(e.target.value)}
                    placeholder="Institution / University name *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={eduDegree}
                    onChange={(e) => setEduDegree(e.target.value)}
                    placeholder="Degree / Program (e.g., B.Tech CSE) *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={eduDept}
                    onChange={(e) => setEduDept(e.target.value)}
                    placeholder="Department / Specialization"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={eduStart}
                    onChange={(e) => setEduStart(e.target.value)}
                    placeholder="Start year (e.g., 2023)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={eduGrad}
                    onChange={(e) => setEduGrad(e.target.value)}
                    placeholder="Graduation year (e.g., 2027)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={eduCoursework}
                  onChange={(e) => setEduCoursework(e.target.value)}
                  placeholder="Relevant coursework (comma-separated)"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={eduAch}
                  onChange={(e) => setEduAch(e.target.value)}
                  placeholder="Academic achievements, clubs, or societies"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!eduInst.trim() || !eduDegree.trim()) {
                      toast.error('Institution and degree are required.');
                      return;
                    }
                    setEducationList((prev) => [
                      {
                        id: `edu-${Date.now()}`,
                        institution: eduInst.trim(),
                        degree: eduDegree.trim(),
                        department: eduDept.trim() || undefined,
                        startYear: eduStart.trim() || undefined,
                        graduationYear: eduGrad.trim() || undefined,
                        coursework: eduCoursework.split(',').map((c) => c.trim()).filter(Boolean),
                        achievements: eduAch.trim() || undefined,
                      },
                      ...prev,
                    ]);
                    setEduInst('');
                    setEduDegree('');
                    setEduDept('');
                    setEduCoursework('');
                    setEduAch('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Education Entry
                </button>
              </div>

              {educationList.map((edu) => (
                <div
                  key={edu.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold">{edu.degree} — {edu.institution}</p>
                    <p className="text-slate-500">{edu.department || 'Academic Program'} · {edu.startYear || ''} – {edu.graduationYear || ''}</p>
                    {edu.achievements && <p className="text-slate-600 dark:text-slate-300">{edu.achievements}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEducationList((prev) => prev.filter((x) => x.id !== edu.id))}
                    className="text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'certifications' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Certifications, Hackathons &amp; Achievements ({certifications.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Showcase verified course credentials, hackathon awards, open-source milestones, and publications.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    placeholder="Title (e.g., Smart India Hackathon Winner) *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={certIssuer}
                    onChange={(e) => setCertIssuer(e.target.value)}
                    placeholder="Issuing organization *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={certType}
                    onChange={(e) => setCertType(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {ACHIEVEMENT_TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={certDate}
                    onChange={(e) => setCertDate(e.target.value)}
                    placeholder="Issue date (e.g., Nov 2026)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={certCredId}
                    onChange={(e) => setCertCredId(e.target.value)}
                    placeholder="Credential ID"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="url"
                    value={certCredUrl}
                    onChange={(e) => setCertCredUrl(e.target.value)}
                    placeholder="Credential verification URL (https://...)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingRole === 'certificate' ? 'Uploading...' : certAttachmentUrl ? 'Certificate Uploaded ✓' : 'Upload Certificate PDF/Img'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadFile(e.target.files?.[0], 'certificate', setCertAttachmentUrl)
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={certSkills}
                  onChange={(e) => setCertSkills(e.target.value)}
                  placeholder="Related skills (comma-separated)"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!certTitle.trim() || !certIssuer.trim()) {
                      toast.error('Title and issuing organization are required.');
                      return;
                    }
                    setCertifications((prev) => [
                      {
                        id: `cert-${Date.now()}`,
                        title: certTitle.trim(),
                        issuer: certIssuer.trim(),
                        issueDate: certDate.trim() || undefined,
                        credentialId: certCredId.trim() || undefined,
                        credentialUrl: isValidExternalProfileUrl(certCredUrl) ? certCredUrl.trim() : undefined,
                        attachmentUrl: certAttachmentUrl || undefined,
                        skills: certSkills.split(',').map((s) => s.trim()).filter(Boolean),
                        achievementType: certType,
                      },
                      ...prev,
                    ]);
                    setCertTitle('');
                    setCertIssuer('');
                    setCertDate('');
                    setCertCredId('');
                    setCertCredUrl('');
                    setCertAttachmentUrl('');
                    setCertSkills('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Credential
                </button>
              </div>

              {certifications.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold">{c.title}</p>
                    <p className="text-slate-500">{c.issuer} · {c.achievementType} {c.issueDate ? `· ${c.issueDate}` : ''}</p>
                    {(() => {
                      const safeCredentialUrl = sanitizeExternalProfileUrl(c.credentialUrl);
                      return safeCredentialUrl ? (
                        <button
                          type="button"
                          onClick={() => window.open(safeCredentialUrl, '_blank', 'noopener,noreferrer')}
                          className="inline-flex items-center gap-1 text-[#0F9D68] hover:underline cursor-pointer"
                        >
                          View Credential <ExternalLink className="h-3 w-3" />
                        </button>
                      ) : null;
                    })()}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCertifications((prev) => prev.filter((x) => x.id !== c.id))}
                    className="text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'links' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Social &amp; External Profile Links ({socialLinks.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Add GitHub, LinkedIn, Behance, Dribbble, Figma, LeetCode, Kaggle, YouTube, X, Google Scholar, or any custom website. Every link opens in a real external browser tab.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={linkPlatform}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setLinkPlatform(nextId);
                      const found = SOCIAL_PLATFORM_OPTIONS.find((p) => p.id === nextId);
                      if (found) setLinkLabel(found.label);
                    }}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.group} · {p.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={linkLabel}
                    onChange={(e) => setLinkLabel(e.target.value)}
                    placeholder="Display label"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={linkHandle}
                    onChange={(e) => setLinkHandle(e.target.value)}
                    placeholder="@handle (optional)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder={
                      SOCIAL_PLATFORM_OPTIONS.find((p) => p.id === linkPlatform)?.placeholder ||
                      'https://...'
                    }
                    className="flex-1 min-w-[220px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!isValidExternalProfileUrl(linkUrl)) {
                        toast.error('Enter a valid https:// or http:// link.');
                        return;
                      }
                      const cleanUrl = linkUrl.trim();
                      setSocialLinks((prev) => [
                        ...prev,
                        {
                          id: `link-${Date.now()}`,
                          platform: linkPlatform,
                          label: linkLabel.trim() || linkPlatform,
                          url: cleanUrl,
                          handle: linkHandle.trim() || undefined,
                          visible: true,
                          featured: prev.length < 4,
                          sortOrder: prev.length,
                        },
                      ]);
                      setLinkUrl('');
                      setLinkHandle('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Link
                  </button>
                </div>
              </div>

              {socialLinks.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-[#0F9D68]" />
                      {item.label}
                      {item.handle ? <span className="text-slate-500">({item.handle})</span> : null}
                    </p>
                    {(() => {
                      const safeUrl = sanitizeExternalProfileUrl(item.url);
                      return safeUrl ? (
                        <button
                          type="button"
                          onClick={() => window.open(safeUrl, '_blank', 'noopener,noreferrer')}
                          className="text-left text-[11px] text-[#0F9D68] hover:underline truncate block w-full cursor-pointer"
                        >
                          {item.url}
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 truncate block">{item.url}</span>
                      );
                    })()}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSocialLinks((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, visible: !l.visible } : l)),
                        )
                      }
                      className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] font-semibold cursor-pointer"
                    >
                      {item.visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSocialLinks((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'business' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Rates, Availability &amp; Resume
                </h3>
                <p className="text-xs text-slate-500">
                  Configure client-facing pricing preferences, weekly capacity, and downloadable CV/resume.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Currency</span>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Hourly rate ({currency})</span>
                  <input
                    type="number"
                    min={0}
                    value={hourlyRateMajor}
                    onChange={(e) => setHourlyRateMajor(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Minimum project budget ({currency})</span>
                  <input
                    type="number"
                    min={0}
                    value={minBudgetMajor}
                    onChange={(e) => setMinBudgetMajor(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Availability</span>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as 'AVAILABLE' | 'FULL_TIME' | 'PART_TIME' | 'UNAVAILABLE')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="AVAILABLE">Available now</option>
                    <option value="FULL_TIME">Full-time (40h/wk)</option>
                    <option value="PART_TIME">Part-time (20h/wk)</option>
                    <option value="UNAVAILABLE">Not taking new work</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Work preference</span>
                  <select
                    value={workPreference}
                    onChange={(e) => setWorkPreference(e.target.value as 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="REMOTE">Remote</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="ONSITE">On-site</option>
                    <option value="ANY">Flexible / Any</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Engagement preference</span>
                  <select
                    value={employmentPref}
                    onChange={(e) => setEmploymentPref(e.target.value as 'FREELANCE' | 'PART_TIME' | 'FULL_TIME' | 'INTERNSHIP' | 'CONTRACT')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="FREELANCE">Freelance Projects</option>
                    <option value="CONTRACT">Fixed / Milestone Contracts</option>
                    <option value="PART_TIME">Part-time Retainer</option>
                    <option value="FULL_TIME">Full-time Roles</option>
                    <option value="INTERNSHIP">Internships</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Weekly hours available</span>
                  <input
                    type="number"
                    min={0}
                    max={168}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Earliest start date</span>
                  <input
                    type="text"
                    value={earliestStartDate}
                    onChange={(e) => setEarliestStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Preferred duration</span>
                  <input
                    type="text"
                    value={preferredDuration}
                    onChange={(e) => setPreferredDuration(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </label>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <FileText className="h-4 w-4 text-[#0F9D68]" />
                    Resume / CV PDF
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingRole === 'resume' ? 'Uploading...' : resumeUrl ? 'Replace Resume PDF' : 'Upload Resume PDF'}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadFile(e.target.files?.[0], 'resume', setResumeUrl)
                      }
                    />
                  </label>
                </div>
                {(() => {
                  const safeResumeUrl = sanitizeExternalProfileUrl(resumeUrl);
                  return resumeUrl ? (
                    <div className="flex items-center justify-between text-xs">
                      {safeResumeUrl ? (
                        <a
                          href={safeResumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0F9D68] hover:underline truncate"
                        >
                          {resumeUrl}
                        </a>
                      ) : (
                        <span className="text-slate-400 truncate">{resumeUrl}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setResumeUrl('')}
                        className="text-rose-600 text-[11px] font-medium cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : null;
                })()}
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowResumeDownload}
                    onChange={(e) => setAllowResumeDownload(e.target.checked)}
                  />
                  Allow clients to download my resume from my public portfolio
                </label>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Visibility, Privacy &amp; Section Controls
                </h3>
                <p className="text-xs text-slate-500">
                  Control who can view your portfolio page and which fields appear publicly. Sensitive security &amp; KYC documents are never published.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['PUBLIC', 'CAMPUS_ONLY', 'PRIVATE'] as const).map((vis) => (
                  <button
                    key={vis}
                    type="button"
                    onClick={() => setProfileVisibility(vis)}
                    className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                      profileVisibility === vis
                        ? 'border-[#101010] bg-[#101010] text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950'
                    }`}
                  >
                    <p className="text-xs font-semibold">{vis.replace('_', ' ')}</p>
                    <p className={`text-[11px] mt-1 ${profileVisibility === vis ? 'text-slate-300' : 'text-slate-500'}`}>
                      {vis === 'PUBLIC'
                        ? 'Discoverable across marketplace & /u/slug links.'
                        : vis === 'CAMPUS_ONLY'
                          ? 'Visible only to peers from your verified campus.'
                          : 'Hidden from all public search & visitors.'}
                    </p>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
                <p className="font-semibold text-slate-800 dark:text-slate-200">Field Privacy Toggles</p>
                {[
                  { label: 'Show city & timezone', val: showLocation, set: setShowLocation },
                  { label: 'Show social & developer links', val: showSocialLinks, set: setShowSocialLinks },
                  { label: 'Show availability status badge', val: showAvailabilityBadge, set: setShowAvailabilityBadge },
                  { label: 'Show verified university badge', val: showUniversityBadge, set: setShowUniversityBadge },
                ].map((row) => (
                  <label key={row.label} className="flex items-center justify-between py-1 cursor-pointer">
                    <span>{row.label}</span>
                    <input
                      type="checkbox"
                      checked={row.val}
                      onChange={(e) => row.set(e.target.checked)}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Live Preview & Checklist */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="ns-studio-card rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className={`h-24 w-full ${!bannerUrl ? activePreset.gradientClass : 'bg-slate-900'}`}>
              {bannerUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bannerUrl}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: `50% ${bannerFocalY}%` }}
                />
              )}
            </div>
            <div className="p-4 -mt-8 space-y-3">
              <div className="flex items-end justify-between">
                <div className="rounded-full ring-4 ring-white dark:ring-slate-900">
                  <CircleAvatar
                    src={avatarUrl || null}
                    name={displayName || fullName || 'User'}
                    sizeClass="h-14 w-14 text-base"
                  />
                </div>
                {showAvailabilityBadge && (
                  <span className="rounded-full bg-[#DCFCEB] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F6E4A]">
                    {availability.replace('_', ' ')}
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {displayName || fullName || 'Your Name'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {headline || 'Add your professional headline'}
                </p>
                {shortIntro && (
                  <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{shortIntro}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsList.slice(0, 5).map((s) => (
                  <span
                    key={s.name}
                    className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-semibold tabular-nums">
                  {currency === 'USD' ? '$' : '₹'}
                  {hourlyRateMajor}/hr
                </span>
                <span className="text-[11px] text-slate-500">
                  {portfolioProjects.length} projects · {socialLinks.length} links
                </span>
              </div>
            </div>
          </div>

          {completeness?.checklist && (
            <div className="ns-studio-card rounded-3xl p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Completion Checklist ({scorePct}%)
              </p>
              <div className="space-y-1.5">
                {completeness.checklist.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={item.done ? 'text-slate-700 dark:text-slate-200 line-through' : 'text-slate-500'}>
                      {item.label}
                    </span>
                    <span className={item.done ? 'text-[#0F9D68] font-semibold' : 'text-slate-400'}>
                      {item.done ? 'Done' : `+${item.points}%`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
