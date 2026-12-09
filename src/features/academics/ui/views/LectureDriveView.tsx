'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { DriveFile } from '../../types/academics.types';
import * as academicFileUtils from '../../utils/academic-file.utils';

function getFileFormatBadge(file: DriveFile): {
  label: string;
  classes: string;
} {
  const probe = `${file.name} ${file.fileUrl || ''}`.toLowerCase();
  if (probe.includes('.ppt')) {
    return {
      label: 'PPT',
      classes: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300',
    };
  }
  if (probe.includes('.doc') || probe.includes('.txt')) {
    return {
      label: 'DOC',
      classes: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300',
    };
  }
  if (/\.(png|jpg|jpeg|webp|gif)\b/.test(probe)) {
    return {
      label: 'IMG',
      classes: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    };
  }
  return {
    label: 'PDF',
    classes: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
  };
}

function formatDriveTitle(raw: string): string {
  const fn = academicFileUtils.cleanAcademicText;
  const cleaned = typeof fn === 'function' ? fn(raw) : raw;
  return cleaned.replace(/\s+/g, ' ').trim();
}

interface LectureDriveViewProps {
  files: DriveFile[];
  onToggleStar: (fileId: string) => void;
  onDeleteFile?: (fileId: string) => void;
}

export function LectureDriveView({ files, onToggleStar, onDeleteFile }: LectureDriveViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{
    file: DriveFile;
    blobUrl: string | null;
    mimeType: string;
    loading: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewState?.blobUrl && previewState.blobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewState.blobUrl);
      }
    };
  }, [previewState]);

  // Close dropdown menu when clicking anywhere else on the screen
  React.useEffect(() => {
    const handleOutsideClick = () => setOpenMenuId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const categories = ['All', 'Lectures', 'Notes', 'Assignments', 'Practicals', 'Question Papers'];
  const availableSubjects = ['All', ...Array.from(new Set(files.map((f) => f.subject)))];

  const filteredFiles = files.filter((file) => {
    const matchesCategory = selectedCategory === 'All' || file.category === selectedCategory;
    const matchesSubject = selectedSubject === 'All' || file.subject === selectedSubject;
    const matchesSearch =
      file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.author.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesCategory && matchesSubject && matchesSearch;
  });

  const openPreviewModal = async (file: DriveFile) => {
    if (!file.fileUrl || file.fileUrl === '#') {
      toast.info('No uploaded file is attached to this entry yet.');
      return;
    }
    if (file.fileUrl.startsWith('blob:')) {
      toast.error(
        'This file link expired because it was uploaded in an earlier session. Please re-upload it.',
      );
      return;
    }
    setPreviewState({
      file,
      blobUrl: null,
      mimeType: 'application/pdf',
      loading: true,
    });
    const fetcher = academicFileUtils.fetchAcademicFileBlobUrl;
    const result =
      typeof fetcher === 'function'
        ? await fetcher(file.fileUrl, file.name)
        : null;
    if (result?.blobUrl) {
      setPreviewState({
        file,
        blobUrl: result.blobUrl,
        mimeType: result.mimeType,
        loading: false,
      });
      return;
    }
    const isProtectedOrRaw =
      Boolean(academicFileUtils.isProtectedCampusAssetUrl?.(file.fileUrl)) ||
      /\/raw\/upload\b/i.test(file.fileUrl);
    setPreviewState({
      file,
      blobUrl: isProtectedOrRaw ? null : file.fileUrl,
      mimeType: /\.(png|jpg|jpeg|webp|gif)\b/i.test(file.name)
        ? 'image/png'
        : 'application/pdf',
      loading: false,
    });
  };

  // Authenticated Safe Downloader & Viewer
  const handleFileAction = async (file: DriveFile, forceDownload: boolean) => {
    if (file.fileUrl && file.fileUrl.startsWith('blob:')) {
      toast.error(
        'This file link expired because it was uploaded in an earlier session. Please re-upload it.',
      );
      return;
    }

    let host = '';
    try {
      host = file.fileUrl
        ? new URL(file.fileUrl, typeof window !== 'undefined' ? window.location.origin : 'https://northstar.local')
            .hostname.toLowerCase()
        : '';
    } catch {
      host = '';
    }

    if (file.fileUrl && file.fileUrl !== '#' && host !== 'drive.campus.edu') {
      try {
        await academicFileUtils.openOrDownloadAcademicFile(file.fileUrl, file.name, forceDownload);
        return;
      } catch {
        toast.error('Unable to open this document.');
        return;
      }
    }

    toast.info('No uploaded file is attached to this entry yet.');
  };

  return (
    <div className="space-y-6">
      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search material..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3 py-2 text-xs bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 w-44 sm:w-56"
          />

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-2 text-xs bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer text-slate-700 dark:text-slate-200 font-medium"
          >
            {availableSubjects.map((sub) => (
              <option key={sub} value={sub} className="dark:bg-slate-900">
                {sub === 'All' ? 'All Subjects' : sub}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of Files */}
      {filteredFiles.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-[#0F1626]">
          <span className="text-3xl">📂</span>
          <p className="text-slate-700 dark:text-slate-200 font-semibold text-sm mt-2">No documents found</p>
          <p className="text-slate-400 text-xs mt-0.5">
            Try clearing filters or click &apos;↑ Upload Material&apos; above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFiles.map((file) => {
            const badge = getFileFormatBadge(file);
            return (
            <div
              key={file.id}
              className="bg-white/95 dark:bg-[#0F1626]/95 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800/90 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                    {file.subject}
                  </span>

                  <div className="flex items-center gap-1.5 relative">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#131C31] px-2 py-0.5 rounded-md border border-slate-100 dark:border-slate-800">
                      {file.category}
                    </span>

                    <button
                      type="button"
                      onClick={() => onToggleStar(file.id)}
                      className={`text-sm cursor-pointer transition-transform active:scale-125 ${
                        file.isStarred ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
                      }`}
                      title="Star Document"
                    >
                      ★
                    </button>

                    {/* 3-Dot Actions Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === file.id ? null : file.id);
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="More options"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>

                      {openMenuId === file.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#131C31] rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 py-1 z-30 animate-in fade-in zoom-in-95 duration-100"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              if (window.confirm(`Are you sure you want to delete "${file.name}"?`)) {
                                onDeleteFile?.(file.id);
                              }
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 font-medium flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete Material
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 mb-2">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${badge.classes}`}>
                    {badge.label}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2 break-words">
                      {formatDriveTitle(file.name)}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">By {file.author}</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-400 font-medium truncate">
                  {file.size} · {file.uploadDate}
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void openPreviewModal(file)}
                    className="inline-flex items-center gap-1 font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFileAction(file, false)}
                    className="inline-flex items-center gap-1 font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFileAction(file, true)}
                    className="inline-flex items-center gap-1 font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
                  >
                    <span>Download</span>
                    <span>↓</span>
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {previewState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          onClick={() => setPreviewState(null)}
        >
          <div
            className="w-full max-w-4xl h-[82vh] bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {formatDriveTitle(previewState.file.name)}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {previewState.file.subject} · {previewState.file.category}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleFileAction(previewState.file, false)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                >
                  Open Tab ↗
                </button>
                <button
                  type="button"
                  onClick={() => void handleFileAction(previewState.file, true)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Download ↓
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  className="px-2.5 py-1.5 text-xs font-bold rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Close preview"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-[#080C16] flex items-center justify-center overflow-hidden">
              {previewState.loading ? (
                <p className="text-xs font-medium text-slate-500">Loading document preview...</p>
              ) : previewState.mimeType.startsWith('image/') && previewState.blobUrl ? (
                <img
                  src={previewState.blobUrl}
                  alt={previewState.file.name}
                  className="max-w-full max-h-full object-contain"
                />
              ) : previewState.blobUrl ? (
                <iframe
                  src={previewState.blobUrl}
                  title={previewState.file.name}
                  className="w-full h-full border-0"
                />
              ) : (
                <p className="text-xs text-slate-500">Preview unavailable. Use Open Tab or Download.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}