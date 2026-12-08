'use client';

import React, { useState } from 'react';
import { FileDown, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import type { CampusEvent, EventCategory, EventAttendee } from '../../types/academics.types';
import { openOrDownloadAcademicFile } from '../../utils/academic-file.utils';
import { WhatsAppGroupSyncModal } from '../modals/WhatsAppGroupSyncModal';

interface EventsViewProps {
  events: CampusEvent[];
  selectedCategory: EventCategory;
  onSelectCategory: (category: EventCategory) => void;
  onToggleInterest: (eventId: string) => void;
}

export function EventsView({
  events,
  selectedCategory,
  onSelectCategory,
  onToggleInterest,
}: EventsViewProps) {
  const [selectedRosterEvent, setSelectedRosterEvent] = useState<CampusEvent | null>(null);
  const [isWaModalOpen, setIsWaModalOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);

  const categories: EventCategory[] = [
    'All',
    'Workshop',
    'Hackathon',
    'Competition',
    'Seminar',
    'Club',
    'Cultural',
    'Holiday',
  ];

  const handleCopyEmails = (attendees: EventAttendee[]) => {
    const emailList = attendees.map((a) => a.email).filter(Boolean).join(', ');
    navigator.clipboard.writeText(emailList);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Category Pills + WhatsApp Selective Group Import */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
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

        <button
          type="button"
          onClick={() => setIsWaModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Import WhatsApp Groups
        </button>
      </div>

      {/* Events Grid */}
      {events.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-[#0F1626]">
          <p className="text-slate-500 dark:text-slate-400 text-sm">No events found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((evt) => {
            const attendeesList: EventAttendee[] = Array.isArray(evt.attendees) ? evt.attendees : [];
            const attendeeCount = attendeesList.length;

            return (
              <div
                key={evt.id}
                className="bg-white/95 dark:bg-[#0F1626]/95 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800/90 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                      {evt.category}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {evt.timingBadge || 'Upcoming'}
                    </span>
                  </div>

                  {evt.organizer && (
                    <p className="text-[11px] font-medium text-slate-400 mb-1">
                      Organized by <span className="text-slate-700 dark:text-slate-200 font-semibold">{evt.organizer}</span>
                    </p>
                  )}

                  <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-1">{evt.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-3">
                    {evt.description}
                  </p>
                  {evt.attachmentUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        void openOrDownloadAcademicFile(
                          evt.attachmentUrl,
                          evt.attachmentName || `${evt.title}.pdf`,
                        ).catch(() => toast.error('Unable to open event brochure.'))
                      }
                      className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/15 px-3 py-1 rounded-xl cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      {evt.attachmentName || 'Event Brochure PDF'}
                    </button>
                  )}

                  <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 mb-4">
                    <div className="flex items-center gap-1.5">
                      <span>🕒</span>
                      <span>{evt.dateTimeStr}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>📍</span>
                      <span>{evt.venue}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedRosterEvent(evt)}
                      className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-semibold hover:underline cursor-pointer"
                    >
                      👥 {attendeeCount} {attendeeCount === 1 ? 'student' : 'students'} registered
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleInterest(evt.id)}
                    className={`w-full py-2 px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                      evt.isInterested
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                    }`}
                  >
                    {evt.isInterested ? '✓ Registered / Interested' : 'Register / RSVP'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Attendee Roster Modal */}
      {selectedRosterEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Registered Attendees</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedRosterEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRosterEvent(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5">
              {(!selectedRosterEvent.attendees || selectedRosterEvent.attendees.length === 0) ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No students have registered yet.
                </p>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {selectedRosterEvent.attendees.map((attendee: EventAttendee, i: number) => (
                    <div
                      key={attendee.id || i}
                      className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-[#131C31] rounded-xl text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{attendee.fullName || 'Student'}</p>
                        <p className="text-[11px] text-slate-400">{attendee.email}</p>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(attendee.registeredAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {selectedRosterEvent.attendees && selectedRosterEvent.attendees.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Total: {selectedRosterEvent.attendees.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyEmails(selectedRosterEvent.attendees || [])}
                    className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 rounded-lg transition-colors cursor-pointer"
                  >
                    {copyFeedback ? '✓ Copied!' : 'Copy All Emails'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <WhatsAppGroupSyncModal
        isOpen={isWaModalOpen}
        onClose={() => setIsWaModalOpen(false)}
      />
    </div>
  );
}