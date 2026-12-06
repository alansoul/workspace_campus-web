'use client';

import { useEffect, useRef } from 'react';

interface UseAutoRefreshOptions {
  enabled?: boolean;
  intervalMs?: number;
  minGapMs?: number;
}

/**
 * Automatically refreshes live workspace data when the window gains focus, when a
 * background tab becomes visible again, and at a gentle periodic interval while visible.
 */
export function useAutoRefresh(
  refreshFn: () => unknown | Promise<unknown>,
  { enabled = true, intervalMs = 12_000, minGapMs = 2_500 }: UseAutoRefreshOptions = {},
) {
  const fnRef = useRef(refreshFn);
  const inFlightRef = useRef(false);
  const lastRunRef = useRef(0);

  useEffect(() => {
    fnRef.current = refreshFn;
  }, [refreshFn]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const trigger = async (ignoreGap = false) => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (inFlightRef.current) return;
      if (!ignoreGap && now - lastRunRef.current < minGapMs) return;

      inFlightRef.current = true;
      lastRunRef.current = now;
      try {
        await fnRef.current();
      } catch {
        // Silent background sync must never interrupt user actions
      } finally {
        inFlightRef.current = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void trigger();
      }
    };

    const handleFocus = () => {
      void trigger();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    const timer =
      intervalMs > 0
        ? window.setInterval(() => {
            void trigger(true);
          }, intervalMs)
        : undefined;

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (timer !== undefined) {
        window.clearInterval(timer);
      }
    };
  }, [enabled, intervalMs, minGapMs]);
}
