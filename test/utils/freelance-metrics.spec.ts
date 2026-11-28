import { describe, expect, it } from 'vitest';
import {
  computeFreelanceSummary,
  filterContracts,
  filterGigs,
} from '@/features/freelance/utils/freelanceHelpers';
import { CampusGig, FreelanceContract } from '@/features/freelance/types/freelance.types';

const SAMPLE_CONTRACTS: FreelanceContract[] = [
  {
    id: 'c1',
    title: 'Next.js Portal Redesign',
    clientName: 'Dr. Roy',
    clientEmail: 'roy@iiitnr.edu.in',
    freelancerName: 'Jason',
    description: 'Dashboard + responsive header refactor',
    totalAmount: 10000,
    status: 'ESCROW_LOCKED',
    category: 'Fullstack',
    createdAt: 'Oct 20, 2026',
    milestones: [
      { id: 'm1', title: 'Wireframes', amount: 4000, dueDate: '2026-10-22', isCompleted: true },
      { id: 'm2', title: 'Production PR', amount: 6000, dueDate: '2026-10-29', isCompleted: false },
    ],
  },
  {
    id: 'c2',
    title: 'Design System Tokens',
    clientName: 'Aarav',
    clientEmail: 'aarav@iiitnr.edu.in',
    freelancerName: 'Jason',
    description: 'Figma tokens and Flutter palette export',
    totalAmount: 5000,
    status: 'COMPLETED',
    category: 'UI/UX Design',
    createdAt: 'Oct 18, 2026',
    milestones: [
      { id: 'm3', title: 'Token Spec', amount: 5000, dueDate: '2026-10-19', isCompleted: true },
    ],
  },
];

const SAMPLE_GIGS: CampusGig[] = [
  {
    id: 'g1',
    title: 'Flutter Campus Bus Tracker',
    description: 'Need GPS map overlay + push alerts for hostel shuttle.',
    budget: 7500,
    category: 'Mobile App',
    client: { fullName: 'Hostel Council' },
    proposals: [{ id: 'p1' }],
  },
];

describe('freelanceHelpers', () => {
  it('computes escrow totals, released volume, and counts accurately', () => {
    const summary = computeFreelanceSummary(SAMPLE_CONTRACTS, SAMPLE_GIGS);
    expect(summary.totalEscrowVolume).toBe(15000);
    expect(summary.releasedVolume).toBe(9000);
    expect(summary.lockedCount).toBe(1);
    expect(summary.settledCount).toBe(1);
    expect(summary.openGigsCount).toBe(1);
  });

  it('filters contracts and gigs cleanly by status, category, and query', () => {
    expect(filterContracts(SAMPLE_CONTRACTS, 'COMPLETED', 'All', '')).toHaveLength(1);
    expect(filterContracts(SAMPLE_CONTRACTS, 'ALL', 'Fullstack', 'portal')).toHaveLength(1);
    expect(filterGigs(SAMPLE_GIGS, 'Mobile App', 'shuttle')).toHaveLength(1);
    expect(filterGigs(SAMPLE_GIGS, 'Fullstack', '')).toHaveLength(0);
  });
});
