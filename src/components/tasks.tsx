"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Priority, Recurrence, Task } from "@/lib/types";
import { recurrenceLabel } from "@/lib/recurrence";
import { useStore } from "@/lib/store";
import { dueLabel } from "@/lib/date";
import { Icon } from "./icons";
import { useUndo } from "./Toast";
import { Button, IconButton, Modal, ProjectChip, inputCls, selectCls } from "./ui";

const prioColor: Record<Priority, string> = {
  high: "text-rose-500",
  medium: "text-amber-500",
  low: "text-zinc-300 dark:text-zinc-600",
};

export function AddTaskForm({ defaultDue = null }: { defaultDue?: string | null }) {
  const { state, dispatch } = useStore();
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [due, setDue] = useState(defaultDue ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence | "">("");
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focusable via the "n" shortcut and the command palette (also right after navigating here).
  useEffect(() => {
    try {
      if (sessionStorage.getItem("zenith.focus-add") === "1") {
        sessionStorage.removeItem("zenith.focus-add");
        inputRef.current?.focus(); // focusing also expands the form via onFocus
      }
    } catch {
      /* ignore */
    }
    const focus = () => inputRef.current?.focus();
    window.addEventListener("zenith:focus-add", focus);
    return () => window.removeEventListener("zenith:focus-add", focus);
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    dispatch({
      type: "ADD_TASK",
      title: t,
      projectId: projectId || null,
      priority,
      dueDate: due || null,
      recurrence: recurrence || null,
    });
    setTitle("");
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2.5">
        <Icon name="plus" className="ml-1 h-4 w-4 shrink-0 text-zinc-300 dark:text-zinc-600" />
        <input
          ref={inputRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder={defaultDue ? "Add a task for today…" : "Add a task…"}
          aria-label="Task title"
          className="flex-1 bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-200 dark:placeholder:text-zinc-500"
        />
        <Button type="submit" disabled={!title.trim()} className="px-2.5 py-1 text-xs">
          Add
        </Button>
      </div>
      {expanded && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={selectCls} aria-label="Project">
            <option value="">No project</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={selectCls} aria-label="Priority">
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={selectCls} aria-label="Due date" />
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as Recurrence | "")}
            className={selectCls}
            aria-label="Repeat"
          >
            <option value="">No repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      )}
    </form>
  );
}

export function TaskRow({ task }: { task: Task }) {
  const { state, dispatch } = useStore();
  const { runWithUndo } = useUndo();
  const [editing, setEditing] = useState(false);
  const project = state.projects.find((p) => p.id === task.projectId);
  const due = task.dueDate ? dueLabel(task.dueDate) : null;

  // "x" toggles the task when the row itself is focused (click the title to focus it).
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "x" || e.key === "X") {
      e.preventDefault();
      dispatch({ type: "TOGGLE_TASK", id: task.id });
    } else if (e.key === "Enter") {
      e.preventDefault();
      setEditing(true);
    }
  };

  return (
    <div className="group flex items-start gap-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 rounded-lg dark:focus-visible:ring-indigo-500/50" tabIndex={0} onKeyDown={onKeyDown}>
      <button
        type="button"
        onClick={() => dispatch({ type: "TOGGLE_TASK", id: task.id })}
        aria-label={task.completed ? "Mark as not done" : "Mark as done"}
        className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.completed
            ? "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500"
            : "border-zinc-300 hover:border-indigo-400 dark:border-zinc-600 dark:hover:border-indigo-500"
        }`}
      >
        {task.completed && <Icon name="check" className="h-2.5 w-2.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setEditing(true)}
          title="Open task details"
          className="max-w-full truncate rounded text-left text-sm leading-6 transition-colors hover:text-indigo-700 dark:hover:text-indigo-300"
        >
          <span className={task.completed ? "text-zinc-400 line-through dark:text-zinc-600" : "text-zinc-800 dark:text-zinc-200"}>{task.title}</span>
        </button>
        {(project || due || task.notes || task.recurrence) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {project && <ProjectChip name={project.name} color={project.color} />}
            {due && (
              <span className={`inline-flex items-center gap-1 text-[11px] ${due.overdue ? "font-medium text-rose-600 dark:text-rose-400" : "text-zinc-400"}`}>
                <Icon name="calendar" className="h-3 w-3" />
                {due.overdue ? `Overdue · ${due.text}` : due.text}
              </span>
            )}
            {task.recurrence && (
              <span
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500"
                title={`Repeats ${recurrenceLabel(task.recurrence).toLowerCase()} — completing it creates the next one`}
              >
                <Icon name="repeat" className="h-3 w-3" />
                {recurrenceLabel(task.recurrence)}
              </span>
            )}
            {task.notes && (
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-300 dark:text-zinc-600" title={task.notes}>
                <Icon name="note" className="h-3 w-3" />
              </span>
            )}
            <span title={`${task.priority} priority`}>
              <Icon name="flag" className={`h-3 w-3 ${prioColor[task.priority]}`} />
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <IconButton icon="pencil" label="Edit task" onClick={() => setEditing(true)} />
        <IconButton
          icon="trash"
          label="Delete task"
          danger
          onClick={() =>
            runWithUndo({
              label: "Task deleted",
              perform: () => dispatch({ type: "DELETE_TASK", id: task.id }),
              restore: () => dispatch({ type: "RESTORE_TASK", task }),
            })
          }
        />
      </div>

      {editing && <TaskEditModal task={task} onClose={() => setEditing(false)} />}
    </div>
  );
}

export function TaskEditModal({ task, onClose }: { task: Task; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const { runWithUndo } = useUndo();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [projectId, setProjectId] = useState(task.projectId ?? "");
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [due, setDue] = useState(task.dueDate ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence | "">(task.recurrence ?? "");

  function save() {
    if (!title.trim()) return;
    dispatch({
      type: "UPDATE_TASK",
      id: task.id,
      patch: { title: title.trim(), notes, projectId: projectId || null, priority, dueDate: due || null, recurrence: recurrence || null },
    });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Edit task">
      <div className="space-y-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus className={inputCls} placeholder="Task title" />
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className={`${inputCls} resize-none`}
          placeholder="Notes (optional)"
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={selectCls} aria-label="Project">
            <option value="">No project</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={selectCls} aria-label="Priority">
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={selectCls} aria-label="Due date" />
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as Recurrence | "")}
            className={selectCls}
            aria-label="Repeat"
          >
            <option value="">No repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div className="flex items-center justify-between pt-1">
          <Button
            variant="ghost"
            className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            onClick={() =>
              runWithUndo({
                label: "Task deleted",
                perform: () => dispatch({ type: "DELETE_TASK", id: task.id }),
                restore: () => dispatch({ type: "RESTORE_TASK", task }),
              })
            }
          >
            <Icon name="trash" className="h-3.5 w-3.5" />
            Delete
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!title.trim()}>
              Save changes
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
