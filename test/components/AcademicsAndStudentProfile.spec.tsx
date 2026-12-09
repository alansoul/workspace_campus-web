import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { buildAcademicConnectorsConfig } from '../../src/features/academics/hooks/useAcademicExtensions';
import { McpPluginsView } from '../../src/features/academics/ui/views/McpPluginsView';
import { CalendarView } from '../../src/features/academics/ui/views/CalendarView';
import { ExamsView } from '../../src/features/academics/ui/views/ExamsView';
import { PracticalsView } from '../../src/features/academics/ui/views/PracticalsView';
import { ProfileView } from '../../src/features/academics/ui/views/ProfileView';
import { CampusAiDrawer } from '../../src/features/academics/ui/components/CampusAiDrawer';
import { axiosInstance } from '../../src/lib/api';
import { academicsService } from '../../src/features/academics/services/academics.service';

const mockWorkspace = {
  connectors: buildAcademicConnectorsConfig(),
  toggleConnector: vi.fn(),
  handleFullInboxSync: vi.fn(),
  runDriveSyncNow: vi.fn(),
  openAiDrawerWithPrompt: vi.fn(),
  exams: [
    {
      id: 'ex-1',
      title: 'End-Sem Operating Systems',
      subject: 'CS202 OS',
      type: 'End-semester',
      dateStr: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
      timeStr: '09:30 AM',
      room: 'Room 138',
      syllabus: 'Deadlocks, Virtual Memory',
      attachmentName: 'OS_Datesheet.pdf',
      attachmentUrl: '/api/chat/files/OS_Datesheet.pdf',
      source: 'gmail',
      relativeNotice: 'In 3 days',
    },
  ],
  assignments: [],
  practicals: [],
  events: [],
  timetable: [],
  isAdmin: false,
  handleCreateExam: vi.fn(),
  handleUpdateExam: vi.fn(),
  handleDeleteExam: vi.fn(),
};

vi.mock('../../src/features/academics/hooks/useAcademicsWorkspace', () => ({
  useAcademicsWorkspace: () => mockWorkspace,
}));

vi.mock('@/features/auth/hooks/useAuthSession', () => ({
  useAuthSession: () => ({
    user: { id: 'stu-1', fullName: 'Alan Soul', email: 'alan@iiitnr.edu.in' },
    refreshUser: vi.fn(),
  }),
}));

describe('Web Academics Parity & 10-Section Student Profile', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders strictly Gmail + Google Drive institutional MCPs and GitHub Education (no Outlook/Moodle/Zimbra stubs)', () => {
    render(<McpPluginsView />);
    expect(screen.getAllByText('Gmail Campus Sync').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Google Drive Academic Sync').length).toBeGreaterThan(0);
    expect(screen.getAllByText('GitHub Education').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Outlook/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Moodle/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Zimbra/i)).not.toBeInTheDocument();
  });

  it('renders live real-month CalendarView instead of hardcoded Oct 2026', () => {
    render(<CalendarView />);
    const expectedMonth = new Date().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    expect(screen.getByText(expectedMonth)).toBeInTheDocument();
    expect(screen.getByText('Unified Academic Calendar')).toBeInTheDocument();
  });

  it('renders ExamsView hero countdown and datesheet PDF button', () => {
    render(<ExamsView />);
    expect(screen.getAllByText('End-Sem Operating Systems').length).toBeGreaterThan(0);
    expect(screen.getAllByText('OS_Datesheet.pdf').length).toBeGreaterThan(0);
  });

  it('renders 10-section Student Profile and hides Enrollment Number in Public Preview', async () => {
    vi.spyOn(academicsService, 'getMyStudentProfile').mockResolvedValue({
      userId: 'stu-1',
      fullName: 'Alan Soul',
      branch: 'CSE',
      semester: 3,
      enrollmentNumber: '21CSE1042',
      verificationStatus: 'APPROVED',
      languages: ['English', 'Hindi'],
      skills: ['TypeScript'],
      skillsJson: {
        programming: [{ name: 'TypeScript', proficiency: 'Advanced' }],
        frameworks: [],
        tools: [],
        softSkills: [],
      },
      portfolioJson: [],
      experienceJson: [],
      achievementsJson: [],
      socialLinksJson: { github: 'https://github.com/alansoul' },
      careerInterests: ['Systems Engineering'],
      availability: 'OPEN_TO_OPPORTUNITIES',
      profileVisibility: 'PUBLIC',
      showContactDetails: false,
      showAddress: false,
      showAcademicDetails: true,
      showCgpa: false,
      allowResumeDownload: true,
      allowPublicPreview: true,
      completenessScore: 80,
    });

    render(<ProfileView />);
    expect(await screen.findByText('Alan Soul')).toBeInTheDocument();
    expect(screen.getByText(/Verified University Student/i)).toBeInTheDocument();

    // Private roll/enrollment is visible in personal view
    expect(screen.getByText(/21CSE1042/)).toBeInTheDocument();

    // Switch to Public Preview and confirm private enrollment & ID docs stay hidden
    fireEvent.click(screen.getByRole('button', { name: /Public Preview/i }));
    expect(screen.queryByText(/21CSE1042/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /ID Verification/i }));
    expect(
      screen.getByText(/ID card uploads, OCR outputs, and enrollment numbers are strictly private/i),
    ).toBeInTheDocument();
  });

  it('renders PracticalsView dueDateStr date picker input in Add Practical modal', () => {
    mockWorkspace.isAdmin = true;
    const { container } = render(<PracticalsView />);
    fireEvent.click(screen.getByRole('button', { name: /Add Practical/i }));
    const dateInput = container.querySelector('input[type="date"]');
    expect(dateInput).toBeInTheDocument();
  });

  it('CampusAiDrawer caps oversized screen context <= 14000 chars and allows adding, testing, and using a custom API key', async () => {
    window.sessionStorage.clear();
    const postSpy = vi
      .spyOn(axiosInstance, 'post')
      .mockImplementation(async (url: string, body: unknown) => {
        if (url === '/ai/validate-key') {
          return {
            data: { valid: true, status: 200, message: 'Groq API key is valid and active.' },
          } as never;
        }
        if (url === '/ai/chat') {
          const payload = body as { pageContext?: string; userApiKey?: string };
          expect((payload.pageContext || '').length).toBeLessThanOrEqual(14000);
          expect(payload.userApiKey).toBe('gsk_test_custom_key_123');
          return {
            data: { success: true, reply: 'Hello from custom key!' },
          } as never;
        }
        return { data: {} } as never;
      });

    const hugeNotices = Array.from({ length: 6 }, (_, i) => ({
      id: `n-${i}`,
      title: `Notice ${i}`,
      category: 'Circular' as const,
      dateStr: 'Dec 9',
      summary: 'X'.repeat(4000),
      sender: 'Admin',
      isImportant: false,
      isUnread: true,
    }));

    render(
      <CampusAiDrawer
        isOpen={true}
        onToggle={() => {}}
        profile={{
          id: 'stu-1',
          name: 'Alan Soul',
          avatarText: 'AS',
          branch: 'CSE',
          semester: 1,
          section: 'A',
          email: 'alan@iiitnr.edu.in',
          collegeName: 'IIIT NR',
          academicYear: '2026-27',
          rollNumber: '21CSE1042',
          batch: 'All',
          mentor: 'Dr. Mentor',
          cgpa: '9.0',
          avgAttendance: 90,
          syllabusCovered: 65,
          assignmentsSubmitted: '4/5',
          practicalsDone: '3/4',
          openTasksCount: 2,
        }}
        notices={hugeNotices}
        activeTab="notices"
      />,
    );

    const settingsBtn = screen.getByTitle('Configure & Test Gemini API Key');
    fireEvent.click(settingsBtn);

    const keyInput = screen.getByPlaceholderText('AIzaSy... / gsk_... / hf_... / sk-...');
    fireEvent.change(keyInput, { target: { value: 'gsk_test_custom_key_123' } });
    fireEvent.click(screen.getByText('⚡ Test Key'));

    await waitFor(() => {
      expect(screen.getByText('Groq API key is valid and active.')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Save & Close'));

    const promptInput = screen.getByPlaceholderText(/Ask Atlas/i);
    fireEvent.change(promptInput, { target: { value: 'hello' } });
    fireEvent.submit(promptInput.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText('Hello from custom key!')).toBeInTheDocument();
    });
    expect(postSpy).toHaveBeenCalledWith('/ai/chat', expect.objectContaining({ userApiKey: 'gsk_test_custom_key_123' }));
    postSpy.mockRestore();
  });
});
