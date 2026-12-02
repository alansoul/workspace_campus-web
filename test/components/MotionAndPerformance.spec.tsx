import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import fs from 'node:fs';
import path from 'node:path';
import { AppShowcaseDock } from '../../src/features/marketing/ui/AppShowcaseDock';
import SuiteLayout from '../../src/app/(workspace)/layout';
import { AuthContext, type AuthContextType } from '../../src/features/auth/hooks/useAuthSession';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={props.alt || ''} {...props} />
  ),
}));

vi.mock('../../src/features/chat/context/CallContext', () => ({
  CallProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../../src/components/layout/AppLauncher', () => ({
  AppLauncher: () => <div data-testid="app-launcher" />,
}));

vi.mock('../../src/components/layout/UserProfileMenu', () => ({
  UserProfileMenu: () => <div data-testid="user-menu" />,
}));

vi.mock('../../src/components/ui/ObsidianMoonToggle', () => ({
  ObsidianMoonToggle: () => <div data-testid="theme-toggle" />,
}));

const authCtx: AuthContextType = {
  user: {
    id: 'u-1',
    email: 'alan@iiitnr.edu.in',
    name: 'Alan Turing',
    fullName: 'Alan Turing',
    role: 'STUDENT',
    accountType: 'INSTITUTIONAL',
    universityName: 'IIIT Naya Raipur',
  },
  isLoading: false,
  isAuthenticated: true,
  sessionError: null,
  login: async () => {},
  logout: async () => {},
  refreshSession: async () => {},
  updateSessionProfile: async () => {},
  switchWorkspaceMode: async () => {},
};

describe('Web & Desktop Smooth Animation and Performance Guardrails', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('keeps AppShowcaseDock mouse parallax free of React state re-renders', () => {
    let renders = 0;
    function RenderCounter({ children }: { children: React.ReactNode }) {
      renders += 1;
      return <>{children}</>;
    }

    const { container } = render(
      <RenderCounter>
        <AppShowcaseDock />
      </RenderCounter>,
    );

    const section = container.querySelector('section');
    expect(section).not.toBeNull();

    const input = container.querySelector('input[aria-label="Search Northstar Workspace"]')!;
    let domReads = 0;
    const origDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'getBoundingClientRect');
    Object.defineProperty(section, 'getBoundingClientRect', {
      configurable: true,
      value: () => {
        domReads += 1;
        return { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 };
      },
    });

    const initialRenderCount = renders;
    // Simulate rapid mouse movement across desktop viewport
    for (let i = 0; i < 15; i += 1) {
      fireEvent.mouseMove(section!, { clientX: 100 + i * 30, clientY: 100 + i * 20 });
    }

    expect(renders).toBe(initialRenderCount);
    // Should not cause repeated input DOM replacement or React state churn
    expect(input).toBeInTheDocument();
    // Should also remove oversized blur-3xl orbs in favor of radial gradients
    expect(container.querySelectorAll('.blur-3xl').length).toBe(0);
    if (origDesc) {
      Object.defineProperty(Element.prototype, 'getBoundingClientRect', origDesc);
    }
    expect(domReads).toBeLessThanOrEqual(1);
  });

  it('uses lightweight idle mode for persistent SuiteLayout navbar NorthstarLogo', () => {
    const { container } = render(
      <AuthContext.Provider value={authCtx}>
        <SuiteLayout>
          <div>Dashboard body</div>
        </SuiteLayout>
      </AuthContext.Provider>,
    );

    const header = container.querySelector('header');
    expect(header).not.toBeNull();
    // Idle mode never injects the 60-sparkle signature keyframe stylesheet into the sticky bar
    expect(header!.querySelector('style')).toBeNull();
  });

  it('defines custom GPU easing tokens and global reduced-motion protection in globals.css', () => {
    const globalsCss = fs.readFileSync(
      path.resolve(__dirname, '../../src/app/globals.css'),
      'utf8',
    );
    expect(globalsCss).toContain('--ease-out');
    expect(globalsCss).toContain('--ease-drawer');
    expect(globalsCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(globalsCss).toContain('.ns-card-interactive');
  });

  it('removes heavy >100px CSS filter blurs on landing and copilot ambient glow layers', () => {
    const landingSrc = fs.readFileSync(
      path.resolve(__dirname, '../../src/app/(marketing)/page.tsx'),
      'utf8',
    );
    const copilotSrc = fs.readFileSync(
      path.resolve(__dirname, '../../src/features/copilot/ui/CopilotApp.tsx'),
      'utf8',
    );

    expect(landingSrc).not.toMatch(/blur-\[1[0-9]{2}px\]/);
    expect(copilotSrc).not.toMatch(/blur-\[1[0-9]{2}px\]/);
  });
});
