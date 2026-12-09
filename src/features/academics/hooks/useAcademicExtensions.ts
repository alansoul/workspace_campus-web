'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { academicsService } from '../services/academics.service';
import type {
  FacultyContact,
  LostItem,
  McpConnector,
  SubjectItem,
} from '../types/academics.types';

export function buildAcademicConnectorsConfig(): McpConnector[] {
  return [
    {
      id: 'gmail',
      name: 'Gmail Campus Sync',
      icon: 'Mail',
      developer: 'Google Workspace · Institutional Domain Only',
      category: 'Communication',
      description:
        'Automatically scans your past 30 days of verified university emails, downloads PDF datesheets/syllabi, and populates Exams, Practicals, Assignments, Events & Notices.',
      capabilities: [
        'Past 30 days inbox fetch & auto-classification',
        'Automatic PDF datesheet & syllabus attachment storage',
        'Strict university email domain verification',
      ],
      samplePrompts: [
        'Sync last 30 days university emails',
        'Show downloaded datesheet PDFs',
      ],
      isConnected: false,
    },
    {
      id: 'gdrive',
      name: 'Google Drive Academic Sync',
      icon: 'HardDrive',
      developer: 'Google Workspace · Institutional Domain Only',
      category: 'Productivity',
      description:
        'Connect your university Google Drive to index lecture slides, lab manuals, and question papers into Lecture Drive — restricted to your verified university domain.',
      capabilities: [
        'Indexes PDFs, Docs & Slides into Lecture Drive',
        'Direct secure view & offline download',
        'Strict university email domain verification',
      ],
      samplePrompts: [
        'Sync lecture slides from Google Drive',
        'Find all CSE notes in Drive',
      ],
      isConnected: false,
    },
    {
      id: 'github',
      name: 'GitHub Education',
      icon: 'Github',
      developer: 'GitHub',
      category: 'Development',
      description:
        'Connects your student GitHub profile & department lab repositories so portfolio projects, commits, and coursework stay synced across Northstar.',
      capabilities: [
        'Syncs repositories & live project activity',
        'Links GitHub profile directly to Student Portfolio',
      ],
      samplePrompts: [
        'Show my active GitHub coursework repositories',
      ],
      isConnected: false,
    },
  ];
}

export function useAcademicLiveExtensions(params: {
  universityId?: string | null;
  branch: string;
  semester: number;
}) {
  const { universityId, branch, semester } = params;

  const [dbSubjects, setDbSubjects] = useState<SubjectItem[]>([]);
  const [facultyDirectory, setFacultyDirectory] = useState<FacultyContact[]>([]);
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [driveStatus, setDriveStatus] = useState<{
    connected: boolean;
    email?: string | null;
    expectedDomains?: string[];
  }>({ connected: false, email: null, expectedDomains: [] });

  const refreshSubjects = useCallback(async () => {
    if (!universityId) {
      setDbSubjects([]);
      return;
    }
    const rows = await academicsService.getSubjects(branch, semester);
    setDbSubjects(
      rows.map((r) => ({
        id: String(r.id || ''),
        code: String(r.code || ''),
        name: String(r.name || ''),
        branch: r.branch ? String(r.branch) : branch,
        semester: typeof r.semester === 'number' ? r.semester : semester,
        faculty: String(r.faculty || 'Faculty Assigned'),
        room: r.room ? String(r.room) : undefined,
        credits: Number(r.credits ?? 4),
        classesPerWeek: Number(r.weeklyHours ?? 4),
        assignmentsCount: Number(r.assignmentsCount ?? 0),
        filesCount: Number(r.notesCount ?? 0),
        unitsCompleted: Number(r.syllabusDone ?? 0),
        totalUnits: Number(r.syllabusTotal ?? 4),
        attendancePct:
          typeof r.attendancePct === 'number' ? r.attendancePct : null,
        nextExam: r.nextExam ? String(r.nextExam) : null,
        source: r.source ? String(r.source) : 'manual',
      })),
    );
  }, [universityId, branch, semester]);

  const refreshResources = useCallback(
    async (filters?: { status?: string; category?: string; search?: string }) => {
      if (!universityId) {
        setFacultyDirectory([]);
        setLostItems([]);
        return;
      }
      const [resourcesRes, lostRows] = await Promise.all([
        academicsService.getResources(),
        academicsService.getLostFound(filters),
      ]);
      setFacultyDirectory(
        Array.isArray(resourcesRes.faculty) ? resourcesRes.faculty : [],
      );
      setLostItems(
        (lostRows || []).map((row) => ({
          id: String(row.id || ''),
          item: String(row.title || row.item || ''),
          location: String(row.location || ''),
          timeAgo: String(row.reportedDate || row.timeAgo || 'Recently'),
          status:
            row.status === 'Lost' || row.status === 'Claimed' ? row.status : 'Found',
          category: row.category ? String(row.category) : 'Other',
          description: row.description ? String(row.description) : undefined,
          photoUrl: row.photoUrl ? String(row.photoUrl) : undefined,
          reporterName: row.reporterName ? String(row.reporterName) : undefined,
          reporterContact: row.reporterContact
            ? String(row.reporterContact)
            : undefined,
          reporterDetails: row.reporterDetails
            ? String(row.reporterDetails)
            : undefined,
          claimedByName: row.claimedByName ? String(row.claimedByName) : undefined,
        })),
      );
    },
    [universityId],
  );

  const refreshDriveStatus = useCallback(async () => {
    const status = await academicsService.getDriveStatus();
    setDriveStatus(status);
  }, []);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      await Promise.resolve();
      if (!active) return;
      await Promise.all([
        refreshSubjects(),
        refreshResources(),
        refreshDriveStatus(),
      ]);
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [refreshSubjects, refreshResources, refreshDriveStatus]);

  const createSubject = useCallback(
    async (payload: {
      code: string;
      name: string;
      credits?: number;
      faculty?: string;
      room?: string;
      weeklyHours?: number;
      syllabusTotal?: number;
      syllabusDone?: number;
    }) => {
      await academicsService.createSubject({
        ...payload,
        branch,
        semester,
      });
      await refreshSubjects();
      toast.success('Subject saved to campus workspace.');
    },
    [branch, semester, refreshSubjects],
  );

  const updateSubject = useCallback(
    async (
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
    ) => {
      await academicsService.updateSubject(id, payload);
      await refreshSubjects();
    },
    [refreshSubjects],
  );

  const deleteSubject = useCallback(
    async (id: string) => {
      await academicsService.deleteSubject(id);
      await refreshSubjects();
      toast.success('Subject deleted.');
    },
    [refreshSubjects],
  );

  const reportLostFound = useCallback(
    async (payload: {
      title: string;
      location: string;
      status: 'Found' | 'Lost' | 'Claimed';
      category?: string;
      description?: string;
      photoUrl?: string;
      reporterName?: string;
      reporterContact?: string;
      reporterDetails?: string;
    }) => {
      await academicsService.createLostFound(payload);
      await refreshResources();
      toast.success('Lost & Found post published across all campus devices.');
    },
    [refreshResources],
  );

  const updateLostFoundStatus = useCallback(
    async (
      id: string,
      status: 'Found' | 'Lost' | 'Claimed',
      claimedByName?: string,
    ) => {
      await academicsService.updateLostFoundStatus(id, status, claimedByName);
      await refreshResources();
      toast.success(`Item marked as ${status}.`);
    },
    [refreshResources],
  );

  return useMemo(
    () => ({
      dbSubjects,
      refreshSubjects,
      createSubject,
      updateSubject,
      deleteSubject,
      facultyDirectory,
      lostItems,
      refreshResources,
      reportLostFound,
      updateLostFoundStatus,
      driveStatus,
      refreshDriveStatus,
    }),
    [
      dbSubjects,
      refreshSubjects,
      createSubject,
      updateSubject,
      deleteSubject,
      facultyDirectory,
      lostItems,
      refreshResources,
      reportLostFound,
      updateLostFoundStatus,
      driveStatus,
      refreshDriveStatus,
    ],
  );
}
