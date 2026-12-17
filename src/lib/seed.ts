import { addDays, toDateStr, todayStr } from "./date";
import { STATE_VERSION } from "./types";
import type { AppState, Habit, Note, Task } from "./types";

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isoDaysAgo(days: number, hour = 10): string {
  const d = addDays(new Date(), days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

/** Starter content shown on first visit — clear or reset it from Settings. */
export function seedState(): AppState {
  const t = todayStr();
  const d = (n: number) => toDateStr(addDays(new Date(), n));
  const now = new Date().toISOString();

  const projects = [
    { id: "p-work", name: "Work", color: "#2563eb" },
    { id: "p-personal", name: "Personal", color: "#059669" },
    { id: "p-learning", name: "Learning", color: "#7c3aed" },
    { id: "p-health", name: "Health", color: "#e11d48" },
  ];

  const tasks: Task[] = [
    { id: uid(), title: "Book dentist appointment", notes: "", projectId: "p-health", priority: "medium", dueDate: d(-2), recurrence: null, completed: false, completedAt: null, createdAt: isoDaysAgo(-5), updatedAt: isoDaysAgo(-2) },
    { id: uid(), title: "Pay the electricity bill", notes: "", projectId: "p-personal", priority: "high", dueDate: t, recurrence: "monthly", completed: false, completedAt: null, createdAt: isoDaysAgo(-3), updatedAt: now },
    { id: uid(), title: "Finish quarterly goals draft", notes: "Cover Q1 targets and the migration plan.", projectId: "p-work", priority: "high", dueDate: t, recurrence: null, completed: false, completedAt: null, createdAt: isoDaysAgo(-1), updatedAt: now },
    { id: uid(), title: "Reply to Priya about the weekend plan", notes: "", projectId: "p-personal", priority: "medium", dueDate: t, recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "30 min treadmill run", notes: "", projectId: "p-health", priority: "low", dueDate: t, recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "Prepare notes for the 1:1 with Arjun", notes: "", projectId: "p-work", priority: "medium", dueDate: d(1), recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "Ship v0.3 of the side project", notes: "Auth flow + empty states.", projectId: "p-personal", priority: "high", dueDate: d(3), recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "Design review with the team", notes: "", projectId: "p-work", priority: "medium", dueDate: d(5), recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "Brainstorm ideas for the blog redesign", notes: "", projectId: "p-personal", priority: "low", dueDate: null, recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "Read Designing Data-Intensive Applications, ch. 5", notes: "", projectId: "p-learning", priority: "low", dueDate: null, recurrence: null, completed: false, completedAt: null, createdAt: now, updatedAt: now },
    { id: uid(), title: "Set up automated backups", notes: "", projectId: "p-personal", priority: "medium", dueDate: d(-1), recurrence: null, completed: true, completedAt: isoDaysAgo(-1, 18), createdAt: isoDaysAgo(-6), updatedAt: isoDaysAgo(-1, 18) },
    { id: uid(), title: "Water the plants", notes: "", projectId: "p-personal", priority: "low", dueDate: t, recurrence: null, completed: true, completedAt: isoDaysAgo(0, 12), createdAt: now, updatedAt: isoDaysAgo(0, 12) },
  ];

  const habits: Habit[] = [
    { id: uid(), name: "Drink 8 glasses of water", icon: "droplet", color: "#0891b2", createdAt: isoDaysAgo(-30), completions: [d(-5), d(-4), d(-3), d(-2), d(-1), t], schedule: { kind: "daily" } },
    { id: uid(), name: "Read 20 pages", icon: "book", color: "#ca8a04", createdAt: isoDaysAgo(-30), completions: [d(-3), d(-2), d(-1), t], schedule: { kind: "daily" } },
    { id: uid(), name: "Stretch break", icon: "activity", color: "#059669", createdAt: isoDaysAgo(-30), completions: [d(-6), d(-4), d(-2), d(-1)], schedule: { kind: "weekly", days: [0, 2, 4] } },
    { id: uid(), name: "Journal before bed", icon: "moon", color: "#7c3aed", createdAt: isoDaysAgo(-30), completions: [d(-2), d(-1), t], schedule: { kind: "timesPerWeek", count: 5 } },
  ];

  const notes: Note[] = [
    {
      id: uid(),
      title: "Welcome to Zenith",
      pinned: true,
      tags: ["getting-started"],
      body: "Everything here lives in **your browser** — no account, no sync.\n\n## The basics\n\n- Add tasks from the dashboard or the Tasks page\n- Track habits and build streaks\n- Capture quick thoughts in Notes — with `markdown` and #tags\n\n> Tip: press `⌘K` anywhere for the command palette.\n\nUse Settings to export a backup or clear this sample data.",
      createdAt: isoDaysAgo(-1, 20),
      updatedAt: isoDaysAgo(-1, 20),
    },
    {
      id: uid(),
      title: "Reading list 2027",
      pinned: false,
      tags: ["books"],
      body: "1. Designing Data-Intensive Applications — in progress\n2. Thinking in Systems\n3. The Pragmatic Programmer (re-read)\n4. Atomic Habits",
      createdAt: isoDaysAgo(-4),
      updatedAt: isoDaysAgo(-2, 15),
    },
    {
      id: uid(),
      title: "Retro takeaways",
      pinned: false,
      tags: ["work", "team"],
      body: "- Ship smaller slices, more often\n- Cut recurring meeting time by 20%\n- Write the changelog before the code",
      createdAt: isoDaysAgo(-6),
      updatedAt: isoDaysAgo(-3, 11),
    },
  ];

  return { version: STATE_VERSION, projects, tasks, habits, notes };
}

export function emptyState(): AppState {
  return { version: STATE_VERSION, projects: [], tasks: [], habits: [], notes: [] };
}
