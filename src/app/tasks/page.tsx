"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AddTaskForm, TaskEditModal, TaskRow } from "@/components/tasks";
import { Icon } from "@/components/icons";
import { Button, EmptyState, IconButton, Modal, PageLoading } from "@/components/ui";
import { useUndo } from "@/components/Toast";
import { todayStr } from "@/lib/date";
import { useStore } from "@/lib/store";
import { PALETTE, type Task } from "@/lib/types";

type SectionKey = "overdue" | "today" | "upcoming" | "anytime";
type Groups = { overdue: Task[]; today: Task[]; upcoming: Task[]; anytime: Task[]; completed: Task[] };
const EMPTY_GROUPS: Groups = { overdue: [], today: [], upcoming: [], anytime: [], completed: [] };

export default function TasksPage() {
  const { state, hydrated } = useStore();
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [showCompleted, setShowCompleted] = useState(true);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);

  // "Open task" from the command palette: a flag after navigating here, or an event when already here.
  useEffect(() => {
    const consumeFlag = () => {
      try {
        const id = sessionStorage.getItem("zenith.open-task");
        if (id) {
          sessionStorage.removeItem("zenith.open-task");
          setOpenTaskId(id);
        }
      } catch {
        /* ignore */
      }
    };
    consumeFlag();
    const open = (e: Event) => setOpenTaskId((e as CustomEvent<string>).detail);
    window.addEventListener("zenith:open-task", open);
    return () => window.removeEventListener("zenith:open-task", open);
  }, []);

  const groups = useMemo<Groups>(() => {
    if (!hydrated) return EMPTY_GROUPS;
    const t = todayStr();
    const q = query.trim().toLowerCase();
    let tasks = state.tasks;
    if (q) tasks = tasks.filter((x) => x.title.toLowerCase().includes(q) || x.notes.toLowerCase().includes(q));
    if (projectFilter === "none") tasks = tasks.filter((x) => !x.projectId);
    else if (projectFilter !== "all") tasks = tasks.filter((x) => x.projectId === projectFilter);

    const byDate = (a: (typeof tasks)[number], b: (typeof tasks)[number]) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");

    return {
      overdue: tasks.filter((x) => !x.completed && x.dueDate && x.dueDate < t).sort(byDate),
      today: tasks.filter((x) => !x.completed && x.dueDate === t),
      upcoming: tasks.filter((x) => !x.completed && x.dueDate && x.dueDate > t).sort(byDate),
      anytime: tasks.filter((x) => !x.completed && !x.dueDate),
      completed: tasks
        .filter((x) => x.completed)
        .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
    };
  }, [state.tasks, query, projectFilter, hydrated]);

  if (!hydrated) return <PageLoading />;

  const paletteTask = state.tasks.find((t) => t.id === openTaskId) ?? null;

  const sections: { key: SectionKey; title: string; tone?: "rose" }[] = [
    { key: "overdue", title: "Overdue", tone: "rose" },
    { key: "today", title: "Today" },
    { key: "upcoming", title: "Upcoming" },
    { key: "anytime", title: "Anytime" },
  ];
  const openCount = groups.overdue.length + groups.today.length + groups.upcoming.length + groups.anytime.length;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Tasks</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Everything you want to get done, in one place.</p>

      <div className="mt-6">
        <AddTaskForm />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-64">
          <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
            className="h-8 w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 text-xs text-zinc-700 outline-none placeholder:text-zinc-400 focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <FilterChip active={projectFilter === "all"} onClick={() => setProjectFilter("all")}>
            All
          </FilterChip>
          {state.projects.map((p) => (
            <FilterChip key={p.id} active={projectFilter === p.id} onClick={() => setProjectFilter(p.id)} dot={p.color}>
              {p.name}
            </FilterChip>
          ))}
          <FilterChip active={projectFilter === "none"} onClick={() => setProjectFilter("none")}>
            No project
          </FilterChip>
          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-300 px-2.5 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-600 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-200"
          >
            <Icon name="plus" className="h-3 w-3" />
            Projects
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowCompleted(!showCompleted)}
          className="ml-auto text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          {showCompleted ? "Hide completed" : "Show completed"}
        </button>
      </div>

      {state.tasks.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon="tasks" title="No tasks yet" hint="Add your first task above." />
        </div>
      ) : (
        <>
          {sections.map((s) => {
            const list = groups[s.key];
            if (list.length === 0) return null;
            return (
              <div key={s.key} className="mt-5">
                <div className="mb-1.5 flex items-center gap-2 px-0.5">
                  <h3
                    className={`text-[11px] font-semibold uppercase tracking-wider ${
                      s.tone === "rose" ? "text-rose-500 dark:text-rose-400" : "text-zinc-400 dark:text-zinc-500"
                    }`}
                  >
                    {s.title}
                  </h3>
                  <span className="text-[11px] text-zinc-300 dark:text-zinc-600">{list.length}</span>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-900">
                  {list.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              </div>
            );
          })}

          {openCount === 0 && (
            <div className="mt-6">
              <EmptyState
                icon="search"
                title={groups.completed.length > 0 ? "All done here" : "No matching tasks"}
                hint={groups.completed.length > 0 ? "Every open task is complete." : "Try a different search or filter."}
              />
            </div>
          )}

          {showCompleted && groups.completed.length > 0 && (
            <div className="mt-5">
              <div className="mb-1.5 flex items-center gap-2 px-0.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Completed</h3>
                <span className="text-[11px] text-zinc-300 dark:text-zinc-600">{groups.completed.length}</span>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-900">
                {groups.completed.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {paletteTask && <TaskEditModal task={paletteTask} onClose={() => setOpenTaskId(null)} />}
      <ProjectManager open={projectsOpen} onClose={() => setProjectsOpen(false)} />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  dot,
  children,
}: {
  active: boolean;
  onClick: () => void;
  dot?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
        active
          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300"
          : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-200"
      }`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />}
      {children}
    </button>
  );
}

function ProjectManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const { runWithUndo } = useUndo();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(PALETTE[0]);

  return (
    <Modal open={open} onClose={onClose} title="Projects">
      <div className="space-y-1">
        {state.projects.length === 0 && <p className="px-1 py-2 text-xs text-zinc-400">No projects yet. Create one below.</p>}
        {state.projects.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-lg px-1 py-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="flex-1 text-sm text-zinc-700 dark:text-zinc-300">{p.name}</span>
            <span className="text-[11px] text-zinc-300 dark:text-zinc-600">{state.tasks.filter((x) => x.projectId === p.id).length} tasks</span>
            <IconButton
              icon="trash"
              label={`Delete ${p.name}`}
              danger
              onClick={() => {
                const project = p;
                runWithUndo({
                  label: `Project "${p.name}" deleted`,
                  perform: () => dispatch({ type: "DELETE_PROJECT", id: project.id }),
                  restore: () => dispatch({ type: "RESTORE_PROJECT", project }),
                });
              }}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New project name"
            aria-label="New project name"
            className="h-8 flex-1 rounded-lg border border-zinc-200 px-2.5 text-xs text-zinc-700 outline-none placeholder:text-zinc-400 focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:focus:border-indigo-500"
          />
          <Button
            className="px-2.5 py-1 text-xs"
            disabled={!name.trim()}
            onClick={() => {
              dispatch({ type: "ADD_PROJECT", name: name.trim(), color });
              setName("");
            }}
          >
            Create
          </Button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Pick color ${c}`}
              onClick={() => setColor(c)}
              className={`h-5 w-5 rounded-full transition-transform ${
                color === c ? "scale-110 ring-2 ring-zinc-400 ring-offset-2 dark:ring-zinc-500 dark:ring-offset-zinc-900" : "hover:scale-110"
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}
