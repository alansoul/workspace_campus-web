import { axiosInstance } from '@/lib/api';
import type {
  AgencyOrganization,
  FinancialOverviewResponse,
  FreelancerCertificationItem,
  FreelancerEducationItem,
  FreelancerPortfolioProjectItem,
  FreelancerProfileCompleteness,
  FreelancerSkillItem,
  FreelancerSocialLink,
  FreelancerWorkHistoryItem,
  MarketplaceCategory,
  MarketplaceContract,
  MarketplaceJob,
  MarketplaceProposal,
  PaymentProviderType,
  PublicTalentDetail,
  PublicTalentItem,
  ReviewLedgerResponse,
  RoleAnalyticsResponse,
  SavedTalentEntry,
} from '../types/northstar.types';

export function formatMinorCurrency(
  amountMinor: number | string | null | undefined,
  currency = 'INR',
): string {
  const numeric = typeof amountMinor === 'string' ? Number(amountMinor) : Number(amountMinor ?? 0);
  const safeMinor = Number.isFinite(numeric) ? numeric : 0;
  const major = safeMinor / 100;

  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: major % 1 === 0 ? 0 : 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(0)}`;
  }
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const responseMsg = (
      err as { response?: { data?: { message?: string | string[] } } }
    )?.response?.data?.message;
    if (Array.isArray(responseMsg) && responseMsg.length > 0) {
      return responseMsg.join(', ');
    }
    if (typeof responseMsg === 'string' && responseMsg.trim().length > 0) {
      return responseMsg;
    }
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

export const northstarService = {
  async listCategories(): Promise<MarketplaceCategory[]> {
    const { data } = await axiosInstance.get<MarketplaceCategory[]>('/freelance/categories');
    return Array.isArray(data) ? data : [];
  },

  async listJobs(params?: {
    search?: string;
    category?: string;
    contractType?: string;
    experienceLevel?: string;
    skill?: string;
    scope?: string;
    mine?: boolean;
    sortBy?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: MarketplaceJob[]; total: number; page: number; limit: number }> {
    const { data } = await axiosInstance.get<{
      items: MarketplaceJob[];
      total: number;
      page: number;
      limit: number;
    }>('/freelance/jobs', { params });
    return data;
  },

  async getJobDetail(jobId: string): Promise<MarketplaceJob> {
    const { data } = await axiosInstance.get<MarketplaceJob>(`/freelance/jobs/${jobId}`);
    return data;
  },

  async createJob(payload: {
    title: string;
    description: string;
    category?: string;
    contractType: string;
    budgetMinMinor: number;
    budgetMaxMinor: number;
    hourlyRateMinor?: number;
    currency?: 'INR' | 'USD';
    experienceLevel?: string;
    estimatedDuration?: string;
    weeklyHoursLimit?: number;
    location?: string;
    visibilityScope?: 'GLOBAL' | 'CAMPUS';
    requiredSkills: string[];
    screeningQuestions?: Array<{ question: string }>;
    milestoneTemplates?: Array<{ title: string; amountMinor: number }>;
    organizationId?: string;
    status?: 'DRAFT' | 'OPEN';
  }): Promise<MarketplaceJob> {
    const { data } = await axiosInstance.post<MarketplaceJob>('/freelance/jobs', payload);
    return data;
  },

  async saveJob(jobId: string): Promise<void> {
    await axiosInstance.post(`/freelance/jobs/${jobId}/save`);
  },

  async unsaveJob(jobId: string): Promise<void> {
    await axiosInstance.delete(`/freelance/jobs/${jobId}/save`);
  },

  async listSavedJobs(): Promise<Array<{ id: string; job: MarketplaceJob }>> {
    const { data } = await axiosInstance.get<Array<{ id: string; job: MarketplaceJob }>>(
      '/freelance/jobs/saved',
    );
    return Array.isArray(data) ? data : [];
  },

  async submitProposal(
    jobId: string,
    payload: {
      bidAmountMinor: number;
      coverLetter: string;
      deliveryDays: number;
      proposedMilestones?: Array<{ title: string; amountMinor: number }>;
      organizationId?: string;
      saveAsDraft?: boolean;
    },
  ): Promise<MarketplaceProposal> {
    const { data } = await axiosInstance.post<MarketplaceProposal>(
      `/freelance/jobs/${jobId}/proposals`,
      payload,
    );
    return data;
  },

  async listMyProposals(): Promise<MarketplaceProposal[]> {
    const { data } = await axiosInstance.get<MarketplaceProposal[]>('/freelance/proposals/mine');
    return Array.isArray(data) ? data : [];
  },

  async listJobProposals(jobId: string): Promise<MarketplaceProposal[]> {
    const { data } = await axiosInstance.get<MarketplaceProposal[]>(
      `/freelance/jobs/${jobId}/proposals`,
    );
    return Array.isArray(data) ? data : [];
  },

  async updateProposalStatus(proposalId: string, status: string): Promise<MarketplaceProposal> {
    const { data } = await axiosInstance.patch<MarketplaceProposal>(
      `/freelance/proposals/${proposalId}/status`,
      { status },
    );
    return data;
  },

  async acceptProposalToContract(
    proposalId: string,
    payload?: {
      title?: string;
      terms?: string;
      milestones?: Array<{ title: string; criteria?: string; amountMinor: number }>;
    },
  ): Promise<MarketplaceContract> {
    const { data } = await axiosInstance.post<MarketplaceContract>(
      `/freelance/proposals/${proposalId}/accept`,
      payload || {},
    );
    return data;
  },

  async listContracts(): Promise<MarketplaceContract[]> {
    const { data } = await axiosInstance.get<MarketplaceContract[]>('/freelance/contracts');
    return Array.isArray(data) ? data : [];
  },

  async getContractDetail(contractId: string): Promise<MarketplaceContract> {
    const { data } = await axiosInstance.get<MarketplaceContract>(
      `/freelance/contracts/${contractId}`,
    );
    return data;
  },

  async getGatewayStatus() {
    const { data } = await axiosInstance.get<{
      sandboxModeForced: boolean;
      upiP2pReady: boolean;
      razorpay: { mode: 'LIVE' | 'SANDBOX'; keysConfigured: boolean; webhookConfigured: boolean };
      cashfree: { mode: 'LIVE' | 'SANDBOX'; keysConfigured: boolean; webhookConfigured: boolean };
    }>('/finance/gateway-status');
    return data;
  },

  async createFundingOrder(milestoneId: string, provider: PaymentProviderType) {
    const { data } = await axiosInstance.post<{
      payment: { id: string; provider: PaymentProviderType; providerOrderId: string; isSandbox: boolean };
      checkout: Record<string, unknown>;
    }>(`/finance/milestones/${milestoneId}/fund-order`, { provider });
    return data;
  },

  async verifySandboxPayment(paymentId: string) {
    const { data } = await axiosInstance.post(`/finance/sandbox/payments/${paymentId}/capture`);
    return data;
  },

  async startMilestone(milestoneId: string) {
    const { data } = await axiosInstance.post(`/freelance/milestones/${milestoneId}/start`);
    return data;
  },

  async submitDeliverable(
    milestoneId: string,
    notes: string,
    fileRefs?: Array<{
      name: string;
      url: string;
      relativePath?: string;
      mimeType?: string;
      size?: number;
      kind?: string;
      provider?: string;
    }>,
  ) {
    const { data } = await axiosInstance.post(
      `/freelance/milestones/${milestoneId}/deliverables`,
      { notes, ...(fileRefs && fileRefs.length > 0 ? { fileRefs } : {}) },
    );
    return data;
  },

  async reviewDeliverable(
    milestoneId: string,
    payload: { deliverableId?: string; decision: 'APPROVE' | 'REQUEST_REVISION'; feedback?: string },
  ) {
    const { data } = await axiosInstance.post(
      `/freelance/milestones/${milestoneId}/review`,
      payload,
    );
    return data;
  },

  async releaseMilestoneEscrow(milestoneId: string) {
    const { data } = await axiosInstance.post(`/finance/milestones/${milestoneId}/release`);
    return data;
  },

  async createTask(
    contractId: string,
    payload: { title: string; description?: string; priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' },
  ) {
    const { data } = await axiosInstance.post(`/freelance/contracts/${contractId}/tasks`, payload);
    return data;
  },

  async updateTaskStatus(contractId: string, taskId: string, status: string) {
    const { data } = await axiosInstance.patch(
      `/freelance/contracts/${contractId}/tasks/${taskId}`,
      { status },
    );
    return data;
  },

  async logTimeEntry(
    contractId: string,
    payload: { startedAt: string; durationMinutes: number; note?: string },
  ) {
    const { data } = await axiosInstance.post(
      `/freelance/contracts/${contractId}/time-entries`,
      payload,
    );
    return data;
  },

  async submitReview(contractId: string, payload: { rating: number; comment: string }) {
    const { data } = await axiosInstance.post(
      `/freelance/contracts/${contractId}/reviews`,
      payload,
    );
    return data;
  },

  async openDispute(
    contractId: string,
    payload: { milestoneId?: string; reason: string; evidenceNotes: string },
  ) {
    const { data } = await axiosInstance.post(
      `/freelance/contracts/${contractId}/disputes`,
      payload,
    );
    return data;
  },

  async getMyProfiles() {
    const { data } = await axiosInstance.get<{
      id: string;
      email?: string;
      username?: string;
      fullName: string;
      avatarUrl?: string | null;
      bio?: string | null;
      branch?: string | null;
      batch?: number | null;
      semester?: number | null;
      skills?: string[];
      githubUrl?: string | null;
      linkedinUrl?: string | null;
      isEmailVerified?: boolean;
      universityId?: string | null;
      university?: { id: string; name: string; shortCode: string } | null;
      activeWorkspaceMode: string;
      freelancerProfile?: Record<string, unknown> | null;
      clientProfile?: Record<string, unknown> | null;
      portfolioProjects?: FreelancerPortfolioProjectItem[];
      servicesCount?: number;
      completeness?: FreelancerProfileCompleteness;
    }>('/freelance/profiles/me');
    return data;
  },

  async upsertFreelancerProfile(payload: {
    displayName?: string;
    profileSlug?: string;
    avatarUrl?: string;
    bannerUrl?: string;
    bannerPreset?: string;
    bannerFocalY?: number;
    location?: string;
    country?: string;
    timezone?: string;
    shortIntro?: string;
    primaryCategory?: string;
    headline: string;
    bio?: string;
    mainSpecialization?: string;
    secondarySpecialization?: string;
    yearsExperience?: number;
    preferredIndustries?: string[];
    workTypes?: string[];
    tools?: string[];
    achievementsSummary?: string;
    differentiators?: string;
    servicesOfferedSummary?: string;
    hourlyRateMinor: number;
    currency?: 'INR' | 'USD';
    experienceLevel?: 'ENTRY' | 'INTERMEDIATE' | 'EXPERT';
    availability?: 'AVAILABLE' | 'FULL_TIME' | 'PART_TIME' | 'UNAVAILABLE';
    workPreference?: 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY';
    employmentPref?: 'FREELANCE' | 'PART_TIME' | 'FULL_TIME' | 'INTERNSHIP' | 'CONTRACT';
    minBudgetMinor?: number;
    weeklyHours?: number;
    earliestStartDate?: string;
    preferredDuration?: string;
    preferredClientType?: string;
    languages?: string[];
    skills?: string[];
    skillsDetailJson?: FreelancerSkillItem[];
    portfolioItems?: Array<{ title: string; url?: string; summary?: string }>;
    education?: FreelancerEducationItem[];
    workHistory?: FreelancerWorkHistoryItem[];
    certificationsJson?: FreelancerCertificationItem[];
    socialLinksJson?: FreelancerSocialLink[];
    resumeUrl?: string;
    allowResumeDownload?: boolean;
    profileVisibility?: 'PUBLIC' | 'CAMPUS_ONLY' | 'PRIVATE';
    isPublished?: boolean;
    sectionVisibilityJson?: Record<string, boolean>;
    showLocation?: boolean;
    showSocialLinks?: boolean;
    showAvailabilityBadge?: boolean;
    showUniversityBadge?: boolean;
  }) {
    const { data } = await axiosInstance.put('/freelance/profiles/freelancer', payload);
    return data;
  },

  async publishFreelancerProfile(payload: {
    isPublished?: boolean;
    profileVisibility?: 'PUBLIC' | 'CAMPUS_ONLY' | 'PRIVATE';
  }) {
    const { data } = await axiosInstance.post('/freelance/profiles/freelancer/publish', payload);
    return data;
  },

  async getPublicPortfolioProfile(slugOrUserId: string): Promise<PublicTalentDetail> {
    const { data } = await axiosInstance.get<PublicTalentDetail>(
      `/freelance/profile/public/${encodeURIComponent(slugOrUserId)}`,
    );
    return data;
  },

  async uploadProfileMedia(
    file: File,
    mediaRole: 'avatar' | 'banner' | 'portfolio' | 'certificate' | 'resume',
  ): Promise<{
    fileUrl: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    kind: string;
  }> {
    const form = new FormData();
    form.append('file', file);
    form.append('mediaRole', mediaRole);
    const { data } = await axiosInstance.post('/freelance/profiles/media/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async updatePortfolioProject(
    projectId: string,
    payload: Partial<FreelancerPortfolioProjectItem>,
  ): Promise<FreelancerPortfolioProjectItem> {
    const { data } = await axiosInstance.patch<FreelancerPortfolioProjectItem>(
      `/freelance/portfolio/${projectId}`,
      payload,
    );
    return data;
  },

  async reorderPortfolioProjects(
    orderedIds: string[],
  ): Promise<FreelancerPortfolioProjectItem[]> {
    const { data } = await axiosInstance.put<FreelancerPortfolioProjectItem[]>(
      '/freelance/portfolio/reorder',
      { orderedIds },
    );
    return Array.isArray(data) ? data : [];
  },

  async upsertClientProfile(payload: {
    companyName: string;
    companyDescription?: string;
    industry?: string;
    website?: string;
    location?: string;
  }) {
    const { data } = await axiosInstance.put('/freelance/profiles/client', payload);
    return data;
  },

  async listPublicTalent(params?: {
    search?: string;
    skill?: string;
    experienceLevel?: string;
    scope?: 'GLOBAL' | 'CAMPUS';
    page?: number;
  }): Promise<{ items: PublicTalentItem[]; total: number; page: number; limit: number }> {
    const { data } = await axiosInstance.get<{
      items: PublicTalentItem[];
      total: number;
      page: number;
      limit: number;
    }>('/freelance/talent', { params });
    return data;
  },

  async listMyOrganizations(): Promise<AgencyOrganization[]> {
    const { data } = await axiosInstance.get<AgencyOrganization[]>('/organizations/mine');
    return Array.isArray(data) ? data : [];
  },

  async createOrganization(payload: {
    name: string;
    description?: string;
    website?: string;
    specializations?: string[];
  }): Promise<AgencyOrganization> {
    const { data } = await axiosInstance.post<AgencyOrganization>('/organizations', payload);
    return data;
  },

  async getOrganizationDetail(orgId: string): Promise<AgencyOrganization> {
    const { data } = await axiosInstance.get<AgencyOrganization>(`/organizations/${orgId}`);
    return data;
  },

  async getOrganizationOverview(orgId: string) {
    const { data } = await axiosInstance.get<Record<string, unknown>>(
      `/organizations/${orgId}/overview`,
    );
    return data;
  },

  async inviteOrgMember(
    orgId: string,
    payload: { email: string; role: 'MANAGER' | 'MEMBER' | 'FINANCE'; revenueShareBps?: number },
  ) {
    const { data } = await axiosInstance.post(`/organizations/${orgId}/members`, payload);
    return data;
  },

  async getFinancialOverview(): Promise<FinancialOverviewResponse> {
    const { data } = await axiosInstance.get<FinancialOverviewResponse>('/finance/overview');
    return data;
  },

  async getFinancialOverviewSafe(): Promise<{
    data: FinancialOverviewResponse | null;
    error: string | null;
  }> {
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const data = await this.getFinancialOverview();
        return { data, error: null };
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 700));
        }
      }
    }
    return {
      data: null,
      error: getApiErrorMessage(lastError, 'Could not sync ledger and GST invoices from server.'),
    };
  },

  async registerProviderAccount(payload: {
    provider: PaymentProviderType;
    externalAccountId: string;
    maskedBankLast4?: string;
  }) {
    const { data } = await axiosInstance.post('/finance/provider-accounts', payload);
    return data;
  },

  async requestWithdrawal(payload: {
    providerAccountId: string;
    amountMinor: number;
    currency?: 'INR' | 'USD';
  }) {
    const { data } = await axiosInstance.post('/finance/payouts/withdraw', payload);
    return data;
  },

  async getAdminMarketplaceOverview() {
    const { data } = await axiosInstance.get<Record<string, unknown>>('/admin/marketplace/overview');
    return data;
  },

  async listAdminDisputes() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/marketplace/disputes',
    );
    return Array.isArray(data) ? data : [];
  },

  async resolveAdminDispute(
    disputeId: string,
    payload: { decision: 'RELEASE_TO_FREELANCER' | 'REFUND_TO_CLIENT' | 'CLOSE_NO_TRANSFER'; resolutionNotes: string },
  ) {
    const { data } = await axiosInstance.post(
      `/admin/marketplace/disputes/${disputeId}/resolve`,
      payload,
    );
    return data;
  },

  async reviewAdminKyc(payload: {
    targetType: 'FREELANCER' | 'PROVIDER_ACCOUNT';
    targetId: string;
    status: 'VERIFIED' | 'REJECTED';
    notes?: string;
  }) {
    const { data } = await axiosInstance.post('/admin/marketplace/kyc/review', payload);
    return data;
  },

  async listAdminAuditLogs() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/marketplace/audit-logs',
    );
    return Array.isArray(data) ? data : [];
  },

  async reconcileDailySettlement(payload: {
    provider: PaymentProviderType;
    settlementDate: string;
    currency?: 'INR' | 'USD';
    providerTotalMinor: number;
    notes?: string;
  }) {
    const { data } = await axiosInstance.post('/admin/marketplace/reconcile', payload);
    return data;
  },

  async moderateEntity(payload: {
    entityType: 'JOB' | 'REVIEW' | 'USER';
    entityId: string;
    action: 'MODERATE' | 'RESTORE';
    reason?: string;
  }) {
    const { data } = await axiosInstance.post('/admin/marketplace/moderate', payload);
    return data;
  },

  async updateJob(
    jobId: string,
    payload: {
      title?: string;
      description?: string;
      status?: 'DRAFT' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
      skills?: string[];
    },
  ): Promise<MarketplaceJob> {
    const { data } = await axiosInstance.patch<MarketplaceJob>(`/freelance/jobs/${jobId}`, payload);
    return data;
  },

  async getPublicTalentByUserId(userId: string): Promise<PublicTalentDetail> {
    const { data } = await axiosInstance.get<PublicTalentDetail>(`/freelance/talent/${userId}`);
    return data;
  },

  async saveTalent(userId: string, note?: string) {
    const { data } = await axiosInstance.post(`/freelance/talent/${userId}/save`, { note });
    return data;
  },

  async unsaveTalent(userId: string) {
    const { data } = await axiosInstance.delete(`/freelance/talent/${userId}/save`);
    return data;
  },

  async listSavedTalent(): Promise<SavedTalentEntry[]> {
    const { data } = await axiosInstance.get<SavedTalentEntry[]>('/freelance/talent/saved');
    return Array.isArray(data) ? data : [];
  },

  async getMyAnalytics(): Promise<RoleAnalyticsResponse> {
    const { data } = await axiosInstance.get<RoleAnalyticsResponse>('/freelance/analytics/me');
    return data;
  },

  async getMyReviews(): Promise<ReviewLedgerResponse> {
    const { data } = await axiosInstance.get<ReviewLedgerResponse>('/freelance/reviews/me');
    return data;
  },
};
