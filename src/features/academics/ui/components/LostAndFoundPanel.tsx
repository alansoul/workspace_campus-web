'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Filter,
  ImagePlus,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Tag,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';
import { academicsService } from '../../services/academics.service';
import {
  fileToBase64,
  openOrDownloadAcademicFile,
  useResolvedAcademicMediaUrl,
} from '../../utils/academic-file.utils';

function LostFoundPhotoModal({
  item,
  onClose,
}: {
  item: { item: string; photoUrl?: string; location?: string; status?: string };
  onClose: () => void;
}) {
  const resolvedUrl = useResolvedAcademicMediaUrl(item.photoUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 dark:text-white text-base truncate">
              {item.item}
            </h3>
            {item.location && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {item.status ? `${item.status} · ` : ''}
                {item.location}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {item.photoUrl && (
              <button
                type="button"
                onClick={() =>
                  void openOrDownloadAcademicFile(
                    item.photoUrl,
                    `${item.item.replace(/\s+/g, '-').toLowerCase()}.jpg`,
                    true,
                  ).catch(() => toast.error('Unable to download photo.'))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="bg-slate-950 flex items-center justify-center p-4 min-h-[280px] max-h-[75vh]">
          {resolvedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedUrl}
              alt={item.item}
              className="max-h-[68vh] w-auto max-w-full rounded-xl object-contain"
            />
          ) : (
            <div className="text-xs text-slate-300 animate-pulse">Loading campus photo...</div>
          )}
        </div>
      </div>
    </div>
  );
}

const CATEGORIES = [
  'All',
  'ID Card',
  'Electronics',
  'Books & Notes',
  'Keys & Wallet',
  'Bags',
  'Other',
];

export function LostAndFoundPanel() {
  const {
    lostItems,
    reportLostFound,
    updateLostFoundStatus,
    refreshResources,
    profile,
  } = useAcademicsWorkspace();

  const [statusFilter, setStatusFilter] = useState<'All' | 'Found' | 'Lost' | 'Claimed'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Modal Form State
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState<'Found' | 'Lost'>('Found');
  const [category, setCategory] = useState('Electronics');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [reporterName, setReporterName] = useState(profile.name || '');
  const [reporterContact, setReporterContact] = useState(profile.phone || profile.email || '');
  const [reporterDetails, setReporterDetails] = useState(
    `${profile.branch || ''} ${profile.semester ? `Sem ${profile.semester}` : ''}`.trim(),
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [previewItem, setPreviewItem] = useState<{
    item: string;
    photoUrl?: string;
    location?: string;
    status?: string;
  } | null>(null);

  const visibleItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return lostItems.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && (item.category || 'Other') !== categoryFilter) {
        return false;
      }
      if (q) {
        return (
          item.item.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.reporterName || '').toLowerCase().includes(q) ||
          (item.reporterDetails || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [lostItems, statusFilter, categoryFilter, searchTerm]);

  const handlePhotoUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const base64Data = await fileToBase64(file);
      const uploaded = await academicsService.uploadAsset({
        kind: 'lost_found_photo',
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        base64Data,
      });
      setPhotoUrl(uploaded.fileUrl);
      toast.success('Item photo uploaded.');
    } catch {
      toast.error('Could not upload photo (max 10MB JPG/PNG/WEBP).');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    setSubmitting(true);
    try {
      await reportLostFound({
        title: title.trim(),
        location: location.trim(),
        status,
        category,
        description: description.trim() || undefined,
        photoUrl: photoUrl || undefined,
        reporterName: reporterName.trim() || profile.name,
        reporterContact: reporterContact.trim() || undefined,
        reporterDetails: reporterDetails.trim() || undefined,
      });
      setTitle('');
      setLocation('');
      setDescription('');
      setPhotoUrl('');
      setIsModalOpen(false);
    } catch {
      toast.error('Failed to submit Lost & Found item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Campus Lost &amp; Found Board
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Attach photos, filter by category/status, and include student reporter contact details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshResources()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Report Item
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {(['All', 'Found', 'Lost', 'Claimed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                statusFilter === s
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131C31] text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-hidden"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="dark:bg-[#0F1626]">
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search item, location or student..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31]"
            />
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      {visibleItems.length === 0 ? (
        <div className="bg-white dark:bg-[#0F1626] border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center text-xs text-slate-400">
          No lost or found items match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#0F1626] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          item.status === 'Found'
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30'
                            : item.status === 'Claimed'
                              ? 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                              : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30'
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.category && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          <Tag className="w-2.5 h-2.5" /> {item.category}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-base">
                      {item.item}
                    </h4>
                  </div>

                  {item.photoUrl && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-[11px] font-bold cursor-pointer"
                      >
                        View Photo
                      </button>
                      <button
                        type="button"
                        title="Download Photo"
                        onClick={() =>
                          void openOrDownloadAcademicFile(
                            item.photoUrl,
                            `${item.item.replace(/\s+/g, '-').toLowerCase()}.jpg`,
                            true,
                          ).catch(() => toast.error('Unable to download photo.'))
                        }
                        className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                )}

                <div className="rounded-2xl bg-slate-50/90 dark:bg-[#131C31] border border-slate-100 dark:border-slate-800 p-3 space-y-1.5 text-xs">
                  <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    <MapPin className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    {item.location} · Reported {item.timeAgo}
                  </p>
                  {item.reporterName && (
                    <p className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>
                        Student: <strong>{item.reporterName}</strong>
                        {item.reporterContact ? ` · ${item.reporterContact}` : ''}
                      </span>
                    </p>
                  )}
                  {item.reporterDetails && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-5">
                      {item.reporterDetails}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                {item.status === 'Claimed' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Claimed{item.claimedByName ? ` by ${item.claimedByName}` : ''}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">Active campus notice</span>
                )}

                {item.status !== 'Claimed' ? (
                  <button
                    type="button"
                    onClick={() =>
                      void updateLostFoundStatus(item.id, 'Claimed', profile.name || 'Student')
                    }
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Mark Claimed / Resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void updateLostFoundStatus(item.id, 'Found')}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Reopen
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Lost or Found Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
                Report Lost or Found Item
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Status *</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'Found' | 'Lost')}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                  >
                    <option value="Found">Found (Ready to return)</option>
                    <option value="Lost">Lost (Looking for it)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Item Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Black Sony Headphones / Student ID Card"
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Location Last Seen / Found *</label>
                <input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Room 138 or Central Library 2nd Floor"
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Detailed Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Color, distinguishing marks, case, serial hints..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Student Reporter Name *</label>
                  <input
                    required
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone / Campus Email</label>
                  <input
                    value={reporterContact}
                    onChange={(e) => setReporterContact(e.target.value)}
                    placeholder="+91... or student@uni.edu.in"
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Additional Student Details (Branch, Semester, Hostel, Handover Notes)
                </label>
                <input
                  value={reporterDetails}
                  onChange={(e) => setReporterDetails(e.target.value)}
                  placeholder="e.g. CSE Sem 3 · Hostel H2 Room 204 · Available after 5 PM"
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Attach Photo (Optional)</label>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingPhoto(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDraggingPhoto(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingPhoto(false);
                    const file = e.dataTransfer?.files?.[0];
                    if (file) void handlePhotoUpload(file);
                  }}
                  className={`flex items-center justify-center gap-2 border-2 border-dashed rounded-2xl p-3 cursor-pointer transition ${
                    isDraggingPhoto
                      ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-500/10'
                      : 'border-slate-200 dark:border-slate-700 hover:border-teal-500'
                  }`}
                >
                  <ImagePlus className="w-4 h-4 text-teal-600" />
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {uploadingPhoto
                      ? 'Uploading photo...'
                      : photoUrl
                        ? 'Photo uploaded ✓ (click or drop to replace)'
                        : 'Choose or drop photo from device'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
                  />
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingPhoto}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Publishing...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewItem && (
        <LostFoundPhotoModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
    </section>
  );
}
