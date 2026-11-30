export type ActivityCategory = 'AI' | 'Academics' | 'Marketplace' | 'Communication';
export type ActivityFilter = 'All' | ActivityCategory;

export const WORKSPACE_ACTIVITY_STORAGE_KEY = 'northstar_workspace_activity_v1';
export const WORKSPACE_ACTIVITY_EVENT = 'northstar-workspace-activity-changed';
export const QUESTION_HISTORY_STORAGE_KEY = 'northstar_question_history_v1';
export const QUESTION_HISTORY_EVENT = 'northstar-question-history-changed';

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

export interface TrackedQuestionEntry {
  id: string;
  question: string;
  category: ActivityCategory;
  provider: string;
  timestamp: string;
}

export type WeeklyActivityStore = Record<string, DailyCategoryCounts>;

function getEmptyDay(): DailyCategoryCounts {
  return { AI: 0, Academics: 0, Marketplace: 0, Communication: 0 };
}

export function classifyQuestionCategory(question: string): ActivityCategory {
  const q = question.toLowerCase();
  if (
    q.includes('attendance') ||
    q.includes('timetable') ||
    q.includes('lecture') ||
    q.includes('exam') ||
    q.includes('note') ||
    q.includes('pyq') ||
    q.includes('course') ||
    q.includes('lab')
  ) {
    return 'Academics';
  }
  if (
    q.includes('bounty') ||
    q.includes('bounties') ||
    q.includes('freelance') ||
    q.includes('gig') ||
    q.includes('escrow') ||
    q.includes('sprint')
  ) {
    return 'Marketplace';
  }
  if (
    q.includes('channel') ||
    q.includes('chat') ||
    q.includes('message') ||
    q.includes('announcement') ||
    q.includes('voice') ||
    q.includes('call')
  ) {
    return 'Communication';
  }
  return 'AI';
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

export function loadQuestionHistory(): TrackedQuestionEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUESTION_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is TrackedQuestionEntry =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.question === 'string',
          ),
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function recordAskedQuestion(
  question: string,
  provider: string = 'huggingface',
  now: Date = new Date(),
): TrackedQuestionEntry[] {
  if (typeof window === 'undefined') return [];
  const trimmed = question.trim();
  if (!trimmed) return loadQuestionHistory();

  const category = classifyQuestionCategory(trimmed);
  const prev = loadQuestionHistory();
  const entry: TrackedQuestionEntry = {
    id: `q-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    question: trimmed,
    category,
    provider,
    timestamp: now.toISOString(),
  };

  // Deduplicate immediate duplicate prompts cleanly while refreshing timestamp
  const deduped = prev.filter(
    (p) => p.question.toLowerCase() !== trimmed.toLowerCase(),
  );
  const next = [entry, ...deduped].slice(0, 50);

  try {
    window.localStorage.setItem(QUESTION_HISTORY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent<TrackedQuestionEntry[]>(QUESTION_HISTORY_EVENT, { detail: next }),
    );
  } catch {
    // Ignore storage errors
  }

  recordWorkspaceActivity(category, 1, now);
  return next;
}

export function clearQuestionHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(QUESTION_HISTORY_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent<TrackedQuestionEntry[]>(QUESTION_HISTORY_EVENT, { detail: [] }));
  } catch {
    // Ignore
  }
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
