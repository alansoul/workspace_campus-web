// campus-web/src/lib/api.ts
import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Proxied base URL: In deployed web browsers, default to same-origin /api so first-party HttpOnly
// cookies work reliably without third-party cookie restrictions; local/SSR falls back cleanly.
const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? '/api'
  : 'https://workspace-campus-api-s0d3.onrender.com/api');
const API_URL = RAW_API_URL.replace(/\/+$/, '');

// Create pre-configured Axios instance (60s timeout accommodates Render free-tier cold boots)
export const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 60000,
  withCredentials: true, // Always include HttpOnly session cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

// Extend Axios config type for internal retry tracking
interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retryCount?: number;
  _isRetry?: boolean;
}

// Concurrency queue to prevent duplicate simultaneous refresh calls
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  failedQueue = [];
};

const AUTH_ROUTE_PREFIXES = [
  '/login',
  '/register',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/verify-email',
];

const PUBLIC_EXACT_ROUTES = new Set([
  '/',
  '/academics',
  '/chat',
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
]);

export function isAuthAppRoute(pathname: string): boolean {
  return AUTH_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isPublicAppRoute(pathname: string): boolean {
  return (
    PUBLIC_EXACT_ROUTES.has(pathname) ||
    isAuthAppRoute(pathname) ||
    pathname.startsWith('/setup')
  );
}

const SESSION_AUTH_ERROR_PATTERN =
  /(authentication token|expired|session has been revoked|deactivated|suspended|refresh token|unauthorized session)/i;

/**
 * Distinguishes session/JWT expiry 401s from domain-level 401 errors (e.g. webhook signature checks).
 */
export function isSessionExpiry401(error: AxiosError): boolean {
  const data = error.response?.data as { message?: unknown } | undefined;
  const rawMessage = Array.isArray(data?.message)
    ? data?.message.join(' ')
    : typeof data?.message === 'string'
      ? data.message
      : '';
  if (!rawMessage) {
    return true;
  }
  return SESSION_AUTH_ERROR_PATTERN.test(rawMessage);
}

// Global transient cooldown so background polling pauses during Render cold boots / 429 bursts
let transientCooldownUntil = 0;

export function isApiRateLimited(): boolean {
  return Date.now() < transientCooldownUntil;
}

export function markApiTransientBackoff(ms = 35_000): void {
  transientCooldownUntil = Math.max(transientCooldownUntil, Date.now() + ms);
}

// ---------------------------------------------------------------------------
// Response Interceptor: 502 Cold Boot Retries & 401 Protected Route Redirects
// ---------------------------------------------------------------------------
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as CustomAxiosRequestConfig | undefined;
    const httpStatus = error.response?.status;

    if (httpStatus === 429) {
      markApiTransientBackoff(40_000);
    } else if (httpStatus === 502 || httpStatus === 503 || httpStatus === 504) {
      markApiTransientBackoff(20_000);
    }

    // ⚡ 1. Safe Render Cold Boot / Transient Network Auto-Retry (only on GET/HEAD or /auth/refresh)
    const method = (config?.method || 'get').toLowerCase();
    const isIdempotentOrRefresh =
      method === 'get' ||
      method === 'head' ||
      Boolean(config?.url?.includes('/auth/refresh'));
    const isTransient =
      httpStatus === 502 ||
      httpStatus === 503 ||
      httpStatus === 504 ||
      !error.response;
    if (
      isTransient &&
      isIdempotentOrRefresh &&
      config &&
      (!config._retryCount || config._retryCount < 1)
    ) {
      config._retryCount = (config._retryCount || 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 2500));
      return axiosInstance(config);
    }

    // 🔒 2. 401 Unauthorized: Attempt Silent Token Refresh
    if (error.response?.status === 401 && config && typeof window !== 'undefined') {
      const requestUrl = config.url || '';
      const currentPath = window.location.pathname;
      const isAuthRoute = isAuthAppRoute(currentPath);
      const isPublic = isPublicAppRoute(currentPath);
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/refresh') ||
        requestUrl.includes('/auth/otp') ||
        (requestUrl.includes('/auth/me') && (isAuthRoute || isPublic));

      // Non-session domain 401s (such as webhook signature errors) must reject normally without logging out.
      if (!isAuthEndpoint && !isSessionExpiry401(error)) {
        return Promise.reject(error);
      }

      // If the 401 occurred directly on /auth/refresh or retry after refresh, handle carefully
      if (isAuthEndpoint || config._isRetry) {
        if (
          !isPublic &&
          (requestUrl.includes('/auth/refresh') ||
            (config._isRetry && !requestUrl.includes('/auth/switch-mode')))
        ) {
          const loginUrl = new URL('/sign-in', window.location.origin);
          loginUrl.searchParams.set(
            'redirect',
            currentPath + window.location.search,
          );
          loginUrl.searchParams.set('session_expired', '1');
          window.location.replace(loginUrl.toString());
        }

        return Promise.reject(error);
      }

      // If a refresh call is currently active, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            config._isRetry = true;
            return axiosInstance(config);
          })
          .catch((err) => Promise.reject(err));
      }

      config._isRetry = true;
      isRefreshing = true;

      try {
        // Silently request a refreshed session cookie
        await axiosInstance.post('/auth/refresh');
        processQueue(null);
        return axiosInstance(config);
      } catch (refreshError) {
        processQueue(refreshError);

        const refreshAxiosErr = refreshError as AxiosError | undefined;
        const refreshStatus = refreshAxiosErr?.response?.status;
        const isExplicitAuthInvalid = refreshStatus === 401 || refreshStatus === 403;

        const latestPath = window.location.pathname;
        // Only kick user to sign-in if server explicitly rejected session on a protected route
        if (isExplicitAuthInvalid && !isPublicAppRoute(latestPath)) {
          const loginUrl = new URL('/sign-in', window.location.origin);
          loginUrl.searchParams.set(
            'redirect',
            latestPath + window.location.search,
          );
          loginUrl.searchParams.set('session_expired', '1');
          window.location.replace(loginUrl.toString());
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // 🚨 3. Standardize API Error output format
    const status = error.response?.status || 0;
    let errorMessage = error.message || 'Network request failed';
    const errorData = error.response?.data;

    if (errorData && typeof errorData === 'object') {
      const payload = errorData as { message?: unknown; error?: string };
      if (Array.isArray(payload.message)) {
        errorMessage = payload.message.join(', ');
      } else if (typeof payload.message === 'string') {
        errorMessage = payload.message;
      } else if (payload.error) {
        errorMessage = payload.error;
      }
    }

    return Promise.reject(new ApiError(status, errorMessage, errorData));
  },
);

// ---------------------------------------------------------------------------
// Bounded Client-Side GET Response Cache + In-Flight Request Deduplication
// Prevents burst polling & duplicate concurrent GET requests across mounted hooks.
// ---------------------------------------------------------------------------
const API_GET_CACHE_TTL_MS = 20_000;
const MAX_API_GET_CACHE_ENTRIES = 120;
const apiGetCache = new Map<string, { data: unknown; expiresAt: number }>();
const inFlightApiGets = new Map<string, Promise<unknown>>();

export function clearApiGetCache(urlPrefix?: string): void {
  if (!urlPrefix) {
    apiGetCache.clear();
    return;
  }
  const cleanPrefix = urlPrefix.replace(/^\/api/, '');
  for (const key of apiGetCache.keys()) {
    if (key.includes(cleanPrefix)) {
      apiGetCache.delete(key);
    }
  }
}

// ---------------------------------------------------------------------------
// Backward-Compatible Wrapper for Existing Components
// ---------------------------------------------------------------------------
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const url = path.startsWith('/api/') ? path.replace(/^\/api/, '') : path;

  if (method === 'GET' && !options.cache) {
    const now = Date.now();
    const cached = apiGetCache.get(url);
    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }

    if (isApiRateLimited() && cached) {
      return cached.data as T;
    }

    const inFlight = inFlightApiGets.get(url);
    if (inFlight) {
      return (await inFlight) as T;
    }

    const reqPromise = axiosInstance
      .request<T>({
        url,
        method: 'GET',
        headers: options.headers as AxiosRequestConfig['headers'],
      })
      .then((res) => {
        if (apiGetCache.size >= MAX_API_GET_CACHE_ENTRIES) {
          const oldest = apiGetCache.keys().next().value;
          if (oldest !== undefined) apiGetCache.delete(oldest);
        }
        apiGetCache.set(url, {
          data: res.data,
          expiresAt: Date.now() + API_GET_CACHE_TTL_MS,
        });
        return res.data;
      })
      .finally(() => {
        inFlightApiGets.delete(url);
      });

    inFlightApiGets.set(url, reqPromise);
    return reqPromise;
  }

  let requestData: unknown = undefined;
  if (options.body) {
    try {
      requestData =
        typeof options.body === 'string'
          ? (JSON.parse(options.body) as unknown)
          : options.body;
    } catch {
      requestData = options.body;
    }
  }

  const axiosConfig: AxiosRequestConfig = {
    url,
    method,
    data: requestData,
    headers: options.headers as AxiosRequestConfig['headers'],
  };

  const response = await axiosInstance.request<T>(axiosConfig);
  if (method !== 'GET') {
    const resourcePrefix = url.split('?')[0].split('/').slice(0, 3).join('/');
    clearApiGetCache(resourcePrefix);
  }
  return response.data;
}

export const apiClient = apiFetch;
export const api = apiFetch;
export default apiFetch;