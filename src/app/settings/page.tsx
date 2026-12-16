"use client";

import React, { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, ConfirmDialog, Modal, PageLoading } from "@/components/ui";
import { todayStr } from "@/lib/date";
import { normalize, useStore } from "@/lib/store";
import type { AppState } from "@/lib/types";

export default function SettingsPage() {
  const { state, dispatch, hydrated } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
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
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Settings</h1>
      <p className="mt-1 text-sm text-zinc-500">Manage your data and the app.</p>

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-800">Your data</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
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
          <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setConfirmClear(true)}>
            Clear all data
          </Button>
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            Load sample data
          </Button>
        </div>
        {importError && <p className="mt-3 text-xs font-medium text-rose-600">{importError}</p>}
      </section>

      <section className="mt-4 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-800">About Zenith</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Zenith is a calm, offline-first workspace for tasks, habits and notes — built with Next.js, React and Tailwind CSS. It runs
          entirely in your browser; export a backup from time to time to keep your data safe.
        </p>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all data"
        message="Every task, habit and note in this browser will be permanently deleted. Export a backup first if you might want it back."
        confirmLabel="Delete everything"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          dispatch({ type: "CLEAR_ALL" });
          setConfirmClear(false);
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Load sample data"
        message="This replaces your current data with the starter sample content."
        confirmLabel="Load sample data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          dispatch({ type: "RESET_SAMPLE" });
          setConfirmReset(false);
        }}
      />
      <Modal open={!!importPreview} onClose={() => setImportPreview(null)} title="Import backup">
        {importPreview && (
          <>
            <p className="text-sm leading-relaxed text-zinc-600">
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
