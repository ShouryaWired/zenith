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

/** Persisted state shape version — bump when the shape changes (see state.ts migrations). */
export const STATE_VERSION = 1;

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
}

export interface Note {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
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
