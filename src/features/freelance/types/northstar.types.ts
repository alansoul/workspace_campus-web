export type VisibilityScope = 'GLOBAL' | 'CAMPUS';
export type ContractType = 'FIXED' | 'HOURLY' | 'MILESTONE';
export type ExperienceLevel = 'ENTRY' | 'INTERMEDIATE' | 'EXPERT';
export type JobStatus = 'DRAFT' | 'OPEN' | 'PAUSED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type ProposalStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'VIEWED'
  | 'SHORTLISTED'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'WITHDRAWN'
  | 'EXPIRED';
export type MilestoneStatus =
  | 'CREATED'
  | 'FUNDING_PENDING'
  | 'FUNDED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'REVISION_REQUESTED'
  | 'APPROVED'
  | 'SETTLEMENT_PENDING'
  | 'SETTLED'
  | 'DISPUTED'
  | 'CANCELLED'
  | 'REFUNDED';
export type PaymentProviderType = 'RAZORPAY_ROUTE' | 'CASHFREE_EASY_SPLIT';

export interface MarketplaceCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  skills: Array<{ id: string; name: string }>;
}

export interface ExplainableMatch {
  score: number;
  breakdown: {
    skills: number;
    experience: number;
    budget: number;
    trust: number;
  };
  reasons: string[];
  missingSkills: string[];
}

export interface MarketplaceJob {
  id: string;
  clientId?: string;
  title: string;
  description: string;
  category: string;
  contractType: ContractType;
  budgetMinMinor: number;
  budgetMaxMinor: number;
  hourlyRateMinor?: number | null;
  currency: string;
  experienceLevel: ExperienceLevel;
  estimatedDuration?: string;
  location?: string;
  visibilityScope: VisibilityScope;
  status?: JobStatus;
  requiredSkills: string[];
  screeningQuestions?: Array<{ question: string }>;
  milestoneTemplates?: Array<{ title: string; amountMinor: number }>;
  proposalCount: number;
  createdAt: string;
  match?: ExplainableMatch | null;
  client?: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl?: string | null;
    clientProfile?: {
      companyName?: string;
      isPaymentVerified?: boolean;
      averageRating?: number;
      totalSpentMinor?: number;
    } | null;
  };
  university?: { id: string; name: string; shortCode: string } | null;
  organization?: { id: string; name: string; slug: string } | null;
}

export interface MarketplaceProposal {
  id: string;
  jobId?: string | null;
  bidAmount: number;
  bidAmountMinor?: number | null;
  coverLetter: string;
  deliveryDays: number;
  status: ProposalStatus;
  proposedMilestones?: Array<{ title: string; amountMinor: number }> | null;
  createdAt: string;
  match?: ExplainableMatch | null;
  job?: MarketplaceJob;
  freelancer?: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl?: string | null;
    freelancerProfile?: {
      headline: string;
      skills: string[];
      experienceLevel: string;
      hourlyRateMinor: number;
      completedJobs: number;
      averageRating: number;
      kycStatus: string;
    } | null;
  };
}

export interface MilestoneDeliverable {
  id: string;
  notes: string;
  fileRefs?: unknown;
  reviewFeedback?: string | null;
  status: string;
  createdAt: string;
}

export interface ContractMilestone {
  id: string;
  title: string;
  criteria?: string | null;
  amountMinor: number;
  currency: string;
  dueAt?: string | null;
  sequenceOrder: number;
  revisionCount: number;
  status: MilestoneStatus;
  deliverables?: MilestoneDeliverable[];
}

export interface ProjectTaskItem {
  id: string;
  title: string;
  description?: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignee?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface TimeEntryItem {
  id: string;
  startedAt: string;
  endedAt?: string | null;
  durationMinutes: number;
  isBillable: boolean;
  note?: string | null;
  user?: { id: string; fullName: string };
}

export interface MarketplaceContract {
  id: string;
  title: string;
  terms?: string | null;
  contractType: ContractType;
  agreedPriceMinor: number;
  commissionBps: number;
  currency: string;
  status: string;
  chatChannelId?: string | null;
  createdAt: string;
  client: { id: string; fullName: string; username: string; avatarUrl?: string | null };
  freelancer: { id: string; fullName: string; username: string; avatarUrl?: string | null };
  organization?: { id: string; name: string; slug: string } | null;
  milestones: ContractMilestone[];
  tasks?: ProjectTaskItem[];
  timeEntries?: TimeEntryItem[];
  disputes?: Array<{
    id: string;
    reason: string;
    status: string;
    evidenceNotes: string;
    resolutionNotes?: string | null;
    createdAt: string;
  }>;
  reviews?: Array<{
    id: string;
    authorId?: string;
    targetUserId?: string;
    rating: number;
    comment: string;
    createdAt?: string;
    author: { id: string; fullName: string };
  }>;
}

export interface PublicTalentItem {
  id: string;
  userId: string;
  headline: string;
  bio?: string | null;
  hourlyRateMinor: number;
  currency: string;
  availability: string;
  experienceLevel: string;
  languages: string[];
  skills: string[];
  kycStatus: string;
  completedJobs: number;
  averageRating: number;
  user: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl?: string | null;
    university?: { id: string; name: string; shortCode: string } | null;
  };
}

export interface AgencyOrganization {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  website?: string | null;
  specializations: string[];
  isVerified: boolean;
  myRole?: string;
  myRevenueShareBps?: number;
  members?: Array<{
    id: string;
    userId: string;
    role: string;
    status: string;
    revenueShareBps: number;
    user: { id: string; fullName: string; username: string; email?: string; avatarUrl?: string | null };
  }>;
  _count?: { members: number; contracts: number; jobs: number };
}

export interface FinancialInvoiceItem {
  id: string;
  contractId?: string;
  paymentId?: string | null;
  invoiceNumber: string;
  subtotalMinor: number;
  platformFeeMinor: number;
  taxMinor?: number;
  totalMinor: number;
  netPayoutMinor?: number;
  commissionBps?: number;
  currency: string;
  createdAt: string;
  contract?: {
    id: string;
    title: string;
    commissionBps?: number;
    clientId?: string;
    freelancerId?: string;
    client?: { id: string; fullName: string } | null;
    freelancer?: { id: string; fullName: string } | null;
  } | null;
  payment?: {
    id: string;
    provider: PaymentProviderType;
    providerOrderId: string;
    isSandbox: boolean;
  } | null;
}

export interface FinancialOverviewResponse {
  balances: {
    currency: string;
    availableBalanceMinor: number;
    withdrawnTotalMinor: number;
  };
  summary?: {
    grossSettledMinor: number;
    totalCommissionMinor: number;
    netSettledMinor: number;
    escrowCapturedMinor: number;
    invoiceCount: number;
    paymentCount: number;
    payoutCount: number;
  };
  payments: Array<{
    id: string;
    clientId?: string;
    milestoneId?: string;
    provider: PaymentProviderType;
    providerOrderId: string;
    amountMinor: number;
    currency: string;
    status: string;
    isSandbox: boolean;
    createdAt: string;
    milestone?: {
      id: string;
      title: string;
      status: MilestoneStatus;
      contractId: string;
      contract?: { id: string; title: string; commissionBps?: number } | null;
    };
  }>;
  payouts: Array<{
    id: string;
    amountMinor: number;
    currency: string;
    providerPayoutId?: string | null;
    status: string;
    createdAt: string;
  }>;
  invoices: FinancialInvoiceItem[];
  providerAccounts: Array<{
    id: string;
    provider: PaymentProviderType;
    externalAccountId: string;
    maskedBankLast4?: string | null;
    kycStatus: string;
    isSandbox: boolean;
  }>;
  diagnostics?: {
    degradedSections: string[];
  };
}

export interface SavedTalentEntry extends PublicTalentItem {
  savedId: string;
  note?: string | null;
  savedAt: string;
}

export interface PublicTalentDetail extends PublicTalentItem {
  portfolioItems?: unknown;
  education?: unknown;
  workHistory?: unknown;
  createdAt?: string;
}

export interface AnalyticsMonthlyPoint {
  key: string;
  month: string;
  earnedMinor: number;
  spentMinor: number;
  contractsCount: number;
  proposalsCount: number;
}

export interface MilestoneBreakdownCounts {
  funded: number;
  submitted: number;
  settled: number;
  pending: number;
}

export interface RoleAnalyticsResponse {
  client: {
    jobsPosted: number;
    openJobs: number;
    proposalsReceived: number;
    shortlistedApplicants: number;
    hiredContractsCount: number;
    activeContracts: number;
    completedContracts: number;
    conversionRatePct: number;
    totalSpentMinor: number;
    escrowHeldMinor: number;
    milestoneBreakdown?: MilestoneBreakdownCounts;
    categoryBreakdown: Array<{ category: string; count: number }>;
  };
  freelancer: {
    proposalsSent: number;
    shortlistedProposals: number;
    acceptedProposals: number;
    winRatePct: number;
    activeContracts: number;
    completedContracts: number;
    totalEarnedMinor: number;
    loggedMinutes: number;
    averageRating: number;
    totalReviewsReceived: number;
    totalReviewsGiven: number;
    averageRatingGiven: number;
    milestoneBreakdown?: MilestoneBreakdownCounts;
  };
  monthlySeries?: AnalyticsMonthlyPoint[];
}

export interface MarketplaceReviewEntry {
  id: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  contract?: { id: string; title: string } | null;
  author?: { id: string; fullName: string; avatarUrl?: string | null } | null;
  targetUser?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface ReviewLedgerResponse {
  authored: MarketplaceReviewEntry[];
  received: MarketplaceReviewEntry[];
  averageRating: number;
  totalReceived: number;
}
