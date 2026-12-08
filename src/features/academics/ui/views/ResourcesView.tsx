'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Clock,
  UploadCloud,
  Loader2,
  Plus,
  Sparkles,
  Building2,
  Trash2,
  X,
} from 'lucide-react';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';
import { LostAndFoundPanel } from '../components/LostAndFoundPanel';
import { axiosInstance } from '@/lib/api';

interface FacultyMember {
  id: string;
  name: string;
  department: string;
  cabin?: string;
  officeHours?: string;
  email?: string;
}

export function ResourcesView() {
  const { isAdmin } = useAcademicsWorkspace();

  const [faculty, setFaculty] = useState<FacultyMember[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('campus_resources_faculty');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // ignore parsing error
        }
      }
    }
    return [];
  });

  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals state
  const [isFacultyModalOpen, setIsFacultyModalOpen] = useState(false);

  // Form states for manual Faculty creation
  const [facultyName, setFacultyName] = useState('');
  const [facultyDept, setFacultyDept] = useState('');
  const [facultyCabin, setFacultyCabin] = useState('');
  const [facultyHours, setFacultyHours] = useState('');
  const [facultyEmail, setFacultyEmail] = useState('');

  // Load from backend API if available
  useEffect(() => {
    let isMounted = true;
    async function fetchServerResources() {
      try {
        const { data } = await axiosInstance.get<{
          faculty?: FacultyMember[];
        }>('/university/resources');

        if (isMounted && data) {
          if (Array.isArray(data.faculty) && data.faculty.length > 0) {
            setFaculty(data.faculty);
            localStorage.setItem('campus_resources_faculty', JSON.stringify(data.faculty));
          }
        }
      } catch {
        // Fallback to local state if backend is unreachable
      }
    }
    fetchServerResources();
    return () => {
      isMounted = false;
    };
  }, []);

  // Save changes to localStorage
  const saveFacultyList = (updated: FacultyMember[]) => {
    setFaculty(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('campus_resources_faculty', JSON.stringify(updated));
    }
  };

  // Upload Document (PDF/Image) and Auto-Extract with Gemini AI
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtracting(true);
    const reader = new FileReader();

    reader.onload = async () => {
      try {
        const base64String = reader.result as string;
        const { data: extractRes } = await axiosInstance.post<{
          success: boolean;
        }>('/university/faculty/auto-extract', {
          fileBase64: base64String,
          mimeType: file.type || 'application/pdf',
        });

        if (extractRes?.success !== false) {
          const { data: freshData } = await axiosInstance.get<{
            faculty?: FacultyMember[];
          }>('/university/resources');
          if (Array.isArray(freshData?.faculty)) {
            saveFacultyList(freshData.faculty);
          }
        } else {
          alert('Could not auto-extract faculty. Please check your backend GEMINI_API_KEY.');
        }
      } catch {
        alert('Extraction failed due to network error.');
      } finally {
        setIsExtracting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.readAsDataURL(file);
  };

  // Manual Add Faculty Handler
  const handleAddFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!facultyName.trim()) return;

    const newMember: FacultyMember = {
      id: `fac-${Date.now()}`,
      name: facultyName.trim(),
      department: facultyDept.trim() || 'Academics',
      cabin: facultyCabin.trim() || 'Main Block',
      officeHours: facultyHours.trim() || 'By appointment',
      email: facultyEmail.trim() || '',
    };

    saveFacultyList([newMember, ...faculty]);
    setIsFacultyModalOpen(false);

    // Reset Form
    setFacultyName('');
    setFacultyDept('');
    setFacultyCabin('');
    setFacultyHours('');
    setFacultyEmail('');
  };

  // Delete Faculty Member
  const handleDeleteFaculty = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove "${name}" from directory?`)) {
      saveFacultyList(faculty.filter((f) => f.id !== id));
    }
  };

  return (
    <div className="space-y-8 select-none">
      {/* Hidden file input for auto-extraction */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".pdf,image/png,image/jpeg,image/webp"
        className="hidden"
      />

      {/* Main Header */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
            Campus
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Resources</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Portals, people and help — all in one place.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          {isAdmin && (
            <button
              type="button"
              disabled={isExtracting}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-semibold text-xs sm:text-sm rounded-xl border border-indigo-200 dark:border-indigo-500/30 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI Extracting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>AI Upload (PDF/Image)</span>
                </>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsFacultyModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs sm:text-sm rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Faculty</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Faculty Directory Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Faculty directory</h3>
          <span className="text-xs text-slate-400 font-medium">
            {faculty.length} {faculty.length === 1 ? 'member' : 'members'} listed
          </span>
        </div>

        {faculty.length === 0 ? (
          <div className="bg-white dark:bg-[#0F1626] border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="max-w-md space-y-1">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                No faculty members listed yet
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload a university staff list (PDF or photo), or add professors manually to populate this directory.
              </p>
            </div>

            {isAdmin && (
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-xs transition cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Staff PDF / Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFacultyModalOpen(true)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-xl transition cursor-pointer"
                >
                  + Add Manually
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {faculty.map((member) => (
              <div
                key={member.id}
                className="bg-white/95 dark:bg-[#0F1626]/95 border border-slate-200/80 dark:border-slate-800/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-indigo-200 dark:hover:border-indigo-500/40 transition group relative"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-slate-900 dark:text-white text-base">
                      {member.name}
                    </h4>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFaculty(member.id, member.name)}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="Delete faculty member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {member.department} {member.cabin ? `· ${member.cabin}` : ''}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {member.officeHours && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{member.officeHours}</span>
                    </div>
                  )}
                  {member.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`mailto:${member.email}`}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline truncate"
                      >
                        {member.email}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Lost & Found Section (Photos, Filters, Reporter Details) */}
      <LostAndFoundPanel />

      {/* Manual Add Faculty Modal */}
      {isFacultyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-2xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
                Add Faculty Member
              </h3>
              <button
                type="button"
                onClick={() => setIsFacultyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddFaculty} className="p-4 sm:p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name &amp; Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. John Doe"
                  value={facultyName}
                  onChange={(e) => setFacultyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={facultyDept}
                    onChange={(e) => setFacultyDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cabin / Room
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Cabin 204"
                    value={facultyCabin}
                    onChange={(e) => setFacultyCabin(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Office / Visiting Hours
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mon & Thu, 14:00 – 16:00"
                  value={facultyHours}
                  onChange={(e) => setFacultyHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Institutional Email
                </label>
                <input
                  type="email"
                  placeholder="e.g. faculty@university.edu.in"
                  value={facultyEmail}
                  onChange={(e) => setFacultyEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-600"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsFacultyModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer"
                >
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}