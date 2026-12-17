import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bestStreak, completionRate, currentStreak, habitDoneToday } from "./habits";
import { addDays, toDateStr } from "./date";
import type { Habit } from "./types";

// Freeze time: Wednesday, December 16, 2026.
const NOW = new Date(2026, 11, 16, 12, 0, 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

const d = (offset: number) => toDateStr(addDays(NOW, offset));

function habit(completions: string[]): Habit {
  return { id: "h1", name: "Test habit", icon: "check", color: "#4f46e5", createdAt: "2026-01-01T00:00:00.000Z", completions };
}

describe("currentStreak", () => {
  it("counts today plus consecutive days back", () => {
    expect(currentStreak(habit([d(0), d(-1), d(-2)]))).toBe(3);
  });

  it("keeps the streak alive when today is not done yet (survives until midnight)", () => {
    expect(currentStreak(habit([d(-1), d(-2)]))).toBe(2);
  });

  it("breaks on a gap before today", () => {
    expect(currentStreak(habit([d(0), d(-2)]))).toBe(1);
  });

  it("counts zero with no completions", () => {
    expect(currentStreak(habit([]))).toBe(0);
  });

  it("crosses a month boundary", () => {
    // Aug 1 today; done Jul 29-31 and Aug 1.
    vi.setSystemTime(new Date(2026, 7, 1, 12, 0, 0));
    const jul = (n: number) => `2026-07-${String(n).padStart(2, "0")}`;
    expect(currentStreak(habit(["2026-08-01", jul(31), jul(30), jul(29)]))).toBe(4);
  });

  it("ignores duplicate entries", () => {
    expect(currentStreak(habit([d(0), d(0), d(-1)]))).toBe(2);
  });
});

describe("bestStreak", () => {
  it("finds the longest run across gaps", () => {
    expect(bestStreak(habit(["2026-01-01", "2026-01-02", "2026-01-04", "2026-01-05", "2026-01-06"]))).toBe(3);
  });

  it("returns 0 for no completions and 1 for a single day", () => {
    expect(bestStreak(habit([]))).toBe(0);
    expect(bestStreak(habit(["2026-01-01"]))).toBe(1);
  });

  it("counts runs of length one", () => {
    expect(bestStreak(habit(["2026-01-01", "2026-01-03"]))).toBe(1);
  });
});

describe("completionRate", () => {
  it("computes the percentage over the window including today", () => {
    // 30-day window, 3 done including today -> 10%
    expect(completionRate(habit([d(0), d(-1), d(-10)]), 30)).toBe(10);
  });

  it("counts only days inside the window", () => {
    expect(completionRate(habit([d(0), d(-29), d(-30), d(-40)]), 30)).toBe(7); // 2 of 30, rounded
  });

  it("handles a perfect window", () => {
    expect(completionRate(habit([d(0), d(-1)]), 2)).toBe(100);
  });
});

describe("habitDoneToday", () => {
  it("checks today's date string", () => {
    expect(habitDoneToday(habit([d(0)]))).toBe(true);
    expect(habitDoneToday(habit([d(-1)]))).toBe(false);
  });
});
