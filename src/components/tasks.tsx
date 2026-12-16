"use client";

import React, { useState } from "react";
import type { Priority, Task } from "@/lib/types";
import { useStore } from "@/lib/store";
import { dueLabel } from "@/lib/date";
import { Icon } from "./icons";
import { Button, ConfirmDialog, IconButton, Modal, ProjectChip, inputCls, selectCls } from "./ui";

const prioColor: Record<Priority, string> = {
  high: "text-rose-500",
  medium: "text-amber-500",
  low: "text-zinc-300",
};

export function AddTaskForm({ defaultDue = null }: { defaultDue?: string | null }) {
  const { state, dispatch } = useStore();
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [due, setDue] = useState(defaultDue ?? "");
  const [expanded, setExpanded] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    dispatch({ type: "ADD_TASK", title: t, projectId: projectId || null, priority, dueDate: due || null });
    setTitle("");
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2.5">
        <Icon name="plus" className="ml-1 h-4 w-4 shrink-0 text-zinc-300" />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder={defaultDue ? "Add a task for today…" : "Add a task…"}
          className="flex-1 bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400"
        />
        <Button type="submit" disabled={!title.trim()} className="px-2.5 py-1 text-xs">
          Add
        </Button>
      </div>
      {expanded && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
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
        </div>
      )}
    </form>
  );
}

export function TaskRow({ task }: { task: Task }) {
  const { state, dispatch } = useStore();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const project = state.projects.find((p) => p.id === task.projectId);
  const due = task.dueDate ? dueLabel(task.dueDate) : null;

  return (
    <div className="group flex items-start gap-3 py-2.5">
      <button
        type="button"
        onClick={() => dispatch({ type: "TOGGLE_TASK", id: task.id })}
        aria-label={task.completed ? "Mark as not done" : "Mark as done"}
        className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.completed ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 hover:border-indigo-400"
        }`}
      >
        {task.completed && <Icon name="check" className="h-2.5 w-2.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm leading-6 ${task.completed ? "text-zinc-400 line-through" : "text-zinc-800"}`}>{task.title}</p>
        {(project || due || task.notes) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {project && <ProjectChip name={project.name} color={project.color} />}
            {due && (
              <span className={`inline-flex items-center gap-1 text-[11px] ${due.overdue ? "font-medium text-rose-600" : "text-zinc-400"}`}>
                <Icon name="calendar" className="h-3 w-3" />
                {due.overdue ? `Overdue · ${due.text}` : due.text}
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
        <IconButton icon="trash" label="Delete task" danger onClick={() => setConfirmDelete(true)} />
      </div>

      {editing && <TaskEditModal task={task} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={confirmDelete}
        title="Delete task"
        message={`"${task.title}" will be permanently removed.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          dispatch({ type: "DELETE_TASK", id: task.id });
          setConfirmDelete(false);
        }}
      />
    </div>
  );
}

export function TaskEditModal({ task, onClose }: { task: Task; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [projectId, setProjectId] = useState(task.projectId ?? "");
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [due, setDue] = useState(task.dueDate ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  function save() {
    if (!title.trim()) return;
    dispatch({
      type: "UPDATE_TASK",
      id: task.id,
      patch: { title: title.trim(), notes, projectId: projectId || null, priority, dueDate: due || null },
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
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
        </div>
        <div className="flex items-center justify-between pt-1">
          <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setConfirmDelete(true)}>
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
      <ConfirmDialog
        open={confirmDelete}
        title="Delete task"
        message={`"${task.title}" will be permanently removed.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          dispatch({ type: "DELETE_TASK", id: task.id });
          setConfirmDelete(false);
          onClose();
        }}
      />
    </Modal>
  );
}
