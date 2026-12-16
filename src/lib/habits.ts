import { addDays, toDateStr } from "./date";
import type { Habit } from "./types";

/** Consecutive days ending today (or yesterday, so a streak survives until midnight). */
export function currentStreak(h: Habit): number {
  const set = new Set(h.completions);
  const today = new Date();
  let streak = 0;
  if (set.has(toDateStr(today))) streak++;
  let d = addDays(today, -1);
  while (set.has(toDateStr(d))) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
}

export function bestStreak(h: Habit): number {
  const dates = [...new Set(h.completions)].sort();
  if (dates.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1] + "T00:00:00").getTime();
    const cur = new Date(dates[i] + "T00:00:00").getTime();
    run = Math.round((cur - prev) / 86_400_000) === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

/** Percentage of completed days over the last N days, including today. */
export function completionRate(h: Habit, days: number): number {
  const set = new Set(h.completions);
  let done = 0;
  for (let i = 0; i < days; i++) {
    if (set.has(toDateStr(addDays(new Date(), -i)))) done++;
  }
  return Math.round((done / days) * 100);
}

export function habitDoneToday(h: Habit): boolean {
  return h.completions.includes(toDateStr(new Date()));
}
