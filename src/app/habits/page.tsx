"use client";

import React, { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { HABIT_ICONS, HabitCard, HabitEditModal, ScheduleEditor } from "@/components/habits";
import { Button, EmptyState, PageLoading } from "@/components/ui";
import { addDays, startOfWeek, todayStr } from "@/lib/date";
import { useStore } from "@/lib/store";
import { PALETTE, type HabitSchedule } from "@/lib/types";

export default function HabitsPage() {
  const { state, dispatch, hydrated } = useStore();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<IconName>(HABIT_ICONS[0]);
  const [color, setColor] = useState<string>(PALETTE[0]);
  const [schedule, setSchedule] = useState<HabitSchedule>({ kind: "daily" });
  const [editing, setEditing] = useState<string | null>(null);

  if (!hydrated) return <PageLoading />;

  const t = todayStr();
  const editingHabit = state.habits.find((h) => h.id === editing) ?? null;
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i));

  function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    dispatch({ type: "ADD_HABIT", name: name.trim(), icon, color, schedule });
    setName("");
    setSchedule({ kind: "daily" });
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Habits</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Small daily wins. Tap a day to mark it done.</p>

      <form onSubmit={addHabit} className="mt-6 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${color}1A`, color }}
            aria-hidden="true"
          >
            <Icon name={icon} className="h-4 w-4" />
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New habit, e.g. Read 20 pages"
            aria-label="New habit name"
            className="flex-1 bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-200 dark:placeholder:text-zinc-500"
          />
          <Button type="submit" disabled={!name.trim()} className="px-2.5 py-1 text-xs">
            Add habit
          </Button>
        </div>
        <div className="mt-3 space-y-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {HABIT_ICONS.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => setIcon(ic)}
                aria-label={`Icon ${ic}`}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                  icon === ic
                    ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "border-zinc-200 text-zinc-400 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-500"
                }`}
              >
                <Icon name={ic} className="h-4 w-4" />
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Pick color ${c}`}
                onClick={() => setColor(c)}
                className={`h-6 w-6 rounded-full transition-transform ${
                  color === c ? "scale-110 ring-2 ring-zinc-400 ring-offset-2 dark:ring-zinc-500 dark:ring-offset-zinc-900" : "hover:scale-110"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <ScheduleEditor schedule={schedule} onChange={setSchedule} />
        </div>
      </form>

      {state.habits.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon="repeat" title="No habits yet" hint="Create your first habit above." />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {state.habits.map((h) => (
            <HabitCard key={h.id} habit={h} week={week} today={t} onEdit={() => setEditing(h.id)} />
          ))}
        </div>
      )}

      {editingHabit && <HabitEditModal habit={editingHabit} onClose={() => setEditing(null)} />}
    </div>
  );
}
