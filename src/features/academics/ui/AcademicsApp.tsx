// campus-web/src/features/academics/ui/AcademicsApp.tsx
'use client';

import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  FolderOpen,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { DynamicScrollNotch } from '@/components/ui/DynamicScrollNotch';
import { useAcademicsWorkspace, type BranchCode } from '../hooks/useAcademicsWorkspace';
import type { AcademicTab } from '../types/academics.types';
import { AcademicsSidebar } from './AcademicsSidebar';
import { AcademicsHeader } from './AcademicsHeader';

// Modals
import { UploadMaterialModal } from './modals/UploadMaterialModal';
import { CreateEventModal } from './modals/CreateEventModal';
import { AdminTimetableUploadModal } from './modals/AdminTimetableUploadModal';

// View Panels
import { EventsView } from './views/EventsView';
import { AcademicsOverviewView } from './views/AcademicsOverviewView';
import { TimetableView } from './views/TimetableView';
import { LectureDriveView } from './views/LectureDriveView';
import { AttendanceView } from './views/AttendanceView';
import { TasksView } from './views/TasksView';
import { ProfileView } from './views/ProfileView';
import { McpPluginsView } from './views/McpPluginsView';
import { AssignmentsView } from './views/AssignmentsView';
import { NoticesView } from './views/NoticesView';
import { CampusAiDrawer } from './components/CampusAiDrawer';
import { CalendarView } from './views/CalendarView';
// 🟢 ADD THESE THREE:
import { PracticalsView } from './views/PracticalsView';
import { ExamsView } from './views/ExamsView';
import { ResourcesView } from './views/ResourcesView';
import { SubjectsView } from './views/SubjectsView';

export function AcademicsApp() {
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,

    // Profile & Handlers
    profile,
    updateProfile,
    handleAvatarUpload,

    todayFormatted,
    greeting,
    isAdmin,

    // Institution & Timetable Metadata
    institutionName,
    roomNo,
    effectiveDate,
    selectedBranch,
    setSelectedBranch,
    selectedSemester,
    setSelectedSemester,
    timetable,
    subjects,
    isTimetableModalOpen,
    setIsTimetableModalOpen,
    applyImportedTimetable,

    // Events
    events,
    selectedEventCategory,
    setSelectedEventCategory,
    toggleEventInterest,
    isEventModalOpen,
    setIsEventModalOpen,
    handleCreateEvent,

    // Drive & Coursework
    driveFiles,
    toggleStarFile,
    isUploadModalOpen,
    setIsUploadModalOpen,
    handleUploadFile,
    assignments,

    // Assessments & Attendance
    exams,
    practicals,
    attendance,
    notices,
    markNoticeAsRead,
    handleCreateNotice,
    importFromWhatsApp,

    // Tasks
    tasks,
    newTaskTitle,
    setNewTaskTitle,
    newTaskCategory,
    setNewTaskCategory,
    newTaskPriority,
    setNewTaskPriority,
    addTask,
    deleteTask,
    toggleTaskCompletion,

    // MCP Connectors & AI Drawer
    connectors,
    toggleConnector,
    isAiDrawerOpen,
    setIsAiDrawerOpen,
    activeAiPrompt,
    setActiveAiPrompt,
    openAiDrawerWithPrompt,
    handleFullInboxSync,
  } = useAcademicsWorkspace();

  const [isSyncing, setIsSyncing] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Support deep links such as /academics?tab=profile
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rawTab = new URLSearchParams(window.location.search).get('tab');
    const validTabs: AcademicTab[] = [
      'dashboard',
      'timetable',
      'calendar',
      'subjects',
      'drive',
      'assignments',
      'practicals',
      'exams',
      'attendance',
      'notices',
      'events',
      'tasks',
      'resources',
      'plugins',
      'profile',
    ];
    if (rawTab && (validTabs as string[]).includes(rawTab)) {
      setActiveTab(rawTab as AcademicTab);
    }
  }, [setActiveTab]);

  // Persist deleted file IDs in localStorage so deleted cards never reappear on refresh
  const [deletedFileIds, setDeletedFileIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('campus_deleted_file_ids') || '[]');
    } catch {
      return [];
    }
  });

  const activeDriveFiles = driveFiles.filter((file) => !deletedFileIds.includes(file.id));

  const handleDeleteFile = (fileId: string) => {
    setDeletedFileIds((prev) => {
      const updated = Array.from(new Set([...prev, fileId]));
      try {
        localStorage.setItem('campus_deleted_file_ids', JSON.stringify(updated));
      } catch {
        // Handle private storage quota errors
      }
      return updated;
    });

    // Clean up from any uploaded file storage keys
    const storageKeys = ['campus_drive_files', 'campus_files', 'workspace_drive_files'];
    storageKeys.forEach((key) => {
      const stored = localStorage.getItem(key);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            localStorage.setItem(
              key,
              JSON.stringify(parsed.filter((f: { id: string }) => f.id !== fileId))
            );
          }
        } catch {
          // Ignore parse errors for non-JSON keys
        }
      }
    });
  };

  const onManualSync = async () => {
    setIsSyncing(true);
    try {
      await handleFullInboxSync();
    } finally {
      setIsSyncing(false);
    }
  };

  // Floating Dropdown State (Derived state pattern to prevent cascading render cycles)
  const [dismissedQuery, setDismissedQuery] = useState<string | null>(null);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (dismissedQuery !== null) {
      setDismissedQuery(null);
    }
  };

  // Dismiss on Escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDismissedQuery(searchQuery);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [searchQuery]);

  const showSearchDropdown = Boolean(searchQuery.trim()) && searchQuery !== dismissedQuery;
  const totalMatches =
    subjects.length +
    driveFiles.length +
    events.length +
    assignments.length +
    notices.length;

  const overallAttendancePct = (() => {
    const totals = attendance.reduce(
      (acc, row) => ({
        attended: acc.attended + (row.attended || 0),
        total: acc.total + (row.totalClasses || 0),
      }),
      { attended: 0, total: 0 },
    );
    return totals.total > 0 ? Math.round((totals.attended / totals.total) * 100) : 100;
  })();

  return (
    <div className="flex min-h-screen bg-[#F6F7FA] dark:bg-[#090E1A] text-slate-800 dark:text-slate-100 antialiased font-sans">
      <DynamicScrollNotch
        accent="indigo"
        title={`${selectedBranch} · Sem ${selectedSemester}`}
        subtitle={activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
        metric={`${overallAttendancePct}% Att.`}
        actions={[
          {
            id: 'ai',
            label: 'Atlas AI',
            icon: <Sparkles className="h-3 w-3" />,
            onClick: () => setIsAiDrawerOpen(true),
          },
          {
            id: 'timetable',
            label: 'Timetable',
            active: activeTab === 'timetable',
            onClick: () => setActiveTab('timetable'),
          },
          {
            id: 'attendance',
            label: 'Attendance',
            active: activeTab === 'attendance',
            onClick: () => setActiveTab('attendance'),
          },
          {
            id: 'drive',
            label: 'Drive',
            active: activeTab === 'drive',
            onClick: () => setActiveTab('drive'),
          },
          {
            id: 'sync',
            label: isSyncing ? 'Syncing' : 'Sync Mail',
            icon: <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />,
            onClick: onManualSync,
          },
        ]}
      />
      {/* 1. Floating Animated Campus AI Drawer (Right Edge) */}
      <CampusAiDrawer
        isOpen={isAiDrawerOpen}
        onToggle={() => setIsAiDrawerOpen(!isAiDrawerOpen)}
        profile={profile}
        timetable={timetable}
        assignments={assignments}
        notices={notices}
        practicals={practicals}
        exams={exams}
        attendance={attendance}
        events={events}
        tasks={tasks}
        driveFiles={activeDriveFiles}
        activeTab={activeTab}
        initialPrompt={activeAiPrompt}
        onClearInitialPrompt={() => setActiveAiPrompt('')}
      />

      {/* 2. Interactive Modals */}
      <UploadMaterialModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUpload={handleUploadFile}
        subjects={subjects}
      />

      <CreateEventModal
        isOpen={isEventModalOpen}
        onClose={() => setIsEventModalOpen(false)}
        onCreate={handleCreateEvent}
      />

      <AdminTimetableUploadModal
        isOpen={isTimetableModalOpen}
        onClose={() => setIsTimetableModalOpen(false)}
        onApplyTimetable={applyImportedTimetable}
        currentBranch={selectedBranch}
        currentSemester={selectedSemester}
      />

      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 3. Left Sticky Navigation Sidebar */}
      <AcademicsSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* 4. Main Workspace Layout */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <AcademicsHeader
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          profile={profile}
          todayFormatted={todayFormatted}
          greeting={greeting}
          selectedBranch={selectedBranch}
          onBranchChange={(b) => setSelectedBranch(b as BranchCode)}
          selectedSemester={selectedSemester}
          onSemesterChange={setSelectedSemester}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        {/* Global Live Search Results Dropdown */}
        {showSearchDropdown && (
          <>
            {/* Click-away backdrop */}
            <div
              className="fixed inset-0 z-40 bg-black/5"
              onClick={() => setDismissedQuery(searchQuery)}
            />

            {/* Dropdown Container pinned below search input using canonical Tailwind classes */}
            <div className="absolute right-4 sm:right-8 top-16 z-50 w-[calc(100vw-2rem)] sm:w-104 max-h-128 overflow-y-auto bg-white dark:bg-[#0F1626] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 animate-in fade-in zoom-in-95 duration-100">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Quick Search</h4>
                  <p className="text-[11px] text-slate-400">
                    Results for &ldquo;<span className="font-semibold text-indigo-600">{searchQuery}</span>&rdquo; ({totalMatches})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDismissedQuery(null);
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600 font-medium px-2 py-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                >
                  Clear ✕
                </button>
              </div>

              {totalMatches === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <span className="text-3xl">🔍</span>
                  <p className="text-sm font-semibold text-slate-800">No matching results</p>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Nothing across subjects, drive documents, events, assignments, or notices matches &ldquo;{searchQuery}&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  {/* 1. Subjects */}
                  {subjects.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                        Subjects ({subjects.length})
                      </p>
                      <div className="space-y-1">
                        {subjects.slice(0, 3).map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setActiveTab('subjects');
                              setDismissedQuery(searchQuery);
                            }}
                            className="w-full text-left p-2.5 rounded-2xl hover:bg-slate-50 transition border border-transparent hover:border-slate-100 flex items-center justify-between cursor-pointer group"
                          >
                            <div className="truncate mr-2">
                              <p className="font-semibold text-slate-800 group-hover:text-indigo-600 transition truncate">
                                {sub.name}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {sub.code} · {sub.faculty}
                              </p>
                            </div>
                            <span className="text-[10px] text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-full shrink-0">
                              View →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Lecture Drive */}
                  {driveFiles.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                        Lecture Drive ({driveFiles.length})
                      </p>
                      <div className="space-y-1">
                        {driveFiles.slice(0, 3).map((file) => (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => {
                              setActiveTab('drive');
                              setDismissedQuery(searchQuery);
                            }}
                            className="w-full text-left p-2.5 rounded-2xl hover:bg-slate-50 transition border border-transparent hover:border-slate-100 flex items-center justify-between cursor-pointer group"
                          >
                            <div className="truncate mr-2">
                              <p className="font-semibold text-slate-800 group-hover:text-indigo-600 transition truncate">
                                {file.name}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {file.subject} · {file.category}
                              </p>
                            </div>
                            <span className="text-[10px] text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-full shrink-0">
                              Open →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 3. Campus Events */}
                  {events.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                        Events ({events.length})
                      </p>
                      <div className="space-y-1">
                        {events.slice(0, 3).map((evt) => (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={() => {
                              setActiveTab('events');
                              setDismissedQuery(searchQuery);
                            }}
                            className="w-full text-left p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition border border-transparent hover:border-slate-100 dark:hover:border-slate-700 flex items-center justify-between cursor-pointer group"
                          >
                            <div className="truncate mr-2">
                              <p className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition truncate">
                                {evt.title}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {evt.venue} · {evt.dateTimeStr}
                              </p>
                            </div>
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-300 font-medium bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-full shrink-0">
                              View →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 4. Assignments */}
                  {assignments.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                        Assignments ({assignments.length})
                      </p>
                      <div className="space-y-1">
                        {assignments.slice(0, 3).map((asg) => (
                          <button
                            key={asg.id}
                            type="button"
                            onClick={() => {
                              setActiveTab('assignments');
                              setDismissedQuery(searchQuery);
                            }}
                            className="w-full text-left p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition border border-transparent hover:border-slate-100 dark:hover:border-slate-700 flex items-center justify-between cursor-pointer group"
                          >
                            <div className="truncate mr-2">
                              <p className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition truncate">
                                {asg.title}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {asg.subject} · {asg.relativeDue || asg.dueDate}
                              </p>
                            </div>
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-300 font-medium bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-full shrink-0">
                              View →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5. Notices */}
                  {notices.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                        Notices ({notices.length})
                      </p>
                      <div className="space-y-1">
                        {notices.slice(0, 2).map((notice) => (
                          <button
                            key={notice.id}
                            type="button"
                            onClick={() => {
                              setActiveTab('notices');
                              setDismissedQuery(searchQuery);
                            }}
                            className="w-full text-left p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition border border-transparent hover:border-slate-100 dark:hover:border-slate-700 flex items-center justify-between cursor-pointer group"
                          >
                            <div className="truncate mr-2">
                              <p className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition truncate">
                                {notice.title}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {notice.category} · {notice.dateStr}
                              </p>
                            </div>
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-300 font-medium bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-full shrink-0">
                              Read →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Quick Action & Context Strip */}
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-0 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 px-3 py-1 font-semibold text-indigo-700 dark:text-indigo-300">
              {selectedBranch} · Sem {selectedSemester}
            </span>
            <span className="rounded-full border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0F1626] px-2.5 py-1 font-medium text-slate-600 dark:text-slate-300">
              {roomNo}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAiDrawerOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-200 shadow-2xs transition hover:bg-indigo-100 dark:hover:bg-indigo-500/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ask Atlas AI</span>
            </button>
            <button
              type="button"
              onClick={onManualSync}
              disabled={isSyncing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1626] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition-all hover:border-indigo-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-300 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-indigo-600' : ''}`} />
              <span>{isSyncing ? 'Syncing Inbox...' : 'Sync Campus Mail'}</span>
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-28 sm:px-8 sm:pt-8 md:pb-8">

          {/* TAB 1: Timetable */}
          {activeTab === 'timetable' && (
            <TimetableView
              timetable={timetable}
              branch={selectedBranch}
              semester={selectedSemester}
              roomNo={roomNo}
              effectiveDate={effectiveDate}
              institutionName={institutionName}
              isAdmin={isAdmin}
              onOpenUploadModal={() => setIsTimetableModalOpen(true)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              events={events}
              assignments={assignments}
              exams={exams}
              timetable={timetable}
            />
          )}

          {/* TAB 2: Events */}
          {activeTab === 'events' && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
                    Campus Life
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">Events</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    What&apos;s happening around {profile.collegeName || 'Campus'}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(true)}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-2xl shadow-sm shadow-indigo-500/20 transition cursor-pointer shrink-0 w-fit"
                >
                  + Host Event
                </button>
              </div>

              <EventsView
                events={events}
                selectedCategory={selectedEventCategory}
                onSelectCategory={setSelectedEventCategory}
                onToggleInterest={toggleEventInterest}
              />
            </div>
          )}

          {/* TAB 3: Dashboard Overview */}
          {activeTab === 'dashboard' && (
            <AcademicsOverviewView
              onNavigate={setActiveTab}
              todaySchedule={timetable.find((d) => d.isToday)?.slots || []}
              assignments={assignments}
              notices={notices}
              exams={exams}
              attendance={attendance}
            />
          )}

          {/* TAB 4: Lecture Drive */}
          {activeTab === 'drive' && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
                    {profile.branch} · Semester {profile.semester}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                    Lecture Drive
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Verified lecture slides, handwritten notes, and past exam question papers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-2xl shadow-sm shadow-indigo-500/20 transition cursor-pointer shrink-0 w-fit"
                >
                  ↑ Upload Material
                </button>
              </div>

              <LectureDriveView
                files={activeDriveFiles}
                onToggleStar={toggleStarFile}
                onDeleteFile={handleDeleteFile}
              />
            </div>
          )}

          {/* TAB 5: Attendance Analytics */}
          {activeTab === 'attendance' && <AttendanceView />}

          {/* TAB 6: Tasks & To-Do List */}
          {activeTab === 'tasks' && (
            <TasksView
              tasks={tasks}
              newTaskTitle={newTaskTitle}
              onTitleChange={setNewTaskTitle}
              newTaskPriority={newTaskPriority}
              onPriorityChange={setNewTaskPriority}
              newTaskCategory={newTaskCategory}
              onCategoryChange={setNewTaskCategory}
              onAddTask={addTask}
              onToggleTask={toggleTaskCompletion}
              onDeleteTask={deleteTask}
            />
          )}

          {/* TAB 7: Student Profile */}
          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              onUpdateProfile={updateProfile}
              onUploadAvatar={handleAvatarUpload}
            />
          )}

          {/* TAB 8: Subjects */}
          {activeTab === 'subjects' && (
            <SubjectsView
              subjects={subjects}
              selectedBranch={selectedBranch}
              selectedSemester={selectedSemester}
              roomNo={roomNo}
              searchQuery={searchQuery}
            />
          )}

          {/* TAB 9: Assignments */}
          {activeTab === 'assignments' && <AssignmentsView />}

          {/* TAB 10: Practicals */}
          {activeTab === 'practicals' && <PracticalsView />}

          {/* TAB 11: Exams */}
          {activeTab === 'exams' && <ExamsView />}

          {/* TAB 12: Notices */}
          {activeTab === 'notices' && (
            <NoticesView
              notices={notices}
              onMarkAsRead={markNoticeAsRead}
              onCreateNotice={handleCreateNotice}
              onImportFromWhatsApp={importFromWhatsApp}
            />
          )}

          {/* TAB 13: Resources & Faculty Directory */}
          {activeTab === 'resources' && <ResourcesView />}

          {/* TAB 14: MCP & Plugins */}
          {activeTab === 'plugins' && (
            <McpPluginsView
              connectors={connectors}
              onToggleConnector={toggleConnector}
              onOpenAiDrawerWithPrompt={openAiDrawerWithPrompt}
            />
          )}
        </main>
      </div>

      {/* Mobile Thumb-Zone Floating Glass Bottom Dock */}
      <nav
        aria-label="Mobile Academics Navigation"
        className="fixed bottom-3 inset-x-3 z-30 md:hidden rounded-2xl border border-slate-200/80 dark:border-white/15 bg-white/92 dark:bg-[#0D1426]/92 px-2 py-1.5 shadow-[0_12px_32px_-8px_rgba(2,6,23,0.35)] backdrop-blur-xl"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'dashboard' as AcademicTab, label: 'Home', icon: LayoutDashboard },
            { id: 'timetable' as AcademicTab, label: 'Schedule', icon: CalendarDays },
            { id: 'attendance' as AcademicTab, label: 'Attend.', icon: CheckCircle2 },
            { id: 'drive' as AcademicTab, label: 'Drive', icon: FolderOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}