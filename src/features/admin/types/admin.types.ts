export type AdminSectionKey =
  | 'overview'
  | 'activity'
  | 'health'
  | 'users'
  | 'students'
  | 'freelancers'
  | 'clients'
  | 'agencies'
  | 'verification'
  | 'staff'
  | 'jobs'
  | 'services'
  | 'categories'
  | 'reviews'
  | 'moderation'
  | 'contracts'
  | 'disputes'
  | 'tickets'
  | 'payments'
  | 'payouts'
  | 'refunds'
  | 'commissions'
  | 'reconciliation'
  | 'reports'
  | 'security'
  | 'settings';

export interface AdminOverviewMetrics {
  totalUsers: number;
  activeUsers30d: number;
  verifiedStudents: number;
  pendingStudents: number;
  freelancersCount: number;
  clientsCount: number;
  agenciesCount: number;
  publishedJobs: number;
  publishedServices: number;
  activeContracts: number;
  pendingPayoutsCount: number;
  openDisputes: number;
  openTickets: number;
  openReports: number;
  failedPaymentsCount: number;
  failedWebhooksCount: number;
  escrowLiabilityMinor: number | string;
  platformFeeRevenueMinor: number | string;
  grossTransactionVolumeMinor: number | string;
  settledPayoutsMinor: number | string;
}

export interface AdminActivityEvent {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  timestamp: string;
  href: string;
}

export interface AdminSystemHealthSnapshot {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  uptimeSeconds: number;
  checkedAt: string;
  memoryMb: {
    rss: number;
    heapUsed: number;
  };
  services: {
    database: { ok: boolean; latencyMs: number };
    cache: {
      backend: string;
      redisConfigured: boolean;
      l1Entries: number;
      l1Hits: number;
      l2Hits: number;
      misses: number;
      hitRatePct: number;
    };
    mongo: {
      configured: boolean;
      connected: boolean;
      circuitOpen: boolean;
      database: string | null;
      lastError: string | null;
    };
    mail: {
      configured?: boolean;
      provider?: string;
      providers?: string[];
    };
    storage: {
      activeProvider: string;
      persistent: boolean;
      r2Configured: boolean;
      cloudinaryConfigured: boolean;
    };
    websocket: { ok: boolean; adapter: string };
    gateways: {
      sandboxMode: boolean;
      razorpayConfigured: boolean;
      razorpayWebhookConfigured: boolean;
      cashfreeConfigured: boolean;
      cashfreeWebhookConfigured: boolean;
    };
    sentryConfigured: boolean;
    turnstileConfigured: boolean;
  };
  anomalies24h: {
    failedWebhooks24h: number;
    failedPayments24h: number;
  };
}

export interface AdminOverviewResponse {
  generatedAt: string;
  scope: 'CAMPUS_SCOPED' | 'GLOBAL_PLATFORM';
  metrics: AdminOverviewMetrics;
  activityFeed: AdminActivityEvent[];
  systemHealth: AdminSystemHealthSnapshot;
}

export interface AdminUserListItem {
  id: string;
  fullName: string;
  email: string;
  username: string;
  role: string;
  status: string;
  isEmailVerified: boolean;
  isClientEnabled: boolean;
  isFreelancerEnabled: boolean;
  isMarketplaceRestricted: boolean;
  isMessagingRestricted: boolean;
  isWithdrawalFrozen: boolean;
  universityId: string | null;
  university?: { id: string; name: string; shortCode: string } | null;
  rollNumber?: string | null;
  branch?: string | null;
  freelancerProfile?: {
    id: string;
    kycStatus: string;
    completedJobs: number;
    averageRating: number;
  } | null;
  clientProfile?: {
    id: string;
    companyName: string;
    totalSpentMinor: number | string;
    isPaymentVerified: boolean;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminPlatformSetting {
  key: string;
  category: string;
  valueJson: Record<string, unknown>;
  updatedById: string | null;
  updatedAt: string | null;
}
