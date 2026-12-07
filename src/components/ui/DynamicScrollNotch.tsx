'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUp, ChevronDown } from 'lucide-react';

export interface ScrollNotchAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  active?: boolean;
}

interface DynamicScrollNotchProps {
  accent: 'indigo' | 'emerald';
  title: string;
  subtitle?: string;
  metric?: string;
  actions?: ScrollNotchAction[];
  threshold?: number;
}

/**
 * Apple Dynamic Island / macOS scroll-reactive floating notch bar.
 * Morphs smoothly down on scroll with GPU-only transforms and respects prefers-reduced-motion.
 */
export function DynamicScrollNotch({
  accent,
  title,
  subtitle,
  metric,
  actions = [],
  threshold = 64,
}: DynamicScrollNotchProps) {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const next = window.scrollY > threshold;
        setVisible(next);
        if (!next) setExpanded(false);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [threshold]);

  const dotColor =
    accent === 'emerald'
      ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]'
      : 'bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.85)]';

  const pillAccent =
    accent === 'emerald'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/25'
      : 'bg-indigo-500/20 text-indigo-300 border-indigo-400/25';

  return (
    <div
      aria-hidden={!visible}
      className={`pointer-events-none fixed top-3 left-1/2 z-40 -translate-x-1/2 px-3 w-full max-w-[92vw] sm:max-w-lg flex justify-center transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
        visible
          ? 'translate-y-0 opacity-100 scale-100'
          : '-translate-y-6 opacity-0 scale-95'
      }`}
    >
      <div
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        className={`pointer-events-auto overflow-hidden rounded-[26px] border border-white/15 bg-slate-950/90 dark:bg-[#0B1222]/92 text-white shadow-[0_14px_38px_-10px_rgba(2,6,23,0.65)] backdrop-blur-xl transition-[max-width,padding] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          expanded ? 'px-4 py-2.5' : 'px-3.5 py-2'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex min-w-0 items-center gap-2 text-left cursor-pointer"
            aria-label="Toggle quick notch actions"
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
            <span className="truncate text-xs font-semibold tracking-tight text-white max-w-[140px] sm:max-w-[190px]">
              {title}
            </span>
            {subtitle && (
              <span className="hidden sm:inline truncate text-[11px] text-slate-300 max-w-[120px]">
                · {subtitle}
              </span>
            )}
          </button>

          {metric && (
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${pillAccent}`}
            >
              {metric}
            </span>
          )}

          {actions.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label="Expand notch bar"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20 transition cursor-pointer"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  expanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20 transition cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>

        {expanded && actions.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
            {actions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  act.onClick();
                  setExpanded(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  act.active
                    ? accent === 'emerald'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-indigo-500 text-white'
                    : 'bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                {act.icon}
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
