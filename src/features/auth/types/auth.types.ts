export type AccountType = 'INSTITUTIONAL' | 'INDIVIDUAL';

export type UserRole =
  | 'STUDENT'
  | 'FACULTY'
  | 'ADMIN'
  | 'CAMPUS_ADMIN'
  | 'SUPER_ADMIN'
  | 'INDIVIDUAL';

export interface UserSession {
  id: string;
  email: string;
  name: string;
  fullName?: string;
  username?: string;
  role: UserRole;
  accountType: AccountType;
  avatarUrl?: string;
  universityId?: string | null;
  universityName?: string | null;
  universityDomain?: string | null;
  institutionalEmail?: string | null;
  isEmailVerified?: boolean;
  bio?: string | null;
  phone?: string | null;
  skills?: string[];
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  branch?: string | null;
  semester?: number | null;
  section?: string | null;
  rollNumber?: string | null;
  cgpa?: number | null;
  batch?: string | number | null;
}

export interface UpdateProfilePayload {
  fullName?: string;
  bio?: string | null;
  phone?: string | null;
  skills?: string[];
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  branch?: string | null;
  semester?: number | null;
  section?: string | null;
  rollNumber?: string | null;
  cgpa?: number | null;
}

export interface DomainResolution {
  isRegistered: boolean;
  universityId?: string;
  universityName?: string;
  isGmail?: boolean;
  isUniversity?: boolean;
  logoUrl?: string;
  requiresOtp?: boolean;
  errorMessage?: string;
  allowed?: boolean;
  domain?: string;
  university?: {
    id: string;
    name: string;
    shortCode?: string;
    logoUrl?: string | null;
  } | null;
}

export interface LoginPayload {
  email: string;
  password?: string;
  otp?: string;
}

export interface AuthResponse {
  user: UserSession;
  token?: string;
}