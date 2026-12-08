import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {
  WorkspaceModeSwitcher,
  WORKSPACE_MODE_ROUTES,
  isUserAdminCapable,
} from '../../src/features/freelance/ui/northstar/WorkspaceModeSwitcher';
import { formatMinorCurrency } from '../../src/features/freelance/services/northstar.service';
import { PublicMarketplaceView } from '../../src/features/freelance/ui/northstar/PublicMarketplaceView';
import { AppLauncher } from '../../src/components/layout/AppLauncher';
import { ContractRoomPanel } from '../../src/features/freelance/ui/northstar/ContractRoomPanel';
import {
  ContractMessagesHub,
  ReviewsLedgerPanel,
  RoleAnalyticsPanel,
} from '../../src/features/freelance/ui/northstar/RoleInsightsPanels';
import { BillingAndInvoicesPanel } from '../../src/features/freelance/ui/northstar/BillingAndInvoicesPanel';
import { DeliverableMediaGallery } from '../../src/features/freelance/ui/northstar/DeliverableMediaGallery';
import {
  PastelActiveModeCard,
  PastelDesktopIconRail,
  PastelEditorialHero,
  PastelKpiCard,
} from '../../src/features/freelance/ui/northstar/PastelStudioPrimitives';
import { Briefcase, Wallet } from 'lucide-react';
import { NextRequest } from 'next/server';
import { proxy } from '../../src/proxy';
import * as apiModule from '../../src/lib/api';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/workspace',
}));

vi.mock('../../src/features/freelance/services/northstar.service', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../src/features/freelance/services/northstar.service')
    >();
  return {
    ...actual,
    northstarService: {
      listJobs: vi.fn().mockResolvedValue({
        items: [
          {
            id: 'job-live-1',
            title: 'NestJS + PostgreSQL Microservices API',
            description: 'Build double-entry finance endpoints and webhook handlers.',
            category: 'Fullstack & Backend Engineering',
            contractType: 'MILESTONE',
            budgetMinMinor: 500000,
            budgetMaxMinor: 1200000,
            currency: 'INR',
            experienceLevel: 'EXPERT',
            visibilityScope: 'GLOBAL',
            requiredSkills: ['NestJS', 'PostgreSQL', 'Prisma'],
            proposalCount: 4,
            createdAt: '2026-12-01T10:00:00.000Z',
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      }),
      listPublicTalent: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
      listCategories: vi.fn().mockResolvedValue([]),
      saveJob: vi.fn().mockResolvedValue(undefined),
      unsaveJob: vi.fn().mockResolvedValue(undefined),
      listSavedJobs: vi.fn().mockResolvedValue([]),
      listMyProposals: vi.fn().mockResolvedValue([{ id: 'prop-existing', jobId: 'job-live-1', status: 'SUBMITTED' }]),
      getGatewayStatus: vi.fn().mockResolvedValue({ razorpay: { mode: 'SANDBOX' }, cashfree: { mode: 'SANDBOX' } }),
      createFundingOrder: vi.fn().mockResolvedValue({
        payment: {
          id: 'pay-mock-1',
          provider: 'RAZORPAY_ROUTE',
          providerOrderId: 'order_rzp_mock_99',
          isSandbox: true,
        },
      }),
      verifySandboxPayment: vi.fn().mockResolvedValue({ status: 'CAPTURED' }),
      listContracts: vi.fn().mockResolvedValue([]),
    },
  };
});

describe('Northstar Workflow Web UI & Formatters', () => {
  it('formats minor currency units accurately without NaN', () => {
    expect(formatMinorCurrency(125000, 'INR')).toContain('1,250');
    expect(formatMinorCurrency(50000, 'USD')).toContain('500');
    expect(formatMinorCurrency(0, 'INR')).toContain('0');
  });

  it('renders WorkspaceModeSwitcher and hides Admin button for non-admin accounts', () => {
    const onSwitch = vi.fn();
    render(
      <WorkspaceModeSwitcher
        activeMode="FREELANCER"
        isAdminCapable={false}
        isAgencyCapable={true}
        onSwitch={onSwitch}
      />,
    );

    expect(screen.getByRole('button', { name: /Freelancer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Client/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Agency/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Admin/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Client/i }));
    expect(onSwitch).toHaveBeenCalledWith('CLIENT');
  });

  it('renders PublicMarketplaceView with live API jobs and zero fabricated static contracts', async () => {
    render(<PublicMarketplaceView initialTab="jobs" />);

    expect(
      await screen.findByText('NestJS + PostgreSQL Microservices API'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Solana Smart Contract Security Review')).not.toBeInTheDocument();
  });

  it('keeps public Northstar marketing and /sign-* routes accessible without forcing /login redirect', () => {
    const checker = (apiModule as { isPublicAppRoute?: (p: string) => boolean }).isPublicAppRoute;
    expect(typeof checker).toBe('function');
    expect(checker?.('/find-work')).toBe(true);
    expect(checker?.('/hire-talent')).toBe(true);
    expect(checker?.('/trust-and-safety')).toBe(true);
    expect(checker?.('/sign-in')).toBe(true);
    expect(checker?.('/verify-email')).toBe(true);
    expect(checker?.('/workspace')).toBe(false);
    expect(checker?.('/admin')).toBe(false);
  });

  it('allows FINANCE_OPERATOR and SUPPORT_OPERATOR into /admin in proxy and AppLauncher', () => {
    render(<AppLauncher userRole="FINANCE_OPERATOR" />);
    fireEvent.click(screen.getByRole('button', { name: /Workspace App Switcher/i }));
    expect(screen.getByText('Governance & Disputes')).toBeInTheDocument();

    const makeReq = (role: string) => {
      const payload = Buffer.from(JSON.stringify({ role, sub: 'u-op' })).toString('base64url');
      const jwt = `hdr.${payload}.sig`;
      return new NextRequest('http://localhost:3000/admin', {
        headers: { cookie: `token=${jwt}; user_role=${role}` },
      });
    };

    const resFinance = proxy(makeReq('FINANCE_OPERATOR'));
    const resSupport = proxy(makeReq('SUPPORT_OPERATOR'));
    expect(resFinance.headers.get('location')).toBeNull();
    expect(resSupport.headers.get('location')).toBeNull();
  });

  it('hydrates pending sandbox payment orders across reloads in ContractRoomPanel', () => {
    render(
      <ContractRoomPanel
        viewerRole="CLIENT"
        onRefresh={vi.fn()}
        payments={[
          {
            id: 'pay-pending-1',
            milestoneId: 'ms-1',
            provider: 'CASHFREE_EASY_SPLIT',
            providerOrderId: 'order_cf_persisted',
            amountMinor: 500000,
            currency: 'INR',
            status: 'PENDING',
            isSandbox: true,
            createdAt: '2026-12-01T10:00:00.000Z',
          },
        ]}
        contract={{
          id: 'ctr-1',
          title: 'Milestone Contract',
          contractType: 'MILESTONE',
          agreedPriceMinor: 500000,
          commissionBps: 1000,
          currency: 'INR',
          status: 'ACTIVE',
          createdAt: '2026-12-01T10:00:00.000Z',
          client: { id: 'c1', fullName: 'Client A', username: 'clienta' },
          freelancer: { id: 'f1', fullName: 'Free A', username: 'freea' },
          milestones: [
            {
              id: 'ms-1',
              title: 'Phase 1',
              amountMinor: 500000,
              currency: 'INR',
              sequenceOrder: 1,
              revisionCount: 0,
              status: 'FUNDING_PENDING',
            },
          ],
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: /Confirm Sandbox Capture \(order_cf_persisted\)/i }),
    ).toBeInTheDocument();
  });

  it('renders submitted deliverable attachment links, image preview, and client review note', () => {
    render(
      <ContractRoomPanel
        viewerRole="CLIENT"
        onRefresh={vi.fn()}
        contract={{
          id: 'ctr-deliv-1',
          title: 'Campus Fest Promo Reel',
          contractType: 'MILESTONE',
          agreedPriceMinor: 300000,
          commissionBps: 1000,
          currency: 'INR',
          status: 'ACTIVE',
          createdAt: '2026-12-06T00:00:00.000Z',
          client: { id: 'c1', fullName: 'Client A', username: 'clienta' },
          freelancer: { id: 'f1', fullName: 'Free A', username: 'freea' },
          milestones: [
            {
              id: 'ms-deliv-1',
              title: 'Primary Delivery',
              amountMinor: 300000,
              currency: 'INR',
              sequenceOrder: 1,
              revisionCount: 0,
              status: 'SUBMITTED',
              deliverables: [
                {
                  id: 'del-1',
                  notes:
                    'Final cut ready [download.jpeg](https://res.cloudinary.com/demo/image/upload/v1/download.jpeg)',
                  reviewFeedback: 'Please boost caption font size by 15%.',
                  status: 'SUBMITTED',
                  createdAt: '2026-12-06T00:10:00.000Z',
                },
              ],
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Final cut ready')).toBeInTheDocument();
    const attachmentLink = screen.getByRole('link', { name: /download\.jpeg/i });
    expect(attachmentLink).toHaveAttribute(
      'href',
      'https://res.cloudinary.com/demo/image/upload/v1/download.jpeg',
    );
    expect(screen.getByText(/Please boost caption font size by 15%\./i)).toBeInTheDocument();
  });

  it('shows revision waiting guidance to client and interactive 5-star review controls once milestone settles', () => {
    const { rerender } = render(
      <ContractRoomPanel
        viewerRole="CLIENT"
        onRefresh={vi.fn()}
        contract={{
          id: 'ctr-rev-wait',
          title: 'Campus Fest Promo Reel',
          contractType: 'MILESTONE',
          agreedPriceMinor: 300000,
          commissionBps: 1000,
          currency: 'INR',
          status: 'ACTIVE',
          createdAt: '2026-12-06T00:00:00.000Z',
          client: { id: 'c1', fullName: 'Rohan Bhandari', username: 'rohan' },
          freelancer: { id: 'f1', fullName: 'Alan Soul', username: 'alan' },
          milestones: [
            {
              id: 'ms-rev-1',
              title: 'Primary Delivery',
              amountMinor: 300000,
              currency: 'INR',
              sequenceOrder: 1,
              revisionCount: 1,
              status: 'REVISION_REQUESTED',
            },
          ],
        }}
      />,
    );

    expect(
      screen.getByText(/Revision requested — waiting for specialist to submit updated work/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Verified 1–5★ review unlocks once at least one milestone is approved or settled/i),
    ).toBeInTheDocument();

    rerender(
      <ContractRoomPanel
        viewerRole="CLIENT"
        onRefresh={vi.fn()}
        contract={{
          id: 'ctr-rev-wait',
          title: 'Campus Fest Promo Reel',
          contractType: 'MILESTONE',
          agreedPriceMinor: 300000,
          commissionBps: 1000,
          currency: 'INR',
          status: 'COMPLETED',
          createdAt: '2026-12-06T00:00:00.000Z',
          client: { id: 'c1', fullName: 'Rohan Bhandari', username: 'rohan' },
          freelancer: { id: 'f1', fullName: 'Alan Soul', username: 'alan' },
          milestones: [
            {
              id: 'ms-rev-1',
              title: 'Primary Delivery',
              amountMinor: 300000,
              currency: 'INR',
              sequenceOrder: 1,
              revisionCount: 1,
              status: 'SETTLED',
            },
          ],
        }}
      />,
    );

    const fourStarBtn = screen.getByRole('button', { name: 'Rate 4 stars' });
    fireEvent.click(fourStarBtn);
    expect(fourStarBtn).toHaveAttribute('aria-pressed', 'true');
    const publishBtn = screen.getByRole('button', { name: /Publish Review/i });
    expect(publishBtn).toBeInTheDocument();
    expect(publishBtn).not.toBeDisabled();
    expect(screen.getByText(/Settled & Completed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dispute/i })).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Add project task/i)).not.toBeInTheDocument();
  });

  it('renders BillingAndInvoicesPanel 10% commission split, GST invoices, and opens printable invoice modal', () => {
    render(
      <BillingAndInvoicesPanel
        mode="CLIENT"
        onRefresh={vi.fn()}
        finance={{
          balances: { currency: 'INR', availableBalanceMinor: 270000, withdrawnTotalMinor: 0 },
          summary: {
            grossSettledMinor: 300000,
            totalCommissionMinor: 30000,
            netSettledMinor: 270000,
            escrowCapturedMinor: 300000,
            invoiceCount: 1,
            paymentCount: 1,
            payoutCount: 0,
          },
          payments: [
            {
              id: 'pay-b1',
              provider: 'RAZORPAY_ROUTE',
              providerOrderId: 'order_rzp_deeca6b94884',
              amountMinor: 300000,
              currency: 'INR',
              status: 'CAPTURED',
              isSandbox: true,
              createdAt: '2026-12-06T00:07:00.000Z',
              milestone: {
                id: 'ms-b1',
                title: 'Primary Delivery',
                status: 'SETTLED',
                contractId: 'ctr-b1',
                contract: { id: 'ctr-b1', title: 'Campus Fest Promo Reel', commissionBps: 1000 },
              },
            },
          ],
          payouts: [],
          invoices: [
            {
              id: 'inv-b1',
              invoiceNumber: 'INV-2026-PROMO1',
              subtotalMinor: 300000,
              platformFeeMinor: 30000,
              taxMinor: 0,
              totalMinor: 300000,
              netPayoutMinor: 270000,
              commissionBps: 1000,
              currency: 'INR',
              createdAt: '2026-12-06T05:10:00.000Z',
              contract: {
                id: 'ctr-b1',
                title: 'Campus Fest Promo Reel',
                commissionBps: 1000,
                client: { id: 'c1', fullName: 'Rohan Bhandari' },
                freelancer: { id: 'f1', fullName: 'Alan Soul' },
              },
            },
          ],
          providerAccounts: [],
        }}
      />,
    );

    expect(screen.getAllByText(/Platform Commission \(10%\)/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Transparent Escrow & 10% Commission Breakdown/i)).toBeInTheDocument();
    expect(screen.getByText('INV-2026-PROMO1')).toBeInTheDocument();
    expect(screen.getByText(/order_rzp_deeca6b94884/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /View Invoice/i }));
    expect(screen.getByText(/Northstar Workspace GST Receipt/i)).toBeInTheDocument();
    expect(screen.getByText(/Net Specialist Settlement/i)).toBeInTheDocument();
  });

  it('surfaces live ledger sync error banner with Retry Sync when BillingAndInvoicesPanel receives an error', () => {
    const onRefresh = vi.fn();
    render(
      <BillingAndInvoicesPanel
        finance={null}
        mode="CLIENT"
        error="504 Gateway Timeout"
        onRefresh={onRefresh}
      />,
    );

    expect(screen.getByText(/Live ledger sync encountered a connection issue/i)).toBeInTheDocument();
    expect(screen.getByText(/504 Gateway Timeout/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry Sync/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('separates BillingAndInvoicesPanel transactions vs payouts views cleanly', () => {
    const { rerender } = render(
      <BillingAndInvoicesPanel finance={null} mode="FREELANCER" view="transactions" />,
    );
    expect(screen.getByText(/GST Tax Invoices \(0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Escrow Payment Orders \(0\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Bank & UPI Payout Withdrawals/i)).not.toBeInTheDocument();

    rerender(<BillingAndInvoicesPanel finance={null} mode="FREELANCER" view="payouts" />);
    expect(screen.getByText(/Bank & UPI Payout Withdrawals \(0\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/GST Tax Invoices/i)).not.toBeInTheDocument();
  });

  it('renders WorkspaceModeSwitcher in grid layout without horizontal clipping for all 4 roles', () => {
    const onSwitch = vi.fn();
    render(
      <WorkspaceModeSwitcher
        activeMode="CLIENT"
        isAdminCapable={true}
        isAgencyCapable={true}
        layout="grid"
        onSwitch={onSwitch}
      />,
    );

    const group = screen.getByRole('group', { name: /Workspace Role Switcher/i });
    expect(group.className).toContain('grid-cols-2');
    expect(group.className).not.toContain('overflow-x-auto');
    expect(screen.getByRole('button', { name: /Agency/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Admin/i })).toBeInTheDocument();
  });

  it('renders RoleInsightsPanels (Messages, Reviews Ledger, and Role Analytics)', () => {
    render(
      <div>
        <ContractMessagesHub
          viewerRole="CLIENT"
          contracts={[
            {
              id: 'ctr-msg-1',
              title: 'Realtime Trading Feed',
              contractType: 'MILESTONE',
              agreedPriceMinor: 250000,
              commissionBps: 1000,
              currency: 'INR',
              status: 'ACTIVE',
              chatChannelId: 'chan-99',
              createdAt: '2026-12-01T10:00:00.000Z',
              client: { id: 'c1', fullName: 'Client A', username: 'clienta' },
              freelancer: { id: 'f1', fullName: 'Aria Dev', username: 'ariadev' },
              milestones: [],
            },
          ]}
        />
        <ReviewsLedgerPanel
          roleLabel="Client"
          reviews={{
            averageRating: 4.9,
            totalReceived: 1,
            received: [
              {
                id: 'rev-1',
                rating: 5,
                comment: 'Clear milestones and fast escrow releases.',
                createdAt: '2026-12-01T10:00:00.000Z',
                author: { id: 'f1', fullName: 'Aria Dev' },
                contract: { id: 'ctr-msg-1', title: 'Realtime Trading Feed' },
              },
            ],
            authored: [],
          }}
        />
        <RoleAnalyticsPanel
          mode="FREELANCER"
          analytics={{
            client: {
              jobsPosted: 2,
              openJobs: 1,
              proposalsReceived: 5,
              shortlistedApplicants: 2,
              hiredContractsCount: 1,
              activeContracts: 1,
              completedContracts: 0,
              conversionRatePct: 50,
              totalSpentMinor: 250000,
              escrowHeldMinor: 100000,
              categoryBreakdown: [],
            },
            freelancer: {
              proposalsSent: 4,
              shortlistedProposals: 2,
              acceptedProposals: 2,
              winRatePct: 50,
              activeContracts: 1,
              completedContracts: 1,
              totalEarnedMinor: 420000,
              loggedMinutes: 180,
              averageRating: 4.9,
              totalReviewsReceived: 2,
              totalReviewsGiven: 1,
              averageRatingGiven: 5,
              milestoneBreakdown: {
                funded: 1,
                submitted: 1,
                settled: 2,
                pending: 0,
              },
            },
            monthlySeries: [
              { key: '2026-07', month: 'Jul', earnedMinor: 120000, spentMinor: 0, contractsCount: 1, proposalsCount: 2 },
              { key: '2026-08', month: 'Aug', earnedMinor: 300000, spentMinor: 100000, contractsCount: 1, proposalsCount: 2 },
            ],
          }}
        />
      </div>,
    );

    expect(screen.getAllByText(/Realtime Trading Feed/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('link', { name: /Open Room Chat/i })).toHaveAttribute(
      'href',
      '/chat?channel=chan-99',
    );
    expect(screen.getByText(/Clear milestones and fast escrow releases/i)).toBeInTheDocument();
    expect(screen.getByText(/50% proposal win rate/i)).toBeInTheDocument();
    expect(screen.getByText(/3\.0 hrs/i)).toBeInTheDocument();
    expect(screen.getByText(/Monthly Earnings Growth/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Milestone Delivery Breakdown/i)).toBeInTheDocument();
    expect(screen.getByText(/Proposal-to-Contract Funnel/i)).toBeInTheDocument();
  });

  it('exposes non-software universal work categories in PublicMarketplaceView filter', async () => {
    render(<PublicMarketplaceView initialTab="jobs" />);
    const categorySelect = await screen.findByLabelText(/Category/i);
    expect(categorySelect).toHaveTextContent(/Video Editing, Motion & Photography/i);
    expect(categorySelect).toHaveTextContent(/Finance, Accounting & Legal Docs/i);
    expect(categorySelect).toHaveTextContent(/Events, Campus Logistics & General Work/i);
  });

  it('allows /dashboard to load for silent refresh when access JWT expired but refresh_token exists', () => {
    const expiredPayload = Buffer.from(
      JSON.stringify({ role: 'STUDENT', sub: 'u-1', exp: Math.floor(Date.now() / 1000) - 60 }),
    ).toString('base64url');
    const expiredJwt = `hdr.${expiredPayload}.sig`;

    const reqWithRefresh = new NextRequest('http://localhost:3000/dashboard', {
      headers: { cookie: `token=${expiredJwt}; refresh_token=rt_valid_123` },
    });
    expect(proxy(reqWithRefresh).headers.get('location')).toBeNull();

    const reqWithoutRefresh = new NextRequest('http://localhost:3000/dashboard', {
      headers: { cookie: `token=${expiredJwt}` },
    });
    expect(proxy(reqWithoutRefresh).headers.get('location')).toContain('/sign-in');
  });

  it('toggles bookmark highlight color and marks already-applied jobs as Proposal sent', async () => {
    render(<PublicMarketplaceView initialTab="jobs" isAuthenticated />);

    const saveBtn = await screen.findByRole('button', {
      name: /Save NestJS \+ PostgreSQL Microservices API/i,
    });
    expect(saveBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(saveBtn);

    const savedBtn = await screen.findByRole('button', {
      name: /Unsave NestJS \+ PostgreSQL Microservices API/i,
    });
    expect(savedBtn).toHaveAttribute('aria-pressed', 'true');
    expect(savedBtn.className).toContain('bg-[#DCFCEB]');
    expect(savedBtn.className).toContain('text-[#0F6E4A]');

    expect(await screen.findByText(/Proposal sent/i)).toBeInTheDocument();
  });

  it('keeps milestone FUNDED across stale parent prop rerenders after Confirm Sandbox Capture', async () => {
    const baseContract = {
      id: 'ctr-sync-1',
      title: 'Sync Escrow Test',
      contractType: 'MILESTONE' as const,
      agreedPriceMinor: 149900,
      commissionBps: 1000,
      currency: 'INR',
      status: 'ACTIVE',
      createdAt: '2026-12-06T10:00:00.000Z',
      client: { id: 'c1', fullName: 'Rohan Bhandari', username: 'rohan' },
      freelancer: { id: 'f1', fullName: 'Alan Soul', username: 'alan' },
      milestones: [
        {
          id: 'ms-sync-1',
          title: 'Primary Delivery',
          amountMinor: 149900,
          currency: 'INR',
          sequenceOrder: 1,
          revisionCount: 0,
          status: 'CREATED' as const,
        },
      ],
    };

    const { rerender } = render(
      <ContractRoomPanel
        viewerRole="CLIENT"
        contract={baseContract}
        onRefresh={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Fund via Razorpay Route/i }));
    const captureBtn = await screen.findByRole('button', {
      name: /Confirm Sandbox Capture \(order_rzp_mock_99\)/i,
    });
    expect(screen.getByText('FUNDING_PENDING')).toBeInTheDocument();

    fireEvent.click(captureBtn);
    expect(await screen.findByText('FUNDED')).toBeInTheDocument();

    // Simulate an older concurrent refresh resolving with FUNDING_PENDING after verify succeeded
    rerender(
      <ContractRoomPanel
        viewerRole="CLIENT"
        contract={{
          ...baseContract,
          milestones: [{ ...baseContract.milestones[0], status: 'FUNDING_PENDING' }],
        }}
        onRefresh={vi.fn()}
      />,
    );

    expect(screen.getByText('FUNDED')).toBeInTheDocument();
    expect(screen.queryByText('FUNDING_PENDING')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Confirm Sandbox Capture/i }),
    ).not.toBeInTheDocument();
  });

  it('renders Drive links, PDF cards, inline audio player, and grouped folder bundles in DeliverableMediaGallery', () => {
    const { container } = render(
      <DeliverableMediaGallery
        notes="Final exports ready: https://drive.google.com/drive/folders/abc123"
        fileRefs={[
          {
            name: 'voiceover.mp3',
            url: 'https://res.cloudinary.com/demo/video/upload/voiceover.mp3',
            kind: 'audio',
            size: 2048000,
          },
          {
            name: 'brand-guide.pdf',
            url: 'https://res.cloudinary.com/demo/raw/upload/brand-guide.pdf',
            kind: 'pdf',
            size: 512000,
          },
          {
            name: 'reel-9x16.mp4',
            url: 'https://res.cloudinary.com/demo/video/upload/reel-9x16.mp4',
            relativePath: 'exports/9x16/reel-9x16.mp4',
            kind: 'video',
            size: 4096000,
          },
        ]}
      />,
    );

    expect(screen.getByText('Google Drive Folder')).toBeInTheDocument();
    expect(screen.getByText('voiceover.mp3')).toBeInTheDocument();
    expect(container.querySelector('audio')).toBeTruthy();
    expect(screen.getByText('brand-guide.pdf')).toBeInTheDocument();
    expect(screen.getByText('exports/')).toBeInTheDocument();
    expect(screen.getByText('exports/9x16/reel-9x16.mp4')).toBeInTheDocument();
  });

  it('renders Pastel Studio primitives: editorial hero, 4 pastel KPIs, icon rail, and active mode grid', () => {
    const onSwitch = vi.fn();
    const onRailClick = vi.fn();

    render(
      <div>
        <PastelDesktopIconRail
          items={[
            {
              id: 'overview',
              label: 'Client Overview',
              icon: Briefcase,
              active: true,
              onClick: onRailClick,
            },
            {
              id: 'wallet',
              label: 'Wallet',
              icon: Wallet,
              href: '/workspace/withdrawals',
            },
          ]}
        />
        <PastelEditorialHero
          title="Client Hiring Console"
          badge="Jobs & Escrow"
          subtitle="Publish project briefs, shortlist applicants, and manage milestones & invoices."
        />
        <PastelActiveModeCard
          activeMode="CLIENT"
          isAdminCapable
          onSwitch={onSwitch}
        />
        <PastelKpiCard
          tone="mint"
          label="Published jobs"
          value={3}
          sublabel="2 active"
          icon={Briefcase}
          href="/client/jobs"
        />
      </div>,
    );

    expect(screen.getByRole('heading', { name: 'Client Hiring Console' })).toBeInTheDocument();
    expect(screen.getByText('Jobs & Escrow')).toBeInTheDocument();
    expect(screen.getByText('Workspace role')).toBeInTheDocument();
    expect(screen.getByText('Published jobs')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Back to Dashboard/i })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(screen.getByRole('link', { name: /Help & Escrow Safety/i })).toHaveAttribute(
      'href',
      '/trust-and-safety',
    );
    expect(screen.getByRole('link', { name: /Workspace Settings/i })).toHaveAttribute(
      'href',
      '/settings',
    );

    fireEvent.click(screen.getByRole('button', { name: /Client Overview/i }));
    expect(onRailClick).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Freelancer/i }));
    expect(onSwitch).toHaveBeenCalledWith('FREELANCER');
  });

  it('isolates Client spend vs Freelancer earnings by currentUserId in BillingAndInvoicesPanel', () => {
    const sharedFinance = {
      balances: { currency: 'INR', availableBalanceMinor: 0, withdrawnTotalMinor: 0 },
      summary: {
        grossSettledMinor: 300000,
        totalCommissionMinor: 30000,
        netSettledMinor: 270000,
        escrowCapturedMinor: 300000,
        invoiceCount: 1,
        paymentCount: 1,
        payoutCount: 0,
      },
      payments: [
        {
          id: 'pay-role-1',
          clientId: 'client-user-1',
          provider: 'RAZORPAY_ROUTE' as const,
          providerOrderId: 'order_rzp_client_only',
          amountMinor: 300000,
          currency: 'INR',
          status: 'CAPTURED',
          isSandbox: true,
          createdAt: '2026-12-07T00:00:00.000Z',
          milestone: {
            id: 'ms-role-1',
            title: 'Primary Delivery',
            status: 'SETTLED' as const,
            contractId: 'ctr-role-1',
            contract: { id: 'ctr-role-1', title: 'Campus Fest Promo Reel', commissionBps: 1000 },
          },
        },
      ],
      payouts: [],
      invoices: [
        {
          id: 'inv-role-1',
          invoiceNumber: 'INV-2026-CLIENT1',
          subtotalMinor: 300000,
          platformFeeMinor: 30000,
          taxMinor: 0,
          totalMinor: 300000,
          netPayoutMinor: 270000,
          commissionBps: 1000,
          currency: 'INR',
          createdAt: '2026-12-07T00:00:00.000Z',
          contract: {
            id: 'ctr-role-1',
            title: 'Campus Fest Promo Reel',
            commissionBps: 1000,
            clientId: 'client-user-1',
            freelancerId: 'freelancer-user-2',
            client: { id: 'client-user-1', fullName: 'Rohan Bhandari' },
            freelancer: { id: 'freelancer-user-2', fullName: 'Alan Soul' },
          },
        },
      ],
      providerAccounts: [],
    };

    const { rerender } = render(
      <BillingAndInvoicesPanel
        finance={sharedFinance}
        mode="FREELANCER"
        currentUserId="client-user-1"
      />,
    );

    // Client spend must NOT leak into Freelancer earnings/invoices for the client user
    expect(screen.getByText(/GST Tax Invoices \(0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Escrow Payment Orders \(0\)/i)).toBeInTheDocument();
    expect(screen.queryByText('INV-2026-CLIENT1')).not.toBeInTheDocument();

    // Switching to CLIENT mode displays their client escrow spend & invoice
    rerender(
      <BillingAndInvoicesPanel
        finance={sharedFinance}
        mode="CLIENT"
        currentUserId="client-user-1"
      />,
    );

    expect(screen.getByText(/GST Tax Invoices \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Escrow Payment Orders \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('INV-2026-CLIENT1')).toBeInTheDocument();
  });

  it('enforces consolidated workspace routes, admin gating, and Marketplace entrypoints', () => {
    expect(WORKSPACE_MODE_ROUTES).toEqual({
      FREELANCER: '/workspace',
      CLIENT: '/client/dashboard',
      AGENCY: '/agency',
      ADMIN: '/admin',
    });

    expect(isUserAdminCapable({ role: 'STUDENT' })).toBe(false);
    expect(isUserAdminCapable({ role: 'CAMPUS_ADMIN' })).toBe(true);
    expect(isUserAdminCapable({ role: 'FINANCE_OPERATOR' })).toBe(true);
    expect(isUserAdminCapable({ role: 'STUDENT', capabilities: { isAdminCapable: true } })).toBe(
      true,
    );

    render(<AppLauncher userRole="STUDENT" />);
    fireEvent.click(screen.getByRole('button', { name: /Workspace App Switcher/i }));
    expect(screen.getByRole('link', { name: /Marketplace/i })).toHaveAttribute('href', '/freelance');
    expect(screen.getByRole('link', { name: /Freelancer/i })).toHaveAttribute('href', '/workspace');
    expect(screen.getByRole('link', { name: /Client Hub/i })).toHaveAttribute(
      'href',
      '/client/dashboard',
    );
    expect(screen.getByRole('link', { name: /Agency/i })).toHaveAttribute('href', '/agency');
  });
});
