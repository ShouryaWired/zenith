"use client";

import Link from "next/link";
import { AddTaskForm, TaskRow } from "@/components/tasks";
import { Icon, type IconName } from "@/components/icons";
import { EmptyState, PageLoading } from "@/components/ui";
import { fmtTodayFull, greeting, relativeTime, todayStr } from "@/lib/date";
import { currentStreak, habitDoneToday } from "@/lib/habits";
import { useStore } from "@/lib/store";

function StatCard({ label, value, sub, progress }: { label: string; value: string; sub?: string; progress?: number }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="text-xs font-medium text-zinc-400">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tracking-tight text-zinc-900">{value}</span>
        {sub && <span className="text-xs text-zinc-400">{sub}</span>}
      </div>
      {progress !== undefined && (
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { state, dispatch, hydrated } = useStore();

  if (!hydrated) return <PageLoading />;

  const t = todayStr();

  const overdue = state.tasks.filter((x) => !x.completed && x.dueDate && x.dueDate < t);
  const todayOpen = state.tasks.filter((x) => !x.completed && x.dueDate === t);
  const doneToday = state.tasks.filter((x) => x.completed && (x.completedAt ?? "").slice(0, 10) === t);
  const habitsDone = state.habits.filter(habitDoneToday);
  const weekCompleted = state.tasks.filter(
    (x) => x.completed && x.completedAt && new Date(x.completedAt).getTime() > Date.now() - 7 * 86_400_000
  );
  const topStreak = state.habits.reduce((m, h) => Math.max(m, currentStreak(h)), 0);
  const recentNotes = [...state.notes]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);
  const dueTotal = overdue.length + todayOpen.length + doneToday.length;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{greeting()}.</h1>
      <p className="mt-1 text-sm text-zinc-500">{fmtTodayFull()}</p>

      <div className="mt-6">
        <AddTaskForm defaultDue={t} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Tasks due"
          value={String(overdue.length + todayOpen.length)}
          sub={`+${doneToday.length} done`}
          progress={dueTotal > 0 ? doneToday.length / dueTotal : 0}
        />
        <StatCard
          label="Habits today"
          value={`${habitsDone.length}/${state.habits.length}`}
          progress={state.habits.length > 0 ? habitsDone.length / state.habits.length : 0}
        />
        <StatCard label="Done this week" value={String(weekCompleted.length)} />
        <StatCard label="Best streak" value={topStreak > 0 ? `${topStreak}d` : "—"} sub={topStreak > 0 ? "keep it going" : undefined} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-800">Today&apos;s plan</h2>
            <Link href="/tasks" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              All tasks →
            </Link>
          </div>
          {overdue.length + todayOpen.length === 0 ? (
            <EmptyState
              icon="sparkles"
              title={doneToday.length > 0 ? "All done for today" : "Nothing due today"}
              hint={doneToday.length > 0 ? `You completed ${doneToday.length} task${doneToday.length === 1 ? "" : "s"} today.` : "Add one above or enjoy the calm."}
            />
          ) : (
            <div className="rounded-xl border border-zinc-200 bg-white px-4">
              {overdue.length > 0 && (
                <>
                  <p className="pt-3 text-[11px] font-semibold uppercase tracking-wider text-rose-500">Overdue</p>
                  {overdue.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </>
              )}
              {todayOpen.length > 0 && (
                <>
                  {overdue.length > 0 && <div className="border-t border-zinc-100" />}
                  <p className="pt-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Today</p>
                  {todayOpen.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </>
              )}
            </div>
          )}
        </section>

        <section className="space-y-8">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-zinc-800">Habits</h2>
              <Link href="/habits" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                All →
              </Link>
            </div>
            {state.habits.length === 0 ? (
              <EmptyState icon="repeat" title="No habits yet" hint="Build a streak on the Habits page." />
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-white p-2">
                {state.habits.map((h) => {
                  const done = habitDoneToday(h);
                  const streak = currentStreak(h);
                  return (
                    <div key={h.id} className="flex items-center gap-3 rounded-lg px-2 py-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${h.color}1A`, color: h.color }}
                      >
                        <Icon name={h.icon as IconName} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-zinc-700">{h.name}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                          <Icon name="flame" className="h-3 w-3" />
                          {streak} day{streak === 1 ? "" : "s"}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: "TOGGLE_HABIT_DAY", id: h.id, date: t })}
                        aria-label={done ? `Mark ${h.name} as not done` : `Mark ${h.name} as done`}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          done ? "border-transparent text-white" : "border-zinc-200 text-zinc-300 hover:border-indigo-400"
                        }`}
                        style={done ? { backgroundColor: h.color } : undefined}
                      >
                        <Icon name="check" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-zinc-800">Notes</h2>
              <Link href="/notes" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                All →
              </Link>
            </div>
            {recentNotes.length === 0 ? (
              <EmptyState icon="note" title="No notes yet" hint="Capture thoughts on the Notes page." />
            ) : (
              <div className="space-y-2">
                {recentNotes.map((n) => (
                  <Link
                    key={n.id}
                    href="/notes"
                    className="block rounded-xl border border-zinc-200 bg-white px-3.5 py-3 transition-colors hover:border-zinc-300"
                  >
                    <div className="flex items-center gap-2">
                      {n.pinned && <Icon name="bookmark" className="h-3 w-3 shrink-0 text-indigo-500" />}
                      <span className="truncate text-sm font-medium text-zinc-800">{n.title || "Untitled"}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 whitespace-pre-wrap text-xs text-zinc-400">{n.body || "Empty note"}</p>
                    <p className="mt-1 text-[11px] text-zinc-300">{relativeTime(n.updatedAt)}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
