import { addDays, parseDate, toDateStr } from "./date";
import type { Recurrence } from "./types";

const VALUES: readonly string[] = ["daily", "weekly", "monthly"];

export function isRecurrence(v: unknown): v is Recurrence {
  return typeof v === "string" && VALUES.includes(v);
}

export function recurrenceLabel(r: Recurrence): string {
  return { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[r];
}

function daysInMonth(year: number, month: number): number {
  // month is 0-based; day 0 of the next month is the last day of this one
  return new Date(year, month + 1, 0).getDate();
}

/** Advance one interval. Monthly keeps the day-of-month, clamped at month ends (Jan 31 -> Feb 28). */
export function addInterval(d: Date, r: Recurrence): Date {
  if (r === "daily") return addDays(d, 1);
  if (r === "weekly") return addDays(d, 7);
  const day = d.getDate();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  next.setDate(Math.min(day, daysInMonth(next.getFullYear(), next.getMonth())));
  return next;
}

/**
 * Next occurrence after the one being completed.
 * Always advances at least one interval from `from` (the completed occurrence),
 * then keeps advancing while it would still land on or before today, so a task
 * that sat overdue for weeks does not immediately come back due in the past.
 */
export function nextDueDate(from: string, r: Recurrence, today: string): string {
  const start = /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : today;
  let d = addInterval(parseDate(start), r);
  let guard = 0;
  while (toDateStr(d) <= today && guard++ < 1000) d = addInterval(d, r);
  return toDateStr(d);
}
