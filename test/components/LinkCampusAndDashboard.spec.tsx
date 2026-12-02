import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { AuthContextType } from '../../src/features/auth/hooks/useAuthSession';
import { AuthContext } from '../../src/features/auth/hooks/useAuthSession';
import { DiscoverDashboard } from '../../src/features/dashboard/ui/DiscoverDashboard';
import { LinkCampusModal } from '../../src/features/dashboard/ui/LinkCampusModal';
import { axiosInstance } from '../../src/lib/api';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('from=academics'),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('next/dynamic', () => ({
  default: () => function DummyCanvas() {
    return <div data-testid="dummy-canvas" />;
  },
}));

vi.mock('../../src/features/copilot/hooks/useMochiConfig', () => ({
  useMochiConfig: () => ({
    config: { persona: 'atlas', themeId: 'cyber', enabled: true },
  }),
}));

vi.mock('../../src/features/academics/services/academics.service', () => ({
  academicsService: {
    getNotices: vi.fn().mockResolvedValue([]),
  },
}));

const baseAuthContext: AuthContextType = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  sessionError: null,
  login: async () => {},
  logout: async () => {},
  refreshSession: async () => {},
  updateSessionProfile: async () => {},
  switchWorkspaceMode: async () => {},
};

describe('Dashboard Session & Campus Link UX (Desktop + Mobile)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('does not flash "there" or Link Campus CTA while session is loading', () => {
    render(
      <AuthContext.Provider value={{ ...baseAuthContext, isLoading: true }}>
        <DiscoverDashboard />
      </AuthContext.Provider>,
    );

    expect(screen.queryByText(/Good Morning, there|Good Afternoon, there|Good Evening, there/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Link your university email to unlock/i)).not.toBeInTheDocument();
  });

  it('renders user first name using fullName fallback even when name is omitted', () => {
    render(
      <AuthContext.Provider
        value={{
          ...baseAuthContext,
          isLoading: false,
          isAuthenticated: true,
          user: {
            id: 'u-1',
            email: 'rohan@gmail.com',
            name: '',
            fullName: 'Rohan Bhandari',
            role: 'STUDENT',
            accountType: 'INDIVIDUAL',
          },
        }}
      >
        <DiscoverDashboard />
      </AuthContext.Provider>,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Rohan/i);
  });

  it('displays an accessible inline error inside LinkCampusModal when OTP request fails', async () => {
    vi.spyOn(axiosInstance, 'post').mockRejectedValue(
      new Error('Internal server error'),
    );

    render(
      <AuthContext.Provider
        value={{
          ...baseAuthContext,
          isLoading: false,
          isAuthenticated: true,
          user: {
            id: 'u-1',
            email: 'rohan@gmail.com',
            name: 'Rohan Bhandari',
            role: 'STUDENT',
            accountType: 'INDIVIDUAL',
          },
        }}
      >
        <LinkCampusModal open={true} onClose={vi.fn()} />
      </AuthContext.Provider>,
    );

    fireEvent.change(screen.getByPlaceholderText('student@iiitnr.ac.in'), {
      target: { value: 'rohan25100@iiitnr.edu.in' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Verification Code/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Internal server error');
    });
  });
});
