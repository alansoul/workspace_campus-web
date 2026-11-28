export type ContractStatus = 'ESCROW_LOCKED' | 'IN_REVIEW' | 'COMPLETED' | 'DRAFT';

export type ContractCategory =
  | 'Fullstack'
  | 'UI/UX Design'
  | 'Smart Contract'
  | 'Mobile App'
  | 'Code Bounty'
  | 'Custom'
  | 'Design'
  | 'Bounty';

export interface Milestone {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  isCompleted: boolean;
  deliverableNote?: string;
}

export interface FreelanceContract {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string;
  freelancerName: string;
  description: string;
  totalAmount: number;
  status: ContractStatus;
  category: ContractCategory;
  badgeLabel?: 'Escrow Vault' | 'Peer Review' | 'Deliverable';
  createdAt: string;
  milestones: Milestone[];
}

export interface CampusGig {
  id: string;
  title: string;
  description: string;
  budget: number;
  category: string;
  status?: string;
  createdAt?: string;
  client?: {
    fullName?: string;
  };
  proposals?: Array<{ id?: string }>;
}
