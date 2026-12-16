"use client";

import React, { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button, ConfirmDialog, EmptyState, IconButton, Modal, PageLoading, inputCls } from "@/components/ui";
import { addDays, startOfWeek, toDateStr, todayStr } from "@/lib/date";
import { bestStreak, completionRate, currentStreak } from "@/lib/habits";
import { useStore } from "@/lib/store";
import { PALETTE, type Habit } from "@/lib/types";

const HABIT_ICONS: IconName[] = ["droplet", "book", "activity", "moon", "sun", "heart", "music", "code", "coffee", "leaf"];
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function HabitsPage() {
  const { state, dispatch, hydrated } = useStore();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<IconName>(HABIT_ICONS[0]);
  const [color, setColor] = useState<string>(PALETTE[0]);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (!hydrated) return <PageLoading />;

  const t = todayStr();
  const habitToDelete = state.habits.find((h) => h.id === confirmId) ?? null;
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i));

  function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    dispatch({ type: "ADD_HABIT", name: name.trim(), icon, color });
    setName("");
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Habits</h1>
      <p className="mt-1 text-sm text-zinc-500">Small daily wins. Tap a day to mark it done.</p>

      <form onSubmit={addHabit} className="mt-6 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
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
            className="flex-1 bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400"
          />
          <Button type="submit" disabled={!name.trim()} className="px-2.5 py-1 text-xs">
            Add habit
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-3">
          {HABIT_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setIcon(ic)}
              aria-label={`Icon ${ic}`}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                icon === ic ? "border-indigo-500 bg-indigo-50 text-indigo-600" : "border-zinc-200 text-zinc-400 hover:border-zinc-300"
              }`}
            >
              <Icon name={ic} className="h-4 w-4" />
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-zinc-200" />
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Pick color ${c}`}
              onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full transition-transform ${color === c ? "scale-110 ring-2 ring-zinc-400 ring-offset-2" : "hover:scale-110"}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </form>

      {state.habits.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon="repeat" title="No habits yet" hint="Create your first habit above." />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {state.habits.map((h) => (
            <HabitCard
              key={h.id}
              habit={h}
              week={week}
              today={t}
              onEdit={() => setEditing(h)}
              onDelete={() => setConfirmId(h.id)}
            />
          ))}
        </div>
      )}

      {editing && <HabitEditModal habit={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!habitToDelete}
        title="Delete habit"
        message={habitToDelete ? `"${habitToDelete.name}" and its history will be removed.` : ""}
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          if (confirmId) dispatch({ type: "DELETE_HABIT", id: confirmId });
          setConfirmId(null);
        }}
      />
    </div>
  );
}

function HabitCard({
  habit,
  week,
  today,
  onEdit,
  onDelete,
}: {
  habit: Habit;
  week: Date[];
  today: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { dispatch } = useStore();
  const done = new Set(habit.completions);
  const streak = currentStreak(habit);
  const weekDone = week.filter((d) => {
    const ds = toDateStr(d);
    return ds <= today && done.has(ds);
  }).length;
  const rate = completionRate(habit, 30);

  return (
    <div className="group rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${habit.color}1A`, color: habit.color }}
        >
          <Icon name={habit.icon as IconName} className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-zinc-800">{habit.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Icon name="flame" className={`h-3 w-3 ${streak > 0 ? "text-amber-500" : "text-zinc-300"}`} />
              {streak} day streak
            </span>
            <span>best {bestStreak(habit)}</span>
            <span>{rate}% last 30d</span>
          </p>
        </div>
        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <IconButton icon="pencil" label="Edit habit" onClick={onEdit} />
          <IconButton icon="trash" label="Delete habit" danger onClick={onDelete} />
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {week.map((d) => {
            const ds = toDateStr(d);
            const isToday = ds === today;
            const future = ds > today;
            const filled = done.has(ds);
            return (
              <button
                key={ds}
                type="button"
                disabled={future}
                onClick={() => dispatch({ type: "TOGGLE_HABIT_DAY", id: habit.id, date: ds })}
                aria-label={`${habit.name} — ${ds}${filled ? " — done" : ""}`}
                className={[
                  "flex h-10 w-10 flex-col items-center justify-center rounded-lg border text-[10px] transition-colors",
                  filled
                    ? "border-transparent text-white"
                    : future
                      ? "cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300 opacity-50"
                      : isToday
                        ? "border-indigo-300 bg-white text-zinc-400 hover:border-indigo-500"
                        : "border-zinc-200 bg-white text-zinc-400 hover:border-zinc-400",
                ].join(" ")}
                style={filled ? { backgroundColor: habit.color } : undefined}
              >
                {filled ? <Icon name="check" className="h-4 w-4" /> : <span className="leading-none">{DAY_LABELS[(d.getDay() + 6) % 7]}</span>}
              </button>
            );
          })}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums text-zinc-800">{weekDone}/7</p>
          <p className="text-[10px] text-zinc-400">this week</p>
        </div>
      </div>
    </div>
  );
}

function HabitEditModal({ habit, onClose }: { habit: Habit; onClose: () => void }) {
  const { dispatch } = useStore();
  const [name, setName] = useState(habit.name);
  const [icon, setIcon] = useState<IconName>(habit.icon as IconName);
  const [color, setColor] = useState<string>(habit.color);

  return (
    <Modal open onClose={onClose} title="Edit habit">
      <div className="space-y-4">
        <input value={name} onChange={(e) => setName(e.target.value)} autoFocus className={inputCls} placeholder="Habit name" />
        <div className="flex flex-wrap gap-1.5">
          {HABIT_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setIcon(ic)}
              aria-label={`Icon ${ic}`}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                icon === ic ? "border-indigo-500 bg-indigo-50 text-indigo-600" : "border-zinc-200 text-zinc-400 hover:border-zinc-300"
              }`}
            >
              <Icon name={ic} className="h-4 w-4" />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Pick color ${c}`}
              onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full transition-transform ${color === c ? "scale-110 ring-2 ring-zinc-400 ring-offset-2" : "hover:scale-110"}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!name.trim()}
            onClick={() => {
              dispatch({ type: "UPDATE_HABIT", id: habit.id, patch: { name: name.trim(), icon, color } });
              onClose();
            }}
          >
            Save changes
          </Button>
        </div>
      </div>
    </Modal>
  );
}
