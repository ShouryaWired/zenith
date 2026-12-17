"use client";

import React, { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { ThemeSegmented } from "@/components/ThemeToggle";
import { useUndo } from "@/components/Toast";
import { Button, Modal, PageLoading } from "@/components/ui";
import { todayStr } from "@/lib/date";
import { normalize } from "@/lib/state";
import { useStore } from "@/lib/store";
import type { AppState } from "@/lib/types";

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "⌘K / Ctrl+K", label: "Open the command palette (also /) — it searches tasks and notes" },
  { keys: "n", label: "New task" },
  { keys: "g d", label: "Go to Dashboard" },
  { keys: "g t", label: "Go to Tasks" },
  { keys: "g h", label: "Go to Habits" },
  { keys: "g n", label: "Go to Notes" },
  { keys: "g i", label: "Go to Insights" },
  { keys: "g s", label: "Go to Settings" },
  { keys: "x", label: "Toggle the focused task (click a task title to focus it)" },
  { keys: "enter", label: "Open the focused task's details" },
];

export default function SettingsPage() {
  const { state, dispatch, hydrated } = useStore();
  const { runWithUndo } = useUndo();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<AppState | null>(null);
  const [importError, setImportError] = useState("");

  if (!hydrated) return <PageLoading />;

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zenith-backup-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError("");
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = normalize(JSON.parse(await file.text()));
      if (!parsed) throw new Error("invalid");
      setImportPreview(parsed);
    } catch {
      setImportError("That file doesn't look like a Zenith backup.");
    }
    e.target.value = "";
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Settings</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Manage your data and the app.</p>

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">Appearance</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Zenith follows your system theme by default. Pick a mode to override it.
        </p>
        <div className="mt-3">
          <ThemeSegmented />
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">Your data</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Zenith stores everything locally in this browser — nothing is sent to any server. Right now: {state.projects.length} projects,{" "}
          {state.tasks.length} tasks, {state.habits.length} habits and {state.notes.length} notes.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportData}>
            <Icon name="download" className="h-3.5 w-3.5" />
            Export backup
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" className="h-3.5 w-3.5" />
            Import backup
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} className="hidden" />
          <Button
            variant="ghost"
            className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            onClick={() => {
              const snapshot = state;
              runWithUndo({
                label: "All data cleared",
                perform: () => dispatch({ type: "CLEAR_ALL" }),
                restore: () => dispatch({ type: "IMPORT", state: snapshot }),
              });
            }}
          >
            Clear all data
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const snapshot = state;
              runWithUndo({
                label: "Sample data loaded",
                perform: () => dispatch({ type: "RESET_SAMPLE" }),
                restore: () => dispatch({ type: "IMPORT", state: snapshot }),
              });
            }}
          >
            Load sample data
          </Button>
        </div>
        {importError && <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">{importError}</p>}
      </section>

      <section className="mt-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">Keyboard shortcuts</h2>
        <div className="mt-3 space-y-1.5">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between gap-4">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{s.label}</span>
              <kbd className="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">About Zenith</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Zenith is a calm, offline-first workspace for tasks, habits and notes — built with Next.js, React and Tailwind CSS. It runs
          entirely in your browser; export a backup from time to time to keep your data safe.
        </p>
      </section>

      <Modal open={!!importPreview} onClose={() => setImportPreview(null)} title="Import backup">
        {importPreview && (
          <>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              This backup contains {importPreview.tasks.length} tasks, {importPreview.habits.length} habits, {importPreview.notes.length} notes
              and {importPreview.projects.length} projects. Importing will replace your current data.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setImportPreview(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  dispatch({ type: "IMPORT", state: importPreview });
                  setImportPreview(null);
                }}
              >
                Import
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
