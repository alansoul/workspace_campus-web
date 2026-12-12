import { NextRequest, NextResponse } from 'next/server';

const BACKEND_API_URL =
  process.env.INTERNAL_API_URL ||
  (process.env.NEXT_PUBLIC_API_URL &&
  process.env.NEXT_PUBLIC_API_URL.startsWith('http')
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.NODE_ENV === 'production'
      ? 'https://workspace-campus-api-s0d3.onrender.com/api'
      : 'http://localhost:4000/api'
  ).replace(/\/+$/, '');

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const fallbackToken = request.nextUrl.searchParams.get('token');
  const role = request.nextUrl.searchParams.get('role');
  const accountType = request.nextUrl.searchParams.get('accountType');

  let accessToken = fallbackToken;
  let refreshToken: string | null = null;

  // Exchange single-use server bridge code for both access & refresh cookies without putting refreshToken in URL
  if (code) {
    try {
      const bridgeRes = await fetch(`${BACKEND_API_URL}/auth/oauth/bridge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
        cache: 'no-store',
      });
      if (bridgeRes.ok) {
        const data = (await bridgeRes.json()) as {
          accessToken?: string;
          refreshToken?: string;
        };
        if (data.accessToken) accessToken = data.accessToken;
        if (data.refreshToken) refreshToken = data.refreshToken;
      }
    } catch {
      // Preserve fallback accessToken when backend is momentarily unreachable
    }
  }

  // Prepare clean redirect to dashboard without tokens in the address bar
  const targetUrl = new URL('/dashboard', request.nextUrl.origin);
  const response = NextResponse.redirect(targetUrl);
  const isProd = process.env.NODE_ENV === 'production';

  if (accessToken) {
    response.cookies.set('token', accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });
  }

  if (refreshToken) {
    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });
  }

  if (accessToken) {
    if (role) {
      response.cookies.set('user_role', role, {
        httpOnly: false,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
    }

    if (accountType) {
      response.cookies.set('account_type', accountType, {
        httpOnly: false,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
    }
  }

  return response;
}