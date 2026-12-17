export const PALETTE = [
  "#4f46e5",
  "#2563eb",
  "#0891b2",
  "#059669",
  "#ca8a04",
  "#ea580c",
  "#e11d48",
  "#7c3aed",
] as const;

export type Priority = "low" | "medium" | "high";

export type Recurrence = "daily" | "weekly" | "monthly";

/**
 * How often a habit is meant to be done.
 * - daily: every day
 * - weekly: only on the given weekdays (0 = Monday … 6 = Sunday)
 * - timesPerWeek: no fixed days, just N times per week
 */
export type HabitSchedule = { kind: "daily" } | { kind: "weekly"; days: number[] } | { kind: "timesPerWeek"; count: number };

/** Type guard used by normalize() before a schedule reaches the reducer/UI. */
export function isHabitSchedule(v: unknown): v is HabitSchedule {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  if (s.kind === "daily") return true;
  if (s.kind === "weekly") {
    return (
      Array.isArray(s.days) &&
      s.days.length > 0 &&
      s.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
      new Set(s.days).size === s.days.length
    );
  }
  if (s.kind === "timesPerWeek") return typeof s.count === "number" && Number.isInteger(s.count) && s.count >= 1 && s.count <= 7;
  return false;
}

/** Persisted state shape version — bump when the shape changes (see state.ts migrations). */
export const STATE_VERSION = 2;

export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  projectId: string | null;
  priority: Priority;
  dueDate: string | null; // YYYY-MM-DD
  recurrence: Recurrence | null; // when set, completing spawns the next occurrence
  completed: boolean;
  completedAt: string | null; // ISO
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string; // icon key from components/icons
  color: string; // hex
  createdAt: string;
  completions: string[]; // YYYY-MM-DD list
  schedule: HabitSchedule; // v2 — when the habit is meant to happen
}

export interface Note {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  tags: string[]; // v2 — free-form labels, rendered as chips and searchable
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  version: number;
  projects: Project[];
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
}
