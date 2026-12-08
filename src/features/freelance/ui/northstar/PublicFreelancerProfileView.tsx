'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Bookmark,
  Briefcase,
  Copy,
  Download,
  ExternalLink,
  FolderGit2,
  Globe,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  PenTool,
  ShieldCheck,
  Star,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  BANNER_PRESET_OPTIONS,
  sanitizeExternalProfileUrl,
} from '../../constants/profileCatalog';
import {
  formatMinorCurrency,
  getApiErrorMessage,
  northstarService,
} from '../../services/northstar.service';
import { workflowV2Service } from '../../services/workflowV2.service';
import type {
  FreelancerCertificationItem,
  FreelancerEducationItem,
  FreelancerPortfolioProjectItem,
  FreelancerSkillItem,
  FreelancerSocialLink,
  FreelancerWorkHistoryItem,
  PublicTalentDetail,
} from '../../types/northstar.types';

type PublicTab = 'overview' | 'portfolio' | 'services' | 'experience' | 'reviews' | 'links';

export function PublicFreelancerProfileView({ slug }: { slug: string }) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthSession();
  const [profile, setProfile] = useState<PublicTalentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<PublicTab>('overview');
  const [activeProject, setActiveProject] = useState<FreelancerPortfolioProjectItem | null>(null);
  const [startingChat, setStartingChat] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await northstarService.getPublicPortfolioProfile(slug);
        if (!cancelled) setProfile(data);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(getApiErrorMessage(err, 'Portfolio profile could not be loaded.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleStartChat = async () => {
    if (!profile) return;
    if (!isAuthenticated) {
      router.push(`/sign-in?redirect=/u/${encodeURIComponent(slug)}`);
      return;
    }
    setStartingChat(true);
    try {
      const res = await workflowV2Service.startPreHireChat(profile.userId);
      router.push(`/chat?channel=${encodeURIComponent(res.channelId)}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not start pre-hire chat.'));
    } finally {
      setStartingChat(false);
    }
  };

  const handleSaveTalent = async () => {
    if (!profile) return;
    if (!isAuthenticated) {
      router.push(`/sign-in?redirect=/u/${encodeURIComponent(slug)}`);
      return;
    }
    setSavingBookmark(true);
    try {
      await northstarService.saveTalent(profile.userId);
      toast.success('Saved to your Client Shortlist.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not bookmark specialist.'));
    } finally {
      setSavingBookmark(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B101D] flex items-center justify-center p-8">
        <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white dark:bg-slate-900 px-5 py-3 shadow-sm text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F9D68]" />
          Loading portfolio...
        </div>
      </div>
    );
  }

  if (errorMsg || !profile) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B101D] flex flex-col items-center justify-center p-8 text-center gap-4">
        <div className="max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-3 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
            Profile unavailable
          </h1>
          <p className="text-xs text-slate-500">{errorMsg}</p>
          <Link
            href="/freelance?tab=talent"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-5 py-2.5 text-xs font-semibold text-[#D4FF52]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Browse Public Talent
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === profile.userId;
  const displayName = profile.displayName || profile.user.fullName;
  const preset =
    BANNER_PRESET_OPTIONS.find((p) => p.id === profile.bannerPreset) ?? BANNER_PRESET_OPTIONS[0];
  const skillsDetail = Array.isArray(profile.skillsDetailJson) ? profile.skillsDetailJson : [];
  const projects = Array.isArray(profile.portfolioProjects) ? profile.portfolioProjects : [];
  const services = Array.isArray(profile.services) ? profile.services : [];
  const workHistory = Array.isArray(profile.workHistory)
    ? (profile.workHistory as FreelancerWorkHistoryItem[])
    : [];
  const education = Array.isArray(profile.education)
    ? (profile.education as FreelancerEducationItem[])
    : [];
  const certs = Array.isArray(profile.certificationsJson)
    ? (profile.certificationsJson as FreelancerCertificationItem[])
    : [];
  const socialLinks = (
    Array.isArray(profile.socialLinksJson) ? (profile.socialLinksJson as FreelancerSocialLink[]) : []
  ).filter((l) => Boolean(sanitizeExternalProfileUrl(l.url)));
  const reviews = Array.isArray(profile.user?.receivedReviews) ? profile.user.receivedReviews : [];

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B101D] pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/freelance?tab=talent"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Marketplace
          </Link>
          <div className="flex items-center gap-2">
            {isOwner && (
              <Link
                href="/workspace/profile"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-1.5 text-xs font-semibold text-[#D4FF52]"
              >
                Edit Portfolio
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                if (typeof window !== 'undefined') {
                  await navigator.clipboard?.writeText(window.location.href);
                  toast.success('Portfolio link copied!');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" /> Share Profile
            </button>
          </div>
        </div>

        {/* Hero Card */}
        <header className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] overflow-hidden shadow-xs">
          <div className={`relative h-48 sm:h-56 w-full ${!profile.bannerUrl ? preset.gradientClass : 'bg-slate-900'}`}>
            {profile.bannerUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.bannerUrl}
                alt={`${displayName} cover banner`}
                className="h-full w-full object-cover"
                style={{ objectPosition: `50% ${profile.bannerFocalY ?? 50}%` }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>

          <div className="p-6 sm:p-8 -mt-14 relative space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="rounded-3xl ring-4 ring-white dark:ring-[#0E1525] bg-white">
                  <CircleAvatar
                    src={profile.user.avatarUrl}
                    name={displayName}
                    sizeClass="h-20 w-20 text-xl"
                  />
                </div>
                <div className="space-y-1 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      {displayName}
                    </h1>
                    {profile.verifiedCredentials?.universityVerified && profile.user.university && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F6E4A]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {profile.user.university.shortCode} Verified
                      </span>
                    )}
                    {profile.showAvailabilityBadge !== false && (
                      <span className="rounded-full bg-[#D4FF52] px-2.5 py-0.5 text-[11px] font-semibold text-[#101010]">
                        {profile.availability.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {profile.headline}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {profile.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {profile.location}
                        {profile.timezone ? ` · ${profile.timezone}` : ''}
                      </span>
                    )}
                    {profile.primaryCategory && (
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" /> {profile.primaryCategory}
                      </span>
                    )}
                    <span>
                      {formatMinorCurrency(profile.hourlyRateMinor, profile.currency)}/hr
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const safeResume = sanitizeExternalProfileUrl(profile.resumeUrl);
                  return safeResume ? (
                    <a
                      href={safeResume}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" /> Resume
                    </a>
                  ) : null;
                })()}
                {!isOwner && (
                  <>
                    <button
                      type="button"
                      disabled={savingBookmark}
                      onClick={() => void handleSaveTalent()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      disabled={startingChat}
                      onClick={() => void handleStartChat()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] hover:bg-black px-5 py-2 text-xs font-semibold text-[#D4FF52] cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {startingChat ? 'Opening...' : 'Contact / Hire'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {profile.shortIntro && (
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                {profile.shortIntro}
              </p>
            )}

            {/* Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-[11px] text-slate-500">Rating</p>
                <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {(profile.stats?.averageRating ?? profile.averageRating ?? 0).toFixed(1)} ★ ({profile.stats?.totalReviews ?? reviews.length})
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-[11px] text-slate-500">Completed Work</p>
                <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {profile.stats?.totalCompletedWork ?? profile.completedJobs}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-[11px] text-slate-500">On-Time Delivery</p>
                <p className="text-base font-bold text-[#0F9D68] tabular-nums">
                  {profile.stats?.onTimeDeliveryPct ?? 100}%
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-[11px] text-slate-500">Portfolio Projects</p>
                <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {projects.length}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                <p className="text-[11px] text-slate-500">Weekly Capacity</p>
                <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {profile.weeklyHours ?? 20} hrs/wk
                </p>
              </div>
            </div>

            {/* Quick Social Links Bar */}
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialLinks.map((link) => {
                  const safeUrl = sanitizeExternalProfileUrl(link.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={link.id}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0F9D68]"
                    >
                      <Globe className="h-3.5 w-3.5 text-[#0F9D68]" />
                      <span>{link.label}</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </header>

        {/* Sub-Navigation Tabs */}
        <nav className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'portfolio', label: `Portfolio (${projects.length})` },
            { id: 'services', label: `Services (${services.length})` },
            { id: 'experience', label: 'Experience & Education' },
            { id: 'reviews', label: `Reviews & Credentials (${reviews.length + certs.length})` },
            { id: 'links', label: `Social Links (${socialLinks.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as PublicTab)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-[#101010] text-[#D4FF52]'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Tab Body */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">About</h2>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {profile.bio || 'No detailed overview added yet.'}
                </p>
                {profile.differentiators && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Why clients work with me</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-wrap">{profile.differentiators}</p>
                  </div>
                )}
                {profile.servicesOfferedSummary && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">What you can hire me for</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-wrap">{profile.servicesOfferedSummary}</p>
                  </div>
                )}
              </div>

              {projects.length > 0 && (
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold">Featured Work</h2>
                    <button
                      type="button"
                      onClick={() => setTab('portfolio')}
                      className="text-xs font-semibold text-[#0F9D68] hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {projects.slice(0, 4).map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => setActiveProject(proj)}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-left hover:border-[#0F9D68] transition cursor-pointer space-y-2"
                      >
                        {proj.coverImageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={proj.coverImageUrl}
                            alt={proj.title}
                            className="h-32 w-full rounded-xl object-cover"
                          />
                        )}
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{proj.title}</p>
                        {proj.summary && <p className="text-xs text-slate-500 line-clamp-2">{proj.summary}</p>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="space-y-5">
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Skills &amp; Stack</h2>
                <div className="flex flex-wrap gap-1.5">
                  {(skillsDetail.length > 0
                    ? skillsDetail
                    : profile.skills.map((s) => ({ name: s, proficiency: 'INTERMEDIATE' }))
                  ).map((sk: FreelancerSkillItem | { name: string; proficiency: string }) => (
                    <span
                      key={sk.name}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      {sk.name}
                    </span>
                  ))}
                </div>
                {Array.isArray(profile.tools) && profile.tools.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Daily Tools</p>
                    <p className="text-xs text-slate-700 dark:text-slate-300">{profile.tools.join(' · ')}</p>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-2 text-xs">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Work Preferences</h2>
                <p className="text-slate-600 dark:text-slate-300">Work mode: {profile.workPreference || 'Remote'}</p>
                <p className="text-slate-600 dark:text-slate-300">Engagement: {profile.employmentPref || 'Freelance'}</p>
                <p className="text-slate-600 dark:text-slate-300">Languages: {(profile.languages || ['English']).join(', ')}</p>
                {profile.preferredDuration && (
                  <p className="text-slate-600 dark:text-slate-300">Typical timeline: {profile.preferredDuration}</p>
                )}
              </div>
            </aside>
          </div>
        )}

        {tab === 'portfolio' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
                No portfolio case studies published yet.
              </div>
            ) : (
              projects.map((proj) => (
                <article
                  key={proj.id}
                  onClick={() => setActiveProject(proj)}
                  className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3 cursor-pointer hover:border-[#0F9D68] transition"
                >
                  {proj.coverImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={proj.coverImageUrl} alt={proj.title} className="h-40 w-full rounded-2xl object-cover" />
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#DCFCEB] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F6E4A]">
                        {proj.category}
                      </span>
                      {proj.durationText && <span className="text-[11px] text-slate-500">{proj.durationText}</span>}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{proj.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                      {proj.summary || proj.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(proj.techStack || []).slice(0, 4).map((t) => (
                      <span key={t} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px]">
                        {t}
                      </span>
                    ))}
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {tab === 'services' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
                No packaged service tiers active yet. Use Contact / Hire to request a custom quote.
              </div>
            ) : (
              services.map((svc) => (
                <div
                  key={svc.id}
                  className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-5 space-y-3"
                >
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold">
                    {svc.category}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{svc.title}</h3>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="font-bold text-[#0F9D68]">
                      From {formatMinorCurrency(svc.startingPriceMinor, svc.currency)}
                    </span>
                    <span className="text-slate-500">{svc.deliveryDays}d delivery</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'experience' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#0F9D68]" /> Work Experience
              </h2>
              {workHistory.length === 0 ? (
                <p className="text-xs text-slate-500">No formal work entries added yet.</p>
              ) : (
                workHistory.map((w, idx) => (
                  <div key={w.id || idx} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1">
                    <p className="text-sm font-semibold">{w.title} · {w.company}</p>
                    <p className="text-xs text-slate-500">
                      {w.employmentType} · {w.workMode || 'Remote'} · {w.startDate || ''} – {w.current ? 'Present' : w.endDate || ''}
                    </p>
                    {w.responsibilities && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{w.responsibilities}</p>}
                  </div>
                ))
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#0F9D68]" /> Education &amp; Academics
              </h2>
              {profile.user.university && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#0F9D68]" />
                    {profile.user.university.name} ({profile.user.university.shortCode})
                  </p>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">Verified Northstar Campus institution record</p>
                </div>
              )}
              {education.map((ed, idx) => (
                <div key={ed.id || idx} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1 text-xs">
                  <p className="text-sm font-semibold">{ed.degree}</p>
                  <p className="text-slate-600 dark:text-slate-300">{ed.institution} {ed.department ? `· ${ed.department}` : ''}</p>
                  <p className="text-slate-500">{ed.startYear || ''} – {ed.graduationYear || ''}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-3">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" /> Verified Client Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500">No verified contract reviews yet.</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{r.author?.fullName || 'Verified Client'}</span>
                      <span className="font-bold text-amber-600">{r.rating}/5 ★</span>
                    </div>
                    {r.comment && <p className="text-slate-600 dark:text-slate-300">{r.comment}</p>}
                  </div>
                ))
              )}
            </div>
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-3">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Award className="h-4 w-4 text-[#0F9D68]" /> Certifications &amp; Awards ({certs.length})
              </h2>
              {certs.length === 0 ? (
                <p className="text-xs text-slate-500">No certifications added yet.</p>
              ) : (
                certs.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-1 text-xs">
                    <p className="font-semibold">{c.title}</p>
                    <p className="text-slate-500">{c.issuer} {c.issueDate ? `· ${c.issueDate}` : ''}</p>
                    {(() => {
                      const safeCredUrl = sanitizeExternalProfileUrl(c.credentialUrl);
                      return safeCredUrl ? (
                        <a
                          href={safeCredUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#0F9D68] hover:underline"
                        >
                          Verify credential <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null;
                    })()}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'links' && (
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4">
            <h2 className="text-base font-semibold">Social &amp; External Profiles</h2>
            {socialLinks.length === 0 ? (
              <p className="text-xs text-slate-500">No external links shared.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {socialLinks.map((link) => {
                  const safeUrl = sanitizeExternalProfileUrl(link.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={link.id}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-[#0F9D68] transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{link.label}</p>
                        <p className="text-[11px] text-slate-500 truncate">{link.handle || link.url}</p>
                      </div>
                      <ExternalLink className="h-4 w-4 shrink-0 text-[#0F9D68]" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Case Study Detail Modal */}
      {activeProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1525] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#DCFCEB] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F6E4A]">
                  {activeProject.category} · {activeProject.projectType || 'FREELANCE'}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-2">
                  {activeProject.title}
                </h3>
                {activeProject.role && (
                  <p className="text-xs text-slate-500 mt-0.5">Role: {activeProject.role}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close case study"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {activeProject.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeProject.coverImageUrl}
                alt={activeProject.title}
                className="w-full max-h-64 rounded-2xl object-cover"
              />
            )}
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {activeProject.description}
            </p>
            {(activeProject.problem || activeProject.solution || activeProject.outcome) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {activeProject.problem && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                    <p className="font-semibold mb-1">Problem</p>
                    <p className="text-slate-600 dark:text-slate-300">{activeProject.problem}</p>
                  </div>
                )}
                {activeProject.solution && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3">
                    <p className="font-semibold mb-1">Solution</p>
                    <p className="text-slate-600 dark:text-slate-300">{activeProject.solution}</p>
                  </div>
                )}
                {activeProject.outcome && (
                  <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-3">
                    <p className="font-semibold text-[#0F6E4A] mb-1">Outcome</p>
                    <p className="text-slate-700 dark:text-slate-200">{activeProject.outcome}</p>
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {(() => {
                const safeDemo = sanitizeExternalProfileUrl(activeProject.liveDemoUrl);
                return safeDemo ? (
                  <a
                    href={safeDemo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#101010] px-4 py-2 text-xs font-semibold text-[#D4FF52]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Live Demo
                  </a>
                ) : null;
              })()}
              {(() => {
                const safeGithub = sanitizeExternalProfileUrl(activeProject.githubUrl);
                return safeGithub ? (
                  <a
                    href={safeGithub}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                  >
                    <FolderGit2 className="h-3.5 w-3.5" /> GitHub Repo
                  </a>
                ) : null;
              })()}
              {(() => {
                const safeFigma = sanitizeExternalProfileUrl(activeProject.figmaUrl);
                return safeFigma ? (
                  <a
                    href={safeFigma}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                  >
                    <PenTool className="h-3.5 w-3.5" /> Figma File
                  </a>
                ) : null;
              })()}
              {(() => {
                const safeVideo = sanitizeExternalProfileUrl(activeProject.videoUrl);
                return safeVideo ? (
                  <a
                    href={safeVideo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                  >
                    <Video className="h-3.5 w-3.5" /> Watch Walkthrough
                  </a>
                ) : null;
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
