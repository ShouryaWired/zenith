import { addDays, parseDate, startOfWeek, toDateStr } from "./date";
import type { Habit, HabitSchedule } from "./types";

/** Monday-based day index: 0 = Monday … 6 = Sunday. */
export function dowIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

function scheduleOf(h: Habit): HabitSchedule {
  return h.schedule ?? { kind: "daily" };
}

/**
 * Completions as a Set with anything dated after today removed. A device clock
 * that was rolled back can leave "future" entries behind; they must not
 * inflate streaks or rates.
 */
function doneUpTo(h: Habit, today: string): Set<string> {
  const set = new Set<string>();
  for (const c of h.completions) if (c <= today) set.add(c);
  return set;
}

/** Is the habit meant to happen on this YYYY-MM-DD? (timesPerWeek habits have no fixed days.) */
export function isScheduledOn(h: Habit, ds: string): boolean {
  const s = scheduleOf(h);
  if (s.kind === "daily") return true;
  if (s.kind === "weekly") return s.days.includes(dowIndex(parseDate(ds)));
  return false;
}

function nextScheduled(s: HabitSchedule, ds: string): string {
  let d = parseDate(ds);
  do {
    d = addDays(d, 1);
  } while (s.kind === "weekly" && !s.days.includes(dowIndex(d)));
  return toDateStr(d);
}

/** Completions inside a Monday-start week (as an array of its 7 days), past-only. */
function weekCount(done: Set<string>, weekStart: Date): number {
  let n = 0;
  for (let i = 0; i < 7; i++) if (done.has(toDateStr(addDays(weekStart, i)))) n++;
  return n;
}

/** Consecutive weeks (incl. current, with the same grace as daily streaks) meeting a times-per-week target. */
function weekStreak(h: Habit, target: number): number {
  const done = doneUpTo(h, toDateStr(new Date()));
  let streak = 0;
  for (let w = 0; w < 520; w++) {
    const start = startOfWeek(addDays(new Date(), -7 * w));
    if (weekCount(done, start) >= target) streak++;
    else if (w === 0) continue; // current week still in progress — don't break the streak yet
    else break;
  }
  return streak;
}

/**
 * Consecutive days ending today (or yesterday, so a streak survives until midnight).
 * Schedule-aware: for weekly habits only scheduled days count, unscheduled days
 * are neutral; timesPerWeek habits count consecutive qualifying weeks instead.
 */
export function currentStreak(h: Habit): number {
  const s = scheduleOf(h);
  if (s.kind === "timesPerWeek") return weekStreak(h, s.count);
  const done = doneUpTo(h, toDateStr(new Date()));
  let streak = 0;
  for (let i = 0; i < 3660; i++) {
    const ds = toDateStr(addDays(new Date(), -i));
    if (s.kind === "weekly" && !s.days.includes(dowIndex(parseDate(ds)))) continue; // not scheduled — skip
    if (done.has(ds)) streak++;
    else if (i === 0) continue; // today isn't done yet — grace until midnight
    else break;
  }
  return streak;
}

export function bestStreak(h: Habit): number {
  const s = scheduleOf(h);
  const done = doneUpTo(h, toDateStr(new Date()));
  const dates = [...done].sort();
  if (dates.length === 0) return 0;

  if (s.kind === "timesPerWeek") {
    // Longest run of consecutive Monday-start weeks hitting the target.
    let best = 0;
    let run = 0;
    for (let w = startOfWeek(parseDate(dates[0])); w <= new Date(); w = addDays(w, 7)) {
      if (weekCount(done, w) >= s.count) {
        run++;
        best = Math.max(best, run);
      } else {
        run = 0;
      }
    }
    return best;
  }

  // Daily / specific days: longest run of consecutive *scheduled* days done.
  // Walk the sorted done dates; the run continues only when the next done date
  // is exactly the next scheduled day (no scheduled day missed in between).
  let best = 1;
  let run = 1;
  let cursor = nextScheduled(s, dates[0]);
  for (let i = 1; i < dates.length; i++) {
    run = dates[i] === cursor ? run + 1 : 1;
    cursor = nextScheduled(s, dates[i]);
    best = Math.max(best, run);
  }
  return best;
}

/**
 * Percentage of completed days over the last N days, including today.
 * For weekly habits only scheduled days count; for timesPerWeek the rate is
 * measured against the expected count/7 per day.
 */
export function completionRate(h: Habit, days: number): number {
  const s = scheduleOf(h);
  const done = doneUpTo(h, toDateStr(new Date()));
  if (s.kind === "timesPerWeek") {
    let doneN = 0;
    for (let i = 0; i < days; i++) if (done.has(toDateStr(addDays(new Date(), -i)))) doneN++;
    const expected = (s.count / 7) * days;
    return expected <= 0 ? 0 : Math.min(100, Math.round((doneN / expected) * 100));
  }
  let doneN = 0;
  let total = 0;
  for (let i = 0; i < days; i++) {
    const ds = toDateStr(addDays(new Date(), -i));
    if (s.kind === "weekly" && !s.days.includes(dowIndex(parseDate(ds)))) continue;
    total++;
    if (done.has(ds)) doneN++;
  }
  return total === 0 ? 0 : Math.round((doneN / total) * 100);
}

export function habitDoneToday(h: Habit): boolean {
  return h.completions.includes(toDateStr(new Date()));
}

/** Unit for a streak number — timesPerWeek habits streak in whole weeks. */
export function streakUnit(h: Habit): "day" | "week" {
  return scheduleOf(h).kind === "timesPerWeek" ? "week" : "day";
}

/** How many days were completed inside a displayed week (Mon–Sun), up to today. */
export function doneInWeek(h: Habit, week: Date[], today: string): number {
  const set = new Set(week.map(toDateStr));
  let n = 0;
  for (const c of h.completions) if (set.has(c) && c <= today) n++;
  return n;
}

/** The week's target for the "x/y this week" counter. */
export function weekTarget(h: Habit, week: Date[]): number {
  const s = scheduleOf(h);
  if (s.kind === "timesPerWeek") return s.count;
  if (s.kind === "weekly") return week.filter((d) => s.days.includes(dowIndex(d))).length;
  return 7;
}

/** Short human label for a schedule. */
export function scheduleLabel(h: Habit): string {
  const s = scheduleOf(h);
  if (s.kind === "daily") return "Every day";
  if (s.kind === "timesPerWeek") return `${s.count}× per week`;
  const NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return [...s.days].sort((a, b) => a - b).map((d) => NAMES[d]).join(" · ");
}
