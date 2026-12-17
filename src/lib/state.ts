import { todayStr } from "./date";
import { isRecurrence, nextDueDate } from "./recurrence";
import { emptyState, seedState, uid } from "./seed";
import type { AppState, Habit, HabitSchedule, Note, Priority, Project, Recurrence, Task } from "./types";
import { STATE_VERSION, isHabitSchedule } from "./types";

export { STATE_VERSION };

export type Action =
  | { type: "IMPORT"; state: AppState }
  | {
      type: "ADD_TASK";
      title: string;
      projectId: string | null;
      priority: Priority;
      dueDate: string | null;
      recurrence: Recurrence | null;
    }
  | { type: "UPDATE_TASK"; id: string; patch: Partial<Task> }
  | { type: "TOGGLE_TASK"; id: string }
  | { type: "DELETE_TASK"; id: string }
  | { type: "RESTORE_TASK"; task: Task }
  | { type: "ADD_PROJECT"; name: string; color: string }
  | { type: "DELETE_PROJECT"; id: string }
  | { type: "RESTORE_PROJECT"; project: Project }
  | { type: "ADD_HABIT"; name: string; icon: string; color: string; schedule?: HabitSchedule }
  | { type: "UPDATE_HABIT"; id: string; patch: Partial<Habit> }
  | { type: "TOGGLE_HABIT_DAY"; id: string; date: string }
  | { type: "DELETE_HABIT"; id: string }
  | { type: "RESTORE_HABIT"; habit: Habit }
  | { type: "ADD_NOTE"; id?: string; title: string; body: string }
  | { type: "UPDATE_NOTE"; id: string; patch: Partial<Note> }
  | { type: "DELETE_NOTE"; id: string }
  | { type: "RESTORE_NOTE"; note: Note }
  | { type: "CLEAR_ALL" }
  | { type: "RESET_SAMPLE" };

/**
 * Sequential migrations, keyed by the version they upgrade FROM:
 * MIGRATIONS[1] turns a v1 document into a v2 document, and so on.
 * normalize() runs every step up to STATE_VERSION before validating fields.
 */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 -> v2: habits gained a `schedule`, notes gained `tags`.
  // Both default to the pre-v2 behavior (daily habits, untagged notes).
  1: (raw) => ({
    ...raw,
    habits: Array.isArray(raw.habits) ? raw.habits.map((h) => (h && typeof h === "object" ? { ...(h as object), schedule: { kind: "daily" } } : h)) : raw.habits,
    notes: Array.isArray(raw.notes) ? raw.notes.map((n) => (n && typeof n === "object" ? { ...(n as object), tags: [] } : n)) : raw.notes,
  }),
};

/** Gate raw input by version and run it forward through the migrations. */
export function migrate(raw: Record<string, unknown>): Record<string, unknown> | null {
  const v = typeof raw.version === "number" ? raw.version : Number.NaN;
  if (!Number.isInteger(v) || v < 1 || v > STATE_VERSION) {
    if (Number.isInteger(v) && v > STATE_VERSION) {
      console.warn(`zenith: data version ${v} is newer than this app understands (${STATE_VERSION}) — ignoring it`);
    }
    return null;
  }
  let data = raw;
  for (let from = v; from < STATE_VERSION; from++) {
    const step = MIGRATIONS[from];
    if (!step) return null; // no upgrade path — treat as unusable
    data = step(data);
  }
  return { ...data, version: STATE_VERSION };
}

/** Defensive parsing for data read from localStorage or imported from a file. */
export function normalize(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const migrated = migrate(raw as Record<string, unknown>);
  if (!migrated) return null;
  const p = migrated as { tasks?: unknown; projects?: unknown; habits?: unknown; notes?: unknown };
  if (!Array.isArray(p.tasks) || !Array.isArray(p.projects) || !Array.isArray(p.habits) || !Array.isArray(p.notes)) return null;

  const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
  const hex = (v: unknown, fallback: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);
  const dateOr = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const isoOr = (v: unknown) => (typeof v === "string" ? v : null);
  const prio = (v: unknown): Priority => (v === "low" || v === "high" ? v : "medium");
  const tags = (v: unknown): string[] =>
    Array.isArray(v)
      ? [...new Set(v.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter(Boolean))].slice(0, 8)
      : [];
  const now = new Date().toISOString();

  return {
    version: STATE_VERSION,
    projects: (p.projects as unknown[])
      .map((x) => x as { id?: unknown; name?: unknown; color?: unknown })
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({ id: x.id as string, name: str(x.name, "Untitled"), color: hex(x.color, "#4f46e5") })),
    tasks: (p.tasks as unknown[])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({
        id: x.id as string,
        title: str(x.title, "Untitled"),
        notes: str(x.notes),
        projectId: typeof x.projectId === "string" ? x.projectId : null,
        priority: prio(x.priority),
        dueDate: dateOr(x.dueDate),
        recurrence: isRecurrence(x.recurrence) ? x.recurrence : null,
        completed: x.completed === true,
        completedAt: isoOr(x.completedAt),
        createdAt: isoOr(x.createdAt) ?? now,
        updatedAt: isoOr(x.updatedAt) ?? now,
      })),
    habits: (p.habits as unknown[])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({
        id: x.id as string,
        name: str(x.name, "Habit"),
        icon: str(x.icon, "check"),
        color: hex(x.color, "#4f46e5"),
        createdAt: isoOr(x.createdAt) ?? now,
        completions: Array.isArray(x.completions)
          ? (x.completions as unknown[]).filter((c): c is string => typeof c === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c))
          : [],
        schedule: isHabitSchedule(x.schedule) ? x.schedule : { kind: "daily" },
      })),
    notes: (p.notes as unknown[])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({
        id: x.id as string,
        title: str(x.title, "Untitled"),
        body: str(x.body),
        pinned: x.pinned === true,
        tags: tags(x.tags),
        createdAt: isoOr(x.createdAt) ?? now,
        updatedAt: isoOr(x.updatedAt) ?? now,
      })),
  };
}

/** State is null until localStorage has been read; every other action waits for hydration. */
export function reducer(state: AppState | null, action: Action): AppState | null {
  if (action.type === "IMPORT") return action.state;
  if (!state) return state;
  const now = new Date().toISOString();
  switch (action.type) {
    case "ADD_TASK":
      return {
        ...state,
        tasks: [
          {
            id: uid(),
            title: action.title,
            notes: "",
            projectId: action.projectId,
            priority: action.priority,
            dueDate: action.dueDate,
            recurrence: action.recurrence,
            completed: false,
            completedAt: null,
            createdAt: now,
            updatedAt: now,
          },
          ...state.tasks,
        ],
      };
    case "UPDATE_TASK":
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.patch, updatedAt: now } : t)) };
    case "TOGGLE_TASK": {
      const done = state.tasks.find((t) => t.id === action.id);
      const tasks = state.tasks.map((t) =>
        t.id === action.id ? { ...t, completed: !t.completed, completedAt: t.completed ? null : now, updatedAt: now } : t
      );
      // Completing a recurring task spawns the next occurrence (kept open).
      if (done && !done.completed && done.recurrence) {
        const today = todayStr();
        const due = nextDueDate(done.dueDate ?? today, done.recurrence, today);
        tasks.unshift({ ...done, id: uid(), completed: false, completedAt: null, dueDate: due, createdAt: now, updatedAt: now });
      }
      return { ...state, tasks };
    }
    case "DELETE_TASK":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case "RESTORE_TASK":
      return { ...state, tasks: [action.task, ...state.tasks] };
    case "ADD_PROJECT":
      return { ...state, projects: [...state.projects, { id: uid(), name: action.name, color: action.color }] };
    case "DELETE_PROJECT":
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.id),
        tasks: state.tasks.map((t) => (t.projectId === action.id ? { ...t, projectId: null } : t)),
      };
    case "RESTORE_PROJECT":
      return { ...state, projects: [...state.projects, action.project] };
    case "ADD_HABIT":
      return {
        ...state,
        habits: [
          ...state.habits,
          { id: uid(), name: action.name, icon: action.icon, color: action.color, createdAt: now, completions: [], schedule: action.schedule ?? { kind: "daily" } },
        ],
      };
    case "UPDATE_HABIT":
      return { ...state, habits: state.habits.map((h) => (h.id === action.id ? { ...h, ...action.patch } : h)) };
    case "TOGGLE_HABIT_DAY":
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id !== action.id) return h;
          const has = h.completions.includes(action.date);
          return { ...h, completions: has ? h.completions.filter((c) => c !== action.date) : [...h.completions, action.date] };
        }),
      };
    case "DELETE_HABIT":
      return { ...state, habits: state.habits.filter((h) => h.id !== action.id) };
    case "RESTORE_HABIT":
      return { ...state, habits: [action.habit, ...state.habits] };
    case "ADD_NOTE":
      return {
        ...state,
        notes: [
          { id: action.id ?? uid(), title: action.title, body: action.body, pinned: false, tags: [], createdAt: now, updatedAt: now },
          ...state.notes,
        ],
      };
    case "UPDATE_NOTE":
      return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, ...action.patch, updatedAt: now } : n)) };
    case "DELETE_NOTE":
      return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };
    case "RESTORE_NOTE":
      return { ...state, notes: [action.note, ...state.notes] };
    case "CLEAR_ALL":
      return emptyState();
    case "RESET_SAMPLE":
      return seedState();
    default:
      return state;
  }
}
