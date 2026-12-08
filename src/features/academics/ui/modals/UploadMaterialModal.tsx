'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import type { SubjectItem, DriveFile } from '../../types/academics.types';
import { academicsService } from '../../services/academics.service';

interface UploadMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (material: {
    title: string;
    subject: string;
    category: DriveFile['category'];
    size: string;
    fileUrl: string;
  }) => void;
  subjects?: SubjectItem[];
}

export function UploadMaterialModal({
  isOpen,
  onClose,
  onUpload,
  subjects = [],
}: UploadMaterialModalProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0]?.name || 'Programming with C');
  const [category, setCategory] = useState<DriveFile['category']>('Lectures');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('2.1 MB');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const assignSelectedFile = (file?: File | null) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File exceeds the 50MB limit.');
      return;
    }
    setSelectedFile(file);
    setFileName(file.name);
    setTitle(file.name.replace(/\.[^/.]+$/, ''));
    setFileSize(
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`,
    );
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    assignSelectedFile(e.target.files?.[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || uploading) return;

    let finalUrl = fileUrl.trim();
    if (selectedFile) {
      setUploading(true);
      try {
        const uploaded = await academicsService.uploadBinaryFile(selectedFile);
        finalUrl = uploaded.fileUrl;
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to upload file to campus server.',
        );
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    onUpload({
      title: title.trim(),
      subject,
      category,
      size: fileSize,
      fileUrl: finalUrl,
    });

    setTitle('');
    setFileName('');
    setFileUrl('');
    setSelectedFile(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">Upload Lecture Material</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Share lecture slides, handwritten notes, or past question papers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select File</label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                assignSelectedFile(e.dataTransfer?.files?.[0]);
              }}
              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-colors relative bg-slate-50/50 dark:bg-[#131C31] ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                  : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              }`}
            >
              <input
                type="file"
                accept=".pdf,.ppt,.pptx,.doc,.docx,image/*"
                onChange={handleFileSelect}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <div className="space-y-1">
                <span className="text-2xl">📄</span>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {fileName ? fileName : 'Click to browse or drop file here'}
                </p>
                <p className="text-[11px] text-slate-400">PDF, PPTX, or DOC up to 50MB</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Document / Slide Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Unit 3 — Binary Trees and Heap Structures"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Course / Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {subjects.length > 0 ? (
                  subjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Programming with C">Programming with C</option>
                    <option value="Linear Algebra">Linear Algebra</option>
                    <option value="Calculus">Calculus</option>
                    <option value="Digital Electronics">Digital Electronics</option>
                    <option value="IT Workshop">IT Workshop</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DriveFile['category'])}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Lectures">Lectures</option>
                <option value="Notes">Notes</option>
                <option value="Assignments">Assignments</option>
                <option value="Practicals">Practicals</option>
                <option value="Question Papers">Question Papers</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              External Document Link (Optional)
            </label>
            <input
              type="url"
              placeholder="e.g. Google Drive link or leave blank"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-slate-900 dark:text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              {uploading ? 'Uploading...' : 'Upload to Drive'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}