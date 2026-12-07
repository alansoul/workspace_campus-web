'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Command,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { DisplayCurrency } from '../../services/workflowV2.service';

export interface OrbitCommandItem {
  id: string;
  group: 'Navigate' | 'Switch Role' | 'Quick Action' | 'Preferences';
  label: string;
  description?: string;
  keywords?: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function OrbitCommandPalette({
  open,
  onClose,
  items,
  currency,
  scope,
}: {
  open: boolean;
  onClose: () => void;
  items: OrbitCommandItem[];
  currency?: DisplayCurrency;
  scope?: 'GLOBAL' | 'CAMPUS_ONLY';
}) {
  const [query, setQuery] = useState('');

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuery('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack = `${item.label} ${item.description ?? ''} ${item.keywords ?? ''} ${item.group}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<OrbitCommandItem['group'], OrbitCommandItem[]>();
    for (const item of filtered) {
      const arr = map.get(item.group) ?? [];
      arr.push(item);
      map.set(item.group, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-[2px] p-4 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-xl orbit-card-elevated rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--orbit-border)] bg-[var(--orbit-surface)]">
          <Search className="w-4 h-4 text-[var(--orbit-primary)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace view, switch role, change currency..."
            className="w-full bg-transparent text-[14px] text-[var(--orbit-text)] placeholder:text-[var(--orbit-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close command palette"
            className="h-8 w-8 rounded-lg border border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto orbit-scroll-thin p-2 space-y-3 bg-[var(--orbit-surface)]">
          {grouped.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--orbit-text-muted)]">
              No matching command for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            grouped.map(([groupName, groupItems]) => (
              <div key={groupName} className="space-y-1">
                <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-text-muted)]">
                  {groupName}
                </div>
                {groupItems.map((item) => {
                  const Icon = item.icon || Sparkles;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.onSelect();
                        handleClose();
                      }}
                      className="orbit-focus-ring w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--orbit-surface-2)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-lg bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[var(--orbit-text)] truncate">
                            {item.label}
                          </div>
                          {item.description && (
                            <div className="text-[12px] text-[var(--orbit-text-secondary)] truncate">
                              {item.description}
                            </div>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--orbit-text-muted)] shrink-0" />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/70 flex items-center justify-between text-[11px] text-[var(--orbit-text-muted)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Command className="w-3 h-3" /> K to toggle
            </span>
            <span>ESC to close</span>
          </div>
          <div className="flex items-center gap-2 orbit-tabular">
            {scope && (
              <span>{scope === 'GLOBAL' ? 'Global marketplace' : 'My campus only'}</span>
            )}
            {currency && <span>• {currency}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
