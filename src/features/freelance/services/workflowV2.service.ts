import { axiosInstance } from '@/lib/api';

export type DisplayCurrency = 'INR' | 'USD' | 'EUR';

const FX_FROM_INR: Record<DisplayCurrency, { symbol: string; rate: number }> = {
  INR: { symbol: '₹', rate: 1 },
  USD: { symbol: '$', rate: 1 / 84 },
  EUR: { symbol: '€', rate: 1 / 91 },
};

export function formatDisplayMoney(
  amountMinor: number,
  displayCurrency: DisplayCurrency = 'INR',
): string {
  const baseMajor = (Number(amountMinor) || 0) / 100;
  const fx = FX_FROM_INR[displayCurrency] || FX_FROM_INR.INR;
  const converted = baseMajor * fx.rate;
  return `${fx.symbol}${converted.toLocaleString(
    displayCurrency === 'INR' ? 'en-IN' : 'en-US',
    {
      minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    },
  )}`;
}

export interface ServicePackageItem {
  id: string;
  tier: 'BASIC' | 'STANDARD' | 'PREMIUM';
  name: string;
  description: string;
  priceMinor: number;
  deliveryDays: number;
  revisions: number;
  features: string[];
}

export interface ServiceAddonItem {
  id: string;
  title: string;
  description?: string | null;
  priceMinor: number;
  extraDays: number;
}

export interface ServiceRequirementItem {
  id: string;
  question: string;
  fieldType: string;
  required: boolean;
  options: string[];
}

export interface ServiceListingItem {
  id: string;
  sellerId: string;
  title: string;
  slug: string;
  category: string;
  subcategory?: string | null;
  visibilityScope: string;
  description: string;
  skills: string[];
  thumbnailUrl?: string | null;
  faqsJson?: Array<{ question: string; answer: string }> | null;
  currency: string;
  status: string;
  startingPriceMinor: number;
  deliveryDays: number;
  orderCount: number;
  ratingAvg: number;
  reviewCount?: number;
  packages: ServicePackageItem[];
  addons: ServiceAddonItem[];
  requirements: ServiceRequirementItem[];
  seller?: {
    id: string;
    fullName: string;
    username?: string;
    avatarUrl?: string | null;
    university?: { id: string; name: string; shortCode?: string } | null;
  } | null;
}

export interface ServiceOrderItem {
  id: string;
  serviceId: string;
  contractId?: string | null;
  buyerId: string;
  sellerId: string;
  packageTier: string;
  basePriceMinor: number;
  addonsJson?: Array<{ id: string; title: string; priceMinor: number }> | null;
  totalMinor: number;
  currency: string;
  deliveryDays: number;
  revisionsIncluded: number;
  requirementsJson?: Record<string, unknown> | null;
  deliveryNotes?: string | null;
  deliveryFilesJson?: Array<{
    name: string;
    url: string;
    relativePath?: string;
    mimeType?: string;
    size?: number;
    kind?: string;
    provider?: string;
  }> | null;
  status: string;
  dueAt?: string | null;
  createdAt: string;
  service?: {
    id: string;
    title: string;
    category: string;
    thumbnailUrl?: string | null;
    requirements?: ServiceRequirementItem[];
  };
  buyer?: { id: string; fullName: string; avatarUrl?: string | null } | null;
  seller?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface CustomOfferItem {
  id: string;
  senderId: string;
  recipientId: string;
  title: string;
  description: string;
  priceMinor: number;
  currency: string;
  deliveryDays: number;
  revisions: number;
  status: string;
  contractId?: string | null;
  createdAt: string;
  sender?: { id: string; fullName: string; avatarUrl?: string | null } | null;
  recipient?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface PortfolioProjectItem {
  id: string;
  userId: string;
  title: string;
  summary?: string | null;
  description: string;
  category: string;
  coverImageUrl?: string | null;
  githubUrl?: string | null;
  liveDemoUrl?: string | null;
  techStack: string[];
  durationText?: string | null;
  isPinned: boolean;
  createdAt: string;
}

export interface FreelanceNotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string;
  linkHref?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ReputationSummary {
  userId: string;
  level: string;
  levelLabel: string;
  reliabilityScore: number;
  completedProjects: number;
  averageRating: number;
  reviewCount: number;
  repeatClientPct: number;
  onTimeDeliveryPct: number;
  portfolioCount: number;
  activeServicesCount: number;
  badges: Array<{ id: string; label: string; tone: string }>;
  criteriaExplanation: string;
}

export interface WorkSessionItem {
  id: string;
  contractId: string;
  userId: string;
  taskTitle?: string | null;
  activityLabel: string;
  memo?: string | null;
  startedAt: string;
  endedAt?: string | null;
  durationMinutes: number;
  hourlyRateMinor: number;
  status: string;
  consentScreenshots: boolean;
}

export interface ChangeOrderItem {
  id: string;
  contractId: string;
  requestedById: string;
  title: string;
  originalScope: string;
  requestedScope: string;
  additionalPriceMinor: number;
  additionalDays: number;
  clientApproved: boolean;
  freelancerApproved: boolean;
  status: string;
  createdMilestoneId?: string | null;
  createdAt: string;
}

export interface ConsultationOfferingItem {
  id: string;
  expertId: string;
  title: string;
  description: string;
  durationMinutes: number;
  priceMinor: number;
  currency: string;
  topics: string[];
  availabilityNote?: string | null;
  expert?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface ConsultationBookingItem {
  id: string;
  offeringId: string;
  expertId: string;
  clientId: string;
  scheduledAt: string;
  durationMinutes: number;
  priceMinor: number;
  currency: string;
  livekitRoomName: string;
  status: string;
  offering?: { title: string; durationMinutes: number };
  expert?: { id: string; fullName: string; avatarUrl?: string | null } | null;
  client?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface SubscriptionContractItem {
  id: string;
  clientId: string;
  freelancerId: string;
  title: string;
  billingCycle: string;
  priceMinor: number;
  currency: string;
  deliverables: string[];
  status: string;
  nextRenewalAt?: string | null;
  periodsCompleted: number;
  client?: { id: string; fullName: string; avatarUrl?: string | null } | null;
  freelancer?: { id: string; fullName: string; avatarUrl?: string | null } | null;
}

export interface TalentInvitationItem {
  id: string;
  jobId: string;
  clientId: string;
  freelancerId: string;
  message?: string | null;
  status: string;
  createdAt: string;
  job?: { id: string; title: string; budgetMaxMinor?: number; currency?: string } | null;
}

export interface SavedSearchItem {
  id: string;
  kind: string;
  label: string;
  query: string;
  alertsEnabled: boolean;
  createdAt: string;
}

export const workflowV2Service = {
  async uploadAttachment(
    file: File,
    relativePath?: string,
  ): Promise<{
    fileUrl: string;
    fileName: string;
    relativePath?: string;
    mimeType?: string;
    fileSize: number;
    kind?: string;
    storageProvider: string;
  }> {
    const form = new FormData();
    form.append('file', file);
    if (relativePath) {
      form.append('relativePath', relativePath);
    }
    const { data } = await axiosInstance.post('/freelance/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async uploadAttachmentBatch(files: File[]): Promise<{
    items: Array<{
      fileUrl: string;
      fileName: string;
      relativePath?: string;
      mimeType?: string;
      fileSize: number;
      kind?: string;
      storageProvider: string;
    }>;
  }> {
    const form = new FormData();
    const relPaths: string[] = [];
    for (const file of files) {
      form.append('files', file);
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
      relPaths.push(rel);
    }
    form.append('relativePaths', JSON.stringify(relPaths));
    const { data } = await axiosInstance.post('/freelance/upload-batch', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Services Marketplace (Fiverr Gigs)
  async listServices(params?: {
    search?: string;
    category?: string;
    scope?: string;
    sellerId?: string;
    universityId?: string;
  }): Promise<ServiceListingItem[]> {
    const { data } = await axiosInstance.get<ServiceListingItem[]>('/freelance/services', {
      params,
    });
    return data;
  },

  async createService(payload: {
    title: string;
    category: string;
    visibilityScope?: string;
    description: string;
    skills: string[];
    thumbnailUrl?: string;
    faqs?: Array<{ question: string; answer: string }>;
    packages: Array<{
      tier: 'BASIC' | 'STANDARD' | 'PREMIUM';
      name: string;
      description: string;
      priceMinor: number;
      deliveryDays: number;
      revisions: number;
      features: string[];
    }>;
    addons?: Array<{
      title: string;
      description?: string;
      priceMinor: number;
      extraDays?: number;
    }>;
    requirements?: Array<{
      question: string;
      fieldType?: string;
      required?: boolean;
    }>;
  }): Promise<ServiceListingItem> {
    const { data } = await axiosInstance.post<ServiceListingItem>('/freelance/services', payload);
    return data;
  },

  async updateServiceStatus(serviceId: string, status: string) {
    const { data } = await axiosInstance.patch(`/freelance/services/${serviceId}/status`, {
      status,
    });
    return data;
  },

  async saveService(serviceId: string) {
    await axiosInstance.post(`/freelance/services/${serviceId}/save`);
  },

  async unsaveService(serviceId: string) {
    await axiosInstance.delete(`/freelance/services/${serviceId}/save`);
  },

  async listSavedServices(): Promise<ServiceListingItem[]> {
    const { data } = await axiosInstance.get<ServiceListingItem[]>('/freelance/saved-services');
    return data;
  },

  async createServiceOrder(
    serviceId: string,
    payload: {
      packageTier: string;
      addonIds?: string[];
      requirementsResponses?: Record<string, unknown>;
    },
  ) {
    const { data } = await axiosInstance.post(`/freelance/services/${serviceId}/order`, payload);
    return data;
  },

  async listServiceOrders(): Promise<ServiceOrderItem[]> {
    const { data } = await axiosInstance.get<ServiceOrderItem[]>('/freelance/service-orders');
    return data;
  },

  async submitOrderRequirements(orderId: string, responses: Record<string, unknown>) {
    const { data } = await axiosInstance.post(
      `/freelance/service-orders/${orderId}/requirements`,
      { responses },
    );
    return data;
  },

  async deliverServiceOrder(
    orderId: string,
    payload: {
      notes: string;
      files?: Array<{
        name: string;
        url: string;
        relativePath?: string;
        mimeType?: string;
        size?: number;
        kind?: string;
        provider?: string;
      }>;
    },
  ) {
    const { data } = await axiosInstance.post(
      `/freelance/service-orders/${orderId}/deliver`,
      payload,
    );
    return data;
  },

  async reviewServiceOrder(orderId: string, decision: 'APPROVE' | 'REQUEST_REVISION') {
    const { data } = await axiosInstance.post(
      `/freelance/service-orders/${orderId}/review`,
      { decision },
    );
    return data;
  },

  // Custom Offers
  async listCustomOffers(): Promise<CustomOfferItem[]> {
    const { data } = await axiosInstance.get<CustomOfferItem[]>('/freelance/custom-offers');
    return data;
  },

  async createCustomOffer(payload: {
    recipientId: string;
    title: string;
    description: string;
    priceMinor: number;
    deliveryDays: number;
    revisions: number;
  }) {
    const { data } = await axiosInstance.post('/freelance/custom-offers', payload);
    return data;
  },

  async respondCustomOffer(offerId: string, decision: 'ACCEPT' | 'DECLINE') {
    const { data } = await axiosInstance.post(`/freelance/custom-offers/${offerId}/respond`, {
      decision,
    });
    return data;
  },

  // Portfolio
  async listPortfolio(userId: string): Promise<PortfolioProjectItem[]> {
    const { data } = await axiosInstance.get<PortfolioProjectItem[]>(
      `/freelance/portfolio/${userId}`,
    );
    return data;
  },

  async createPortfolio(payload: {
    title: string;
    summary?: string;
    description: string;
    role?: string;
    projectType?: string;
    category?: string;
    problem?: string;
    solution?: string;
    outcome?: string;
    coverImageUrl?: string;
    githubUrl?: string;
    liveDemoUrl?: string;
    videoUrl?: string;
    figmaUrl?: string;
    techStack?: string[];
    durationText?: string;
    isPinned?: boolean;
  }): Promise<PortfolioProjectItem> {
    const { data } = await axiosInstance.post<PortfolioProjectItem>(
      '/freelance/portfolio',
      payload,
    );
    return data;
  },

  async deletePortfolio(id: string) {
    await axiosInstance.delete(`/freelance/portfolio/${id}`);
  },

  // Notifications & Pre-Hire Chat
  async listNotifications(): Promise<{
    items: FreelanceNotificationItem[];
    unreadCount: number;
  }> {
    const { data } = await axiosInstance.get('/freelance/notifications');
    return data;
  },

  async markAllNotificationsRead() {
    await axiosInstance.post('/freelance/notifications/read-all');
  },

  async startPreHireChat(targetUserId: string): Promise<{ channelId: string }> {
    const { data } = await axiosInstance.post('/freelance/pre-hire-chat', {
      targetUserId,
    });
    return data;
  },

  async autoApproveMilestone(milestoneId: string) {
    const { data } = await axiosInstance.post(
      `/freelance/milestones/${milestoneId}/auto-approve`,
    );
    return data;
  },

  // Invitations & Saved Searches
  async sendInvitation(payload: {
    jobId: string;
    freelancerId: string;
    message?: string;
  }) {
    const { data } = await axiosInstance.post('/freelance/invitations', payload);
    return data;
  },

  async listInvitations(): Promise<TalentInvitationItem[]> {
    const { data } = await axiosInstance.get<TalentInvitationItem[]>('/freelance/invitations');
    return data;
  },

  async respondInvitation(id: string, status: 'ACCEPTED' | 'DECLINED') {
    const { data } = await axiosInstance.post(`/freelance/invitations/${id}/respond`, {
      status,
    });
    return data;
  },

  async listSavedSearches(): Promise<SavedSearchItem[]> {
    const { data } = await axiosInstance.get<SavedSearchItem[]>('/freelance/saved-searches');
    return data;
  },

  async createSavedSearch(payload: {
    kind: string;
    label: string;
    query: string;
  }): Promise<SavedSearchItem> {
    const { data } = await axiosInstance.post<SavedSearchItem>(
      '/freelance/saved-searches',
      payload,
    );
    return data;
  },

  async deleteSavedSearch(id: string) {
    await axiosInstance.delete(`/freelance/saved-searches/${id}`);
  },

  // Hourly Work Tracker & Change Orders
  async startWorkSession(
    contractId: string,
    payload: {
      taskTitle?: string;
      activityLabel?: string;
      memo?: string;
      hourlyRateMinor?: number;
      consentScreenshots?: boolean;
    },
  ): Promise<WorkSessionItem> {
    const { data } = await axiosInstance.post<WorkSessionItem>(
      `/freelance/contracts/${contractId}/work-sessions/start`,
      payload,
    );
    return data;
  },

  async stopWorkSession(sessionId: string, memo?: string): Promise<WorkSessionItem> {
    const { data } = await axiosInstance.post<WorkSessionItem>(
      `/freelance/work-sessions/${sessionId}/stop`,
      { memo },
    );
    return data;
  },

  async listWorkSessions(contractId: string): Promise<{
    sessions: WorkSessionItem[];
    totalMinutes: number;
    approvedMinutes: number;
  }> {
    const { data } = await axiosInstance.get(
      `/freelance/contracts/${contractId}/work-sessions`,
    );
    return data;
  },

  async reviewWorkSession(sessionId: string, decision: 'APPROVED' | 'DISPUTED') {
    const { data } = await axiosInstance.post(
      `/freelance/work-sessions/${sessionId}/review`,
      { decision },
    );
    return data;
  },

  async createChangeOrder(
    contractId: string,
    payload: {
      title: string;
      originalScope: string;
      requestedScope: string;
      additionalPriceMinor: number;
      additionalDays?: number;
    },
  ): Promise<ChangeOrderItem> {
    const { data } = await axiosInstance.post<ChangeOrderItem>(
      `/freelance/contracts/${contractId}/change-orders`,
      payload,
    );
    return data;
  },

  async listChangeOrders(contractId: string): Promise<ChangeOrderItem[]> {
    const { data } = await axiosInstance.get<ChangeOrderItem[]>(
      `/freelance/contracts/${contractId}/change-orders`,
    );
    return data;
  },

  async respondChangeOrder(changeOrderId: string, decision: 'APPROVE' | 'REJECT') {
    const { data } = await axiosInstance.post(
      `/freelance/change-orders/${changeOrderId}/respond`,
      { decision },
    );
    return data;
  },

  // Consultations & Subscriptions
  async listConsultations(): Promise<ConsultationOfferingItem[]> {
    const { data } = await axiosInstance.get<ConsultationOfferingItem[]>(
      '/freelance/consultations',
    );
    return data;
  },

  async createConsultation(payload: {
    title: string;
    description: string;
    durationMinutes: number;
    priceMinor: number;
    topics?: string[];
    availabilityNote?: string;
  }) {
    const { data } = await axiosInstance.post('/freelance/consultations', payload);
    return data;
  },

  async bookConsultation(
    offeringId: string,
    payload: { scheduledAt: string; clientNotes?: string },
  ) {
    const { data } = await axiosInstance.post(
      `/freelance/consultations/${offeringId}/book`,
      payload,
    );
    return data;
  },

  async listConsultationBookings(): Promise<ConsultationBookingItem[]> {
    const { data } = await axiosInstance.get<ConsultationBookingItem[]>(
      '/freelance/consultation-bookings',
    );
    return data;
  },

  async listSubscriptions(): Promise<SubscriptionContractItem[]> {
    const { data } = await axiosInstance.get<SubscriptionContractItem[]>(
      '/freelance/subscriptions',
    );
    return data;
  },

  async createSubscription(payload: {
    freelancerId: string;
    title: string;
    billingCycle: 'WEEKLY' | 'MONTHLY';
    priceMinor: number;
    deliverables?: string[];
  }) {
    const { data } = await axiosInstance.post('/freelance/subscriptions', payload);
    return data;
  },

  async updateSubscription(subId: string, status: 'ACTIVE' | 'PAUSED' | 'CANCELLED') {
    const { data } = await axiosInstance.patch(`/freelance/subscriptions/${subId}`, {
      status,
    });
    return data;
  },

  // Reputation & AI Assistant
  async getMyReputation(): Promise<ReputationSummary> {
    const { data } = await axiosInstance.get<ReputationSummary>('/freelance/reputation/me');
    return data;
  },

  async getPublicReputation(userId: string): Promise<ReputationSummary> {
    const { data } = await axiosInstance.get<ReputationSummary>(
      `/freelance/reputation/${userId}`,
    );
    return data;
  },

  async runAiAssist(payload: {
    mode:
      | 'JOB_DESCRIPTION'
      | 'PROPOSAL_DRAFT'
      | 'MILESTONE_PLAN'
      | 'SERVICE_COPY'
      | 'PORTFOLIO_POLISH';
    prompt: string;
    budgetRupees?: number;
    skills?: string[];
  }): Promise<{ provider: string; mode: string; output: string }> {
    const { data } = await axiosInstance.post('/freelance/ai/assist', payload);
    return data;
  },
};
