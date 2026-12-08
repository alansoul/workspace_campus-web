export type SocialPlatformId =
  | 'github'
  | 'gitlab'
  | 'linkedin'
  | 'website'
  | 'behance'
  | 'dribbble'
  | 'figma'
  | 'codepen'
  | 'stackoverflow'
  | 'leetcode'
  | 'hackerrank'
  | 'codeforces'
  | 'kaggle'
  | 'huggingface'
  | 'medium'
  | 'devto'
  | 'youtube'
  | 'vimeo'
  | 'instagram'
  | 'x'
  | 'facebook'
  | 'scholar'
  | 'orcid'
  | 'discord'
  | 'custom';

export interface SocialPlatformOption {
  id: SocialPlatformId;
  label: string;
  group: 'Developer' | 'Design' | 'Content' | 'Social' | 'Academic & Community';
  placeholder: string;
}

export const SOCIAL_PLATFORM_OPTIONS: SocialPlatformOption[] = [
  { id: 'github', label: 'GitHub', group: 'Developer', placeholder: 'https://github.com/username' },
  { id: 'gitlab', label: 'GitLab', group: 'Developer', placeholder: 'https://gitlab.com/username' },
  { id: 'linkedin', label: 'LinkedIn', group: 'Social', placeholder: 'https://linkedin.com/in/username' },
  { id: 'website', label: 'Personal Website', group: 'Developer', placeholder: 'https://yourdomain.com' },
  { id: 'behance', label: 'Behance', group: 'Design', placeholder: 'https://www.behance.net/username' },
  { id: 'dribbble', label: 'Dribbble', group: 'Design', placeholder: 'https://dribbble.com/username' },
  { id: 'figma', label: 'Figma Community', group: 'Design', placeholder: 'https://www.figma.com/@username' },
  { id: 'codepen', label: 'CodePen', group: 'Developer', placeholder: 'https://codepen.io/username' },
  { id: 'stackoverflow', label: 'Stack Overflow', group: 'Developer', placeholder: 'https://stackoverflow.com/users/...' },
  { id: 'leetcode', label: 'LeetCode', group: 'Developer', placeholder: 'https://leetcode.com/u/username' },
  { id: 'hackerrank', label: 'HackerRank', group: 'Developer', placeholder: 'https://www.hackerrank.com/profile/username' },
  { id: 'codeforces', label: 'Codeforces', group: 'Developer', placeholder: 'https://codeforces.com/profile/username' },
  { id: 'kaggle', label: 'Kaggle', group: 'Developer', placeholder: 'https://www.kaggle.com/username' },
  { id: 'huggingface', label: 'Hugging Face', group: 'Developer', placeholder: 'https://huggingface.co/username' },
  { id: 'medium', label: 'Medium', group: 'Content', placeholder: 'https://medium.com/@username' },
  { id: 'devto', label: 'Dev.to', group: 'Content', placeholder: 'https://dev.to/username' },
  { id: 'youtube', label: 'YouTube', group: 'Content', placeholder: 'https://youtube.com/@channel' },
  { id: 'vimeo', label: 'Vimeo', group: 'Content', placeholder: 'https://vimeo.com/username' },
  { id: 'instagram', label: 'Instagram', group: 'Social', placeholder: 'https://instagram.com/username' },
  { id: 'x', label: 'X / Twitter', group: 'Social', placeholder: 'https://x.com/username' },
  { id: 'facebook', label: 'Facebook', group: 'Social', placeholder: 'https://facebook.com/username' },
  { id: 'scholar', label: 'Google Scholar', group: 'Academic & Community', placeholder: 'https://scholar.google.com/citations?user=...' },
  { id: 'orcid', label: 'ORCID', group: 'Academic & Community', placeholder: 'https://orcid.org/0000-...' },
  { id: 'discord', label: 'Discord Community', group: 'Academic & Community', placeholder: 'https://discord.gg/invite' },
  { id: 'custom', label: 'Custom Link', group: 'Academic & Community', placeholder: 'https://...' },
];

export interface BannerPresetOption {
  id: string;
  label: string;
  gradientClass: string;
}

export const BANNER_PRESET_OPTIONS: BannerPresetOption[] = [
  {
    id: 'obsidian-lime',
    label: 'Obsidian & Lime',
    gradientClass: 'bg-gradient-to-br from-[#101010] via-[#1C2318] to-[#3B4E16]',
  },
  {
    id: 'mint-studio',
    label: 'Mint Studio',
    gradientClass: 'bg-gradient-to-br from-[#0F6E4A] via-[#0F9D68] to-[#14B8A6]',
  },
  {
    id: 'editorial-slate',
    label: 'Editorial Slate',
    gradientClass: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]',
  },
  {
    id: 'indigo-mesh',
    label: 'Indigo Architect',
    gradientClass: 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#4338CA]',
  },
  {
    id: 'warm-sand',
    label: 'Warm Amber',
    gradientClass: 'bg-gradient-to-br from-[#451A03] via-[#78350F] to-[#B45309]',
  },
  {
    id: 'minimal-paper',
    label: 'Minimal Paper',
    gradientClass: 'bg-gradient-to-br from-[#F1F5F9] via-[#E2E8F0] to-[#CBD5E1]',
  },
];

export const SKILL_CATEGORY_OPTIONS = [
  'Frontend Development',
  'Backend Development',
  'Mobile Development',
  'UI/UX Design',
  'Programming Languages',
  'Databases',
  'Cloud & DevOps',
  'AI & Machine Learning',
  'Data Science',
  'Video Editing',
  'Graphic Design',
  'Project Management',
  'Writing & Research',
  'Communication',
];

export const SKILL_PROFICIENCY_OPTIONS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'EXPERT', label: 'Expert' },
] as const;

export const EMPLOYMENT_TYPE_OPTIONS = [
  'Full-time',
  'Part-time',
  'Internship',
  'Freelance',
  'Contract',
  'Volunteer',
  'Open Source',
];

export const ACHIEVEMENT_TYPE_OPTIONS = [
  { value: 'CERTIFICATION', label: 'Certification' },
  { value: 'HACKATHON', label: 'Hackathon Win / Finalist' },
  { value: 'AWARD', label: 'Competition / Award' },
  { value: 'OPEN_SOURCE', label: 'Open-Source Contribution' },
  { value: 'PUBLICATION', label: 'Publication / Research Paper' },
  { value: 'LEADERSHIP', label: 'Campus Leadership' },
];

export function sanitizeExternalProfileUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\/api\/chat\/files\/[A-Za-z0-9._/-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (
      host === 'example.com' ||
      host.endsWith('.example.com') ||
      host === 'example.org' ||
      host.endsWith('.example.org') ||
      ((host === 'drive.google.com' || host.endsWith('.drive.google.com')) &&
        path.startsWith('/example-'))
    ) {
      return null;
    }
    const protocolPrefix = parsed.protocol === 'https:' ? 'https://' : 'http://';
    return `${protocolPrefix}${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function isValidExternalProfileUrl(raw?: string | null): boolean {
  return sanitizeExternalProfileUrl(raw) !== null;
}
