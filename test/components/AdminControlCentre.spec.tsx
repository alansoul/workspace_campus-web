import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AdminConsoleView } from '../../src/features/admin/ui/AdminConsoleView';
import {
  ADMIN_NAV_GROUPS,
  canRoleAccessAdminNavItem,
  resolveAdminSection,
} from '../../src/features/admin/data/admin-nav';

let mockPathname = '/admin';
let mockUserRole = 'ADMIN';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => mockPathname,
}));

vi.mock('@/features/auth/hooks/useAuthSession', () => ({
  useAuthSession: () => ({
    user: {
      id: 'u-admin',
      fullName: 'Dr. Platform Admin',
      email: 'admin@iiitnr.edu.in',
      role: mockUserRole,
      universityName: 'IIIT Naya Raipur',
      capabilities: { isAdminCapable: true },
    },
    switchWorkspaceMode: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('../../src/features/admin/services/admin-control.service', () => ({
  adminControlService: {
    getControlOverview: vi.fn().mockResolvedValue({
      generatedAt: '2026-12-08T00:30:00.000Z',
      scope: 'GLOBAL_PLATFORM',
      metrics: {
        totalUsers: 69,
        activeUsers30d: 42,
        verifiedStudents: 24,
        pendingStudents: 3,
        freelancersCount: 19,
        clientsCount: 14,
        agenciesCount: 2,
        publishedJobs: 5,
        publishedServices: 8,
        activeContracts: 2,
        pendingPayoutsCount: 1,
        openDisputes: 0,
        openTickets: 1,
        openReports: 0,
        failedPaymentsCount: 0,
        failedWebhooksCount: 0,
        escrowLiabilityMinor: 150000,
        platformFeeRevenueMinor: 44990,
        grossTransactionVolumeMinor: 449900,
        settledPayoutsMinor: 0,
      },
      activityFeed: [
        {
          id: 'ev-1',
          kind: 'CONTRACT_CREATED',
          title: 'Contract active: Video Reel Editing',
          subtitle: 'Status: ACTIVE',
          timestamp: '2026-12-08T00:00:00.000Z',
          href: '/admin/contracts',
        },
      ],
      systemHealth: {
        status: 'ok',
        service: 'campus-api',
        environment: 'production',
        uptimeSeconds: 1200,
        checkedAt: '2026-12-08T00:30:00.000Z',
        memoryMb: { rss: 210, heapUsed: 120 },
        services: {
          database: { ok: true, latencyMs: 3.4 },
          cache: { backend: 'redis', redisConfigured: true, l1Entries: 4, l1Hits: 10, l2Hits: 22, misses: 2, hitRatePct: 94 },
          mongo: { configured: true, connected: true, circuitOpen: false, database: 'chat', lastError: null },
          mail: { configured: true, provider: 'Brevo' },
          storage: { activeProvider: 'cloudinary', persistent: true, r2Configured: false, cloudinaryConfigured: true },
          websocket: { ok: true, adapter: 'socket.io' },
          gateways: {
            sandboxMode: true,
            razorpayConfigured: false,
            razorpayWebhookConfigured: false,
            cashfreeConfigured: false,
            cashfreeWebhookConfigured: false,
          },
          sentryConfigured: true,
          turnstileConfigured: true,
        },
        anomalies24h: { failedWebhooks24h: 0, failedPayments24h: 0 },
      },
    }),
  },
}));

vi.mock('../../src/features/freelance/services/northstar.service', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../src/features/freelance/services/northstar.service')
    >();
  return {
    ...actual,
    northstarService: {
      getAdminMarketplaceOverview: vi.fn().mockResolvedValue({
        metrics: {},
        pendingKycProfiles: [],
        pendingProviderAccounts: [],
        reconciliations: [],
      }),
      listAdminDisputes: vi.fn().mockResolvedValue([]),
    },
  };
});

describe('Northstar Admin Control Centre UI & RBAC Navigation', () => {
  beforeEach(() => {
    mockPathname = '/admin';
    mockUserRole = 'ADMIN';
  });

  it('resolves admin subroutes and restricts sidebar items cleanly by operator role', () => {
    expect(resolveAdminSection('/admin')).toBe('overview');
    expect(resolveAdminSection('/admin/payouts')).toBe('payouts');
    expect(resolveAdminSection('/admin/unknown-route')).toBe('overview');

    const staffItem = ADMIN_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.key === 'staff')!;
    const payoutsItem = ADMIN_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.key === 'payouts')!;
    const jobsItem = ADMIN_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.key === 'jobs')!;

    expect(canRoleAccessAdminNavItem('FINANCE_OPERATOR', payoutsItem)).toBe(true);
    expect(canRoleAccessAdminNavItem('FINANCE_OPERATOR', staffItem)).toBe(false);
    expect(canRoleAccessAdminNavItem('FINANCE_OPERATOR', jobsItem)).toBe(false);
    expect(canRoleAccessAdminNavItem('SUPPORT_OPERATOR', payoutsItem)).toBe(false);
    expect(canRoleAccessAdminNavItem('SUPPORT_OPERATOR', jobsItem)).toBe(true);
  });

  it('renders Back to Dashboard link, WorkspaceModeSwitcher, grouped nav, and live backend metrics', async () => {
    render(<AdminConsoleView />);

    expect(screen.getAllByRole('link', { name: /Dashboard/i }).some((el) => el.getAttribute('href') === '/dashboard')).toBe(true);
    expect(screen.getByRole('button', { name: /Freelancer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Client/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Agency/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Admin/i })).toBeInTheDocument();

    expect(await screen.findByText('69')).toBeInTheDocument();
    expect(screen.getByText(/Contract active: Video Reel Editing/i)).toBeInTheDocument();
    expect(screen.getByText(/3\.4ms OK/i)).toBeInTheDocument();
  });
});
