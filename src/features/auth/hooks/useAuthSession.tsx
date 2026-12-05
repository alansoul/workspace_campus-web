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

const SESSION_CACHE_KEY = 'northstar_session_user_v1';

function readCachedUserSession(): UserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY) || window.localStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession | null;
    return parsed && parsed.id ? normalizeUserSession(parsed) : null;
  } catch {
    return null;
  }
}

function writeCachedUserSession(user: UserSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      window.sessionStorage.removeItem(SESSION_CACHE_KEY);
      window.localStorage.removeItem(SESSION_CACHE_KEY);
      return;
    }
    const serialized = JSON.stringify(user);
    window.sessionStorage.setItem(SESSION_CACHE_KEY, serialized);
    window.localStorage.setItem(SESSION_CACHE_KEY, serialized);
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

export const AuthContext = createContext<AuthContextType>(defaultAuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const router = useRouter();

  // Stable session refresher for manual calls — preserves cached user on transient Render cold-boot timeouts
  const refreshSession = useCallback(async () => {
    try {
      const res = await authService.getCurrentSession();
      const normalized = res?.user ? normalizeUserSession(res.user) : null;
      setUser(normalized);
      writeCachedUserSession(normalized);
      setSessionError(null);
    } catch (err: unknown) {
      const status =
        err && typeof err === 'object' && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      if (status === 401 || status === 403) {
        setUser(null);
        writeCachedUserSession(null);
        setSessionError(null);
      } else {
        const cached = readCachedUserSession();
        if (cached) {
          setUser((prev) => prev ?? cached);
        }
        setSessionError(
          err instanceof Error
            ? err.message
            : 'Unable to load workspace profile.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Safe async hydration on mount — restores cached session on mobile cold starts while verifying in background
  useEffect(() => {
    let isSubscribed = true;

    async function initializeSession() {
      const cached = readCachedUserSession();
      if (cached && isSubscribed) {
        setUser(cached);
        setIsLoading(false);
      }
      try {
        const res = await authService.getCurrentSession();
        if (isSubscribed) {
          const normalized = res?.user ? normalizeUserSession(res.user) : null;
          setUser(normalized);
          writeCachedUserSession(normalized);
          setSessionError(null);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          const status =
            err && typeof err === 'object' && 'status' in err
              ? Number((err as { status?: number }).status)
              : 0;
          if (status === 401 || status === 403) {
            setUser(null);
            writeCachedUserSession(null);
            setSessionError(null);
          } else {
            if (!cached) {
              setUser(null);
            }
            setSessionError(
              err instanceof Error
                ? err.message
                : 'Unable to load workspace profile.',
            );
          }
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    }

    void initializeSession();

    const onAvatarUpdated = (ev: Event) => {
      const nextAvatar = (ev as CustomEvent<string | null>).detail ?? null;
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, avatarUrl: nextAvatar || undefined };
        writeCachedUserSession(next);
        return next;
      });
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
    const normalized = res?.user ? normalizeUserSession(res.user) : null;
    setUser(normalized);
    writeCachedUserSession(normalized);
    setSessionError(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors during sign-out cleanup
    } finally {
      setUser(null);
      writeCachedUserSession(null);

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