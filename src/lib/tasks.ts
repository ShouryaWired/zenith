import type { Task } from "./types";

/** How many tasks were completed in the last 7 days. */
export function completedThisWeek(tasks: Task[]): number {
  const cutoff = Date.now() - 7 * 86_400_000;
  return tasks.filter((x) => x.completed && x.completedAt && new Date(x.completedAt).getTime() > cutoff).length;
}

/** Completed tasks per Monday-start week, oldest first; the current week is last. */
export function weeklyCompletions(tasks: Task[], weeks: number): { label: string; count: number; current: boolean }[] {
  const out: { label: string; count: number; current: boolean }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (((start.getDay() + 6) % 7) + 7 * i));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const count = tasks.filter((x) => {
      if (!x.completed || !x.completedAt) return false;
      const at = new Date(x.completedAt).getTime();
      return at >= start.getTime() && at < end.getTime();
    }).length;
    out.push({ label: i === 0 ? "This wk" : i === 1 ? "Last wk" : `${i}w ago`, count, current: i === 0 });
  }
  return out;
}
