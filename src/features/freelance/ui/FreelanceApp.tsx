'use client';

import React, { useMemo, useState, useEffect } from 'react';
import {
  Plus,
  Shield,
  CheckCircle2,
  X,
  Trash2,
  Search,
  Briefcase,
  Sparkles,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  Loader2,
  Layers,
  Users,
} from 'lucide-react';
import {
  CampusGig,
  ContractCategory,
  FreelanceContract,
} from '../types/freelance.types';
import { useFreelanceGigs } from '../hooks/useFreelanceGigs';
import {
  computeFreelanceSummary,
  filterContracts,
  filterGigs,
} from '../utils/freelanceHelpers';
import { ContractDetailModal } from './ContractDetailModal';

const CATEGORIES = [
  'All',
  'Fullstack',
  'UI/UX Design',
  'Smart Contract',
  'Mobile App',
  'Code Bounty',
] as const;

const TEMPLATES = [
  {
    id: 'blank',
    title: 'Blank Contract',
    desc: 'Custom Escrow Vault',
    category: 'Custom' as ContractCategory,
    badgeLabel: 'Escrow Vault' as const,
    accent: 'from-slate-500 to-slate-700',
  },
  {
    id: 'escrow',
    title: 'Milestone Escrow',
    desc: 'Split Payout Stages',
    category: 'Fullstack' as ContractCategory,
    badgeLabel: 'Escrow Vault' as const,
    accent: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'design',
    title: 'UI/UX Sprint',
    desc: 'Figma Deliverable Lock',
    category: 'UI/UX Design' as ContractCategory,
    badgeLabel: 'Deliverable' as const,
    accent: 'from-violet-500 to-indigo-600',
  },
  {
    id: 'fullstack',
    title: 'Fullstack Build',
    desc: 'API & UI Milestone Spec',
    category: 'Fullstack' as ContractCategory,
    badgeLabel: 'Deliverable' as const,
    accent: 'from-blue-500 to-cyan-600',
  },
  {
    id: 'bounty',
    title: 'Code Bounty',
    desc: 'PR & Issue Verification',
    category: 'Code Bounty' as ContractCategory,
    badgeLabel: 'Peer Review' as const,
    accent: 'from-fuchsia-500 to-purple-600',
  },
  {
    id: 'mobile',
    title: 'Flutter Prototype',
    desc: 'Cross-Platform Sprint',
    category: 'Mobile App' as ContractCategory,
    badgeLabel: 'Deliverable' as const,
    accent: 'from-amber-500 to-orange-600',
  },
];

const INITIAL_CONTRACTS: FreelanceContract[] = [
  {
    id: 'cnt-1',
    title: 'Fullstack Next.js Prototype Escrow Agreement',
    clientName: 'Bhaumik Singh',
    clientEmail: 'bhaumik@iiitnr.edu.in',
    freelancerName: 'Rohan Singh Bhandari',
    description:
      'Milestone 2 approved. Escrow vault holds ₹12,000 locked until PR approval criteria are satisfied.',
    totalAmount: 12000,
    status: 'ESCROW_LOCKED',
    category: 'Fullstack',
    badgeLabel: 'Escrow Vault',
    createdAt: 'Oct 15, 2026',
    milestones: [
      {
        id: 'm1',
        title: 'Database schema & Auth API setup',
        amount: 5000,
        dueDate: '2026-10-20',
        isCompleted: true,
      },
      {
        id: 'm2',
        title: 'UI Dashboard & WebRTC signaling integration',
        amount: 7000,
        dueDate: '2026-10-28',
        isCompleted: false,
      },
    ],
  },
  {
    id: 'cnt-2',
    title: 'Solana Smart Contract Security Review',
    clientName: 'Dr. Mukherji Workspace',
    clientEmail: 'admin@iiitnr.edu.in',
    freelancerName: 'Rohan Singh Bhandari',
    description:
      'Auditing reentrancy attack vectors in minting contract. Test suite coverage verified at 99.4%.',
    totalAmount: 18500,
    status: 'ESCROW_LOCKED',
    category: 'Smart Contract',
    badgeLabel: 'Peer Review',
    createdAt: 'Oct 12, 2026',
    milestones: [
      {
        id: 'm3',
        title: 'Vulnerability threat vector report',
        amount: 8500,
        dueDate: '2026-10-18',
        isCompleted: true,
      },
      {
        id: 'm4',
        title: 'Automated fuzzing suite deliverable',
        amount: 10000,
        dueDate: '2026-10-25',
        isCompleted: false,
      },
    ],
  },
  {
    id: 'cnt-3',
    title: 'Campus Food Delivery App Prototype',
    clientName: 'Prateek Sharma',
    clientEmail: 'prateek@iiitnr.edu.in',
    freelancerName: 'Rohan Singh Bhandari',
    description:
      'Flutter navigation and push notification tokens integrated for hostel mess delivery orders.',
    totalAmount: 8500,
    status: 'COMPLETED',
    category: 'Mobile App',
    badgeLabel: 'Deliverable',
    createdAt: 'Oct 10, 2026',
    milestones: [
      {
        id: 'm5',
        title: 'UI mockup & Cart state',
        amount: 4000,
        dueDate: '2026-10-15',
        isCompleted: true,
      },
      {
        id: 'm6',
        title: 'Order dispatch webhook',
        amount: 4500,
        dueDate: '2026-10-24',
        isCompleted: true,
      },
    ],
  },
];

export function FreelanceApp() {
  const { gigs, isLoadingGigs, gigsError, createGig } = useFreelanceGigs();

  const [contracts, setContracts] = useState<FreelanceContract[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('northstar_contracts');
      if (saved) {
        try {
          return JSON.parse(saved) as FreelanceContract[];
        } catch {
          // fallback
        }
      }
    }
    return INITIAL_CONTRACTS;
  });

  const [activeTab, setActiveTab] = useState<'CONTRACTS' | 'GIGS'>('GIGS');
  const [selectedContract, setSelectedContract] = useState<FreelanceContract | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPostGigOpen, setIsPostGigOpen] = useState(false);

  const [templateDefaults, setTemplateDefaults] = useState<{
    title: string;
    category: ContractCategory;
    badgeLabel: 'Escrow Vault' | 'Peer Review' | 'Deliverable';
    clientName?: string;
    amount?: number;
    description?: string;
  }>({
    title: '',
    category: 'Fullstack',
    badgeLabel: 'Escrow Vault',
  });

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ESCROW_LOCKED' | 'COMPLETED'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('northstar_contracts', JSON.stringify(contracts));
    }
  }, [contracts]);

  const summary = useMemo(
    () => computeFreelanceSummary(contracts, gigs),
    [contracts, gigs],
  );

  const visibleContracts = useMemo(
    () => filterContracts(contracts, statusFilter, categoryFilter, searchQuery),
    [contracts, statusFilter, categoryFilter, searchQuery],
  );

  const visibleGigs = useMemo(
    () => filterGigs(gigs, categoryFilter, searchQuery),
    [gigs, categoryFilter, searchQuery],
  );

  const handleOpenTemplate = (tmpl: (typeof TEMPLATES)[0]) => {
    setTemplateDefaults({
      title: tmpl.id === 'blank' ? '' : tmpl.title,
      category: tmpl.category,
      badgeLabel: tmpl.badgeLabel,
    });
    setIsCreateOpen(true);
  };

  const handleStartEscrowFromGig = (gig: CampusGig) => {
    setTemplateDefaults({
      title: gig.title,
      category: (CATEGORIES.includes(gig.category as (typeof CATEGORIES)[number])
        ? gig.category
        : 'Fullstack') as ContractCategory,
      badgeLabel: 'Escrow Vault',
      clientName: gig.client?.fullName || 'Campus Client',
      amount: gig.budget,
      description: gig.description,
    });
    setIsCreateOpen(true);
  };

  const handleReleaseMilestone = (contractId: string, milestoneId: string) => {
    setContracts((prev) =>
      prev.map((c) => {
        if (c.id !== contractId) return c;
        const updatedMilestones = c.milestones.map((m) =>
          m.id === milestoneId ? { ...m, isCompleted: true } : m,
        );
        const isAllComplete = updatedMilestones.every((m) => m.isCompleted);
        const updatedContract: FreelanceContract = {
          ...c,
          milestones: updatedMilestones,
          status: isAllComplete ? 'COMPLETED' : c.status,
        };
        if (selectedContract?.id === contractId) {
          setSelectedContract(updatedContract);
        }
        return updatedContract;
      }),
    );
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-slate-50 via-white to-slate-50/70 pb-20">
      {/* 1. Bento Marketplace Hero & KPI Strip */}
      <div className="border-b border-slate-200/80 bg-white px-6 py-8 sm:px-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-slate-950 via-indigo-950 to-emerald-950 p-6 text-white shadow-xl sm:p-8">
            <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-indigo-500/25 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-emerald-300 backdrop-blur-sm">
                  <Shield className="h-3.5 w-3.5" />
                  <span>0% Take-Rate University Escrow & Gig Board</span>
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Campus Freelance & Milestone Vaults
                </h1>
                <p className="text-sm leading-relaxed text-slate-300">
                  Browse verified campus gigs, lock client budgets in milestone escrow, and get paid instantly on deliverable sign-off.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPostGigOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
                >
                  <Briefcase className="h-4 w-4" />
                  <span>Post Campus Gig</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTemplateDefaults({
                      title: '',
                      category: 'Fullstack',
                      badgeLabel: 'Escrow Vault',
                    });
                    setIsCreateOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/15"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Escrow Contract</span>
                </button>
              </div>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <KpiPill
                icon={<Wallet className="h-4 w-4 text-emerald-300" />}
                label="Escrow Volume"
                value={`₹${summary.totalEscrowVolume.toLocaleString('en-IN')}`}
              />
              <KpiPill
                icon={<TrendingUp className="h-4 w-4 text-sky-300" />}
                label="Released Payouts"
                value={`₹${summary.releasedVolume.toLocaleString('en-IN')}`}
              />
              <KpiPill
                icon={<Sparkles className="h-4 w-4 text-amber-300" />}
                label="Open Campus Gigs"
                value={`${summary.openGigsCount}`}
              />
              <KpiPill
                icon={<Layers className="h-4 w-4 text-violet-300" />}
                label="Active / Settled"
                value={`${summary.lockedCount} / ${summary.settledCount}`}
              />
            </div>
          </div>

          {/* 2. Quick Escrow Templates Strip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Quick Contract Blueprints
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                Click any blueprint to prefill a milestone escrow
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => handleOpenTemplate(tmpl)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md"
                >
                  <div className={`h-1.5 w-full bg-linear-to-r ${tmpl.accent}`} />
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
                      <Plus className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="truncate text-xs font-bold text-slate-900">{tmpl.title}</p>
                      <p className="truncate text-[11px] text-slate-500">{tmpl.desc}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Marketplace Workspace (Gigs + Escrow Vaults) */}
      <div className="mx-auto max-w-6xl space-y-5 px-6 pt-8 sm:px-10">
        {/* Toolbar: Switcher + Search + Category Chips */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex w-fit rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('GIGS')}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'GIGS'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Open Campus Gigs ({visibleGigs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('CONTRACTS')}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'CONTRACTS'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Escrow Vaults ({visibleContracts.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-56 flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gigs, clients, skills..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>

            {activeTab === 'CONTRACTS' && (
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                {(['ALL', 'ESCROW_LOCKED', 'COMPLETED'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      statusFilter === status
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {status === 'ALL'
                      ? 'All'
                      : status === 'ESCROW_LOCKED'
                        ? 'Locked'
                        : 'Settled'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition ${
                categoryFilter === cat
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Tab 1: Live Campus Gigs */}
        {activeTab === 'GIGS' && (
          <div className="space-y-4">
            {isLoadingGigs ? (
              <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-14 text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                <span className="text-xs font-medium">Loading live university gig board...</span>
              </div>
            ) : gigsError && visibleGigs.length === 0 ? (
              <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-8 text-center">
                <p className="text-xs font-semibold text-amber-900">{gigsError}</p>
                <p className="mt-1 text-[11px] text-amber-700">
                  You can still create an Escrow Vault or post a new Campus Gig anytime.
                </p>
              </div>
            ) : visibleGigs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Briefcase className="mx-auto mb-3 h-8 w-8 text-slate-400" />
                <h3 className="text-sm font-bold text-slate-800">No open gigs match this filter</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Be the first on your campus to post a gig or clear the search filter.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPostGigOpen(true)}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Post Campus Gig
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {visibleGigs.map((gig) => (
                  <div
                    key={gig.id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                          {gig.category}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-slate-900">
                          ₹{Number(gig.budget || 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div>
                        <h3 className="line-clamp-1 text-sm font-bold text-slate-900">
                          {gig.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                          {gig.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-medium text-slate-700">
                          {gig.client?.fullName || 'Campus Peer'}
                        </span>
                        <span>• {gig.proposals?.length ?? 0} bids</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartEscrowFromGig(gig)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-indigo-600"
                      >
                        <span>Start Escrow</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Escrow Contracts */}
        {activeTab === 'CONTRACTS' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleContracts.map((c) => {
              const completed = c.milestones.filter((m) => m.isCompleted).length;
              const pct =
                c.milestones.length > 0
                  ? Math.round((completed / c.milestones.length) * 100)
                  : 0;

              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedContract(c)}
                  className="flex cursor-pointer flex-col justify-between space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        {c.category}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-emerald-700">
                        ₹{c.totalAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <h4 className="line-clamp-1 text-sm font-bold text-slate-900">{c.title}</h4>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {c.description}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
                        <span>
                          Milestones ({completed}/{c.milestones.length})
                        </span>
                        <span className="font-semibold text-slate-700">{pct}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            c.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-indigo-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
                      <span className="text-slate-500">Client: {c.clientName}</span>
                      <span className="flex items-center gap-1 font-semibold text-emerald-600">
                        {c.status === 'COMPLETED' ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Settled
                          </>
                        ) : (
                          <>
                            <Shield className="h-3.5 w-3.5" /> Escrow Locked
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Escrow Modal */}
      {isCreateOpen && (
        <CreateContractModal
          defaultTitle={templateDefaults.title}
          defaultCategory={templateDefaults.category}
          defaultBadgeLabel={templateDefaults.badgeLabel}
          defaultClientName={templateDefaults.clientName}
          defaultAmount={templateDefaults.amount}
          defaultDescription={templateDefaults.description}
          onClose={() => setIsCreateOpen(false)}
          onCreated={(newContract) => {
            setContracts([newContract, ...contracts]);
            setActiveTab('CONTRACTS');
            setIsCreateOpen(false);
          }}
        />
      )}

      {/* Post Campus Gig Modal (Live Backend API) */}
      {isPostGigOpen && (
        <PostGigModal
          onClose={() => setIsPostGigOpen(false)}
          onSubmit={async (payload) => {
            await createGig(payload);
            setIsPostGigOpen(false);
            setActiveTab('GIGS');
          }}
        />
      )}

      {/* Contract Detail & Escrow Release Modal */}
      <ContractDetailModal
        contract={selectedContract}
        onClose={() => setSelectedContract(null)}
        onReleaseMilestone={handleReleaseMilestone}
      />
    </div>
  );
}

function KpiPill({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/8 px-3.5 py-3 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1 font-mono text-lg font-extrabold text-white">{value}</p>
    </div>
  );
}

interface PostGigModalProps {
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    budget: number;
    category: string;
  }) => Promise<void>;
}

function PostGigModal({ onClose, onSubmit }: PostGigModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Fullstack');
  const [budget, setBudget] = useState(3500);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || budget < 50) {
      setError('Enter a title, scope, and a budget of at least ₹50.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSubmit({ title, description, budget, category });
    } catch {
      setError('Could not publish gig right now. Check connection and try again.');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Post Campus Gig</h3>
              <p className="text-[11px] text-slate-500">
                Visible to verified peers on your university campus
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Gig Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build Mess Menu Feedback Portal"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500"
              >
                <option value="Fullstack">Fullstack</option>
                <option value="UI/UX Design">UI/UX Design</option>
                <option value="Mobile App">Mobile App</option>
                <option value="Smart Contract">Smart Contract</option>
                <option value="Code Bounty">Code Bounty</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Budget (₹)</label>
              <input
                type="number"
                min={50}
                required
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deliverable Requirements
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tech stack, expected timeline, and test criteria..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-emerald-500"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Publish Gig</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateContractModalProps {
  defaultTitle: string;
  defaultCategory: ContractCategory;
  defaultBadgeLabel: 'Escrow Vault' | 'Peer Review' | 'Deliverable';
  defaultClientName?: string;
  defaultAmount?: number;
  defaultDescription?: string;
  onClose: () => void;
  onCreated: (contract: FreelanceContract) => void;
}

function CreateContractModal({
  defaultTitle,
  defaultCategory,
  defaultBadgeLabel,
  defaultClientName = '',
  defaultAmount = 6000,
  defaultDescription = '',
  onClose,
  onCreated,
}: CreateContractModalProps) {
  const [title, setTitle] = useState(defaultTitle);
  const [clientName, setClientName] = useState(defaultClientName);
  const [clientEmail, setClientEmail] = useState('');
  const [category, setCategory] = useState<ContractCategory>(defaultCategory);
  const [badgeLabel, setBadgeLabel] = useState(defaultBadgeLabel);
  const [description, setDescription] = useState(defaultDescription);
  const [milestones, setMilestones] = useState<Array<{ title: string; amount: number }>>([
    { title: 'Milestone 1: Prototype Deliverable', amount: defaultAmount },
  ]);

  const handleAddMilestone = () => {
    setMilestones([
      ...milestones,
      { title: `Milestone ${milestones.length + 1}: Final Review`, amount: 4000 },
    ]);
  };

  const handleRemoveMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !clientName.trim()) return;

    const totalAmount = milestones.reduce((sum, m) => sum + Number(m.amount || 0), 0);

    const newContract: FreelanceContract = {
      id: `cnt-${Date.now()}`,
      title: title.trim(),
      clientName: clientName.trim(),
      clientEmail:
        clientEmail.trim() ||
        `${clientName.toLowerCase().replace(/\s+/g, '')}@iiitnr.edu.in`,
      freelancerName: 'Current User',
      description:
        description.trim() ||
        'Deliverables governed by automated smart milestone release criteria.',
      totalAmount,
      status: 'ESCROW_LOCKED',
      category,
      badgeLabel,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      milestones: milestones.map((m, idx) => ({
        id: `ms-${idx + 1}-${Date.now()}`,
        title: m.title,
        amount: Number(m.amount),
        dueDate: '2026-11-15',
        isCompleted: false,
      })),
    };

    onCreated(newContract);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Initiate Escrow Agreement</h3>
              <p className="text-[11px] text-slate-500">
                Funds remain locked until deliverables are verified
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Agreement / Deliverable Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Next.js Mobile-Responsive Dashboard"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Client / Peer Name
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Manish Sharma"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Client Email (Optional)
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="e.g. client@iiitnr.edu.in"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
            <select
              value={category}
              onChange={(e) => {
                const cat = e.target.value as ContractCategory;
                setCategory(cat);
                setBadgeLabel(
                  cat === 'Smart Contract'
                    ? 'Peer Review'
                    : cat === 'UI/UX Design'
                      ? 'Deliverable'
                      : 'Escrow Vault',
                );
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500"
            >
              <option value="Fullstack">Fullstack Development</option>
              <option value="UI/UX Design">UI/UX Design Sprint</option>
              <option value="Smart Contract">Smart Contract Audit</option>
              <option value="Mobile App">Mobile Prototype</option>
              <option value="Code Bounty">Code Bug Bounty</option>
              <option value="Custom">Custom Agreement</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Scope of Work</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain PR requirements, deliverables, and test criteria..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">Escrow Milestones</label>
              <button
                type="button"
                onClick={handleAddMilestone}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <Plus className="h-3 w-3" /> Add Step
              </button>
            </div>

            {milestones.map((ms, index) => (
              <div
                key={index}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2"
              >
                <input
                  type="text"
                  required
                  value={ms.title}
                  onChange={(e) => {
                    const copy = [...milestones];
                    copy[index].title = e.target.value;
                    setMilestones(copy);
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <div className="flex w-28 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
                  <span className="text-[11px] text-slate-500">₹</span>
                  <input
                    type="number"
                    required
                    value={ms.amount}
                    onChange={(e) => {
                      const copy = [...milestones];
                      copy[index].amount = Number(e.target.value);
                      setMilestones(copy);
                    }}
                    className="w-full text-xs outline-none"
                  />
                </div>
                {milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMilestone(index)}
                    className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              Lock in Escrow Vault
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
