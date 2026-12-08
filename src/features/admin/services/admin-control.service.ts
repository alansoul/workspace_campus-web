import { axiosInstance } from '@/lib/api';
import type {
  AdminOverviewResponse,
  AdminPagedResponse,
  AdminPlatformSetting,
  AdminSystemHealthSnapshot,
  AdminUserListItem,
} from '../types/admin.types';
import type { PaymentProviderType } from '@/features/freelance/types/northstar.types';

export const adminControlService = {
  async getControlOverview(): Promise<AdminOverviewResponse> {
    const { data } = await axiosInstance.get<AdminOverviewResponse>('/admin/control/overview');
    return data;
  },

  async getSystemHealth(): Promise<AdminSystemHealthSnapshot> {
    const { data } = await axiosInstance.get<AdminSystemHealthSnapshot>(
      '/admin/control/system-health',
    );
    return data;
  },

  async listUsers(params?: {
    search?: string;
    role?: string;
    status?: string;
    segment?: 'ALL' | 'STUDENTS' | 'FREELANCERS' | 'CLIENTS' | 'STAFF';
    verified?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminPagedResponse<AdminUserListItem>> {
    const { data } = await axiosInstance.get<AdminPagedResponse<AdminUserListItem>>(
      '/admin/control/users',
      { params },
    );
    return data;
  },

  async getUserDetail(userId: string) {
    const { data } = await axiosInstance.get<Record<string, unknown>>(
      `/admin/control/users/${userId}`,
    );
    return data;
  },

  async updateUserGovernance(
    userId: string,
    payload: {
      status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'BANNED' | 'RESTRICTED';
      isMarketplaceRestricted?: boolean;
      isMessagingRestricted?: boolean;
      isWithdrawalFrozen?: boolean;
      adminNotes?: string;
      reason: string;
    },
  ) {
    const { data } = await axiosInstance.patch(
      `/admin/control/users/${userId}/governance`,
      payload,
    );
    return data;
  },

  async verifyStudent(userId: string, verified: boolean, reason?: string) {
    const { data } = await axiosInstance.post(
      `/admin/control/users/${userId}/verify-student`,
      { verified, reason },
    );
    return data;
  },

  async revokeUserSessions(userId: string, sessionId?: string) {
    const { data } = await axiosInstance.post(
      `/admin/control/users/${userId}/revoke-sessions`,
      sessionId ? { sessionId } : {},
    );
    return data;
  },

  async assignStaffRole(
    userId: string,
    payload: { role: string; universityId?: string | null; reason: string },
  ) {
    const { data } = await axiosInstance.patch(`/admin/control/users/${userId}/role`, payload);
    return data;
  },

  async listAgencies(search?: string) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/agencies',
      { params: search ? { search } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  async verifyAgency(orgId: string, verified: boolean) {
    const { data } = await axiosInstance.post(`/admin/control/agencies/${orgId}/verify`, {
      verified,
    });
    return data;
  },

  async listUniversities() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/universities',
    );
    return Array.isArray(data) ? data : [];
  },

  async updateUniversityStatus(
    universityId: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'PENDING',
    reason: string,
  ) {
    const { data } = await axiosInstance.patch(
      `/admin/control/universities/${universityId}/status`,
      { status, reason },
    );
    return data;
  },

  async addUniversityDomain(universityId: string, domain: string) {
    const { data } = await axiosInstance.post(
      `/admin/control/universities/${universityId}/domains`,
      { domain, isVerified: true },
    );
    return data;
  },

  async listJobs(params?: { search?: string; status?: string }) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/jobs',
      { params },
    );
    return Array.isArray(data) ? data : [];
  },

  async listServices(params?: { search?: string; status?: string }) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/services',
      { params },
    );
    return Array.isArray(data) ? data : [];
  },

  async listReviews() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/reviews',
    );
    return Array.isArray(data) ? data : [];
  },

  async listPortfolios() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/portfolios',
    );
    return Array.isArray(data) ? data : [];
  },

  async moderateMarketplaceEntity(payload: {
    entityType: 'JOB' | 'SERVICE' | 'REVIEW' | 'PORTFOLIO';
    entityId: string;
    action: 'MODERATE' | 'RESTORE';
    reason: string;
  }) {
    const { data } = await axiosInstance.post('/admin/control/moderate', payload);
    return data;
  },

  async listCategories() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/categories',
    );
    return Array.isArray(data) ? data : [];
  },

  async upsertCategory(payload: {
    id?: string;
    name: string;
    slug?: string;
    description?: string;
    skills?: string[];
  }) {
    const { data } = await axiosInstance.post('/admin/control/categories', payload);
    return data;
  },

  async listContracts(params?: { status?: string; search?: string }) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/contracts',
      { params },
    );
    return Array.isArray(data) ? data : [];
  },

  async getContractDetail(contractId: string) {
    const { data } = await axiosInstance.get<Record<string, unknown>>(
      `/admin/control/contracts/${contractId}`,
    );
    return data;
  },

  async listTickets(status?: string) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/tickets',
      { params: status ? { status } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  async updateTicket(
    ticketId: string,
    payload: {
      status?: string;
      priority?: string;
      resolutionNotes?: string;
    },
  ) {
    const { data } = await axiosInstance.patch(`/admin/control/tickets/${ticketId}`, payload);
    return data;
  },

  async listReports(status?: string) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/reports',
      { params: status ? { status } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  async updateReport(
    reportId: string,
    payload: { status: 'OPEN' | 'UNDER_REVIEW' | 'ACTIONED' | 'DISMISSED'; resolutionNote: string },
  ) {
    const { data } = await axiosInstance.patch(`/admin/control/reports/${reportId}`, payload);
    return data;
  },

  async listPayments(params?: { status?: string; search?: string }) {
    const { data } = await axiosInstance.get<{
      summary: { escrowLiabilityMinor: number | string; platformFeeRevenueMinor: number | string };
      items: Array<Record<string, unknown>>;
    }>('/admin/marketplace/payments', { params });
    return data;
  },

  async issueRefund(paymentId: string, reason: string) {
    const { data } = await axiosInstance.post(`/admin/marketplace/payments/${paymentId}/refund`, {
      reason,
    });
    return data;
  },

  async listPayouts(status?: string) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/marketplace/payouts',
      { params: status ? { status } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  async reviewPayout(
    payoutId: string,
    payload: {
      action: 'MARK_SETTLED' | 'MARK_FAILED_REVERSE';
      reason: string;
      providerPayoutId?: string;
    },
  ) {
    const { data } = await axiosInstance.post(
      `/admin/marketplace/payouts/${payoutId}/review`,
      payload,
    );
    return data;
  },

  async listRefunds() {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/marketplace/refunds',
    );
    return Array.isArray(data) ? data : [];
  },

  async listWebhooks(state?: string) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/marketplace/webhooks',
      { params: state ? { state } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  async listInvoicesAndCommissions() {
    const { data } = await axiosInstance.get<{
      summary: {
        invoiceCount: number;
        grossSettledMinor: number | string;
        platformFeeMinor: number | string;
        ledgerFeeRevenueMinor: number | string;
      };
      items: Array<Record<string, unknown>>;
    }>('/admin/marketplace/invoices');
    return data;
  },

  async reconcileSettlement(payload: {
    provider: PaymentProviderType;
    settlementDate: string;
    currency?: 'INR' | 'USD';
    providerTotalMinor: number;
    notes?: string;
  }) {
    const { data } = await axiosInstance.post('/admin/marketplace/reconcile', payload);
    return data;
  },

  async getSecurityOverview() {
    const { data } = await axiosInstance.get<Record<string, unknown>>('/admin/control/security');
    return data;
  },

  async listAuditLogs(params?: {
    action?: string;
    targetType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { data } = await axiosInstance.get<AdminPagedResponse<Record<string, unknown>>>(
      '/admin/control/audit-logs',
      { params },
    );
    return data;
  },

  async getSettings(): Promise<AdminPlatformSetting[]> {
    const { data } = await axiosInstance.get<AdminPlatformSetting[]>('/admin/control/settings');
    return Array.isArray(data) ? data : [];
  },

  async upsertSetting(payload: {
    key: string;
    valueJson: Record<string, unknown>;
    category?: string;
    reason?: string;
  }) {
    const { data } = await axiosInstance.post<AdminPlatformSetting>(
      '/admin/control/settings',
      payload,
    );
    return data;
  },

  async listStudentVerifications(status?: string) {
    const { data } = await axiosInstance.get<Array<Record<string, unknown>>>(
      '/admin/control/student-verifications',
      { params: status && status !== 'ALL' ? { status } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  async reviewStudentVerification(
    userId: string,
    payload: {
      status: 'APPROVED' | 'REJECTED' | 'EXPIRED';
      notes?: string;
      expiresAt?: string;
    },
  ) {
    const { data } = await axiosInstance.patch<Record<string, unknown>>(
      `/admin/control/student-verifications/${encodeURIComponent(userId)}`,
      payload,
    );
    return data;
  },
};
