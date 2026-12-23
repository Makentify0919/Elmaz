export type ThemeMode = 'dark' | 'light';
export type ViewMode = 'days' | 'weeks';

export interface GoalDefinition {
  id: string;
  title: string;
  subtitle: string;
  target: number;
  unit: string;
  color: string;
  steps: number[];
}

export interface TrackerState {
  startDate: string;
  endDate: string;
  theme: ThemeMode;
  viewMode: ViewMode;
  manualOverrides: Record<string, boolean>;
  notes: Record<string, string>;
  progress: Record<string, number>;
}

export const STORAGE_KEY = 'elmas_ramadan_tracker_2027_v1';

export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_OVERRIDES_ENTRIES = 400;
export const MAX_NOTES_ENTRIES = 400;
export const MAX_NOTE_LENGTH = 500;
export const MAX_PROGRESS_ENTRIES = 20;

export const DEFAULT_STATE: TrackerState = {
  startDate: '2026-12-12',
  endDate: '2027-03-08',
  theme: 'dark',
  viewMode: 'days',
  manualOverrides: {},
  notes: {},
  progress: {},
};

const KAZAKH_MONTH_NAMES = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
] as const;

export function parseLocalDate(iso: string): Date {
  const parts = iso.split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
}

export function addCalendarDays(date: Date, offset: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + offset);
  return next;
}

export function formatKazakhDate(date: Date): string {
  return `${date.getDate()} ${KAZAKH_MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function computeDaysMeta(startIso: string, endIso: string) {
  const start = parseLocalDate(startIso);
  const end = parseLocalDate(endIso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;

  return {
    start,
    end,
    today,
    totalDays: Math.max(1, Math.round((end.getTime() - start.getTime()) / msPerDay)),
    elapsedDays: Math.max(0, Math.round((today.getTime() - start.getTime()) / msPerDay)),
    remainingDays: Math.max(0, Math.round((end.getTime() - today.getTime()) / msPerDay)),
  };
}

export function checkDayCompleted(
  index: number,
  autoElapsed: number,
  overrides: Record<string, boolean>,
): boolean {
  const key = String(index);
  if (Object.prototype.hasOwnProperty.call(overrides, key)) {
    return Boolean(overrides[key]);
  }
  return index < autoElapsed;
}

export function sanitizeOverrides(raw: unknown): Record<string, boolean> {
  const clean: Record<string, boolean> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, MAX_OVERRIDES_ENTRIES)) {
    if (/^\d{1,3}$/.test(k)) {
      clean[k] = Boolean(v);
    }
  }
  return clean;
}

export function sanitizeNotes(raw: unknown): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, MAX_NOTES_ENTRIES)) {
    if (/^\d{1,3}$/.test(k) && typeof v === 'string') {
      const value = v.trim().slice(0, MAX_NOTE_LENGTH);
      if (value) clean[k] = value;
    }
  }
  return clean;
}

export function sanitizeProgressMap(raw: unknown, defs: GoalDefinition[]): Record<string, number> {
  const clean: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  const targets = new Map(defs.map((d) => [d.id, d.target]));
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, MAX_PROGRESS_ENTRIES)) {
    const limit = targets.get(k);
    const num = Number(v);
    if (limit !== undefined && Number.isFinite(num)) {
      clean[k] = Math.max(0, Math.min(limit, Math.round(num)));
    }
  }
  return clean;
}

export function sanitizeTrackerState(
  raw: unknown,
  defs: GoalDefinition[],
  fallback: TrackerState = DEFAULT_STATE,
): TrackerState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...fallback };
  }
  const src = raw as Record<string, unknown>;
  const startDate =
    typeof src.startDate === 'string' && ISO_DATE_PATTERN.test(src.startDate)
      ? src.startDate
      : fallback.startDate;
  const endDate =
    typeof src.endDate === 'string' && ISO_DATE_PATTERN.test(src.endDate)
      ? src.endDate
      : fallback.endDate;
  const theme: ThemeMode = src.theme === 'light' || src.theme === 'dark' ? src.theme : fallback.theme;
  const viewMode: ViewMode = src.viewMode === 'weeks' || src.viewMode === 'days' ? src.viewMode : fallback.viewMode;

  return {
    startDate,
    endDate,
    theme,
    viewMode,
    manualOverrides: sanitizeOverrides(src.manualOverrides),
    notes: sanitizeNotes(src.notes),
    progress: sanitizeProgressMap(src.progress, defs),
  };
}

export function readLocalState(defs: GoalDefinition[]): TrackerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    return sanitizeTrackerState(JSON.parse(raw), defs, DEFAULT_STATE);
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function writeLocalState(state: TrackerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable
  }
}
