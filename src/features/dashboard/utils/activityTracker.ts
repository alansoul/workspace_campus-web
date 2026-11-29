export type ActivityCategory = 'AI' | 'Academics' | 'Marketplace' | 'Communication';
export type ActivityFilter = 'All' | ActivityCategory;

export const WORKSPACE_ACTIVITY_STORAGE_KEY = 'northstar_workspace_activity_v1';
export const WORKSPACE_ACTIVITY_EVENT = 'northstar-workspace-activity-changed';

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export interface DailyCategoryCounts {
  AI: number;
  Academics: number;
  Marketplace: number;
  Communication: number;
}

export interface ActivityBarDatum {
  day: string;
  count: number;
  pct: number;
  isToday: boolean;
}

export interface LiveWorkspaceSignals {
  noticesCount?: number;
  isAdmin?: boolean;
  isMochiEnabled?: boolean;
}

export type WeeklyActivityStore = Record<string, DailyCategoryCounts>;

function getEmptyDay(): DailyCategoryCounts {
  return { AI: 0, Academics: 0, Marketplace: 0, Communication: 0 };
}

export function getTodayWeekdayLabel(now: Date = new Date()): (typeof WEEK_DAYS)[number] {
  // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat
  const idx = (now.getDay() + 6) % 7;
  return WEEK_DAYS[idx];
}

export function loadActivityStore(): WeeklyActivityStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(WORKSPACE_ACTIVITY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<DailyCategoryCounts>>;
    const sanitized: WeeklyActivityStore = {};
    for (const day of WEEK_DAYS) {
      const entry = parsed[day];
      if (entry && typeof entry === 'object') {
        sanitized[day] = {
          AI: Math.max(0, Number(entry.AI) || 0),
          Academics: Math.max(0, Number(entry.Academics) || 0),
          Marketplace: Math.max(0, Number(entry.Marketplace) || 0),
          Communication: Math.max(0, Number(entry.Communication) || 0),
        };
      }
    }
    return sanitized;
  } catch {
    return {};
  }
}

export function recordWorkspaceActivity(
  category: ActivityCategory,
  weight: number = 1,
  now: Date = new Date(),
): WeeklyActivityStore {
  if (typeof window === 'undefined') return {};
  const day = getTodayWeekdayLabel(now);
  const store = loadActivityStore();
  const prev = store[day] ?? getEmptyDay();
  const next: WeeklyActivityStore = {
    ...store,
    [day]: {
      ...prev,
      [category]: prev[category] + Math.max(1, Math.round(weight)),
    },
  };
  try {
    window.localStorage.setItem(WORKSPACE_ACTIVITY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(WORKSPACE_ACTIVITY_EVENT, { detail: next }));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function getWeeklyActivitySeries(
  filter: ActivityFilter,
  store: WeeklyActivityStore = loadActivityStore(),
  signals?: LiveWorkspaceSignals,
  now: Date = new Date(),
): ActivityBarDatum[] {
  const todayLabel = getTodayWeekdayLabel(now);

  const rawCounts = WEEK_DAYS.map((day) => {
    const bucket = store[day] ?? getEmptyDay();
    let count =
      filter === 'All'
        ? bucket.AI + bucket.Academics + bucket.Marketplace + bucket.Communication
        : bucket[filter];

    if (day === todayLabel && signals) {
      if ((filter === 'All' || filter === 'Academics') && (signals.noticesCount ?? 0) > 0) {
        count += signals.noticesCount ?? 0;
      }
      if ((filter === 'All' || filter === 'AI') && signals.isMochiEnabled) {
        count += 1;
      }
    }

    return {
      day,
      count,
      isToday: day === todayLabel,
    };
  });

  const maxCount = rawCounts.reduce((m, item) => Math.max(m, item.count), 0);

  return rawCounts.map((item) => ({
    ...item,
    pct: maxCount > 0 && item.count > 0 ? Math.max(16, Math.round((item.count / maxCount) * 100)) : 8,
  }));
}
