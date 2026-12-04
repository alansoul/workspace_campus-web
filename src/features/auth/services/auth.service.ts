// campus-web/src/features/auth/services/auth.service.ts
import { axiosInstance } from '@/lib/api';
import {
  AuthResponse,
  DomainResolution,
  LoginPayload,
  SessionDeviceRecord,
  UpdateProfilePayload,
  WorkspaceCapabilities,
  WorkspaceMode,
} from '../types/auth.types';

let inFlightSessionRequest: Promise<AuthResponse> | null = null;

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const maybeStatus =
    (err as { status?: number; response?: { status?: number } }).status ??
    (err as { response?: { status?: number } }).response?.status;
  if (maybeStatus === 429) return true;
  const msg = (err as { message?: string }).message;
  return typeof msg === 'string' && msg.includes('Too Many Requests');
}

export const authService = {
  // Resolve university domain (passes both full email and extracted domain)
  async resolveDomain(email: string): Promise<DomainResolution> {
    const cleanEmail = email.trim().toLowerCase();
    const domain = cleanEmail.includes('@')
      ? cleanEmail.split('@')[1] || ''
      : cleanEmail;

    const { data } = await axiosInstance.get<DomainResolution>(
      '/auth/resolve-domain',
      {
        params: { email: cleanEmail, domain },
      },
    );
    return data;
  },

  // Login
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await axiosInstance.post<AuthResponse>(
      '/auth/login',
      payload,
    );
    return data;
  },

  // Hydrate session from cookie (coalesces concurrent calls & backs off once on 429)
  async getCurrentSession(): Promise<AuthResponse> {
    if (inFlightSessionRequest) {
      return inFlightSessionRequest;
    }

    const fetchSession = async (): Promise<AuthResponse> => {
      try {
        const { data } = await axiosInstance.get<AuthResponse>('/auth/me');
        return data;
      } catch (err) {
        if (!isRateLimitError(err)) throw err;
        await new Promise((resolve) => setTimeout(resolve, 900));
        const { data } = await axiosInstance.get<AuthResponse>('/auth/me');
        return data;
      }
    };

    inFlightSessionRequest = fetchSession().finally(() => {
      inFlightSessionRequest = null;
    });
    return inFlightSessionRequest;
  },

  // Update profile fields in PostgreSQL
  async updateProfile(payload: UpdateProfilePayload): Promise<AuthResponse> {
    const { data } = await axiosInstance.patch<AuthResponse>('/auth/me', payload);
    return data;
  },

  // Logout
  async logout(): Promise<void> {
    await axiosInstance.post('/auth/logout');
  },

  async switchWorkspaceMode(
    mode: WorkspaceMode,
    organizationId?: string,
  ): Promise<{
    activeWorkspaceMode: WorkspaceMode;
    activeOrganizationId: string | null;
    capabilities: WorkspaceCapabilities;
  }> {
    const { data } = await axiosInstance.post<{
      activeWorkspaceMode: WorkspaceMode;
      activeOrganizationId: string | null;
      capabilities: WorkspaceCapabilities;
    }>('/auth/switch-mode', {
      mode,
      ...(organizationId ? { organizationId } : {}),
    });
    return data;
  },

  async listSessions(): Promise<SessionDeviceRecord[]> {
    const { data } = await axiosInstance.get<SessionDeviceRecord[]>('/auth/sessions');
    return Array.isArray(data) ? data : [];
  },

  async revokeSession(sessionId: string): Promise<void> {
    await axiosInstance.delete(`/auth/sessions/${sessionId}`);
  },
};

export default authService;