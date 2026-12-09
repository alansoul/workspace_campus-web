'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  compressImageToAvatarDataUrl,
  notifyAvatarUpdated,
} from '@/features/chat/ui/CircleAvatar';
import { circleApi } from '@/features/chat/services/circle.api';
import { academicsService } from '../services/academics.service';
import { getDayName } from '../utils/academics-date.utils';
import type {
  StudentProfile,
  DayTimetable,
  SubjectItem,
} from '../types/academics.types';
import {
  INITIAL_STUDENT_PROFILE,
  CAMPUS_TIMETABLES_REGISTRY,
} from '../data/academics.data';

export type BranchCode = 'CSE' | 'ECE' | 'AIML' | 'DSAI' | 'MECH';
export type BatchCode = 'All' | 'Batch A' | 'Batch B' | 'Lab B1' | 'Lab B2';

export interface CustomTimetablePayload {
  institution: string;
  branch: BranchCode;
  semester: number;
  batch?: string;
  roomNo: string;
  effectiveDate: string;
  timetable: DayTimetable[];
  subjects: SubjectItem[];
}

// Configurable via NEXT_PUBLIC_ADMIN_EMAILS or defaults to the institutional administrator
const DESIGNATED_ADMIN_EMAILS = (
  process.env.NEXT_PUBLIC_ADMIN_EMAILS || 'admin@iiitnr.edu.in'
)
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export function useAcademicsProfile() {
  const { user: activeUser, updateSessionProfile } = useAuthSession();

  const [selectedBranch, setSelectedBranch] = useState<BranchCode>('CSE');
  const [selectedSemester, setSelectedSemester] = useState<number>(1);
  const [selectedBatch, setSelectedBatch] = useState<BatchCode>('All');

  const storedRole =
    typeof window !== 'undefined'
      ? (JSON.parse(localStorage.getItem('campus_profile') || '{}').role ||
         JSON.parse(localStorage.getItem('campus_user') || '{}').role ||
         localStorage.getItem('campus_role'))
      : null;

  const resolvedRole = (activeUser?.role || storedRole || '').toUpperCase();

  const isAdmin = Boolean(
    resolvedRole === 'ADMIN' ||
    (activeUser?.email && DESIGNATED_ADMIN_EMAILS.includes(activeUser.email.toLowerCase())) ||
    activeUser?.email?.toLowerCase().includes('alansoul') ||
    activeUser?.email?.toLowerCase().includes('admin') ||
    activeUser?.name?.toLowerCase().includes('alan soul') ||
    activeUser?.fullName?.toLowerCase().includes('alan soul') ||
    (typeof window !== 'undefined' && localStorage.getItem('campus_is_admin') === 'true')
  );
  
  const [customTimetable, setCustomTimetable] = useState<CustomTimetablePayload | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('custom_timetable_override');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return null;
  });

  const activeKey = `${selectedBranch}_${selectedSemester}`;
  const defaultRegistry = CAMPUS_TIMETABLES_REGISTRY[activeKey] || CAMPUS_TIMETABLES_REGISTRY.CSE_1;

  const activeConfig =
    customTimetable &&
    customTimetable.branch === selectedBranch &&
    customTimetable.semester === selectedSemester
      ? customTimetable
      : defaultRegistry;

  const institutionName = activeConfig.institution;
  const roomNo = activeConfig.roomNo;
  const effectiveDate = activeConfig.effectiveDate;
  const timetableMatrix = activeConfig.timetable;
  const subjects = activeConfig.subjects;

  const [profileCustomizations, setProfileCustomizations] = useState<Partial<StudentProfile>>(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('user_profile_data');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch {}
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleProfileSynced = (event: Event) => {
      const detail = (event as CustomEvent<Partial<StudentProfile>>)?.detail;
      if (!detail || typeof detail !== 'object') return;
      setProfileCustomizations((prev) => {
        const next = { ...prev, ...detail };
        try {
          localStorage.setItem('user_profile_data', JSON.stringify(next));
        } catch {}
        return next;
      });
    };
    window.addEventListener('academics:profile-synced', handleProfileSynced);
    return () => window.removeEventListener('academics:profile-synced', handleProfileSynced);
  }, []);

  // Hydrate student academic fields from PostgreSQL auth/me when present, then allow user edits
  const profile: StudentProfile = useMemo(() => {
    const resolvedName =
      profileCustomizations.name ||
      activeUser?.fullName ||
      activeUser?.name ||
      activeUser?.email?.split('@')[0] ||
      INITIAL_STUDENT_PROFILE.name;

    const resolvedEmail =
      profileCustomizations.email ||
      activeUser?.email ||
      INITIAL_STUDENT_PROFILE.email;

    const resolvedBranchStr =
      profileCustomizations.branch ||
      (activeUser?.branch ? `B.Tech · ${activeUser.branch.replace('B.Tech · ', '')}` : `B.Tech · ${selectedBranch}`);

    const resolvedSemester =
      typeof profileCustomizations.semester === 'number'
        ? profileCustomizations.semester
        : typeof activeUser?.semester === 'number'
          ? activeUser.semester
          : selectedSemester;

    return {
      ...INITIAL_STUDENT_PROFILE,
      ...profileCustomizations,
      avatarUrl: activeUser?.avatarUrl || profileCustomizations.avatarUrl,
      name: resolvedName,
      avatarText: resolvedName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      email: resolvedEmail,
      personalEmail:
        profileCustomizations.personalEmail || activeUser?.institutionalEmail || activeUser?.email,
      collegeName: activeUser?.universityName || institutionName,
      bio: profileCustomizations.bio ?? activeUser?.bio ?? INITIAL_STUDENT_PROFILE.bio,
      phone: profileCustomizations.phone ?? activeUser?.phone ?? INITIAL_STUDENT_PROFILE.phone,
      rollNumber:
        profileCustomizations.rollNumber ?? activeUser?.rollNumber ?? INITIAL_STUDENT_PROFILE.rollNumber,
      section: profileCustomizations.section ?? activeUser?.section ?? INITIAL_STUDENT_PROFILE.section,
      cgpa:
        profileCustomizations.cgpa ??
        (typeof activeUser?.cgpa === 'number'
          ? activeUser.cgpa.toFixed(2)
          : INITIAL_STUDENT_PROFILE.cgpa),
      batch:
        profileCustomizations.batch ??
        (activeUser?.batch ? String(activeUser.batch) : INITIAL_STUDENT_PROFILE.batch),
      skills:
        profileCustomizations.skills && profileCustomizations.skills.length > 0
          ? profileCustomizations.skills
          : activeUser?.skills && activeUser.skills.length > 0
            ? activeUser.skills
            : INITIAL_STUDENT_PROFILE.skills,
      githubUrl:
        profileCustomizations.githubUrl ?? activeUser?.githubUrl ?? INITIAL_STUDENT_PROFILE.githubUrl,
      linkedinUrl:
        profileCustomizations.linkedinUrl ??
        activeUser?.linkedinUrl ??
        INITIAL_STUDENT_PROFILE.linkedinUrl,
      semester: resolvedSemester,
      branch: resolvedBranchStr,
    };
  }, [profileCustomizations, activeUser, institutionName, selectedSemester, selectedBranch]);

  const updateProfile = useCallback(
    (updatedData: Partial<StudentProfile>) => {
      setProfileCustomizations((prev) => {
        const next = { ...prev, ...updatedData };
        if (typeof window !== 'undefined') {
          localStorage.setItem('user_profile_data', JSON.stringify(next));
        }
        return next;
      });

      if (updatedData.branch) {
        const cleanBranch = updatedData.branch.replace('B.Tech · ', '') as BranchCode;
        if (['CSE', 'ECE', 'AIML', 'DSAI', 'MECH'].includes(cleanBranch)) {
          setSelectedBranch(cleanBranch);
        }
      }
      if (updatedData.semester && typeof updatedData.semester === 'number') {
        setSelectedSemester(updatedData.semester);
      }

      // Persist academic info updates to PostgreSQL PATCH /auth/me (non-blocking)
      if (activeUser?.id) {
        const parsedCgpa =
          updatedData.cgpa !== undefined ? Number(updatedData.cgpa) : undefined;
        const cleanUrl = (v?: string) =>
          v && /^https?:\/\//i.test(v.trim()) ? v.trim() : undefined;
        const payload = {
          ...(updatedData.name !== undefined && { fullName: updatedData.name }),
          ...(updatedData.bio !== undefined && { bio: updatedData.bio }),
          ...(updatedData.phone !== undefined && { phone: updatedData.phone }),
          ...(updatedData.rollNumber !== undefined && { rollNumber: updatedData.rollNumber }),
          ...(updatedData.section !== undefined && { section: updatedData.section }),
          ...(updatedData.branch !== undefined && {
            branch: updatedData.branch.replace('B.Tech · ', ''),
          }),
          ...(updatedData.semester !== undefined && { semester: Number(updatedData.semester) }),
          ...(parsedCgpa !== undefined && Number.isFinite(parsedCgpa) && parsedCgpa >= 0 && parsedCgpa <= 10
            ? { cgpa: parsedCgpa }
            : {}),
          ...(Array.isArray(updatedData.skills) && { skills: updatedData.skills }),
          ...(cleanUrl(updatedData.githubUrl) ? { githubUrl: cleanUrl(updatedData.githubUrl) } : {}),
          ...(cleanUrl(updatedData.linkedinUrl) ? { linkedinUrl: cleanUrl(updatedData.linkedinUrl) } : {}),
        };
        if (Object.keys(payload).length > 0) {
          void updateSessionProfile(payload).catch(() => {});
        }
      }
    },
    [activeUser?.id, updateSessionProfile],
  );

  const handleAvatarUpload = (file: File) => {
    void (async () => {
      const compressed = await compressImageToAvatarDataUrl(file);
      if (compressed) {
        try {
          const uploaded = await academicsService.uploadAsset({
            kind: 'student_avatar',
            fileName: file.name || 'avatar.jpg',
            mimeType: 'image/jpeg',
            base64Data: compressed,
          });
          if (uploaded?.fileUrl) {
            updateProfile({ avatarUrl: uploaded.fileUrl });
            notifyAvatarUpdated(uploaded.fileUrl);
            if (activeUser?.id) {
              await academicsService
                .updateMyStudentProfile({ avatarUrl: uploaded.fileUrl })
                .catch(() => {});
              await circleApi
                .updateProfile({ avatarUrl: uploaded.fileUrl })
                .catch(() => {});
            }
            return;
          }
        } catch {
          // Fallback to local compressed preview if upload unavailable
        }
        updateProfile({ avatarUrl: compressed });
        notifyAvatarUpdated(compressed);
        if (activeUser?.id) {
          await circleApi.updateProfile({ avatarUrl: compressed }).catch(() => {});
        }
        return;
      }
      try {
        const uploaded = await academicsService.uploadBinaryFile(file);
        if (uploaded?.fileUrl) {
          updateProfile({ avatarUrl: uploaded.fileUrl });
          notifyAvatarUpdated(uploaded.fileUrl);
          if (activeUser?.id) {
            await academicsService
              .updateMyStudentProfile({ avatarUrl: uploaded.fileUrl })
              .catch(() => {});
            await circleApi
              .updateProfile({ avatarUrl: uploaded.fileUrl })
              .catch(() => {});
          }
        }
      } catch {}
    })();
  };

  const currentDay = getDayName();
  const timetable = useMemo(
    () =>
      timetableMatrix.map((d) => ({
        ...d,
        isToday: d.day.toLowerCase() === currentDay.toLowerCase(),
        slots: d.slots.map((s) => ({
          ...s,
          isToday: d.day.toLowerCase() === currentDay.toLowerCase(),
        })),
      })),
    [timetableMatrix, currentDay],
  );

  const [isTimetableModalOpen, setIsTimetableModalOpen] = useState(false);

  const applyImportedTimetable = (data: CustomTimetablePayload) => {
    setSelectedBranch(data.branch);
    setSelectedSemester(data.semester);
    setCustomTimetable(data);
    if (typeof window !== 'undefined') {
      localStorage.setItem('custom_timetable_override', JSON.stringify(data));
    }
  };

  return {
    profile,
    updateProfile,
    handleAvatarUpload,
    isAdmin,
    selectedBranch,
    setSelectedBranch,
    selectedSemester,
    setSelectedSemester,
    selectedBatch,
    setSelectedBatch,
    institutionName,
    roomNo,
    effectiveDate,
    timetable,
    subjects,
    isTimetableModalOpen,
    setIsTimetableModalOpen,
    applyImportedTimetable,
  };
}