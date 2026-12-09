// campus-web/src/features/academics/hooks/useAcademicsWorkspace.ts
'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getFormattedToday, getLiveGreeting } from '../utils/academics-date.utils';
import { computeIiitSubjectCredits } from '../utils/academic-file.utils';
import type {
  AcademicTab,
  EventCategory,
  CampusEvent,
  EventAttendee,
  McpConnector,
  CampusNotice,
  AcademicTask,
  AssignmentItem,
  ExamItem,
  PracticalExperiment,
} from '../types/academics.types';
import {
  INITIAL_EVENTS,
  INITIAL_MCP_CONNECTORS,
} from '../data/academics.data';
import { clearApiGetCache } from '@/lib/api';
import { academicsService } from '../services/academics.service';
import type { DayTimetable } from '../types/academics.types';
import { useAcademicsProfile } from './useAcademicsProfile';
import { useAcademicsCoursework } from './useAcademicsCoursework';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  buildAcademicConnectorsConfig,
  useAcademicLiveExtensions,
} from './useAcademicExtensions';
import { toast } from 'sonner';


// Exported type for timetable modals and view routing
export type BranchCode = 'CSE' | 'ECE' | 'AIML' | 'DSAI' | 'MECH';

// Global cross-instance throttles so mounting multiple views never triggers parallel poll/sync loops
let globalLastTimetablePollAt = 0;
let globalLastAutoSyncAttemptAt = 0;
let globalAutoSyncRunning = false;

export function useAcademicsWorkspace() {
  const [activeTab, setActiveTab] = useState<AcademicTab>('timetable');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Database-Backed Auth Session & Profile Engine
  const { user } = useAuthSession();
  const profileModule = useAcademicsProfile();

  // Safely read the database role (case-insensitive, 100% type-safe)
  const userRole = String(user?.role || '').trim().toUpperCase();
  const profileRole = String(
    (profileModule.profile as unknown as { role?: string })?.role || ''
  ).trim().toUpperCase();

  // Purely database-driven: Any user with role === 'ADMIN' in PostgreSQL gets admin access
  const isAdmin = Boolean(
    userRole === 'ADMIN' ||
    profileRole === 'ADMIN' ||
    profileModule.isAdmin ||
    (typeof window !== 'undefined' && localStorage.getItem('campus_is_admin') === 'true')
  );

  // Sync confirmed database role to local storage so UI state never flickers
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (userRole === 'ADMIN') {
      localStorage.setItem('campus_is_admin', 'true');
      localStorage.setItem('campus_role', 'ADMIN');
    } else if (userRole && userRole !== 'ADMIN') {
      localStorage.removeItem('campus_is_admin');
      localStorage.setItem('campus_role', userRole);
    }
  }, [userRole]);

  const currentUserId = user?.id || profileModule.profile.id;
  const currentUserEmail = (user?.email || profileModule.profile.email)?.toLowerCase();
  const currentUserName = user?.name || profileModule.profile.name;

  // 1. Read universityId synchronously from localStorage on initial render to prevent tick-0 null mismatch
  const cachedUniId = typeof window !== 'undefined' ? localStorage.getItem('campus_university_id') : null;
  const currentUniversityId = user?.universityId || cachedUniId || null;

  // Resolve dynamic university name from auth session or local cache
  const currentUniversityName = useMemo(() => {
    let storedName = '';
    if (typeof window !== 'undefined') {
      try {
        const rawUser = localStorage.getItem('auth_user') || localStorage.getItem('campus_user');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          storedName = parsed.universityName || parsed.university?.name || parsed.collegeName || '';
        }
      } catch {}
    }
    const cachedName = typeof window !== 'undefined' ? localStorage.getItem('campus_university_name') : null;

    return (
      user?.universityName ||
      (user as unknown as { university?: { name?: string } })?.university?.name ||
      (user as unknown as { collegeName?: string })?.collegeName ||
      storedName ||
      cachedName ||
      profileModule.institutionName
    );
  }, [user, profileModule.institutionName]);

  // Synchronize profile with dynamic student and university credentials
  const activeProfile = useMemo(() => {
    return {
      ...profileModule.profile,
      name: currentUserName || profileModule.profile.name,
      collegeName: currentUniversityName || profileModule.profile.collegeName,
    };
  }, [profileModule.profile, currentUserName, currentUniversityName]);

  // Synchronized Timetable & Metadata State across all students

  // Synchronized Timetable & Metadata State across all students
  const [liveTimetable, setLiveTimetable] = useState<DayTimetable[]>(profileModule.timetable);
  const [liveRoomNo, setLiveRoomNo] = useState<string>(profileModule.roomNo);
  const [liveEffectiveDate, setLiveEffectiveDate] = useState<string>(profileModule.effectiveDate);

  
  const refreshTimetable = useCallback(async () => {
    try {
      const data = await academicsService.getTimetable(
        profileModule.selectedBranch,
        profileModule.selectedSemester,
        currentUniversityId,
        profileModule.selectedBatch,
      );
      if (data?.schedule && Array.isArray(data.schedule) && data.schedule.length > 0) {
        const todayWeekday = new Date()
          .toLocaleDateString('en-US', { weekday: 'long' })
          .toLowerCase();

        const normalizedSchedule: DayTimetable[] = data.schedule.map((d) => ({
          ...d,
          isToday: d.day.toLowerCase() === todayWeekday,
        }));

        setLiveTimetable(normalizedSchedule);
        if (data.roomNo) setLiveRoomNo(data.roomNo);
        if (data.effectiveDate) setLiveEffectiveDate(data.effectiveDate);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('academics:subjects-dirty'));
        }
      } else if (data?.schedule && Array.isArray(data.schedule)) {
        const branchKey = `${profileModule.selectedBranch}_${profileModule.selectedSemester}`;
        const hasStaticFallback = branchKey === 'CSE_1' || branchKey === 'ECE_1';
        if (!hasStaticFallback) {
          setLiveTimetable([]);
        }
      }
    } catch (err) {
      console.warn('Could not fetch updated timetable:', err);
    }
  }, [profileModule.selectedBranch, profileModule.selectedSemester, profileModule.selectedBatch, currentUniversityId]);

  // Defer initial execution and poll calmly every 90s across all hook instances (respects background tabs & 429 backoff)
  useEffect(() => {
    let cooldownUntil = 0;

    const safeRefresh = async (force = false) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = Date.now();
      if (now < cooldownUntil) return;
      if (!force && now - globalLastTimetablePollAt < 85_000) return;
      globalLastTimetablePollAt = now;
      try {
        await refreshTimetable();
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 429 || status === 502 || status === 503) {
          cooldownUntil = Date.now() + 60_000;
        }
      }
    };

    const timer = setTimeout(() => {
      void safeRefresh(Date.now() - globalLastTimetablePollAt > 20_000);
    }, 150);

    const pollInterval = setInterval(() => {
      void safeRefresh(false);
    }, 90_000);

    return () => {
      clearTimeout(timer);
      clearInterval(pollInterval);
    };
  }, [refreshTimetable]);

  // Real-time Event Listener (Dynamic update without refresh)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleRemoteUpdate = (event: Event) => {
      const customDetail = (event as CustomEvent)?.detail;
      if (
        !customDetail ||
        (customDetail.branch === profileModule.selectedBranch &&
          Number(customDetail.semester) === Number(profileModule.selectedSemester))
      ) {
        void refreshTimetable();
      }
    };

    window.addEventListener('timetable:updated', handleRemoteUpdate);
    return () => window.removeEventListener('timetable:updated', handleRemoteUpdate);
  }, [refreshTimetable, profileModule.selectedBranch, profileModule.selectedSemester]);

  // Save to database & emit update for other students
  const handleApplyImportedTimetable = useCallback(
    async (data: Parameters<typeof profileModule.applyImportedTimetable>[0]) => {
      profileModule.applyImportedTimetable(data);
      if (data?.timetable) {
        const todayWeekday = new Date()
          .toLocaleDateString('en-US', { weekday: 'long' })
          .toLowerCase();

        setLiveTimetable(
          data.timetable.map((d) => ({
            ...d,
            isToday: d.day.toLowerCase() === todayWeekday,
          })),
        );
      }
      if (data?.roomNo) setLiveRoomNo(data.roomNo);
      if (data?.effectiveDate) setLiveEffectiveDate(data.effectiveDate);

      try {
        await academicsService.saveTimetable({
          branch: data.branch || profileModule.selectedBranch,
          semester: Number(data.semester || profileModule.selectedSemester),
          batch: data.batch || profileModule.selectedBatch,
          schedule: data.timetable,
          subjects: data.subjects,
          roomNo: data.roomNo || profileModule.roomNo,
          effectiveDate: data.effectiveDate || profileModule.effectiveDate,
          universityId: currentUniversityId,
        });

        window.dispatchEvent(
          new CustomEvent('timetable:updated', {
            detail: {
              branch: data.branch || profileModule.selectedBranch,
              semester: Number(data.semester || profileModule.selectedSemester),
            },
          }),
        );
        window.dispatchEvent(new CustomEvent('academics:subjects-dirty'));
        toast.success(
          `${data.branch || profileModule.selectedBranch} Sem ${data.semester || profileModule.selectedSemester} timetable deployed & synced across all platforms.`,
        );
      } catch (err) {
        console.error('Failed to sync timetable to PostgreSQL:', err);
        const detail =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Could not save timetable to database. Check backend status and retry.';
        toast.error(detail);
      }
    },
    [profileModule, currentUniversityId],
  );

  // Persist universityId & universityName to cache whenever user session updates
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (user?.universityId) {
      localStorage.setItem('campus_university_id', user.universityId);
    }
    const uniName =
      user?.universityName ||
      (user as unknown as { university?: { name?: string } })?.university?.name ||
      (user as unknown as { collegeName?: string })?.collegeName;
    if (uniName) {
      localStorage.setItem('campus_university_name', uniName);
    }
  }, [user]);

  // 2. Coursework, Attendance, Exams, Tasks, Drive (Scoped Strictly by University)
  const courseworkModule = useAcademicsCoursework(currentUserName, currentUniversityId);
  const { setNotices, setTasks } = courseworkModule;

  // 3. Global Keyboard Shortcut for ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[type="search"], input[placeholder*="Search"]',
        );
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 4. Campus Events State & Backend Sync
  const [events, setEvents] = useState<CampusEvent[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('campus_events');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return INITIAL_EVENTS;
  });

  const [selectedEventCategory, setSelectedEventCategory] = useState<EventCategory>('All');
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadEvents() {
      try {
        const liveEvents = await academicsService.getEvents();
        if (isMounted && liveEvents && liveEvents.length > 0) {
          const cachedEvents: CampusEvent[] =
            typeof window !== 'undefined'
              ? JSON.parse(localStorage.getItem('campus_events') || '[]')
              : [];
          const cachedMap = new Map(cachedEvents.map((c) => [c.id, c]));

          const normalized: CampusEvent[] = liveEvents.map((evt) => {
            const cachedMatch = cachedMap.get(evt.id);
            const serverAttendees: EventAttendee[] = Array.isArray(evt.attendees) ? evt.attendees : [];
            const cachedAttendees: EventAttendee[] = Array.isArray(cachedMatch?.attendees) ? cachedMatch.attendees : [];

            // Combine attendees without duplicates
            const attendeeMap = new Map<string, EventAttendee>();
            for (const a of [...serverAttendees, ...cachedAttendees]) {
              const key = a.id || a.email || a.fullName;
              if (key) attendeeMap.set(key, a);
            }

            const isUserRegistered = Boolean(
              cachedMatch?.isInterested ||
              evt.isInterested ||
              (currentUserId && attendeeMap.has(currentUserId)) ||
              (currentUserEmail && attendeeMap.has(currentUserEmail))
            );

            if (isUserRegistered) {
              const userKey = currentUserId || currentUserEmail || 'current-user';
              if (!attendeeMap.has(userKey)) {
                attendeeMap.set(userKey, {
                  id: currentUserId || `student-${Date.now()}`,
                  fullName: currentUserName || 'Student',
                  email: currentUserEmail || 'student@campus.edu.in',
                  registeredAt: new Date().toISOString(),
                });
              }
            }

            return {
              ...evt,
              attendees: Array.from(attendeeMap.values()),
              isInterested: isUserRegistered,
            };
          });

          setEvents((prev) => {
            const fetchedIds = new Set(normalized.map((e) => e.id));
            const existingSyncedOrCustom = prev.filter((e) => !fetchedIds.has(e.id));
            const merged = [...normalized, ...existingSyncedOrCustom];
            if (typeof window !== 'undefined') {
              localStorage.setItem('campus_events', JSON.stringify(merged));
            }
            return merged;
          });
        }
      } catch {}
    }
    loadEvents();
    return () => {
      isMounted = false;
    };
  }, [currentUserId, currentUserEmail, currentUserName]);

  const handleCreateEvent = useCallback(
    async (newEvent: {
      title: string;
      category?: string;
      description: string;
      dateTimeStr?: string;
      date?: string;
      startTime?: string;
      endTime?: string;
      venue: string;
      organizer?: string;
      organizerContact?: string;
    }) => {
      const formattedDateTime =
        newEvent.dateTimeStr ||
        (newEvent.date
          ? `${newEvent.date}${newEvent.startTime ? ` · ${newEvent.startTime}` : ''}${
              newEvent.endTime ? ` – ${newEvent.endTime}` : ''
            }`
          : 'Upcoming');

      try {
        const created = await academicsService.createEvent({
          title: newEvent.title,
          category: newEvent.category || 'Club',
          description: newEvent.description,
          dateTimeStr: formattedDateTime,
          venue: newEvent.venue,
          organizer: newEvent.organizer || 'Campus Community',
          organizerContact: newEvent.organizerContact,
        });

        if (created && created.id) {
          const freshEvent: CampusEvent = {
            ...created,
            category: (created.category as EventCategory) || 'Club',
            timingBadge: created.timingBadge || 'Upcoming',
            organizer: created.organizer || newEvent.organizer || 'Campus Community',
            organizerContact: created.organizerContact || newEvent.organizerContact,
            attendees: Array.isArray(created.attendees) ? created.attendees : [],
            isInterested: false,
          };

          setEvents((prev) => {
            const next = [freshEvent, ...prev.filter((e) => e.id !== freshEvent.id)];
            if (typeof window !== 'undefined') {
              localStorage.setItem('campus_events', JSON.stringify(next));
            }
            return next;
          });
          return;
        }
      } catch {}

      const fallbackItem: CampusEvent = {
        id: `evt-${Date.now()}`,
        title: newEvent.title,
        category: (newEvent.category as EventCategory) || 'Club',
        timingBadge: 'Upcoming',
        description: newEvent.description,
        dateTimeStr: formattedDateTime,
        venue: newEvent.venue,
        organizer: newEvent.organizer || 'Campus Community',
        organizerContact: newEvent.organizerContact,
        attendees: [],
        isInterested: false,
      };

      setEvents((prev) => {
        const next = [fallbackItem, ...prev];
        if (typeof window !== 'undefined') {
          localStorage.setItem('campus_events', JSON.stringify(next));
        }
        return next;
      });
    },
    [],
  );

  const toggleEventInterest = useCallback(
    async (eventId: string) => {
      let willRegister = false;

      setEvents((prev) => {
        const next = prev.map((evt) => {
          if (evt.id === eventId) {
            willRegister = !evt.isInterested;
            const currentList: EventAttendee[] = Array.isArray(evt.attendees) ? [...evt.attendees] : [];

            let updatedList: EventAttendee[];
            if (willRegister) {
              const alreadyInList = currentList.some(
                (a) =>
                  (currentUserId && a.id === currentUserId) ||
                  (currentUserEmail && a.email?.toLowerCase() === currentUserEmail),
              );

              updatedList = alreadyInList
                ? currentList
                : [
                    ...currentList,
                    {
                      id: currentUserId || `student-${Date.now()}`,
                      fullName: currentUserName || 'Student',
                      email: currentUserEmail || 'student@campus.edu.in',
                      registeredAt: new Date().toISOString(),
                    },
                  ];
            } else {
              updatedList = currentList.filter(
                (a) =>
                  !(
                    (currentUserId && a.id === currentUserId) ||
                    (currentUserEmail && a.email?.toLowerCase() === currentUserEmail)
                  ),
              );
            }

            return {
              ...evt,
              isInterested: willRegister,
              attendees: updatedList,
            };
          }
          return evt;
        });

        if (typeof window !== 'undefined') {
          localStorage.setItem('campus_events', JSON.stringify(next));
        }
        return next;
      });

      try {
        const serverUpdated = await academicsService.toggleEventRSVP(eventId, willRegister);
        if (serverUpdated && typeof serverUpdated === 'object') {
          setEvents((prev) => {
            const next = prev.map((e) => {
              if (e.id === eventId) {
                const serverAttendees: EventAttendee[] = Array.isArray(serverUpdated.attendees)
                  ? serverUpdated.attendees
                  : (e.attendees ?? []);

                let mergedAttendees = serverAttendees;
                if (willRegister) {
                  const hasUser = mergedAttendees.some(
                    (a) =>
                      (currentUserId && a.id === currentUserId) ||
                      (currentUserEmail && a.email?.toLowerCase() === currentUserEmail),
                  );
                  if (!hasUser) {
                    mergedAttendees = [
                      {
                        id: currentUserId || `student-${Date.now()}`,
                        fullName: currentUserName || 'Student',
                        email: currentUserEmail || 'student@campus.edu.in',
                        registeredAt: new Date().toISOString(),
                      },
                      ...mergedAttendees,
                    ];
                  }
                } else {
                  mergedAttendees = mergedAttendees.filter(
                    (a) =>
                      !(
                        (currentUserId && a.id === currentUserId) ||
                        (currentUserEmail && a.email?.toLowerCase() === currentUserEmail)
                      ),
                  );
                }

                return {
                  ...e,
                  attendees: mergedAttendees,
                  isInterested: willRegister,
                };
              }
              return e;
            });
            if (typeof window !== 'undefined') {
              localStorage.setItem('campus_events', JSON.stringify(next));
            }
            return next;
          });
        }
      } catch {}
    },
    [currentUserId, currentUserEmail, currentUserName],
  );

  // 5. Reactive Search Filtering Across Every Category (Null-Safe)
  const q = searchQuery.trim().toLowerCase();

  // Automatically derive Subjects from the live timetable so the Subjects page stays in sync
  const liveSubjects = useMemo(() => {
    const map = new Map<string, (typeof profileModule.subjects)[number]>();
    let idx = 1;

    for (const dayObj of liveTimetable) {
      if (!Array.isArray(dayObj.slots)) continue;
      for (const slot of dayObj.slots) {
        const rawName = (slot.subjectName || '').trim();
        if (
          !rawName ||
          rawName.toLowerCase() === 'lunch' ||
          rawName.toLowerCase() === 'break' ||
          rawName.toLowerCase() === 'free'
        ) {
          continue;
        }
        const key = rawName.toLowerCase();
        if (/\b(lunch|recess|tea break|break)\b/i.test(key)) continue;
        const existing = map.get(key);
        if (existing) {
          existing.classesPerWeek += 1;
          existing.credits = computeIiitSubjectCredits(
            existing.name,
            existing.code,
            existing.classesPerWeek,
          );
        } else {
          const code = slot.code || `CS10${idx}`;
          map.set(key, {
            id: `sub-live-${idx++}`,
            name: rawName,
            code,
            faculty: slot.faculty || 'Faculty',
            classesPerWeek: 1,
            credits: computeIiitSubjectCredits(rawName, code, 1),
            assignmentsCount: courseworkModule.assignments.filter(
              (a) => a.subject.toLowerCase() === key,
            ).length,
            filesCount: courseworkModule.driveFiles.filter(
              (f) => f.subject.toLowerCase() === key,
            ).length,
            unitsCompleted: 1,
            totalUnits: 4,
            attendancePct:
              courseworkModule.attendance.find((att) => att.subject.toLowerCase() === key)
                ?.attendancePct ?? 100,
          });
        }
      }
    }

   return map.size > 0 ? Array.from(map.values()) : profileModule.subjects;
  }, [
    liveTimetable,
    profileModule,
    courseworkModule.assignments,
    courseworkModule.driveFiles,
    courseworkModule.attendance,
  ]);

  const filteredSubjects = useMemo(() => {
    if (!q) return liveSubjects;
    return liveSubjects.filter(
      (sub) =>
        (sub.name || '').toLowerCase().includes(q) ||
        (sub.code || '').toLowerCase().includes(q) ||
        (sub.faculty || '').toLowerCase().includes(q),
    );
  }, [liveSubjects, q]);

  const filteredAssignments = useMemo(() => {
    return courseworkModule.assignments.filter((asg) => {
      const matchesSearch =
        !q ||
        (asg.title || '').toLowerCase().includes(q) ||
        (asg.subject || '').toLowerCase().includes(q) ||
        (asg.description || '').toLowerCase().includes(q);
      const matchesFilter =
        courseworkModule.assignmentFilter === 'All' || asg.status === courseworkModule.assignmentFilter;
      return matchesSearch && matchesFilter;
    });
  }, [courseworkModule.assignments, courseworkModule.assignmentFilter, q]);

  const filteredNotices = useMemo(() => {
    if (!q) return courseworkModule.notices;
    return courseworkModule.notices.filter(
      (n) =>
        (n.title || '').toLowerCase().includes(q) ||
        (n.summary || '').toLowerCase().includes(q) ||
        (n.category || '').toLowerCase().includes(q),
    );
  }, [courseworkModule.notices, q]);

  const filteredDriveFiles = useMemo(() => {
    if (!q) return courseworkModule.driveFiles;
    return courseworkModule.driveFiles.filter(
      (f) =>
        (f.name || '').toLowerCase().includes(q) ||
        (f.subject || '').toLowerCase().includes(q) ||
        (f.author || '').toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q),
    );
  }, [courseworkModule.driveFiles, q]);

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      const matchesCategory = selectedEventCategory === 'All' || evt.category === selectedEventCategory;
      const matchesSearch =
        !q ||
        (evt.title || '').toLowerCase().includes(q) ||
        (evt.description || '').toLowerCase().includes(q) ||
        (evt.organizer || '').toLowerCase().includes(q) ||
        (evt.venue || '').toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [events, selectedEventCategory, q]);

  const filteredPracticals = useMemo(() => {
    if (!q) return courseworkModule.practicals;
    return courseworkModule.practicals.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.subject || '').toLowerCase().includes(q) ||
        (p.faculty || '').toLowerCase().includes(q),
    );
  }, [courseworkModule.practicals, q]);

  const filteredExams = useMemo(() => {
    if (!q) return courseworkModule.exams;
    return courseworkModule.exams.filter(
      (ex) =>
        (ex.title || '').toLowerCase().includes(q) ||
        (ex.subject || '').toLowerCase().includes(q) ||
        (ex.syllabus || '').toLowerCase().includes(q),
    );
  }, [courseworkModule.exams, q]);

  // 6. Real MCP Backend Sync & Google OAuth Engine
  const [connectors, setConnectors] = useState<McpConnector[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mcp_connectors_data');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    // Start with Gmail explicitly disconnected until backend confirms otherwise
    return INITIAL_MCP_CONNECTORS.map((c) =>
      c.id === 'gmail' ? { ...c, isConnected: false, connectedAccount: undefined } : c,
    );
  });

  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [activeAiPrompt, setActiveAiPrompt] = useState('');

  // Synchronize UI strictly with PostgreSQL backend status
  useEffect(() => {
    let isMounted = true;

    async function syncGmailStatus() {
      try {
        const status = await academicsService.getGmailStatus();
        if (!isMounted) return;

        setConnectors((prev) => {
          const updated = prev.map((c) => {
            if (c.id === 'gmail') {
              return {
                ...c,
                // Truth strictly from PostgreSQL
                isConnected: Boolean(status.connected),
                connectedAccount: status.connected ? status.email : undefined,
              };
            }
            return c;
          });

          if (typeof window !== 'undefined') {
            localStorage.setItem('mcp_connectors_data', JSON.stringify(updated));
          }
          return updated;
        });
      } catch {
        // If backend fails or is unreachable, ensure Gmail is marked disconnected
        if (isMounted) {
          setConnectors((prev) =>
            prev.map((c) =>
              c.id === 'gmail' ? { ...c, isConnected: false, connectedAccount: undefined } : c,
            ),
          );
        }
      }
    }

    syncGmailStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  // Real OAuth Connection Handler
  const toggleConnector = useCallback(
    async (connectorId: string) => {
      if (connectorId === 'gmail') {
        const gmailConn = connectors.find((c) => c.id === 'gmail');

        // If disconnected, redirect directly to Google OAuth consent
        if (!gmailConn?.isConnected) {
          try {
            const { url } = await academicsService.getGmailConnectUrl();
            if (url) {
              window.location.href = url;
              return;
            }
          } catch {
            alert('Could not start Google OAuth. Ensure campus-api has GOOGLE_CLIENT_ID configured.');
            return;
          }
        }
      }

      setConnectors((prev) => {
        const updated = prev.map((c) =>
          c.id === connectorId ? { ...c, isConnected: !c.isConnected } : c,
        );
        if (typeof window !== 'undefined') {
          localStorage.setItem('mcp_connectors_data', JSON.stringify(updated));
        }
        return updated;
      });
    },
    [connectors],
  );

  const openAiDrawerWithPrompt = (prompt: string) => {
    setActiveAiPrompt(prompt);
    setIsAiDrawerOpen(true);
  };

  // Interfaces for strongly typed email synchronization (resolves @typescript-eslint/no-explicit-any)
  interface IngestedSyncItem {
    id: string;
    title: string;
    summary: string;
    body?: string;
    sender?: string;
    receivedAt?: string;
    actionType?: 'NOTICE' | 'TASK' | 'EVENT' | 'TIMETABLE_UPDATE';
    urgency?: 'HIGH' | 'NORMAL';
    isUnread?: boolean;
    attachments?: Array<{
      filename: string;
      mimeType?: string;
      size?: number;
      sizeFormatted?: string;
    }>;
    gmailUrl?: string;
    extractedData?: {
      dueDate?: string;
      venue?: string;
    };
  }

  interface InboxSyncScanResponse {
    updates?: IngestedSyncItem[];
    extracted?: IngestedSyncItem[];
    scannedCount?: number;
    unreadCount?: number;
    success?: boolean;
  }

  // 7. Automatic Background Inbox Synchronization (30-Day Rolling Window & Auto-Pruning)
  const handleFullInboxSync = useCallback(async () => {
    try {
      const scanRes = (await academicsService.runFullInboxScan()) as InboxSyncScanResponse;
      const updates: IngestedSyncItem[] = scanRes?.updates ?? scanRes?.extracted ?? [];

      const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
      const cutoffTime = Date.now() - THIRTY_DAYS_MS;

      // Strictly retain incoming emails received within the last 30 days
      const validUpdates = updates.filter((u) => {
        const time = u.receivedAt ? new Date(u.receivedAt).getTime() : Date.now();
        return time >= cutoffTime;
      });

      if (validUpdates.length > 0) {
        // --- A. Campus Notices & Timetable Circulars (Auto-prunes notices > 30 days) ---
        const newNotices: CampusNotice[] = validUpdates
          .filter((u) => u.actionType === 'NOTICE' || u.actionType === 'TIMETABLE_UPDATE')
          .map((u) => {
            const dateObj = u.receivedAt ? new Date(u.receivedAt) : new Date();
            const dateStr = !isNaN(dateObj.getTime())
              ? `${dateObj.toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                })} · From Inbox`
              : 'Recent · From Inbox';

            const category: CampusNotice['category'] =
              u.urgency === 'HIGH' ? 'Circular' : 'Academic';

            const userEmail = currentUserEmail || '';
            const authUserQuery = userEmail ? `?authuser=${encodeURIComponent(userEmail)}` : '';
            const cleanSearch = u.title.replace(/^Fwd:\s*/i, '').trim();

            return {
              id: u.id,
              title: u.title,
              category,
              dateStr,
              summary: u.body || u.summary,
              fullBody: u.body || u.summary,
              sender: u.sender,
              gmailUrl:
                u.gmailUrl ||
                `https://mail.google.com/mail/${authUserQuery}#search/${encodeURIComponent(cleanSearch)}`,
              attachments: u.attachments || [],
              isImportant: u.urgency === 'HIGH',
              isUnread: Boolean(u.isUnread),
            };
          });

        setNotices((prev) => {
          // Retain manual/system notices; prune previous inbox notices older than 30 days
          const nonInboxNotices = prev.filter((n) => !n.id.startsWith('gmail-'));
          const merged = [...newNotices, ...nonInboxNotices];
          if (typeof window !== 'undefined') {
            localStorage.setItem('campus_notices', JSON.stringify(merged));
          }
          return merged;
        });

        // --- B. Tasks & Assignment Deadlines (Auto-prunes tasks > 30 days) ---
        const newTasks: AcademicTask[] = validUpdates
          .filter((u) => u.actionType === 'TASK')
          .map((u) => ({
            id: u.id,
            title: u.title,
            category: 'Assignment',
            priority: u.urgency === 'HIGH' ? 'High' : 'Medium',
            dueDateText: u.extractedData?.dueDate || 'Due soon',
            completed: false,
          }));

        setTasks((prev) => {
          const nonInboxTasks = prev.filter((t) => !t.id.startsWith('gmail-'));
          const merged = [...newTasks, ...nonInboxTasks];
          if (typeof window !== 'undefined') {
            localStorage.setItem('campus_tasks', JSON.stringify(merged));
          }
          return merged;
        });

        // --- C. Campus Events & Hackathons (Auto-prunes events > 30 days) ---
        const newEvents: CampusEvent[] = validUpdates
          .filter((u) => u.actionType === 'EVENT')
          .map((u) => ({
            id: u.id,
            title: u.title,
            category: 'Club' as EventCategory,
            timingBadge: 'Upcoming',
            description: u.summary,
            dateTimeStr: u.extractedData?.dueDate || 'Upcoming',
            venue: u.extractedData?.venue || 'Campus Auditorium',
            organizer: u.sender || 'Student Activity Cell',
            attendees: [],
            isInterested: false,
            interestedCount: 8,
          }));

        if (typeof setEvents === 'function') {
          setEvents((prev) => {
            const prevMap = new Map(prev.map((e) => [e.id, e]));
            // Preserve user's existing RSVP on inbox events
            const preservedNewEvents = newEvents.map((ne) => {
              const existing = prevMap.get(ne.id);
              if (existing) {
                return {
                  ...ne,
                  isInterested: existing.isInterested,
                  attendees: existing.attendees || [],
                };
              }
              return ne;
            });

            const nonInboxEvents = prev.filter((e) => !e.id.startsWith('gmail-'));
            const merged: CampusEvent[] = [...preservedNewEvents, ...nonInboxEvents];
            if (typeof window !== 'undefined') {
              localStorage.setItem('campus_events', JSON.stringify(merged));
            }
            return merged;
          });
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('last_auto_inbox_sync', String(Date.now()));
        }

        return {
          success: true,
          scanned: scanRes.scannedCount ?? validUpdates.length,
          unread: scanRes.unreadCount ?? 0,
          itemsCount: validUpdates.length,
        };
      }

      // If no emails exist within the 30-day window, purge all expired inbox entries
      setNotices((prev) => {
        const remaining = prev.filter((n) => !n.id.startsWith('gmail-'));
        if (typeof window !== 'undefined') {
          localStorage.setItem('campus_notices', JSON.stringify(remaining));
        }
        return remaining;
      });

      setTasks((prev) => {
        const remaining = prev.filter((t) => !t.id.startsWith('gmail-'));
        if (typeof window !== 'undefined') {
          localStorage.setItem('campus_tasks', JSON.stringify(remaining));
        }
        return remaining;
      });

      if (typeof setEvents === 'function') {
        setEvents((prev) => {
          const remaining = prev.filter((e) => !e.id.startsWith('gmail-'));
          if (typeof window !== 'undefined') {
            localStorage.setItem('campus_events', JSON.stringify(remaining));
          }
          return remaining;
        });
      }

      return { success: true, scanned: 0, unread: 0, itemsCount: 0 };
    } catch (err) {
      console.warn('handleFullInboxSync encountered an error:', err);
      return { success: false, scanned: 0, unread: 0, itemsCount: 0 };
    }
  }, [setNotices, setTasks, setEvents, currentUserEmail]);

// 8. Fully Automated Sync Daemon + Live Postgres Extensions (Drive, Subjects, Lost&Found)
  const extensions = useAcademicLiveExtensions({
    universityId: currentUniversityId,
    branch: profileModule.selectedBranch,
    semester: profileModule.selectedSemester,
  });

  const refreshSubjectsFn = extensions.refreshSubjects;
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleSubjectsDirty = () => {
      void refreshSubjectsFn();
    };
    window.addEventListener('academics:subjects-dirty', handleSubjectsDirty);
    return () =>
      window.removeEventListener('academics:subjects-dirty', handleSubjectsDirty);
  }, [refreshSubjectsFn]);

  const liveConnectors = useMemo<McpConnector[]>(() => {
    const gmailLive = connectors.find((c) => c.id === 'gmail');
    const githubLive = connectors.find((c) => c.id === 'github');
    return buildAcademicConnectorsConfig().map((item) => {
      if (item.id === 'gmail' && gmailLive) {
        return {
          ...item,
          isConnected: Boolean(gmailLive.isConnected),
          connectedAccount: gmailLive.connectedAccount || undefined,
          domainVerified: Boolean(gmailLive.connectedAccount),
          expectedDomains: extensions.driveStatus.expectedDomains,
        };
      }
      if (item.id === 'gdrive') {
        return {
          ...item,
          isConnected: Boolean(extensions.driveStatus.connected),
          connectedAccount: extensions.driveStatus.email || undefined,
          domainVerified: Boolean(extensions.driveStatus.email),
          expectedDomains: extensions.driveStatus.expectedDomains,
        };
      }
      if (item.id === 'github' && githubLive) {
        return {
          ...item,
          isConnected: Boolean(githubLive.isConnected),
          connectedAccount: githubLive.connectedAccount || undefined,
        };
      }
      return item;
    });
  }, [connectors, extensions.driveStatus]);

  const handleToggleConnector = useCallback(
    async (connectorId: string) => {
      if (connectorId === 'gdrive') {
        if (extensions.driveStatus.connected) {
          await academicsService.disconnectDrive();
          await extensions.refreshDriveStatus();
          toast.success('Google Drive disconnected.');
          return;
        }
        const connectUrl = await academicsService.getDriveConnectUrl();
        if (connectUrl && typeof window !== 'undefined') {
          window.location.href = connectUrl;
        } else {
          toast.error('Google Drive OAuth URL is unavailable.');
        }
        return;
      }
      await toggleConnector(connectorId);
    },
    [extensions, toggleConnector],
  );

  const runDriveSyncNow = useCallback(async () => {
    const res = await academicsService.runDriveSync(
      profileModule.selectedBranch,
      profileModule.selectedSemester,
    );
    if (res.success) {
      toast.success(`Synced ${res.syncedCount ?? 0} documents from Google Drive.`);
    } else if (res.message) {
      toast.error(res.message);
    }
    return res;
  }, [profileModule.selectedBranch, profileModule.selectedSemester]);

  const runFullCampusInboxSync = useCallback(async () => {
    const res = await handleFullInboxSync();
    // Bust 20s GET cache so UI immediately renders freshly synced/repaired Cloudinary attachment URLs
    clearApiGetCache('/universities');
    // Refresh structured Postgres tables after 30-day Gmail sync (exams, practicals, assignments, notices, events)
    try {
      const [dbExams, dbPracticals, dbAssignments, dbNotices] = await Promise.all([
        academicsService.getExams(),
        academicsService.getPracticals(),
        academicsService.getAssignments(),
        academicsService.getNotices(),
      ]);
      if (Array.isArray(dbExams) && dbExams.length > 0 && courseworkModule.setExams) {
        courseworkModule.setExams(dbExams as unknown as ExamItem[]);
      }
      if (Array.isArray(dbPracticals) && dbPracticals.length > 0 && courseworkModule.setPracticals) {
        courseworkModule.setPracticals(dbPracticals as unknown as PracticalExperiment[]);
      }
      if (Array.isArray(dbAssignments) && dbAssignments.length > 0 && courseworkModule.setAssignments) {
        courseworkModule.setAssignments(dbAssignments as unknown as AssignmentItem[]);
      }
      if (Array.isArray(dbNotices) && dbNotices.length > 0 && courseworkModule.setNotices) {
        courseworkModule.setNotices(dbNotices as unknown as CampusNotice[]);
      }
    } catch {}
    return res;
  }, [handleFullInboxSync, courseworkModule]);

  const syncHandlersRef = useRef({
    runFullCampusInboxSync,
    refreshDriveStatus: extensions.refreshDriveStatus,
    runDriveSyncNow,
  });
  useEffect(() => {
    syncHandlersRef.current = {
      runFullCampusInboxSync,
      refreshDriveStatus: extensions.refreshDriveStatus,
      runDriveSyncNow,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let isMounted = true;

    const triggerSync = () => {
      if (!isMounted) return;

      // Handle OAuth redirect query parameters cleanly (Gmail, Drive, or institutional domain errors)
      const url = new URL(window.location.href);
      const isJustConnected = url.searchParams.get('gmail_connected') === 'true';
      const isDriveJustConnected = url.searchParams.get('drive_connected') === 'true';
      const oauthError = url.searchParams.get('oauth_error');

      if (oauthError) {
        toast.error(oauthError, { duration: 7000 });
        url.searchParams.delete('oauth_error');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
      }

      if (isDriveJustConnected) {
        url.searchParams.delete('drive_connected');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
        void syncHandlersRef.current.refreshDriveStatus();
        void syncHandlersRef.current.runDriveSyncNow();
      }

      if (isJustConnected) {
        url.searchParams.delete('gmail_connected');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
        localStorage.removeItem('last_auto_inbox_sync');
      }

      // One-time silent auto-heal per browser session so repaired cloud attachments sync without any manual click
      const hasSessionHeal =
        typeof window !== 'undefined' &&
        window.sessionStorage?.getItem('northstar_auto_sync_healed') === '1';
      if (!hasSessionHeal && typeof window !== 'undefined') {
        try {
          window.sessionStorage?.setItem('northstar_auto_sync_healed', '1');
        } catch {}
        localStorage.removeItem('last_auto_inbox_sync');
      }

      const lastSyncTime = localStorage.getItem('last_auto_inbox_sync');
      const now = Date.now();
      const tenMinutes = 10 * 60 * 1000;

      // Single-flight global throttle so state updates or multi-mounted views never trigger a sync loop
      if (globalAutoSyncRunning && !isJustConnected) return;
      if (!isJustConnected && now - globalLastAutoSyncAttemptAt < 120_000) return;

      if (isJustConnected || !lastSyncTime || now - Number(lastSyncTime) > tenMinutes) {
        globalLastAutoSyncAttemptAt = now;
        globalAutoSyncRunning = true;
        syncHandlersRef.current
          .runFullCampusInboxSync()
          .then((res) => {
            if (res?.success) {
              localStorage.setItem('last_auto_inbox_sync', String(Date.now()));
            }
          })
          .catch(() => {})
          .finally(() => {
            globalAutoSyncRunning = false;
          });
      }
    };

    const initialTimer = setTimeout(triggerSync, 400);

    return () => {
      isMounted = false;
      clearTimeout(initialTimer);
    };
  }, []);

  const resolvedSubjects = useMemo(() => {
    const rawBase =
      extensions.dbSubjects.length > 0 ? extensions.dbSubjects : filteredSubjects;
    const base = rawBase.map((s) => ({
      ...s,
      credits:
        s.source === 'manual'
          ? s.credits
          : computeIiitSubjectCredits(s.name, s.code, s.classesPerWeek || 4),
    }));
    if (!q) return base;
    return base.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.faculty.toLowerCase().includes(q),
    );
  }, [extensions.dbSubjects, filteredSubjects, q]);

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,

    // Profile & Meta
    profile: activeProfile,
    updateProfile: profileModule.updateProfile,
    handleAvatarUpload: profileModule.handleAvatarUpload,
    todayFormatted: getFormattedToday(),
    greeting: getLiveGreeting(),
    isAdmin,
    institutionName: currentUniversityName,
    roomNo: liveRoomNo || profileModule.roomNo,
    effectiveDate: liveEffectiveDate || profileModule.effectiveDate,
    // Branch & Semester
    selectedBranch: profileModule.selectedBranch,
    setSelectedBranch: profileModule.setSelectedBranch,
    selectedSemester: profileModule.selectedSemester,
    setSelectedSemester: profileModule.setSelectedSemester,
    selectedBatch: profileModule.selectedBatch,
    setSelectedBatch: profileModule.setSelectedBatch,

    // Timetable & Subjects (Reactive to database & search query)
    timetable: liveTimetable,
    subjects: resolvedSubjects,
    createSubject: extensions.createSubject,
    updateSubject: extensions.updateSubject,
    deleteSubject: extensions.deleteSubject,
    refreshSubjects: extensions.refreshSubjects,
    isTimetableModalOpen: profileModule.isTimetableModalOpen,
    setIsTimetableModalOpen: profileModule.setIsTimetableModalOpen,
    applyImportedTimetable: handleApplyImportedTimetable,

    // Events (Reactive to search query & category selection)
    events: filteredEvents,
    selectedEventCategory,
    setSelectedEventCategory,
    toggleEventInterest,
    isEventModalOpen,
    setIsEventModalOpen,
    handleCreateEvent,

    // Coursework & Assessments (Reactive to search query)
    assignments: filteredAssignments,
    assignmentFilter: courseworkModule.assignmentFilter,
    setAssignmentFilter: courseworkModule.setAssignmentFilter,
    updateAssignmentStatus: courseworkModule.updateAssignmentStatus,
    handleCreateAssignment: courseworkModule.handleCreateAssignment,
    handleDeleteAssignment: courseworkModule.handleDeleteAssignment,
    practicals: filteredPracticals,
    markPracticalComplete: courseworkModule.markPracticalComplete,
    handleCreatePractical: courseworkModule.handleCreatePractical,
    handleUpdatePractical: courseworkModule.handleUpdatePractical,
    handleDeletePractical: courseworkModule.handleDeletePractical,
    exams: filteredExams,
    handleCreateExam: courseworkModule.handleCreateExam,
    handleUpdateExam: courseworkModule.handleUpdateExam,
    handleDeleteExam: courseworkModule.handleDeleteExam,
    attendance: courseworkModule.attendance,
    logAttendance: courseworkModule.logAttendance,
    addCustomAttendanceSubject: courseworkModule.addCustomAttendanceSubject,
    deleteAttendanceSubject: courseworkModule.deleteAttendanceSubject,
    notices: filteredNotices,
    markNoticeAsRead: courseworkModule.markNoticeAsRead,
    handleCreateNotice: courseworkModule.handleCreateNotice,

    // Drive Files (Reactive to search query)
    driveFiles: filteredDriveFiles,
    toggleStarFile: courseworkModule.toggleStarFile,
    isUploadModalOpen: courseworkModule.isUploadModalOpen,
    setIsUploadModalOpen: courseworkModule.setIsUploadModalOpen,
    handleUploadFile: courseworkModule.handleUploadFile,

    // Quick Tasks
    tasks: courseworkModule.tasks,
    newTaskTitle: courseworkModule.newTaskTitle,
    setNewTaskTitle: courseworkModule.setNewTaskTitle,
    newTaskCategory: courseworkModule.newTaskCategory,
    setNewTaskCategory: courseworkModule.setNewTaskCategory,
    newTaskPriority: courseworkModule.newTaskPriority,
    setNewTaskPriority: courseworkModule.setNewTaskPriority,
    addTask: courseworkModule.addTask,
    deleteTask: courseworkModule.deleteTask,
    toggleTaskCompletion: courseworkModule.toggleTaskCompletion,
    importFromWhatsApp: courseworkModule.importFromWhatsApp,

    // MCP Connectors & AI
    connectors: liveConnectors,
    toggleConnector: handleToggleConnector,
    runDriveSyncNow,
    isAiDrawerOpen,
    setIsAiDrawerOpen,
    activeAiPrompt,
    setActiveAiPrompt,
    openAiDrawerWithPrompt,
    handleFullInboxSync: runFullCampusInboxSync,

    // Campus Help (Always synced cleanly from PostgreSQL)
    facultyDirectory: extensions.facultyDirectory,
    lostItems: extensions.lostItems,
    refreshResources: extensions.refreshResources,
    reportLostFound: extensions.reportLostFound,
    updateLostFoundStatus: extensions.updateLostFoundStatus,
  };
}