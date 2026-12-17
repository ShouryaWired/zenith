"use client";

import React from "react";
import { Icon, type IconName } from "@/components/icons";
import { EmptyState, PageLoading, StatCard } from "@/components/ui";
import { todayStr } from "@/lib/date";
import { bestStreak, completionRate, currentStreak, scheduleLabel, streakUnit } from "@/lib/habits";
import { weeklyCompletions } from "@/lib/tasks";
import { useStore } from "@/lib/store";

const WEEKS = 8;

export default function InsightsPage() {
  const { state, hydrated } = useStore();
  if (!hydrated) return <PageLoading />;

  const t = todayStr();
  const weeks = weeklyCompletions(state.tasks, WEEKS);
  const maxWeek = Math.max(1, ...weeks.map((w) => w.count));
  const thisWeek = weeks[weeks.length - 1]?.count ?? 0;
  const lastWeek = weeks[weeks.length - 2]?.count ?? 0;
  const trend = thisWeek - lastWeek;

  const openTasks = state.tasks.filter((x) => !x.completed).length;
  const doneTasks = state.tasks.filter((x) => x.completed).length;
  const habitsSorted = [...state.habits].sort((a, b) => currentStreak(b) - currentStreak(a));

  const hasData = state.tasks.length > 0 || state.habits.length > 0 || state.notes.length > 0;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Insights</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">How your weeks are actually going.</p>

      {!hasData ? (
        <div className="mt-6">
          <EmptyState icon="chart" title="Nothing to see yet" hint="Add a few tasks or habits and check back here." />
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Done this week" value={String(thisWeek)} sub={trend === 0 ? "same as last week" : trend > 0 ? `+${trend} vs last week` : `${trend} vs last week`} />
            <StatCard label="Done last week" value={String(lastWeek)} />
            <StatCard label="Open tasks" value={String(openTasks)} sub={`${doneTasks} all-time`} />
            <StatCard label="Notes captured" value={String(state.notes.length)} />
          </div>

          <section className="mt-8">
            <h2 className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-100">Tasks completed — last {WEEKS} weeks</h2>
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex h-44 items-end gap-2 sm:gap-3">
                {weeks.map((w, i) => (
                  <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-[11px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">{w.count}</span>
                    <div
                      role="img"
                      aria-label={`${w.count} tasks completed ${w.label.toLowerCase()}`}
                      className={`w-full rounded-md transition-colors ${
                        w.current
                          ? "bg-indigo-600 dark:bg-indigo-500"
                          : "bg-indigo-600/70 hover:bg-indigo-600 dark:bg-indigo-500/60 dark:hover:bg-indigo-500"
                      }`}
                      style={{ height: `${Math.max(4, (w.count / maxWeek) * 100)}%` }}
                    />
                    <span className={`text-[10px] ${w.current ? "font-semibold text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500"}`}>
                      {w.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {state.habits.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-100">Habit consistency — last 30 days</h2>
              <div className="rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
                {habitsSorted.map((h) => {
                  const rate = completionRate(h, 30);
                  const streak = currentStreak(h);
                  const unit = streakUnit(h);
                  return (
                    <div key={h.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${h.color}1A`, color: h.color }}
                      >
                        <Icon name={h.icon as IconName} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm text-zinc-700 dark:text-zinc-300">{h.name}</span>
                          <span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">{rate}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div className="h-full rounded-full transition-all" style={{ width: `${rate}%`, backgroundColor: h.color }} />
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-zinc-400 dark:text-zinc-500">
                          <span className="inline-flex items-center gap-1">
                            <Icon name="flame" className={`h-3 w-3 ${streak > 0 ? "text-amber-500" : "text-zinc-300 dark:text-zinc-600"}`} />
                            {streak} {unit} streak · best {bestStreak(h)}
                          </span>
                          <span className="hidden sm:inline">·</span>
                          <span className="hidden truncate sm:inline">{scheduleLabel(h)}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <p className="mt-6 text-[11px] text-zinc-400 dark:text-zinc-500">
            Everything here is computed locally from your {t} snapshot — same data, same browser.
          </p>
        </>
      )}
    </div>
  );
}
