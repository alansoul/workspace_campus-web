import {
  Activity,
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  CheckSquare,
  CreditCard,
  FileText,
  FolderKanban,
  Gavel,
  Globe,
  GraduationCap,
  HeartPulse,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Percent,
  RotateCcw,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import type { AdminSectionKey } from '../types/admin.types';

export interface AdminNavItem {
  key: AdminSectionKey;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles?: string[];
}

export interface AdminNavGroup {
  id: string;
  label: string;
  items: AdminNavItem[];
}

const ALL_ADMIN_ROLES = [
  'ADMIN',
  'SUPER_ADMIN',
  'CAMPUS_ADMIN',
  'FINANCE_OPERATOR',
  'SUPPORT_OPERATOR',
];

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'overview',
    label: 'PLATFORM OVERVIEW',
    items: [
      { key: 'overview', href: '/admin', label: 'Dashboard', icon: LayoutDashboard, allowedRoles: ALL_ADMIN_ROLES },
      { key: 'activity', href: '/admin/activity', label: 'Live Activity', icon: Activity, allowedRoles: ALL_ADMIN_ROLES },
      { key: 'health', href: '/admin/health', label: 'System Health', icon: HeartPulse, allowedRoles: ALL_ADMIN_ROLES },
    ],
  },
  {
    id: 'people',
    label: 'PEOPLE & ORGANIZATIONS',
    items: [
      { key: 'users', href: '/admin/users', label: 'All Users', icon: Users, allowedRoles: ALL_ADMIN_ROLES },
      {
        key: 'students',
        href: '/admin/students',
        label: 'Student & Campus',
        icon: GraduationCap,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'freelancers',
        href: '/admin/freelancers',
        label: 'Freelancers',
        icon: UserCheck,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'clients',
        href: '/admin/clients',
        label: 'Clients & Orgs',
        icon: Briefcase,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'agencies',
        href: '/admin/agencies',
        label: 'Agencies',
        icon: Building2,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR', 'FINANCE_OPERATOR'],
      },
      {
        key: 'verification',
        href: '/admin/verification',
        label: 'KYC & Identity',
        icon: ShieldCheck,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'staff',
        href: '/admin/staff',
        label: 'Admin & Staff RBAC',
        icon: Lock,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN'],
      },
    ],
  },
  {
    id: 'marketplace',
    label: 'MARKETPLACE MANAGEMENT',
    items: [
      {
        key: 'jobs',
        href: '/admin/jobs',
        label: 'Jobs & Projects',
        icon: Briefcase,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'services',
        href: '/admin/services',
        label: 'Services & Packages',
        icon: ShoppingBag,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'categories',
        href: '/admin/categories',
        label: 'Categories & Skills',
        icon: FolderKanban,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'reviews',
        href: '/admin/reviews',
        label: 'Portfolio & Reviews',
        icon: Award,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
      {
        key: 'moderation',
        href: '/admin/moderation',
        label: 'Reported Content',
        icon: AlertTriangle,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'CAMPUS_ADMIN', 'SUPPORT_OPERATOR'],
      },
    ],
  },
  {
    id: 'work',
    label: 'WORK & DISPUTES',
    items: [
      { key: 'contracts', href: '/admin/contracts', label: 'All Contracts', icon: Layers, allowedRoles: ALL_ADMIN_ROLES },
      { key: 'disputes', href: '/admin/disputes', label: 'Dispute Centre', icon: Gavel, allowedRoles: ALL_ADMIN_ROLES },
      { key: 'tickets', href: '/admin/tickets', label: 'Support Tickets', icon: LifeBuoy, allowedRoles: ALL_ADMIN_ROLES },
    ],
  },
  {
    id: 'finance',
    label: 'FINANCIAL OPERATIONS',
    items: [
      {
        key: 'payments',
        href: '/admin/payments',
        label: 'Escrow & Payments',
        icon: CreditCard,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR'],
      },
      {
        key: 'payouts',
        href: '/admin/payouts',
        label: 'Payouts & Withdrawals',
        icon: Wallet,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR'],
      },
      {
        key: 'refunds',
        href: '/admin/refunds',
        label: 'Refund Management',
        icon: RotateCcw,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR'],
      },
      {
        key: 'commissions',
        href: '/admin/commissions',
        label: 'Invoices & Commission',
        icon: Percent,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR'],
      },
      {
        key: 'reconciliation',
        href: '/admin/reconciliation',
        label: 'Reconciliation & Webhooks',
        icon: Scale,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR'],
      },
    ],
  },
  {
    id: 'security',
    label: 'TRUST & SECURITY',
    items: [
      { key: 'reports', href: '/admin/reports', label: 'Audit Logs', icon: FileText, allowedRoles: ALL_ADMIN_ROLES },
      { key: 'security', href: '/admin/security', label: 'Security & Sessions', icon: CheckSquare, allowedRoles: ALL_ADMIN_ROLES },
    ],
  },
  {
    id: 'config',
    label: 'PLATFORM CONFIGURATION',
    items: [
      {
        key: 'settings',
        href: '/admin/settings',
        label: 'Settings & Flags',
        icon: Settings,
        allowedRoles: ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OPERATOR'],
      },
    ],
  },
];

export const ADMIN_SECTION_ICON_MAP: Record<AdminSectionKey, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  activity: Activity,
  health: HeartPulse,
  users: Users,
  students: GraduationCap,
  freelancers: UserCheck,
  clients: Briefcase,
  agencies: Building2,
  verification: ShieldCheck,
  staff: Lock,
  jobs: Briefcase,
  services: ShoppingBag,
  categories: FolderKanban,
  reviews: Award,
  moderation: AlertTriangle,
  contracts: Layers,
  disputes: Gavel,
  tickets: LifeBuoy,
  payments: CreditCard,
  payouts: Wallet,
  refunds: RotateCcw,
  commissions: Percent,
  reconciliation: Scale,
  reports: FileText,
  security: Globe,
  settings: Sparkles,
};

const VALID_SECTIONS = new Set<AdminSectionKey>(
  ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((item) => item.key)),
);

export function resolveAdminSection(pathname: string): AdminSectionKey {
  const clean = pathname.replace(/\/+$/, '');
  if (!clean || clean === '/admin') return 'overview';
  const slug = clean.split('/').pop() as AdminSectionKey | undefined;
  if (slug && VALID_SECTIONS.has(slug)) {
    return slug;
  }
  return 'overview';
}

export function canRoleAccessAdminNavItem(role: string | undefined, item: AdminNavItem): boolean {
  if (!item.allowedRoles || item.allowedRoles.length === 0) return true;
  if (!role) return false;
  return item.allowedRoles.includes(role);
}
