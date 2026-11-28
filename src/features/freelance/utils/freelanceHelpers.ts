import { CampusGig, FreelanceContract } from '../types/freelance.types';

export interface FreelanceSummary {
  totalEscrowVolume: number;
  releasedVolume: number;
  lockedCount: number;
  settledCount: number;
  openGigsCount: number;
}

/** Calculates headline KPI metrics for contracts and open campus gigs. */
export function computeFreelanceSummary(
  contracts: FreelanceContract[],
  gigs: CampusGig[],
): FreelanceSummary {
  let totalEscrowVolume = 0;
  let releasedVolume = 0;
  let lockedCount = 0;
  let settledCount = 0;

  for (const contract of contracts) {
    totalEscrowVolume += Number(contract.totalAmount || 0);
    if (contract.status === 'COMPLETED') {
      settledCount += 1;
    } else {
      lockedCount += 1;
    }
    for (const ms of contract.milestones) {
      if (ms.isCompleted) {
        releasedVolume += Number(ms.amount || 0);
      }
    }
  }

  return {
    totalEscrowVolume,
    releasedVolume,
    lockedCount,
    settledCount,
    openGigsCount: gigs.length,
  };
}

/** Filters contracts by status, category, and free-text query. */
export function filterContracts(
  contracts: FreelanceContract[],
  statusFilter: 'ALL' | 'ESCROW_LOCKED' | 'COMPLETED',
  categoryFilter: string,
  searchQuery: string,
): FreelanceContract[] {
  const q = searchQuery.trim().toLowerCase();
  return contracts.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.clientName.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  });
}

/** Filters open campus gigs by category and search query. */
export function filterGigs(
  gigs: CampusGig[],
  categoryFilter: string,
  searchQuery: string,
): CampusGig[] {
  const q = searchQuery.trim().toLowerCase();
  return gigs.filter((g) => {
    if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q) ||
      (g.client?.fullName || '').toLowerCase().includes(q)
    );
  });
}
