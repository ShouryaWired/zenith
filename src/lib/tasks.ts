import type { Task } from "./types";

/** How many tasks were completed in the last 7 days. */
export function completedThisWeek(tasks: Task[]): number {
  const cutoff = Date.now() - 7 * 86_400_000;
  return tasks.filter((x) => x.completed && x.completedAt && new Date(x.completedAt).getTime() > cutoff).length;
}
