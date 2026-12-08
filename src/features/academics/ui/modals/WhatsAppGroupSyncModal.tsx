'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  CheckSquare,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { academicsService } from '../../services/academics.service';
import type { WhatsAppGroupPreview } from '../../types/academics.types';

export function WhatsAppGroupSyncModal({
  isOpen,
  onClose,
  onImported,
}: {
  isOpen: boolean;
  onClose: () => void;
  onImported?: () => void | Promise<void>;
}) {
  const [rawText, setRawText] = useState('');
  const [step, setStep] = useState<'paste' | 'select'>('paste');
  const [groups, setGroups] = useState<WhatsAppGroupPreview[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [personalExcluded, setPersonalExcluded] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleScanGroups = async () => {
    if (!rawText.trim()) {
      toast.error('Paste exported WhatsApp chat text first.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await academicsService.parseAndSyncWhatsApp({
        rawText,
        previewOnly: true,
      });
      const found = Array.isArray(res.groups) ? res.groups : [];
      setGroups(found);
      setSelectedGroups(found.map((g) => g.name));
      setPersonalExcluded(res.personalChatsExcluded || 0);
      setStep('select');
    } catch {
      toast.error('Failed to scan WhatsApp chats.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportSelected = async () => {
    if (selectedGroups.length === 0) {
      toast.error('Select at least one group chat to import.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await academicsService.parseAndSyncWhatsApp({
        rawText,
        selectedGroups,
        previewOnly: false,
      });
      toast.success(
        `Imported from ${selectedGroups.length} group(s): ${res.noticesCreated || 0} notices, ${res.eventsCreated || 0} events, ${res.examsCreated || 0} exams, ${res.assignmentsCreated || 0} assignments.`,
      );
      await onImported?.();
      setRawText('');
      setStep('paste');
      onClose();
    } catch {
      toast.error('Failed to import selected WhatsApp groups.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleGroup = (name: string) => {
    setSelectedGroups((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name],
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                WhatsApp Selective Group Importer
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose exact campus group chats — personal DMs are automatically excluded.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {step === 'paste' ? (
            <>
              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/30 p-3.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Paste messages or an exported WhatsApp text file (tip: prefix multiple exports with{' '}
                  <code className="font-mono font-semibold">=== Group: CSE Sem 1 Official ===</code>{' '}
                  and personal chats will be filtered out cleanly).
                </span>
              </div>
              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`=== Group: CSE Sem 1 Official ===\n08/12/2026, 09:30 - CR Rohan: End-Sem exam on 2026-12-20 in Room 138\n08/12/2026, 11:00 - IEEE Club: AI Workshop tomorrow in Auditorium\n\n=== Group: Placement Cell ===\n08/12/2026, 14:15 - TPC: Google Internship Hackathon deadline Friday`}
                className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Detected {groups.length} Group Chat(s)
                </span>
                {personalExcluded > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                    {personalExcluded} personal/DM chat(s) excluded
                  </span>
                )}
              </div>

              {groups.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No multi-member group chats detected in the pasted text.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {groups.map((grp) => {
                    const checked = selectedGroups.includes(grp.name);
                    return (
                      <label
                        key={grp.name}
                        className={`block rounded-2xl border p-3.5 cursor-pointer transition ${
                          checked
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/10'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleGroup(grp.name)}
                            className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                {grp.name}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {grp.hasAcademicContent && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                                    <Sparkles className="w-2.5 h-2.5" /> Academic / Events
                                  </span>
                                )}
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {grp.messageCount} msgs
                                </span>
                              </div>
                            </div>
                            {grp.sampleMessages.slice(0, 2).map((s, idx) => (
                              <p
                                key={idx}
                                className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                              >
                                {s}
                              </p>
                            ))}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          {step === 'select' ? (
            <button
              type="button"
              onClick={() => setStep('paste')}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Back
            </button>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            {step === 'paste' ? (
              <button
                type="button"
                disabled={isLoading}
                onClick={handleScanGroups}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                {isLoading ? 'Scanning...' : 'Scan Group Chats'}
              </button>
            ) : (
              <button
                type="button"
                disabled={isLoading || selectedGroups.length === 0}
                onClick={handleImportSelected}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? 'Importing...' : `Import ${selectedGroups.length} Selected Group(s)`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
