import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {
  isProtectedChatAssetUrl,
  resolveChatAssetUrl,
} from '../../src/features/chat/utils/messageFormat';
import { openOrDownloadChatAttachment } from '../../src/features/chat/services/circle.api';
import { CircleAppShell } from '../../src/features/chat/ui/CircleAppShell';
import { FloatingSegmentBar } from '../../src/features/marketing/ui/FloatingSegmentBar';
import { axiosInstance, isSessionExpiry401 } from '../../src/lib/api';
import { authService } from '../../src/features/auth/services/auth.service';
import { NextRequest } from 'next/server';
import { proxy } from '../../src/proxy';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe('Mobile stability, throttler recovery, Dashboard back nav, and chat image URLs', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('resolveChatAssetUrl proxies protected chat media through same-origin /api/chat/files', () => {
    expect(
      resolveChatAssetUrl(
        'https://workspace-campus-api-s0d3.onrender.com/api/chat/files/1758715868518425970.jpg',
      ),
    ).toBe('/api/chat/files/1758715868518425970.jpg');

    expect(
      resolveChatAssetUrl('http://localhost:4000/api/chat/files/photo-1.png'),
    ).toBe('/api/chat/files/photo-1.png');

    expect(resolveChatAssetUrl('/chat/files/clip.webp')).toBe(
      '/api/chat/files/clip.webp',
    );

    expect(resolveChatAssetUrl('blob:https://app.example/abc')).toBe(
      'blob:https://app.example/abc',
    );
    expect(resolveChatAssetUrl('data:image/png;base64,AAAA')).toBe(
      'data:image/png;base64,AAAA',
    );
  });

  it('isProtectedChatAssetUrl distinguishes /api/chat/files from external CDN URLs and avoids withCredentials CORS on Cloudinary', async () => {
    const cloudinaryUrl =
      'https://res.cloudinary.com/ddsqb8zgq/raw/upload/v1796735925/northstar/chat/document/sample.txt';
    expect(isProtectedChatAssetUrl('/api/chat/files/doc.pdf')).toBe(true);
    expect(isProtectedChatAssetUrl('https://workspace-campus-api-s0d3.onrender.com/api/chat/files/doc.pdf')).toBe(true);
    expect(isProtectedChatAssetUrl(cloudinaryUrl)).toBe(false);

    const axiosGetSpy = vi.spyOn(axiosInstance, 'get');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('hello', { status: 200 }));
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:test-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    await openOrDownloadChatAttachment(cloudinaryUrl, 'import.txt');
    expect(axiosGetSpy).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledWith(cloudinaryUrl, {
      mode: 'cors',
      credentials: 'omit',
    });
    expect(createObjectUrlSpy).toHaveBeenCalled();

    axiosGetSpy.mockResolvedValueOnce({
      data: new Blob(['pdf-bytes']),
    });
    await openOrDownloadChatAttachment('/api/chat/files/doc.pdf', 'doc.pdf');
    expect(axiosGetSpy).toHaveBeenCalledWith('/chat/files/doc.pdf', {
      responseType: 'blob',
    });
  });

  it('authService.getCurrentSession deduplicates concurrent calls and retries once on 429', async () => {
    const getMock = vi.spyOn(axiosInstance, 'get');
    getMock
      .mockRejectedValueOnce({ status: 429, message: 'ThrottlerException: Too Many Requests' })
      .mockResolvedValueOnce({
        data: {
          user: {
            id: 'u-1',
            email: 'alan@iiitnr.edu.in',
            role: 'STUDENT',
          },
        },
      });

    const [a, b] = await Promise.all([
      authService.getCurrentSession(),
      authService.getCurrentSession(),
    ]);

    expect(getMock).toHaveBeenCalledTimes(2);
    expect(a.user.id).toBe('u-1');
    expect(b.user.id).toBe('u-1');
  });

  it('FloatingSegmentBar ignores vertical-only mobile viewport resize churn without triggering smooth scroll loops', () => {
    const resizeCallbacks: Array<() => void> = [];
    class MockResizeObserver {
      constructor(cb: () => void) {
        resizeCallbacks.push(cb);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });

    const scrollToSpy = vi.fn();
    HTMLElement.prototype.scrollTo = scrollToSpy;

    render(<FloatingSegmentBar activeTab="included" onSelect={vi.fn()} />);

    scrollToSpy.mockClear();

    act(() => {
      for (const cb of resizeCallbacks) cb();
      window.dispatchEvent(new Event('resize'));
    });

    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it('CircleAppShell renders Back to Dashboard links for both desktop rail and mobile sections', () => {
    render(
      <CircleAppShell
        activeSection="profile"
        onSelectSection={vi.fn()}
        presenceStatus="ONLINE"
        userInitials="RS"
      >
        <div>Body</div>
      </CircleAppShell>,
    );

    const dashboardLinks = screen.getAllByRole('link', { name: /back to dashboard/i });
    expect(dashboardLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of dashboardLinks) {
      expect(link).toHaveAttribute('href', '/dashboard');
    }
  });

  it('proxy breaks Mobile Chrome /sign-in <-> /dashboard redirect loop on expired JWT or session_expired=1', () => {
    const encodeJwt = (payload: Record<string, unknown>) =>
      `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.sig`;

    const expiredJwt = encodeJwt({
      sub: 'u-1',
      exp: Math.floor(Date.now() / 1000) - 600,
    });
    const activeJwt = encodeJwt({
      sub: 'u-1',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    // 1) Expired token on /sign-in must NOT redirect back to /dashboard
    const expiredSignInReq = new NextRequest(
      'https://workspace-campus-web.vercel.app/sign-in?redirect=%2Fdashboard',
      { headers: { cookie: `token=${expiredJwt}` } },
    );
    const expiredSignInRes = proxy(expiredSignInReq);
    expect(expiredSignInRes.status).toBe(200);
    expect(expiredSignInRes.headers.get('location')).toBeNull();

    // 2) Active token with session_expired=1 (revoked by API) must NOT bounce back to /dashboard
    const revokedSignInReq = new NextRequest(
      'https://workspace-campus-web.vercel.app/sign-in?redirect=%2Fdashboard&session_expired=1',
      { headers: { cookie: `token=${activeJwt}` } },
    );
    const revokedSignInRes = proxy(revokedSignInReq);
    expect(revokedSignInRes.status).toBe(200);
    expect(revokedSignInRes.headers.get('location')).toBeNull();

    // 3) Expired token on /dashboard redirects to /sign-in with session_expired=1
    const expiredDashReq = new NextRequest(
      'https://workspace-campus-web.vercel.app/dashboard',
      { headers: { cookie: `token=${expiredJwt}` } },
    );
    const expiredDashRes = proxy(expiredDashReq);
    expect(expiredDashRes.status).toBe(307);
    expect(expiredDashRes.headers.get('location')).toContain('/sign-in');
    expect(expiredDashRes.headers.get('location')).toContain('session_expired=1');
  });

  it('isSessionExpiry401 distinguishes session token errors from domain 401 errors', () => {
    const build401 = (message: string) =>
      ({
        response: { status: 401, data: { message } },
      }) as Parameters<typeof isSessionExpiry401>[0];

    expect(isSessionExpiry401(build401('Invalid payment provider webhook signature'))).toBe(false);
    expect(isSessionExpiry401(build401('Invalid or expired authentication token'))).toBe(true);
    expect(isSessionExpiry401(build401('Authentication token required'))).toBe(true);
  });
});
