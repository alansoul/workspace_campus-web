'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  UserSession,
  LoginPayload,
  UpdateProfilePayload,
  WorkspaceMode,
} from '../types/auth.types';
import { authService } from '../services/auth.service';

export interface AuthContextType {
  user: UserSession | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionError: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateSessionProfile: (payload: UpdateProfilePayload) => Promise<void>;
  switchWorkspaceMode: (mode: WorkspaceMode, organizationId?: string) => Promise<void>;
}

const defaultAuthContext: AuthContextType = {
  user: null,
  isLoading: true,
  isAuthenticated: false,
  sessionError: null,
  login: async () => {},
  logout: async () => {},
  refreshSession: async () => {},
  updateSessionProfile: async () => {},
  switchWorkspaceMode: async () => {},
};

function normalizeUserSession(u: UserSession): UserSession {
  const resolvedName =
    u.name?.trim() ||
    u.fullName?.trim() ||
    u.email?.split('@')[0] ||
    'Scholar';
  return {
    ...u,
    name: resolvedName,
    fullName: u.fullName?.trim() || resolvedName,
  };
}

export const AuthContext = createContext<AuthContextType>(defaultAuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const router = useRouter();

  // Stable session refresher for manual calls
  const refreshSession = useCallback(async () => {
    try {
      const res = await authService.getCurrentSession();
      setUser(res?.user ? normalizeUserSession(res.user) : null);
      setSessionError(null);
    } catch (err: unknown) {
      setUser(null);
      const status =
        err && typeof err === 'object' && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      setSessionError(
        status === 401 || status === 403
          ? null
          : err instanceof Error
            ? err.message
            : 'Unable to load workspace profile.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Safe async hydration on mount
  useEffect(() => {
    let isSubscribed = true;

    async function initializeSession() {
      try {
        const res = await authService.getCurrentSession();
        if (isSubscribed) {
          setUser(res?.user ? normalizeUserSession(res.user) : null);
          setSessionError(null);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          setUser(null);
          const status =
            err && typeof err === 'object' && 'status' in err
              ? Number((err as { status?: number }).status)
              : 0;
          setSessionError(
            status === 401 || status === 403
              ? null
              : err instanceof Error
                ? err.message
                : 'Unable to load workspace profile.',
          );
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    }

    initializeSession();

    const onAvatarUpdated = (ev: Event) => {
      const nextAvatar = (ev as CustomEvent<string | null>).detail ?? null;
      setUser((prev) =>
        prev ? { ...prev, avatarUrl: nextAvatar || undefined } : prev,
      );
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('northstar:avatar-updated', onAvatarUpdated);
    }

    return () => {
      isSubscribed = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('northstar:avatar-updated', onAvatarUpdated);
      }
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await authService.login(payload);
    setUser(res?.user ? normalizeUserSession(res.user) : null);
    setSessionError(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors during sign-out cleanup
    } finally {
      setUser(null);

      if (typeof document !== 'undefined') {
        document.cookie =
          'user_role=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        document.cookie =
          'account_type=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      }

      if (typeof window !== 'undefined') {
        // Clear cached academic data, timetable caches, and MCP credentials from localStorage
        const keysToRemove = Object.keys(localStorage).filter(
          (key) => key.startsWith('campus_') || key.startsWith('mcp_') || key.startsWith('auth_'),
        );
        keysToRemove.forEach((key) => localStorage.removeItem(key));

        const currentPath = window.location.pathname;

        // Public landing/marketplace pages stay on that path to show public discovery UI
        const stayPublicPrefixes = [
          '/chat',
          '/academics',
          '/freelance',
          '/find-work',
          '/hire-talent',
          '/categories',
          '/how-it-works',
          '/pricing',
          '/trust-and-safety',
          '/about',
          '/help',
          '/contact',
          '/terms',
          '/privacy',
        ];
        if (stayPublicPrefixes.some((p) => currentPath.startsWith(p))) {
          router.replace(currentPath);
          router.refresh();
        } else {
          // Private pages preserve the return target URL when sending user to sign-in
          const redirectTarget = encodeURIComponent(
            currentPath + window.location.search,
          );
          router.replace(`/sign-in?redirect=${redirectTarget}`);
          router.refresh();
        }
      } else {
        router.replace('/sign-in');
      }
    }
  }, [router]);

  const updateSessionProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const res = await authService.updateProfile(payload);
    if (res?.user) {
      setUser((prev) =>
        normalizeUserSession({ ...(prev || ({} as UserSession)), ...res.user }),
      );
    }
  }, []);

  const switchWorkspaceMode = useCallback(
    async (mode: WorkspaceMode, organizationId?: string) => {
      const result = await authService.switchWorkspaceMode(mode, organizationId);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              activeWorkspaceMode: result.activeWorkspaceMode,
              activeOrganizationId: result.activeOrganizationId,
              capabilities: result.capabilities,
            }
          : prev,
      );
    },
    [],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      sessionError: sessionError ?? null,
      login,
      logout,
      refreshSession,
      updateSessionProfile,
      switchWorkspaceMode,
    }),
    [user, isLoading, sessionError, login, logout, refreshSession, updateSessionProfile, switchWorkspaceMode],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthSession(): AuthContextType {
  const context = useContext(AuthContext);
  return context ?? defaultAuthContext;
}

export default useAuthSession;