// campus-web/src/proxy.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function getSafeRedirectUrl(target: string | null): string {
  if (!target) return '/dashboard';
  if (
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.startsWith('/\\')
  ) {
    return target;
  }
  return '/dashboard';
}

// Helper to inspect the real-time token payload & expiry at the edge
function parseJwtPayload(
  token?: string,
): { universityId?: string; role?: string; exp?: number } | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function clearStaleSessionCookies(res: NextResponse): NextResponse {
  res.cookies.delete('token');
  res.cookies.delete('refresh_token');
  res.cookies.delete('user_role');
  res.cookies.delete('account_type');
  return res;
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const cookieAccountType = request.cookies.get('account_type')?.value;
  const userRole = request.cookies.get('user_role')?.value;
  const { pathname, search } = request.nextUrl;
  const sessionExpiredFlag =
    request.nextUrl.searchParams.get('session_expired') === '1';

  const payload = parseJwtPayload(token);
  const isTokenExpired = Boolean(
    payload?.exp && payload.exp * 1000 <= Date.now() + 5000,
  );
  const hasValidToken = Boolean(
    token && payload && !isTokenExpired && !sessionExpiredFlag,
  );
  const canSilentlyRefresh = Boolean(refreshToken && !sessionExpiredFlag);
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/sign-in' ||
    pathname === '/sign-up';

  const isInstitutional =
    Boolean(payload?.universityId && payload.universityId.trim() !== '') ||
    cookieAccountType === 'INSTITUTIONAL';

  // 1. Auth pages:
  //    - If redirected here due to expired/invalid session (or no active token/refresh),
  //      NEVER bounce back to /dashboard — clear stale cookies and render login cleanly.
  if (isAuthPage) {
    if (sessionExpiredFlag || (token && !hasValidToken && !canSilentlyRefresh)) {
      return clearStaleSessionCookies(NextResponse.next());
    }
    if (hasValidToken) {
      const redirectParam = request.nextUrl.searchParams.get('redirect');
      const safeTarget = getSafeRedirectUrl(redirectParam);

      if (
        safeTarget === '/academics' ||
        safeTarget === '/chat' ||
        safeTarget === '/freelance'
      ) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      return NextResponse.redirect(new URL(safeTarget, request.url));
    }
    return NextResponse.next();
  }

  // 2. Private routes: ONLY kick to /sign-in when NEITHER a valid access JWT NOR a refresh_token exists.
  //    If only `token` expired while `refresh_token` exists, let client Axios silently refresh instead of logging out.
  const isStrictlyPrivate =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/workspace') ||
    pathname.startsWith('/client') ||
    pathname.startsWith('/agency');

  if (isStrictlyPrivate && !hasValidToken && !canSilentlyRefresh) {
    const loginUrl = new URL('/sign-in', request.url);
    loginUrl.searchParams.set('redirect', pathname + search);
    if (token) {
      loginUrl.searchParams.set('session_expired', '1');
    }
    const redirectRes = NextResponse.redirect(loginUrl);
    return token ? clearStaleSessionCookies(redirectRes) : redirectRes;
  }

  // 3. STRICT ACADEMICS GATE:
  // Personal accounts (INDIVIDUAL) CANNOT enter /academics.
  const isAcademicsRoute =
    pathname === '/academics' || pathname.startsWith('/academics/');

  if (hasValidToken && isAcademicsRoute && !isInstitutional) {
    return NextResponse.redirect(
      new URL('/dashboard?modal=link-campus&from=academics', request.url),
    );
  }

  // 4. Admin role gate: Only verified Admin & Operator roles can enter /admin
  if (pathname.startsWith('/admin') && (hasValidToken || canSilentlyRefresh)) {
    const allowedRoles = [
      'ADMIN',
      'CAMPUS_ADMIN',
      'SUPER_ADMIN',
      'FINANCE_OPERATOR',
      'SUPPORT_OPERATOR',
    ];
    const effectiveRole = payload?.role || userRole;
    if (!effectiveRole || !allowedRoles.includes(effectiveRole)) {
      return NextResponse.redirect(
        new URL('/dashboard?error=unauthorized', request.url),
      );
    }
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/academics',
    '/academics/:path*',
    '/freelance',
    '/freelance/:path*',
    '/workspace/:path*',
    '/client/:path*',
    '/agency/:path*',
    '/chat',
    '/chat/:path*',
    '/login',
    '/register',
    '/sign-in',
    '/sign-up',
    '/setup/:path*',
  ],
};