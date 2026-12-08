// campus-web/src/features/academics/types/academics.types.ts

export type AcademicTab =
  | 'dashboard'
  | 'timetable'
  | 'calendar'
  | 'subjects'
  | 'drive'
  | 'assignments'
  | 'practicals'
  | 'exams'
  | 'attendance'
  | 'notices'
  | 'events'
  | 'tasks'
  | 'resources'
  | 'profile'
  | 'plugins';

export interface McpConnector {
  id: string;
  name: string;
  icon: string;
  developer: string;
  category: 'Communication' | 'Productivity' | 'Development' | 'Academic LMS';
  description: string;
  capabilities: string[];
  samplePrompts: string[];
  isConnected: boolean;
  connectedAccount?: string;
  domainVerified?: boolean;
  expectedDomains?: string[];
  statusMessage?: string;
}

export interface AiChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  sourceConnector?: string;
}

export type EventCategory =
  | 'All'
  | 'Workshop'
  | 'Hackathon'
  | 'Competition'
  | 'Seminar'
  | 'Club'
  | 'Cultural'
  | 'Holiday';

export type AssignmentStatus = 'All' | 'Not Started' | 'In Progress' | 'Submitted' | 'Overdue';
export type PriorityLevel = 'High' | 'Medium' | 'Low';
export type ClassType = 'Theory' | 'Practical' | 'Tutorial';

export interface StudentProfile {
  id: string;
  name: string;
  avatarText: string;
  avatarUrl?: string;
  bio?: string;
  phone?: string;
  rollNumber: string;
  branch: string;
  semester: number;
  section: string;
  email: string;
  personalEmail?: string;
  collegeName: string;
  academicYear: string;
  batch?: string;
  mentor: string;
  cgpa?: string;
  skills?: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  avgAttendance: number;
  syllabusCovered: number;
  assignmentsSubmitted: string;
  practicalsDone: string;
  openTasksCount: number;
}

export interface ScheduleSlot {
  id: string;
  subjectName: string;
  code: string;
  type: ClassType;
  startTime: string;
  endTime: string;
  room: string;
  faculty: string;
  isToday?: boolean;
}

export interface DayTimetable {
  day: string;
  dateStr: string;
  classCount: number;
  isToday: boolean;
  slots: ScheduleSlot[];
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  branch?: string;
  semester?: number;
  faculty: string;
  room?: string;
  credits: number;
  classesPerWeek: number;
  assignmentsCount: number;
  filesCount: number;
  unitsCompleted: number;
  totalUnits: number;
  attendancePct: number | null;
  nextExam?: string | null;
  source?: string;
}

export interface DriveFile {
  id: string;
  name: string;
  subject: string;
  category: 'Lectures' | 'Notes' | 'Assignments' | 'Practicals' | 'Question Papers';
  size: string;
  uploadDate: string;
  author: string;
  isStarred: boolean;
  fileUrl?: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  subject: string;
  status: 'Not Started' | 'In Progress' | 'Submitted' | 'Overdue';
  priority: PriorityLevel;
  description: string;
  faculty: string;
  issuedDate: string;
  dueDate: string;
  relativeDue: string;
  attachments: string[];
  attachmentUrl?: string;
  source?: string;
}

export interface PracticalExperiment {
  id: string;
  subject: string;
  experimentNumber: number;
  title: string;
  faculty?: string;
  labName?: string;
  labRoom: string;
  lab?: string;
  dueInDaysText?: string;
  dueDateStr?: string;
  dueText?: string;
  dueDate?: string;
  sessionDate: string;
  recordDueDate: string;
  relativeDue: string;
  tags: string[];
  completed: boolean;
  manualUrl?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  source?: string;
}

export interface ExamItem {
  id: string;
  title: string;
  subject: string;
  type: 'Quiz' | 'Mid-semester' | 'Practical' | 'Internal assessment' | 'End-semester' | string;
  dateStr: string;
  timeStr: string;
  room: string;
  seatInfo?: string;
  syllabus: string;
  relativeNotice: string;
  attachmentName?: string;
  attachmentUrl?: string;
  source?: string;
  isNextUp?: boolean;
}

export interface AttendanceSubject {
  subject: string;
  attendancePct: number;
  totalClasses: number;
  attended: number;
  missed: number;
  statusText: string;
  isWarning: boolean;
}

export interface CampusNoticeAttachment {
  name: string;
  url: string;
  mimeType?: string;
  size?: number;
}

export interface CampusNotice {
  id: string;
  title: string;
  category:
    | 'Examination'
    | 'Administration'
    | 'Clubs'
    | 'Academic'
    | 'Hostel'
    | 'Circular'
    | 'Timetable'
    | 'Events'
    | 'WhatsApp Group'
    | 'General';
  dateStr: string;
  summary: string;
  sender?: string;
  source?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentsJson?: CampusNoticeAttachment[];
  gmailUrl?: string;
  isImportant?: boolean;
  isUnread?: boolean;
}

export interface EventAttendee {
  id: string;
  fullName: string;
  email: string;
  registeredAt: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  category: EventCategory;
  timingBadge?: string;
  description: string;
  dateTimeStr: string;
  venue: string;
  isInterested: boolean;
  organizer?: string;
  organizerContact?: string;
  source?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attendees?: EventAttendee[];
}

export interface AcademicTask {
  id: string;
  title: string;
  category: 'Assignment' | 'Exam prep' | 'Practical' | 'Personal' | 'Reminder';
  priority: PriorityLevel;
  dueDateText: string;
  completed: boolean;
}

export interface FacultyContact {
  id: string;
  name: string;
  department: string;
  cabin: string;
  officeHours: string;
  email: string;
}

export interface LostItem {
  id: string;
  item: string;
  location: string;
  timeAgo: string;
  status: 'Found' | 'Lost' | 'Claimed';
  category?: string;
  description?: string;
  photoUrl?: string;
  reporterName?: string;
  reporterContact?: string;
  reporterDetails?: string;
  claimedByName?: string;
}

export type StudentVerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED';

export interface SkillEntry {
  name: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface CategorizedSkills {
  programming: SkillEntry[];
  frameworks: SkillEntry[];
  tools: SkillEntry[];
  softSkills: SkillEntry[];
}

export interface PortfolioProjectEntry {
  id: string;
  title: string;
  description: string;
  screenshotUrl?: string | null;
  githubUrl?: string | null;
  liveUrl?: string | null;
  technologies: string[];
  contributions?: string;
}

export interface ExperienceEntry {
  id: string;
  role: string;
  organization: string;
  type: 'Internship' | 'Freelance' | 'Research' | 'Leadership';
  startDate: string;
  endDate: string;
  current?: boolean;
  description: string;
}

export interface AchievementEntry {
  id: string;
  title: string;
  category: 'Hackathon' | 'Award' | 'Competition' | 'Certificate';
  issuer: string;
  date: string;
  description?: string;
  credentialUrl?: string;
}

export interface CustomSocialLink {
  label: string;
  url: string;
}

export interface SocialLinksMap {
  linkedin?: string;
  github?: string;
  leetcode?: string;
  codeforces?: string;
  youtube?: string;
  instagram?: string;
  website?: string;
  customUrls?: CustomSocialLink[];
}

export interface JobPreferencesConfig {
  targetRoles?: string[];
  workMode?: 'Remote' | 'Hybrid' | 'On-site' | 'Flexible';
  preferredLocations?: string[];
  expectedStipendOrCtc?: string;
}

export interface FullStudentProfile {
  id?: string;
  userId: string;
  universityId?: string | null;
  fullName: string;
  avatarUrl?: string | null;
  coverBannerUrl?: string | null;
  bannerPreset?: string;
  headline?: string | null;
  bio?: string | null;
  phone?: string | null;
  personalEmail?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  languages: string[];

  universityName?: string | null;
  department?: string | null;
  degree?: string | null;
  branch: string;
  semester: number;
  academicYear?: string | null;
  section?: string | null;
  enrollmentNumber?: string | null;
  admissionYear?: number | null;
  graduationYear?: number | null;
  cgpa?: number | null;
  facultyMentor?: string | null;

  idCardFrontUrl?: string | null;
  idCardBackUrl?: string | null;
  ocrExtractedJson?: Record<string, unknown> | null;
  verificationStatus: StudentVerificationStatus;
  verificationSubmittedAt?: string | null;
  verificationReviewedAt?: string | null;
  verificationNotes?: string | null;
  verificationExpiresAt?: string | null;

  skills: string[];
  skillsJson?: CategorizedSkills;
  portfolioJson: PortfolioProjectEntry[];
  experienceJson: ExperienceEntry[];
  achievementsJson: AchievementEntry[];
  socialLinksJson: SocialLinksMap;

  resumeUrl?: string | null;
  resumeFileName?: string | null;
  careerInterests: string[];
  jobPreferencesJson?: JobPreferencesConfig;
  availability: string;

  profileVisibility: 'PUBLIC' | 'CAMPUS_ONLY' | 'PRIVATE';
  showContactDetails: boolean;
  showAddress: boolean;
  showAcademicDetails: boolean;
  showCgpa: boolean;
  allowResumeDownload: boolean;
  allowPublicPreview: boolean;
  completenessScore: number;

  account?: {
    id: string;
    email: string;
    role: string;
    isEmailVerified: boolean;
    universityShortCode?: string | null;
  };
}

export interface WhatsAppGroupPreview {
  name: string;
  messageCount: number;
  participants: string[];
  sampleMessages: string[];
  hasAcademicContent: boolean;
}

export type GeminiModelId =
  | '2.5-flash'
  | '2.5-flash-lite'
  | '2.0-flash'
  | '2.5-pro';

export type GeminiThinkingLevel = 'low' | 'medium' | 'high';

export interface GeminiModelConfig {
  id: GeminiModelId;
  name: string;
  badge: string;
  description: string;
  apiModel: string;
}