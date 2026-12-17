import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate, normalize, reducer, STATE_VERSION, type Action } from "./state";
import { emptyState } from "./seed";
import type { AppState } from "./types";

// Freeze time so "today"-dependent assertions are deterministic.
const NOW = new Date(2026, 11, 16, 12, 0, 0);
const TODAY = "2026-12-16";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

function validState(): AppState {
  return {
    version: 2,
    projects: [{ id: "p1", name: "Work", color: "#2563eb" }],
    tasks: [
      {
        id: "t1",
        title: "Do the thing",
        notes: "with detail",
        projectId: "p1",
        priority: "high",
        dueDate: TODAY,
        recurrence: "monthly",
        completed: false,
        completedAt: null,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ],
    habits: [
      {
        id: "h1",
        name: "Read",
        icon: "book",
        color: "#ca8a04",
        createdAt: "2026-11-01T10:00:00.000Z",
        completions: [TODAY],
        schedule: { kind: "timesPerWeek", count: 3 },
      },
    ],
    notes: [
      { id: "n1", title: "Note", body: "hello", pinned: true, tags: ["work"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z" },
    ],
  };
}

describe("migrate", () => {
  it("accepts the current version", () => {
    expect(migrate({ version: STATE_VERSION })).toEqual({ version: STATE_VERSION });
  });

  it("upgrades a v1 document to v2 (habits gain a schedule, notes gain tags)", () => {
    const out = migrate({
      version: 1,
      habits: [{ id: "h1", completions: [TODAY] }, { id: "h2", completions: [] }, "garbage"],
      notes: [{ id: "n1", body: "x" }, null],
    }) as { habits: unknown[]; notes: unknown[]; version: number };
    expect(out.version).toBe(2);
    expect(out.habits).toEqual([
      { id: "h1", completions: [TODAY], schedule: { kind: "daily" } },
      { id: "h2", completions: [], schedule: { kind: "daily" } },
      "garbage",
    ]);
    expect(out.notes).toEqual([{ id: "n1", body: "x", tags: [] }, null]);
  });

  it("rejects data with no version", () => {
    expect(migrate({ tasks: [] })).toBeNull();
  });

  it("rejects a future version instead of guessing", () => {
    expect(migrate({ version: STATE_VERSION + 1 })).toBeNull();
  });

  it("rejects non-integer versions", () => {
    expect(migrate({ version: "1" })).toBeNull();
    expect(migrate({ version: 1.5 })).toBeNull();
  });
});

describe("normalize", () => {
  it("passes a valid state through with the current version", () => {
    const out = normalize(validState());
    expect(out).not.toBeNull();
    expect(out!.version).toBe(STATE_VERSION);
    expect(out!.tasks[0].recurrence).toBe("monthly");
  });

  it("normalizes a v1 document into a full v2 state", () => {
    const out = normalize({
      version: 1,
      projects: [],
      tasks: [],
      habits: [{ id: "h1", name: "Read", icon: "book", color: "#ca8a04", createdAt: "2026-11-01T10:00:00.000Z", completions: [TODAY] }],
      notes: [{ id: "n1", title: "Note", body: "x", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z" }],
    });
    expect(out!.version).toBe(2);
    expect(out!.habits[0].schedule).toEqual({ kind: "daily" });
    expect(out!.notes[0].tags).toEqual([]);
  });

  it("returns null for garbage input", () => {
    expect(normalize(null)).toBeNull();
    expect(normalize(undefined)).toBeNull();
    expect(normalize(42)).toBeNull();
    expect(normalize("hello")).toBeNull();
    expect(normalize([1, 2, 3])).toBeNull();
  });

  it("returns null when collections are missing or wrong", () => {
    expect(normalize({ version: 1, tasks: [], projects: [], habits: [] })).toBeNull(); // no notes
    expect(normalize({ version: 1, tasks: {}, projects: [], habits: [], notes: [] })).toBeNull();
  });

  it("repairs malformed fields", () => {
    const out = normalize({
      version: 2,
      projects: [
        { id: "p1", name: 123, color: "not-a-color" },
        { name: "no id — dropped" },
      ],
      tasks: [
        {
          id: "t1",
          title: null, // -> Untitled
          notes: 7, // -> ""
          projectId: 5, // -> null
          priority: "urgent", // -> medium
          dueDate: "16/12/2026", // -> null
          recurrence: "sometimes", // -> null
          completed: "yes", // -> false
          completedAt: null,
          createdAt: null, // -> now
          updatedAt: null, // -> now
        },
      ],
      habits: [
        {
          id: "h1",
          name: "Read",
          icon: "book",
          color: "#ca8a04",
          createdAt: "2026-11-01T10:00:00.000Z",
          completions: [TODAY, "not-a-date", 42, "2026-12-15"],
          schedule: { kind: "weekly", days: [0, 2, 2, 9, "x"] }, // invalid -> daily
        },
      ],
      notes: [{ id: "n1", title: "Note", body: "x", pinned: "true", tags: ["  keep ", 42, "keep", "", "drop"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z" }],
    });
    expect(out).not.toBeNull();
    expect(out!.projects).toHaveLength(1);
    expect(out!.projects[0]).toEqual({ id: "p1", name: "Untitled", color: "#4f46e5" });
    const t = out!.tasks[0];
    expect(t.title).toBe("Untitled");
    expect(t.notes).toBe("");
    expect(t.projectId).toBeNull();
    expect(t.priority).toBe("medium");
    expect(t.dueDate).toBeNull();
    expect(t.recurrence).toBeNull();
    expect(t.completed).toBe(false);
    expect(t.createdAt).toBeTruthy();
    expect(out!.habits[0].completions).toEqual([TODAY, "2026-12-15"]);
    expect(out!.habits[0].schedule).toEqual({ kind: "daily" });
    expect(out!.notes[0].pinned).toBe(false);
    expect(out!.notes[0].tags).toEqual(["keep", "drop"]);
  });

  it("keeps a valid recurrence value", () => {
    const s = validState();
    const out = normalize(s);
    expect(out!.tasks[0].recurrence).toBe("monthly");
  });

  it("keeps a valid schedule and repairs invalid tags", () => {
    const s = validState();
    const out = normalize(s);
    expect(out!.habits[0].schedule).toEqual({ kind: "timesPerWeek", count: 3 });
    expect(out!.notes[0].tags).toEqual(["work"]);
  });

  it("drops items without string ids", () => {
    const out = normalize({
      version: 2,
      projects: [],
      tasks: [{ id: "t1", title: "keep" }, { title: "no id" }, { id: 42, title: "numeric id" }],
      habits: [],
      notes: [],
    });
    expect(out!.tasks).toHaveLength(1);
    expect(out!.tasks[0].title).toBe("keep");
  });
});

describe("reducer", () => {
  // The reducer returns AppState | null (null before hydration); these cases always pass real state.
  const run = (state: AppState, action: Action): AppState => reducer(state, action)!;

  it("IMPORT replaces the whole state", () => {
    const s = run(emptyState(), { type: "IMPORT", state: validState() });
    expect(s.tasks).toHaveLength(1);
  });

  it("ADD_TASK prepends an open task with the given fields", () => {
    const s = run(emptyState(), {
      type: "ADD_TASK",
      title: "New",
      projectId: null,
      priority: "low",
      dueDate: TODAY,
      recurrence: "weekly",
    });
    expect(s.tasks[0].title).toBe("New");
    expect(s.tasks[0].recurrence).toBe("weekly");
    expect(s.tasks[0].completed).toBe(false);
  });

  it("TOGGLE_TASK marks completion", () => {
    const s = run(validState(), { type: "TOGGLE_TASK", id: "t1" });
    expect(s.tasks.find((t) => t.id === "t1")!.completed).toBe(true);
    expect(s.tasks.find((t) => t.id === "t1")!.completedAt).toBeTruthy();
  });

  it("TOGGLE_TASK on a recurring task spawns the next open occurrence", () => {
    const s = run(validState(), { type: "TOGGLE_TASK", id: "t1" }); // due today, monthly
    expect(s.tasks).toHaveLength(2);
    const spawned = s.tasks[0];
    expect(spawned.id).not.toBe("t1");
    expect(spawned.title).toBe("Do the thing");
    expect(spawned.completed).toBe(false);
    expect(spawned.dueDate).toBe("2027-01-16");
    expect(spawned.recurrence).toBe("monthly");
    expect(s.tasks.find((t) => t.id === "t1")!.completed).toBe(true);
  });

  it("TOGGLE_TASK on an overdue recurring task catches the next occurrence up to the future", () => {
    const base = validState();
    base.tasks[0].dueDate = "2026-10-10"; // over two months overdue, monthly
    const s = run(base, { type: "TOGGLE_TASK", id: "t1" });
    const spawned = s.tasks[0];
    expect(spawned.dueDate).toBe("2027-01-10");
  });

  it("TOGGLE_TASK off does not spawn anything", () => {
    const base = validState();
    base.tasks[0].completed = true;
    const s = run(base, { type: "TOGGLE_TASK", id: "t1" });
    expect(s.tasks).toHaveLength(1);
    expect(s.tasks[0].completed).toBe(false);
  });

  it("TOGGLE_TASK on a one-off task does not spawn", () => {
    const base = validState();
    base.tasks[0].recurrence = null;
    const s = run(base, { type: "TOGGLE_TASK", id: "t1" });
    expect(s.tasks).toHaveLength(1);
  });

  it("DELETE + RESTORE round-trips an item", () => {
    const withTask = validState();
    const deleted = run(withTask, { type: "DELETE_TASK", id: "t1" });
    expect(deleted.tasks).toHaveLength(0);
    const restored = run(deleted, { type: "RESTORE_TASK", task: withTask.tasks[0] });
    expect(restored.tasks).toHaveLength(1);
    expect(restored.tasks[0].title).toBe("Do the thing");
  });

  it("DELETE_PROJECT detaches its tasks but keeps them", () => {
    const s = run(validState(), { type: "DELETE_PROJECT", id: "p1" });
    expect(s.projects).toHaveLength(0);
    expect(s.tasks[0].projectId).toBeNull();
  });

  it("TOGGLE_HABIT_DAY adds and removes a completion", () => {
    const s1 = run(validState(), { type: "TOGGLE_HABIT_DAY", id: "h1", date: "2026-12-15" });
    expect(s1.habits[0].completions).toContain("2026-12-15");
    const s2 = run(s1, { type: "TOGGLE_HABIT_DAY", id: "h1", date: "2026-12-15" });
    expect(s2.habits[0].completions).not.toContain("2026-12-15");
  });

  it("CLEAR_ALL empties everything, RESET_SAMPLE reloads sample content", () => {
    const cleared = run(validState(), { type: "CLEAR_ALL" });
    expect(cleared.tasks).toHaveLength(0);
    expect(cleared.version).toBe(STATE_VERSION);
    const seeded = run(cleared, { type: "RESET_SAMPLE" });
    expect(seeded.tasks.length).toBeGreaterThan(0);
    expect(seeded.version).toBe(STATE_VERSION);
  });

  it("ignores unknown actions", () => {
    const s = validState();
    expect(run(s, { type: "NOPE" } as unknown as Action)).toBe(s);
  });

  it("holds a null state until IMPORT hydrates it", () => {
    expect(reducer(null, { type: "ADD_TASK", title: "x", projectId: null, priority: "low", dueDate: null, recurrence: null })).toBeNull();
    expect(reducer(null, { type: "IMPORT", state: validState() })).not.toBeNull();
  });
});
