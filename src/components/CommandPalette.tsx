"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "./icons";
import { applyTheme } from "./ThemeToggle";
import { useAppDispatch, useAppState } from "@/lib/store";
import { todayStr } from "@/lib/date";

interface Item {
  id: string;
  icon: IconName;
  label: string;
  hint?: string;
  run: () => void;
}

const PAGES: { href: string; label: string; icon: IconName; keys: string }[] = [
  { href: "/", label: "Dashboard", icon: "home", keys: "g d" },
  { href: "/tasks", label: "Tasks", icon: "tasks", keys: "g t" },
  { href: "/habits", label: "Habits", icon: "repeat", keys: "g h" },
  { href: "/notes", label: "Notes", icon: "note", keys: "g n" },
  { href: "/insights", label: "Insights", icon: "chart", keys: "g i" },
  { href: "/settings", label: "Settings", icon: "settings", keys: "g s" },
];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function currentPath(): string {
  return window.location.pathname.slice(BASE_PATH.length).replace(/\/+$/, "") || "/";
}

/** Focus the add-task input, whether or not we're already on the Tasks page. */
function goAddTask(router: ReturnType<typeof useRouter>) {
  try {
    sessionStorage.setItem("zenith.focus-add", "1");
  } catch {
    /* ignore */
  }
  if (currentPath() === "/tasks") window.dispatchEvent(new CustomEvent("zenith:focus-add"));
  else router.push("/tasks");
}

/** Create a new note, whether or not we're already on the Notes page. */
function goNewNote(router: ReturnType<typeof useRouter>) {
  try {
    sessionStorage.setItem("zenith.new-note", "1");
  } catch {
    /* ignore */
  }
  if (currentPath() === "/notes") window.dispatchEvent(new CustomEvent("zenith:new-note"));
  else router.push("/notes");
}

/** Open a task's detail panel from anywhere. */
function goOpenTask(router: ReturnType<typeof useRouter>, id: string) {
  try {
    sessionStorage.setItem("zenith.open-task", id);
  } catch {
    /* ignore */
  }
  if (currentPath() === "/tasks") window.dispatchEvent(new CustomEvent("zenith:open-task", { detail: id }));
  else router.push("/tasks");
}

/** Open a note in the editor from anywhere. */
function goOpenNote(router: ReturnType<typeof useRouter>, id: string) {
  try {
    sessionStorage.setItem("zenith.open-note", id);
  } catch {
    /* ignore */
  }
  if (currentPath() === "/notes") window.dispatchEvent(new CustomEvent("zenith:open-note", { detail: id }));
  else router.push("/notes");
}

export default function CommandPalette() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { state, hydrated } = useAppState();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const out: Item[] = [];
    if (query.trim()) {
      out.push({
        id: "add-task",
        icon: "plus",
        label: `Add task "${query.trim()}"`,
        hint: "due today",
        run: () =>
          dispatch({
            type: "ADD_TASK",
            title: query.trim(),
            projectId: null,
            priority: "medium",
            dueDate: todayStr(),
            recurrence: null,
          }),
      });
    }
    out.push({ id: "new-task", icon: "plus", label: "New task", hint: "n", run: () => goAddTask(router) });
    out.push({ id: "new-note", icon: "note", label: "New note", run: () => goNewNote(router) });
    for (const p of PAGES) {
      out.push({ id: p.href, icon: p.icon, label: p.label, hint: p.keys, run: () => router.push(p.href) });
    }
    out.push({
      id: "theme",
      icon: "moon",
      label: "Toggle dark mode",
      run: () => applyTheme(document.documentElement.classList.contains("dark") ? "light" : "dark"),
    });
    const commands = q ? out.filter((i) => i.id === "add-task" || i.label.toLowerCase().includes(q)) : out;
    // Unified search: jump straight to matching tasks and notes.
    if (q && hydrated) {
      const tasks = state.tasks.filter((t) => t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q)).slice(0, 5);
      const notes = state.notes
        .filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q)))
        .slice(0, 5);
      return [
        ...commands,
        ...tasks.map((t): Item => ({
          id: `task-${t.id}`,
          icon: t.completed ? "check" : "tasks",
          label: t.title,
          hint: "task",
          run: () => goOpenTask(router, t.id),
        })),
        ...notes.map((n): Item => ({
          id: `note-${n.id}`,
          icon: "note",
          label: n.title || "Untitled",
          hint: "note",
          run: () => goOpenNote(router, n.id),
        })),
      ];
    }
    return commands;
  }, [query, dispatch, router, state.tasks, state.notes, hydrated]);

  // Open with Cmd/Ctrl+K, toggle from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Let other components (sidebar button, mobile bar) open the palette.
  useEffect(() => {
    const openPalette = () => setOpen(true);
    window.addEventListener("zenith:palette", openPalette);
    return () => window.removeEventListener("zenith:palette", openPalette);
  }, []);

  // Single-key shortcuts, only when not typing anywhere: n = new task, / = palette, g d/t/h/n/s = go to page.
  useEffect(() => {
    let gPending = false;
    let gTimer: ReturnType<typeof setTimeout> | undefined;
    const isTyping = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
    };
    const onKey = (e: KeyboardEvent) => {
      if (open || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (gPending) {
        gPending = false;
        clearTimeout(gTimer);
        const target = PAGES.find((p) => p.keys === `g ${k.toLowerCase()}`);
        if (target) {
          e.preventDefault();
          router.push(target.href);
        }
        return;
      }
      if (k === "g" || k === "G") {
        gPending = true;
        gTimer = setTimeout(() => (gPending = false), 1500);
        e.preventDefault();
        return;
      }
      if (k === "/") {
        e.preventDefault();
        setOpen(true);
        return;
      }
      if (k === "n" || k === "N") {
        e.preventDefault();
        goAddTask(router);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(gTimer);
    };
  }, [open, router]);

  if (!open) return null;

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = items[active];
      if (item) {
        close();
        item.run();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="fixed inset-0 bg-zinc-900/25 dark:bg-black/60" onClick={close} />
      <div className="animate-modal-in relative w-full max-w-lg overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5 border-b border-zinc-100 px-4 dark:border-zinc-800">
          <Icon name="search" className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            placeholder="Search tasks, notes or commands…"
            autoFocus
            aria-label="Command palette"
            className="h-12 flex-1 bg-transparent text-sm text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
          />
          <kbd className="rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] text-zinc-400 dark:border-zinc-700">esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-1.5">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setActive(i)}
              onClick={() => {
                close();
                item.run();
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                i === active
                  ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Icon name={item.icon} className="h-4 w-4 shrink-0 text-zinc-400" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.hint && <span className="shrink-0 text-[11px] text-zinc-400">{item.hint}</span>}
            </button>
          ))}
          {items.length === 0 && <p className="px-3 py-6 text-center text-sm text-zinc-400">No matches</p>}
        </div>
        <div className="border-t border-zinc-100 px-4 py-2 text-[10px] text-zinc-400 dark:border-zinc-800">
          ↑↓ navigate · ↵ run · esc close · searches tasks &amp; notes
        </div>
      </div>
    </div>
  );
}
