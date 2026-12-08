'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { openOrDownloadAcademicFile } from '@/features/academics/utils/academic-file.utils';
import { adminControlService } from '../services/admin-control.service';
import { AdminCard, AdminSectionHeader, AdminStatusBadge } from './AdminPrimitives';

export function AdminStudentVerificationQueue() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [filter, setFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'ALL'>('PENDING');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const list = await adminControlService.listStudentVerifications(filter);
      setItems(list);
    } catch {
      toast.error('Failed to load student ID verification queue.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) await load(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, [load]);

  const handleReview = async (
    userId: string,
    status: 'APPROVED' | 'REJECTED' | 'EXPIRED',
  ) => {
    const notes =
      status === 'APPROVED'
        ? 'Verified university ID card approved by campus admin.'
        : window.prompt(`Reason for marking verification ${status}:`) || `${status} by admin`;
    try {
      await adminControlService.reviewStudentVerification(userId, { status, notes });
      toast.success(`Student verification marked ${status}.`);
      await load();
    } catch {
      toast.error('Failed to update verification status.');
    }
  };

  return (
    <div className="space-y-3">
      <AdminSectionHeader
        title="University ID Card Verification Queue"
        subtitle="Inspect uploaded private university ID cards, OCR extraction outputs, and approve or reject verification badges."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'ALL'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                  filter === st
                    ? 'bg-teal-600 text-white'
                    : 'border border-[#E6E6E6] dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <AdminCard className="p-5 text-xs text-slate-500">Loading ID verifications...</AdminCard>
      ) : items.length === 0 ? (
        <AdminCard className="p-5 text-xs text-slate-500">
          No student verification requests in status: {filter}.
        </AdminCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {items.map((item) => {
            const u = (item.user as Record<string, unknown> | undefined) || {};
            const ocr = (item.ocrExtractedJson as Record<string, unknown> | undefined) || {};
            const userId = String(item.userId || '');
            return (
              <AdminCard key={String(item.id || userId)} className="p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">
                      {String(item.fullName || u.fullName || 'Student')}
                    </p>
                    <p className="text-slate-500">
                      {String(u.email || '')} · Enrollment: {String(item.enrollmentNumber || '—')}
                    </p>
                    <p className="text-slate-400">
                      {String(item.branch || 'CSE')} · Sem {String(item.semester || 1)}
                    </p>
                  </div>
                  <AdminStatusBadge status={String(item.verificationStatus || 'PENDING')} />
                </div>

                {(ocr.fullName || ocr.enrollmentNumber) ? (
                  <div className="rounded-xl bg-teal-50/70 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/30 p-2.5 text-[11px]">
                    OCR: Name <strong>{String(ocr.fullName || '—')}</strong> · Enrollment{' '}
                    <strong>{String(ocr.enrollmentNumber || '—')}</strong>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  {Boolean(item.idCardFrontUrl) && (
                    <button
                      type="button"
                      onClick={() =>
                        void openOrDownloadAcademicFile(
                          String(item.idCardFrontUrl),
                          'student-id-front',
                        ).catch(() => toast.error('Could not open ID Front.'))
                      }
                      className="rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-1 font-semibold text-teal-700 dark:text-teal-300 cursor-pointer"
                    >
                      View Front ID ↗
                    </button>
                  )}
                  {Boolean(item.idCardBackUrl) && (
                    <button
                      type="button"
                      onClick={() =>
                        void openOrDownloadAcademicFile(
                          String(item.idCardBackUrl),
                          'student-id-back',
                        ).catch(() => toast.error('Could not open ID Back.'))
                      }
                      className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1 font-semibold cursor-pointer"
                    >
                      View Back ID ↗
                    </button>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleReview(userId, 'APPROVED')}
                    className="rounded-full bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Approve Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReview(userId, 'REJECTED')}
                    className="rounded-full bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReview(userId, 'EXPIRED')}
                    className="rounded-full border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    Mark Expired
                  </button>
                </div>
              </AdminCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
