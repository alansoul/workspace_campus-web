import { describe, expect, it, beforeEach } from 'vitest';
import {
  WORKSPACE_ACTIVITY_STORAGE_KEY,
  clearQuestionHistory,
  getTodayWeekdayLabel,
  getWeeklyActivitySeries,
  loadActivityStore,
  loadQuestionHistory,
  recordAskedQuestion,
  recordWorkspaceActivity,
} from '@/features/dashboard/utils/activityTracker';

describe('activityTracker & question history tracking', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('maps JavaScript weekdays to Mon..Sun accurately', () => {
    expect(getTodayWeekdayLabel(new Date('2026-11-30T10:00:00Z'))).toBe('Mon');
    expect(getTodayWeekdayLabel(new Date('2026-11-29T10:00:00Z'))).toBe('Sun');
  });

  it('persists category actions and filters weekly pulse accurately', () => {
    const mon = new Date('2026-11-30T10:00:00Z');
    recordWorkspaceActivity('AI', 3, mon);
    recordWorkspaceActivity('Academics', 2, mon);

    const store = loadActivityStore();
    expect(store.Mon?.AI).toBe(3);
    expect(store.Mon?.Academics).toBe(2);

    const allBars = getWeeklyActivitySeries('All', store, { noticesCount: 1 }, mon);
    const monAll = allBars.find((b) => b.day === 'Mon');
    expect(monAll?.count).toBe(6);
    expect(monAll?.pct).toBe(100);
    expect(monAll?.isToday).toBe(true);

    const mktBars = getWeeklyActivitySeries('Marketplace', store, undefined, mon);
    expect(mktBars.every((b) => b.count === 0 && b.pct === 8)).toBe(true);

    expect(window.localStorage.getItem(WORKSPACE_ACTIVITY_STORAGE_KEY)).toBeTruthy();
  });

  it('tracks asked questions with domain classification, deduplication, and clearing', () => {
    const mon = new Date('2026-11-30T10:00:00Z');
    recordAskedQuestion('Calculate my 75% attendance buffer in CSE', 'huggingface', mon);
    recordAskedQuestion('Are there any open Flutter bounties?', 'huggingface', mon);

    const history = loadQuestionHistory();
    expect(history).toHaveLength(2);
    expect(history[0]?.category).toBe('Marketplace');
    expect(history[1]?.category).toBe('Academics');
    expect(history[0]?.provider).toBe('huggingface');

    const store = loadActivityStore();
    expect(store.Mon?.Academics).toBe(1);
    expect(store.Mon?.Marketplace).toBe(1);

    clearQuestionHistory();
    expect(loadQuestionHistory()).toHaveLength(0);
  });
});
