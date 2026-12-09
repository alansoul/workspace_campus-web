// campus-web/src/features/academics/services/academics.service.ts

import { apiFetch } from '@/lib/api';
import type {
  DriveFile,
  CampusNotice,
  CampusEvent,
  AssignmentItem,
  AttendanceSubject,
  ExamItem,
  DayTimetable,
  PracticalExperiment,
  AcademicTask,
  FacultyContact,
  LostItem,
} from '../types/academics.types';

export interface TimetableSyncResponse {
  schedule: DayTimetable[];
  roomNo?: string;
  effectiveDate?: string;
}

export interface SyncedCampusEmailItem {
  category: 'NOTICE' | 'EVENT' | 'EXAM' | 'TASK';
  title: string;
  summary: string;
  targetBranch?: string;
  targetSemester?: number;
  urgency: 'HIGH' | 'MEDIUM' | 'LOW';
  dateStr?: string;
  venue?: string;
}

export interface ScannedInboxUpdate {
  id: string;
  sourceEmailId: string;
  sender: string;
  subject: string;
  isUnread: boolean;
  receivedAt: string;
  actionType: 'NOTICE' | 'TIMETABLE_UPDATE' | 'EVENT' | 'TASK';
  title: string;
  summary: string;
  urgency: 'HIGH' | 'MEDIUM' | 'LOW';
  extractedData?: {
    venue?: string;
    room?: string;
    subjectName?: string;
    rescheduledTime?: string;
    dueDate?: string;
  };
}

export interface FullInboxScanResponse {
  scannedCount: number;
  unreadCount: number;
  updates: ScannedInboxUpdate[];
}

// Backend Response Interfaces for Drive Notes
interface BackendNoteAuthor {
  fullName?: string;
}

interface BackendNoteItem {
  id: string;
  title: string;
  subject?: string;
  category?: string;
  fileSize?: string;
  fileUrl?: string;
  isStarred?: boolean;
  createdAt?: string;
  author?: BackendNoteAuthor;
}

interface BackendNoteListResponse {
  data?: BackendNoteItem[];
}

export const academicsService = {
  // 1. Campus Notices & WhatsApp Ingestion
  async getNotices(): Promise<CampusNotice[]> {
    try {
      const res = await apiFetch<CampusNotice[] | { data: CampusNotice[] }>(
        '/universities/notices',
        { method: 'GET' },
      );
      if (Array.isArray(res)) return res;
      if (res && 'data' in res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  async createNotice(payload: {
    title: string;
    category?: string;
    summary: string;
    isImportant?: boolean;
    attachmentName?: string;
  }): Promise<CampusNotice> {
    return apiFetch<CampusNotice>('/universities/notices', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 2. Attendance Tracking
  async getAttendance(): Promise<AttendanceSubject[]> {
    try {
      const res = await apiFetch<AttendanceSubject[] | { data: AttendanceSubject[] }>(
        '/universities/attendance',
        { method: 'GET' },
      );
      if (Array.isArray(res)) return res;
      if (res && 'data' in res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  async deleteAttendance(subjectName: string): Promise<void> {
    try {
      await apiFetch(`/universities/attendance/${encodeURIComponent(subjectName)}`, {
        method: 'DELETE',
      });
    } catch {}
  },

  async updateAssignmentStatus(id: string, status: string): Promise<void> {
    await apiFetch(`/universities/assignments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async logAttendance(
    subjectName: string,
    attended: boolean,
  ): Promise<AttendanceSubject> {
    return apiFetch<AttendanceSubject>('/universities/attendance/log', {
      method: 'POST',
      body: JSON.stringify({ subjectName, attended }),
    });
  },

  // 3. Coursework & Assignments
  async getAssignments(): Promise<AssignmentItem[]> {
    try {
      const res = await apiFetch<AssignmentItem[] | { data: AssignmentItem[] }>(
        '/universities/assignments',
        { method: 'GET' },
      );
      if (Array.isArray(res)) return res;
      if (res && 'data' in res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  // 4. Campus Events
  async getEvents(): Promise<CampusEvent[]> {
    try {
      const res = await apiFetch<CampusEvent[] | { data: CampusEvent[] }>(
        '/universities/events',
        { method: 'GET' },
      );
      if (Array.isArray(res)) return res;
      if (res && 'data' in res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  async createEvent(payload: {
    title: string;
    category?: string;
    description: string;
    dateTimeStr: string;
    venue: string;
    organizer?: string;
    organizerContact?: string;
  }): Promise<CampusEvent> {
    return apiFetch<CampusEvent>('/universities/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async toggleEventRSVP(eventId: string, interested: boolean): Promise<CampusEvent | null> {
    try {
      return await apiFetch<CampusEvent>(`/universities/events/${encodeURIComponent(eventId)}/interest`, {
        method: 'POST',
        body: JSON.stringify({ interested }),
      });
    } catch {
      return null;
    }
  },

  // 5. Exam Schedules
  async getExams(): Promise<ExamItem[]> {
    try {
      const res = await apiFetch<ExamItem[] | { data: ExamItem[] }>(
        '/universities/exams',
        { method: 'GET' },
      );
      if (Array.isArray(res)) return res;
      if (res && 'data' in res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  async createExam(payload: Partial<ExamItem>): Promise<ExamItem | null> {
    try {
      const dtoPayload = {
        title: payload.title,
        subject: payload.subject,
        type: payload.type,
        dateStr: payload.dateStr,
        timeStr: payload.timeStr,
        room: payload.room,
        syllabus: payload.syllabus,
        seatInfo: payload.seatInfo,
        attachmentName: payload.attachmentName,
        attachmentUrl: payload.attachmentUrl,
      };
      return await apiFetch<ExamItem>('/universities/exams', {
        method: 'POST',
        body: JSON.stringify(dtoPayload),
      });
    } catch {
      return null;
    }
  },

  // Practicals
  async getPracticals(): Promise<PracticalExperiment[]> {
    try {
      const res = await apiFetch<PracticalExperiment[] | { data: PracticalExperiment[] }>(
        '/universities/practicals',
        { method: 'GET' },
      );
      if (Array.isArray(res)) return res;
      if (res && 'data' in res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  async createPractical(payload: Partial<PracticalExperiment>): Promise<PracticalExperiment | null> {
    try {
      const dtoPayload = {
        title: payload.title,
        subject: payload.subject,
        labName: payload.labName || payload.labRoom || payload.lab,
        faculty: payload.faculty,
        dueInDaysText: payload.dueInDaysText || payload.recordDueDate,
        dueDateStr: payload.dueDateStr,
        tags: payload.tags,
        completed: payload.completed,
        attachmentName: payload.attachmentName,
        attachmentUrl: payload.attachmentUrl,
      };
      return await apiFetch<PracticalExperiment>('/universities/practicals', {
        method: 'POST',
        body: JSON.stringify(dtoPayload),
      });
    } catch {
      return null;
    }
  },

  async togglePracticalComplete(id: string, completed: boolean): Promise<void> {
    await apiFetch(`/universities/practicals/${encodeURIComponent(id)}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    });
  },

  // 6. Drive & Lecture Materials (Strongly Typed, No Any)
  async getNotes(branch = 'CSE', semester = 1): Promise<DriveFile[]> {
    try {
      const params = new URLSearchParams({
        branch: String(branch || 'CSE'),
        semester: String(semester ?? 1),
      });

      const res = await apiFetch<BackendNoteItem[] | BackendNoteListResponse>(
        `/universities/notes?${params.toString()}`,
        { method: 'GET' },
      );

      const rawItems: BackendNoteItem[] = Array.isArray(res)
        ? res
        : res && 'data' in res && Array.isArray(res.data)
          ? res.data
          : [];

      return rawItems.map((note) => ({
        id: note.id,
        name: note.title.endsWith('.pdf') ? note.title : `${note.title}.pdf`,
        subject: note.subject || 'General',
        category: (note.category as DriveFile['category']) || 'Notes',
        size: note.fileSize || '2.4 MB',
        uploadDate: note.createdAt
          ? new Date(note.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })
          : 'Recently',
        author: note.author?.fullName || 'Faculty In-Charge',
        isStarred: Boolean(note.isStarred),
        fileUrl: note.fileUrl || '#',
      }));
    } catch {
      return [];
    }
  },

  async uploadNoteMetadata(payload: {
    title: string;
    subject: string;
    fileUrl: string;
    category?: string;
    branch?: string;
    semester?: number;
  }): Promise<DriveFile | null> {
    try {
      const saved = await apiFetch<BackendNoteItem>('/universities/notes', {
        method: 'POST',
        body: JSON.stringify({
          title: payload.title,
          subject: payload.subject,
          fileUrl: payload.fileUrl,
          branch: payload.branch || 'CSE',
          semester: Number(payload.semester) || 1,
        }),
      });

      return {
        id: saved.id,
        name: saved.title.endsWith('.pdf') ? saved.title : `${saved.title}.pdf`,
        subject: saved.subject || payload.subject,
        category: (payload.category as DriveFile['category']) || 'Notes',
        size: saved.fileSize || '1.8 MB',
        uploadDate: 'Just now',
        author: saved.author?.fullName || 'You',
        isStarred: Boolean(saved.isStarred),
        fileUrl: saved.fileUrl || payload.fileUrl,
      };
    } catch {
      return null;
    }
  },

  // 7. Feedback
  async submitFeedback(feedback: string): Promise<{ success: boolean; message?: string }> {
    return apiFetch<{ success: boolean; message?: string }>('/universities/feedback', {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    });
  },

  // 8. Gmail Sync & Integration Status
  async getGmailConnectUrl(): Promise<{ url: string }> {
    return apiFetch<{ url: string }>('/universities/auth/google-gmail/connect-url', {
      method: 'GET',
    });
  },

  async getGmailStatus(): Promise<{ connected: boolean; email?: string; connectedAt?: string }> {
    try {
      return await apiFetch<{ connected: boolean; email?: string; connectedAt?: string }>(
        '/universities/auth/google-gmail/status',
        { method: 'GET' },
      );
    } catch {
      return { connected: false };
    }
  },

  async runFullInboxScan(): Promise<FullInboxScanResponse> {
    try {
      return await apiFetch<FullInboxScanResponse>('/universities/email-sync/run', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    } catch {
      return {
        scannedCount: 0,
        unreadCount: 0,
        updates: [],
      };
    }
  },

  // 9. Timetable Sync (supports Branch + Batch)
  async getTimetable(
    branch: string,
    semester: number,
    universityId?: string | null,
    batch?: string | null,
  ): Promise<TimetableSyncResponse | null> {
    try {
      const params = new URLSearchParams({
        branch: String(branch || 'CSE'),
        semester: String(semester ?? 1),
      });

      if (universityId) {
        params.set('universityId', String(universityId));
      }
      if (batch && batch !== 'All') {
        params.set('batch', String(batch));
      }

      return await apiFetch<TimetableSyncResponse>(
        `/universities/timetable?${params.toString()}`,
        { method: 'GET' },
      );
    } catch {
      return null;
    }
  },

  async saveTimetable(payload: {
    branch: string;
    semester: number;
    batch?: string;
    schedule: DayTimetable[];
    subjects?: unknown[];
    roomNo?: string;
    effectiveDate?: string;
    universityId?: string | null;
  }): Promise<{ success: boolean }> {
    const cleanPayload = { ...payload };
    delete cleanPayload.universityId;
    return apiFetch<{ success: boolean }>('/universities/timetable', {
      method: 'POST',
      body: JSON.stringify(cleanPayload),
    });
  },

  async uploadBinaryFile(file: File): Promise<{
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  }> {
    const { axiosInstance } = await import('@/lib/api');
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await axiosInstance.post<{
      fileUrl: string;
      fileName: string;
      fileType: string;
      fileSize: number;
    }>('/chat/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // 10. Personal Student Tasks
  async getTasks(): Promise<AcademicTask[]> {
    try {
      const res = await apiFetch<
        Array<{
          id: string;
          title: string;
          category?: string;
          priority?: string;
          dueDate?: string;
          isCompleted?: boolean;
        }>
      >('/universities/tasks', { method: 'GET' });
      if (!Array.isArray(res)) return [];
      return res.map((t) => ({
        id: t.id,
        title: t.title,
        category:
          t.category === 'Assignment' || t.category === 'Personal' || t.category === 'Practical' || t.category === 'Reminder'
            ? t.category
            : t.category === 'Exam Prep' || t.category === 'Exam prep'
              ? 'Exam prep'
              : 'Personal',
        priority:
          t.priority === 'HIGH' || t.priority === 'High'
            ? 'High'
            : t.priority === 'Low' || t.priority === 'LOW'
              ? 'Low'
              : 'Medium',
        dueDateText: t.dueDate || 'Due soon',
        completed: Boolean(t.isCompleted),
      }));
    } catch {
      return [];
    }
  },

  async createTask(payload: {
    title: string;
    category?: string;
    priority?: string;
    dueDate?: string;
  }): Promise<{ id: string } | null> {
    try {
      return await apiFetch<{ id: string }>('/universities/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      return null;
    }
  },

  async toggleTask(id: string, isCompleted: boolean): Promise<void> {
    try {
      await apiFetch(`/universities/tasks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isCompleted }),
      });
    } catch {}
  },

  async deleteTask(id: string): Promise<void> {
    try {
      await apiFetch(`/universities/tasks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {}
  },

  // 11. Campus Resources & Academic Summary
  async getResources(): Promise<{
    faculty: FacultyContact[];
    lostItems: LostItem[];
  }> {
    try {
      const res = await apiFetch<{
        faculty?: FacultyContact[];
        lostItems?: LostItem[];
      }>('/universities/resources', { method: 'GET' });
      return {
        faculty: Array.isArray(res?.faculty) ? res.faculty : [],
        lostItems: Array.isArray(res?.lostItems) ? res.lostItems : [],
      };
    } catch {
      return { faculty: [], lostItems: [] };
    }
  },

  async getAcademicSummary(): Promise<{
    avgAttendance?: number;
    openTasks?: number;
    pendingAssignments?: number;
    upcomingExams?: number;
    recentNotices?: number;
  } | null> {
    try {
      return await apiFetch('/universities/summary', { method: 'GET' });
    } catch {
      return null;
    }
  },

  // 12. Google Drive Academic Sync (Institutional Domain Validated)
  async getDriveStatus(): Promise<{
    connected: boolean;
    email?: string | null;
    expectedDomains?: string[];
  }> {
    try {
      return await apiFetch('/universities/auth/google-drive/status', { method: 'GET' });
    } catch {
      return { connected: false, email: null, expectedDomains: [] };
    }
  },

  async getDriveConnectUrl(): Promise<string | null> {
    try {
      const res = await apiFetch<{ url?: string }>(
        '/universities/auth/google-drive/connect-url?returnTo=academics',
        { method: 'GET' },
      );
      return res?.url || null;
    } catch {
      return null;
    }
  },

  async disconnectDrive(): Promise<boolean> {
    try {
      await apiFetch('/universities/auth/google-drive', { method: 'DELETE' });
      return true;
    } catch {
      return false;
    }
  },

  async runDriveSync(branch = 'CSE', semester = 1): Promise<{
    success: boolean;
    scannedCount?: number;
    syncedCount?: number;
    notes?: Array<Record<string, unknown>>;
    message?: string;
  }> {
    try {
      return await apiFetch('/universities/drive-sync/run', {
        method: 'POST',
        body: JSON.stringify({ branch, semester }),
      });
    } catch (err: unknown) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Google Drive sync failed.',
      };
    }
  },

  // 13. Live Subject Catalog CRUD
  async getSubjects(branch = 'CSE', semester = 1): Promise<Array<Record<string, unknown>>> {
    try {
      const res = await apiFetch<Array<Record<string, unknown>>>(
        `/universities/subjects?branch=${encodeURIComponent(branch)}&semester=${encodeURIComponent(String(semester))}`,
        { method: 'GET' },
      );
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async createSubject(payload: {
    code: string;
    name: string;
    branch?: string;
    semester?: number;
    credits?: number;
    faculty?: string;
    room?: string;
    weeklyHours?: number;
    syllabusTotal?: number;
    syllabusDone?: number;
  }) {
    return apiFetch<Record<string, unknown>>('/universities/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSubject(
    id: string,
    payload: {
      name?: string;
      credits?: number;
      faculty?: string;
      room?: string;
      weeklyHours?: number;
      syllabusTotal?: number;
      syllabusDone?: number;
    },
  ) {
    return apiFetch<Record<string, unknown>>(
      `/universities/subjects/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  async deleteSubject(id: string): Promise<void> {
    await apiFetch(`/universities/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // 14. WhatsApp Selective Group Chat Parser & Ingestion
  async parseAndSyncWhatsApp(payload: {
    rawText: string;
    selectedGroups?: string[];
    previewOnly?: boolean;
  }): Promise<{
    previewOnly?: boolean;
    success?: boolean;
    groups?: Array<{
      name: string;
      messageCount: number;
      participants: string[];
      sampleMessages: string[];
      hasAcademicContent: boolean;
    }>;
    personalChatsExcluded?: number;
    groupsProcessed?: string[];
    noticesCreated?: number;
    eventsCreated?: number;
    examsCreated?: number;
    assignmentsCreated?: number;
  }> {
    return apiFetch('/universities/whatsapp/parse-and-sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 15. Delete helpers for Exams, Practicals, Assignments
  async deleteExam(id: string): Promise<void> {
    await apiFetch(`/universities/exams/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async deletePractical(id: string): Promise<void> {
    await apiFetch(`/universities/practicals/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async deleteAssignment(id: string): Promise<void> {
    await apiFetch(`/universities/assignments/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async createAssignment(payload: {
    title: string;
    subject: string;
    dueDate: string;
    priority?: string;
    description?: string;
    faculty?: string;
    status?: string;
    attachmentUrl?: string;
  }): Promise<{ id: string } | null> {
    try {
      return await apiFetch<{ id: string }>('/universities/assignments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      return null;
    }
  },

  // 16. Enhanced Lost & Found with Photos, Filters & Reporter Details
  async getLostFound(filters?: {
    status?: string;
    category?: string;
    search?: string;
  }): Promise<Array<Record<string, unknown>>> {
    try {
      const params = new URLSearchParams();
      if (filters?.status) params.set('status', filters.status);
      if (filters?.category) params.set('category', filters.category);
      if (filters?.search) params.set('search', filters.search);
      const q = params.toString();
      const res = await apiFetch<Array<Record<string, unknown>>>(
        `/universities/lost-found${q ? `?${q}` : ''}`,
        { method: 'GET' },
      );
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async createLostFound(payload: {
    title: string;
    location: string;
    status?: 'Found' | 'Lost' | 'Claimed';
    category?: string;
    description?: string;
    photoUrl?: string;
    reporterName?: string;
    reporterContact?: string;
    reporterDetails?: string;
  }) {
    return apiFetch<Record<string, unknown>>('/universities/lost-found', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateLostFoundStatus(
    id: string,
    status: 'Found' | 'Lost' | 'Claimed',
    claimedByName?: string,
  ) {
    return apiFetch<Record<string, unknown>>(
      `/universities/lost-found/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, claimedByName }),
      },
    );
  },

  // 17. Binary Asset Upload & 10-Section Student Identity Profile
  async uploadAsset(payload: {
    kind:
      | 'lost_found_photo'
      | 'student_id_front'
      | 'student_id_back'
      | 'student_resume'
      | 'student_avatar'
      | 'student_banner'
      | 'portfolio_screenshot'
      | 'academic_pdf';
    fileName: string;
    mimeType: string;
    base64Data: string;
  }): Promise<{
    fileUrl: string;
    fileName: string;
    storedName: string;
    mimeType: string;
    sizeBytes: number;
  }> {
    return apiFetch('/universities/assets/upload', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMyStudentProfile() {
    return apiFetch<Record<string, unknown>>('/universities/student-profile/me', {
      method: 'GET',
    });
  },

  async updateMyStudentProfile(payload: Record<string, unknown>) {
    return apiFetch<Record<string, unknown>>('/universities/student-profile/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async submitStudentVerification(payload: {
    idCardFrontUrl?: string;
    idCardBackUrl?: string;
    enrollmentNumber?: string;
    fullName?: string;
  }) {
    return apiFetch<Record<string, unknown>>(
      '/universities/student-profile/verification/submit',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async getPublicStudentProfile(userId: string) {
    return apiFetch<Record<string, unknown>>(
      `/universities/student-profile/public/${encodeURIComponent(userId)}`,
      { method: 'GET' },
    );
  },
};