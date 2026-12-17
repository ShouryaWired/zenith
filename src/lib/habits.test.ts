import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bestStreak, completionRate, currentStreak, doneInWeek, habitDoneToday, isScheduledOn, scheduleLabel, streakUnit, weekTarget } from "./habits";
import { addDays, toDateStr } from "./date";
import type { Habit, HabitSchedule } from "./types";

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

function habit(completions: string[], schedule: HabitSchedule = { kind: "daily" }): Habit {
  return { id: "h1", name: "Test habit", icon: "check", color: "#4f46e5", createdAt: "2026-01-01T00:00:00.000Z", completions, schedule };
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

  it("ignores completions dated in the future (rolled-back clock)", () => {
    expect(currentStreak(habit([d(0), d(1), d(2)]))).toBe(1);
    expect(currentStreak(habit([d(-1), d(2)]))).toBe(1);
  });
});

describe("currentStreak with a weekly schedule", () => {
  // Dec 16 2026 is a Wednesday. Mon/Tue of this week: Dec 14 (d-2), Dec 15 (d-1).
  const monWed: HabitSchedule = { kind: "weekly", days: [0, 2] };

  it("counts consecutive scheduled days and skips unscheduled ones", () => {
    // Done Mon + Wed; Tuesday isn't scheduled so it doesn't break the run.
    expect(currentStreak(habit([d(0), d(-1), d(-2)], { ...monWed }))).toBe(2);
  });

  it("a missed scheduled day breaks the streak", () => {
    // Done this Wed + last Mon, missed last Wed (d-7).
    expect(currentStreak(habit([d(0), d(-9)], { ...monWed }))).toBe(1);
  });

  it("gives today grace when today is scheduled but not done yet", () => {
    expect(currentStreak(habit([d(-2), d(-7)], { ...monWed }))).toBe(2);
  });

  it("does not break on an unscheduled today that isn't done", () => {
    // Schedule excludes today; done previous scheduled day only.
    const friOnly: HabitSchedule = { kind: "weekly", days: [4] };
    expect(currentStreak(habit([d(-5)], { ...friOnly }))).toBe(1);
  });
});

describe("currentStreak with a timesPerWeek schedule", () => {
  it("counts consecutive weeks meeting the target", () => {
    // Target 3/week: 3 done this week (Dec 14-16) and 3 last week (Dec 11-13) -> 2 week streak.
    expect(currentStreak(habit([d(0), d(-1), d(-2), d(-3), d(-4), d(-5)], { kind: "timesPerWeek", count: 3 }))).toBe(2);
  });

  it("gives the current week grace when the target isn't met yet", () => {
    // 2 done this week (target 3), 3 last week -> streak is 1 (last week).
    expect(currentStreak(habit([d(0), d(-1), d(-3), d(-4), d(-5)], { kind: "timesPerWeek", count: 3 }))).toBe(1);
  });

  it("breaks on a week below target", () => {
    // This week 2/2 met; last week 0 -> streak stops at 1 despite older qualifying weeks.
    expect(currentStreak(habit([d(0), d(-1), d(-17), d(-18)], { kind: "timesPerWeek", count: 2 }))).toBe(1);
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

  it("for weekly schedules only counts runs over scheduled days", () => {
    // Mon/Wed/Fri habit: Mon, Wed, Fri of week 1 + Mon of week 2 = 4 scheduled days in a row.
    const mwf: HabitSchedule = { kind: "weekly", days: [0, 2, 4] };
    expect(bestStreak(habit(["2026-12-07", "2026-12-09", "2026-12-11", "2026-12-14"], { ...mwf }))).toBe(4);
    // Missed Wed -> run resets: Fri (11) + next Mon (14) = 2.
    expect(bestStreak(habit(["2026-12-07", "2026-12-11", "2026-12-14"], { ...mwf }))).toBe(2);
  });

  it("for timesPerWeek counts consecutive qualifying weeks", () => {
    const count3: HabitSchedule = { kind: "timesPerWeek", count: 3 };
    // Weeks: this (3 done), -1 (3), -2 (1), -3 (3) -> best 2.
    expect(bestStreak(habit([d(0), d(-1), d(-2), d(-3), d(-4), d(-5), d(-10), d(-17), d(-18), d(-19)], { ...count3 }))).toBe(2);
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

  it("ignores future completions (rolled-back clock)", () => {
    // 1 real day done + 2 bogus future days inside the window.
    expect(completionRate(habit([d(0), d(1), d(2)]), 3)).toBe(33);
  });

  it("for weekly schedules measures only scheduled days", () => {
    // Window of 7 days (Dec 10-16: Thu..Wed). Mon/Wed habit -> scheduled days: Mon 14, Wed 16, Wed 9? No — window starts Dec 10 (Thu). Scheduled: Sat? none. Mon 14, Tue? no. Wed 16 and Wed? Dec 10 is Thu, so Wed Dec 16 + Mon Dec 14 = 2 scheduled; 1 done.
    const rate = completionRate(habit([d(0)], { kind: "weekly", days: [0, 2] }), 7);
    expect(rate).toBe(50);
  });

  it("for timesPerWeek measures against the expected count", () => {
    // Target 3/week over 7 days = expected 3; 3 done -> 100%.
    expect(completionRate(habit([d(0), d(-1), d(-2)], { kind: "timesPerWeek", count: 3 }), 7)).toBe(100);
    // 6 done over 14 days (expected 6) -> 100%.
    expect(completionRate(habit([d(0), d(-1), d(-2), d(-3), d(-4), d(-5)], { kind: "timesPerWeek", count: 3 }), 14)).toBe(100);
  });
});

describe("habitDoneToday", () => {
  it("checks today's date string", () => {
    expect(habitDoneToday(habit([d(0)]))).toBe(true);
    expect(habitDoneToday(habit([d(-1)]))).toBe(false);
  });
});

describe("schedule helpers", () => {
  it("isScheduledOn reflects the schedule", () => {
    const mwf = habit([], { kind: "weekly", days: [0, 2, 4] });
    expect(isScheduledOn(mwf, "2026-12-14")).toBe(true); // Monday
    expect(isScheduledOn(mwf, "2026-12-15")).toBe(false); // Tuesday
    expect(isScheduledOn(habit([]), "2026-12-16")).toBe(true); // daily
  });

  it("scheduleLabel describes each kind", () => {
    expect(scheduleLabel(habit([]))).toBe("Every day");
    expect(scheduleLabel(habit([], { kind: "weekly", days: [4, 0, 2] }))).toBe("Mon · Wed · Fri");
    expect(scheduleLabel(habit([], { kind: "timesPerWeek", count: 3 }))).toBe("3× per week");
  });

  it("streakUnit switches to weeks for timesPerWeek habits", () => {
    expect(streakUnit(habit([]))).toBe("day");
    expect(streakUnit(habit([], { kind: "timesPerWeek", count: 5 }))).toBe("week");
  });

  it("weekTarget returns the weekly quota", () => {
    const week = Array.from({ length: 7 }, (_, i) => addDays(new Date(2026, 11, 14), i)); // Mon Dec 14 - Sun Dec 20
    expect(weekTarget(habit([]), week)).toBe(7);
    expect(weekTarget(habit([], { kind: "weekly", days: [0, 2, 4] }), week)).toBe(3);
    expect(weekTarget(habit([], { kind: "timesPerWeek", count: 4 }), week)).toBe(4);
  });

  it("doneInWeek counts completions within the displayed week", () => {
    const week = Array.from({ length: 7 }, (_, i) => addDays(new Date(2026, 11, 14), i));
    expect(doneInWeek(habit([d(0), d(-1), d(-9)]), week, d(0))).toBe(2);
  });
});
