"use client";

import React, { useState } from "react";
import { Icon, type IconName } from "./icons";
import { toDateStr } from "@/lib/date";
import { bestStreak, completionRate, currentStreak } from "@/lib/habits";
import { useStore } from "@/lib/store";
import { useUndo } from "./Toast";
import { Button, IconButton, Modal, inputCls } from "./ui";
import { PALETTE, type Habit } from "@/lib/types";

export const HABIT_ICONS: IconName[] = ["droplet", "book", "activity", "moon", "sun", "heart", "music", "code", "coffee", "leaf"];
export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function HabitCard({
  habit,
  week,
  today,
  onEdit,
}: {
  habit: Habit;
  week: Date[];
  today: string;
  onEdit: () => void;
}) {
  const { dispatch } = useStore();
  const { runWithUndo } = useUndo();
  const done = new Set(habit.completions);
  const streak = currentStreak(habit);
  const weekDone = week.filter((d) => {
    const ds = toDateStr(d);
    return ds <= today && done.has(ds);
  }).length;
  const rate = completionRate(habit, 30);

  return (
    <div className="group rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${habit.color}1A`, color: habit.color }}
        >
          <Icon name={habit.icon as IconName} className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">{habit.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] text-zinc-400 dark:text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Icon name="flame" className={`h-3 w-3 ${streak > 0 ? "text-amber-500" : "text-zinc-300 dark:text-zinc-600"}`} />
              {streak} day streak
            </span>
            <span>best {bestStreak(habit)}</span>
            <span>{rate}% last 30d</span>
          </p>
        </div>
        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <IconButton icon="pencil" label="Edit habit" onClick={onEdit} />
          <IconButton
            icon="trash"
            label="Delete habit"
            danger
            onClick={() =>
              runWithUndo({
                label: "Habit deleted",
                perform: () => dispatch({ type: "DELETE_HABIT", id: habit.id }),
                restore: () => dispatch({ type: "RESTORE_HABIT", habit }),
              })
            }
          />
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
                      ? "cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300 opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-600"
                      : isToday
                        ? "border-indigo-300 bg-white text-zinc-400 hover:border-indigo-500 dark:border-indigo-500/50 dark:bg-zinc-900 dark:text-zinc-500"
                        : "border-zinc-200 bg-white text-zinc-400 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-500 dark:hover:border-zinc-500",
                ].join(" ")}
                style={filled ? { backgroundColor: habit.color } : undefined}
              >
                {filled ? <Icon name="check" className="h-4 w-4" /> : <span className="leading-none">{DAY_LABELS[(d.getDay() + 6) % 7]}</span>}
              </button>
            );
          })}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">{weekDone}/7</p>
          <p className="text-[10px] text-zinc-400 dark:text-zinc-500">this week</p>
        </div>
      </div>
    </div>
  );
}

export function HabitEditModal({ habit, onClose }: { habit: Habit; onClose: () => void }) {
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
                icon === ic
                  ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "border-zinc-200 text-zinc-400 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-500"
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
              className={`h-6 w-6 rounded-full transition-transform ${
                color === c ? "scale-110 ring-2 ring-zinc-400 ring-offset-2 dark:ring-zinc-500 dark:ring-offset-zinc-900" : "hover:scale-110"
              }`}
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
