"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Markdown } from "@/components/Markdown";
import { Button, EmptyState, Modal, PageLoading } from "@/components/ui";
import { useUndo } from "@/components/Toast";
import { relativeTime } from "@/lib/date";
import { uid } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Note } from "@/lib/types";

function TagChip({ tag, onClick, active }: { tag: string; onClick?: () => void; active?: boolean }) {
  const cls = `inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
    active
      ? "bg-indigo-600 text-white"
      : onClick
        ? "bg-zinc-100 text-zinc-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
        : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
  }`;
  return onClick ? (
    <button type="button" onClick={onClick} className={cls} aria-pressed={active}>
      <Icon name="tag" className="h-2.5 w-2.5" />
      {tag}
    </button>
  ) : (
    <span className={cls}>
      <Icon name="tag" className="h-2.5 w-2.5" />
      {tag}
    </span>
  );
}

export default function NotesPage() {
  const { state, dispatch, hydrated } = useStore();
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const allTags = useMemo(() => [...new Set(state.notes.flatMap((n) => n.tags))].sort(), [state.notes]);

  const notes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.notes
      .filter((n) => {
        if (tagFilter && !n.tags.includes(tagFilter)) return false;
        return !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q));
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [state.notes, query, tagFilter]);

  // "New note" from the command palette: either an event (already here) or a flag (just navigated).
  useEffect(() => {
    const create = () => {
      const id = uid();
      dispatch({ type: "ADD_NOTE", id, title: "", body: "" });
      setEditingId(id);
    };
    const openNote = (e: Event) => setEditingId((e as CustomEvent<string>).detail);
    const consumeFlags = () => {
      try {
        if (sessionStorage.getItem("zenith.new-note") === "1") {
          sessionStorage.removeItem("zenith.new-note");
          create();
          return;
        }
        const openId = sessionStorage.getItem("zenith.open-note");
        if (openId) {
          sessionStorage.removeItem("zenith.open-note");
          if (state.notes.some((n) => n.id === openId)) setEditingId(openId);
        }
      } catch {
        /* ignore */
      }
    };
    consumeFlags();
    window.addEventListener("zenith:new-note", create);
    window.addEventListener("zenith:open-note", openNote);
    return () => {
      window.removeEventListener("zenith:new-note", create);
      window.removeEventListener("zenith:open-note", openNote);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  if (!hydrated) return <PageLoading />;

  const editing = state.notes.find((n) => n.id === editingId) ?? null;

  function closeEditor() {
    if (editing && !editing.title.trim() && !editing.body.trim()) {
      dispatch({ type: "DELETE_NOTE", id: editing.id });
    }
    setEditingId(null);
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Notes</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Quick thoughts, lists and everything in between.</p>
        </div>
        <Button
          onClick={() => {
            const id = uid();
            dispatch({ type: "ADD_NOTE", id, title: "", body: "" });
            setEditingId(id);
          }}
        >
          <Icon name="plus" className="h-4 w-4" />
          New note
        </Button>
      </div>

      {state.notes.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1 sm:max-w-64">
            <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes"
              aria-label="Search notes"
              className="h-8 w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 text-xs text-zinc-700 outline-none placeholder:text-zinc-400 focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:focus:border-indigo-500"
            />
          </div>
          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {allTags.map((t) => (
                <TagChip key={t} tag={t} active={tagFilter === t} onClick={() => setTagFilter(tagFilter === t ? null : t)} />
              ))}
              {tagFilter && (
                <button type="button" onClick={() => setTagFilter(null)} className="text-[11px] text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                  clear
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {state.notes.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon="note" title="No notes yet" hint="Capture your first thought.">
            <Button
              variant="outline"
              onClick={() => {
                const id = uid();
                dispatch({ type: "ADD_NOTE", id, title: "", body: "" });
                setEditingId(id);
              }}
            >
              Create a note
            </Button>
          </EmptyState>
        </div>
      ) : notes.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon="search" title="No matching notes" hint="Try a different search or tag." />
        </div>
      ) : (
        <div className="mt-5 columns-1 gap-4 sm:columns-2 lg:columns-3">
          {notes.map((n) => (
            <div
              key={n.id}
              className="group mb-4 break-inside-avoid rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
            >
              <div onClick={() => setEditingId(n.id)} className="cursor-pointer">
                <div className="flex items-start gap-2">
                  {n.pinned ? <Icon name="bookmark" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" /> : null}
                  <h3 className="min-w-0 flex-1 break-words text-sm font-medium text-zinc-800 dark:text-zinc-200">{n.title || "Untitled"}</h3>
                </div>
                {n.body && (
                  <div className="mt-1.5 max-h-44 overflow-hidden text-xs [&>*:first-child]:mt-0">
                    <Markdown text={n.body} className="text-zinc-500 line-clamp-8 dark:text-zinc-400" />
                  </div>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {n.tags.map((t) => (
                    <TagChip key={t} tag={t} />
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-zinc-300 dark:text-zinc-600">{relativeTime(n.updatedAt)}</p>
              </div>
              <div className="mt-2 flex justify-end gap-0.5 border-t border-zinc-50 pt-2 opacity-0 transition-opacity group-hover:opacity-100 dark:border-zinc-800/60">
                <button
                  type="button"
                  onClick={() => dispatch({ type: "UPDATE_NOTE", id: n.id, patch: { pinned: !n.pinned } })}
                  className={`rounded-md p-1.5 ${
                    n.pinned
                      ? "text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                      : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
                  }`}
                  aria-label={n.pinned ? "Unpin note" : "Pin note"}
                >
                  <Icon name="bookmark" className="h-3.5 w-3.5" />
                </button>
                <NoteDeleteButton note={n} />
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && <NoteEditor note={editing} onClose={closeEditor} />}
    </div>
  );
}

function NoteDeleteButton({ note }: { note: Note }) {
  const { dispatch } = useStore();
  const { runWithUndo } = useUndo();
  return (
    <button
      type="button"
      onClick={() =>
        runWithUndo({
          label: "Note deleted",
          perform: () => dispatch({ type: "DELETE_NOTE", id: note.id }),
          restore: () => dispatch({ type: "RESTORE_NOTE", note }),
        })
      }
      className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
      aria-label="Delete note"
    >
      <Icon name="trash" className="h-3.5 w-3.5" />
    </button>
  );
}

function NoteEditor({ note, onClose }: { note: Note; onClose: () => void }) {
  const { dispatch } = useStore();
  const { runWithUndo } = useUndo();
  const [preview, setPreview] = useState(false);
  const [tagDraft, setTagDraft] = useState("");

  function addTag() {
    const t = tagDraft.trim().replace(/^#/, "").toLowerCase();
    if (t && !note.tags.includes(t) && note.tags.length < 8) {
      dispatch({ type: "UPDATE_NOTE", id: note.id, patch: { tags: [...note.tags, t] } });
    }
    setTagDraft("");
  }

  return (
    <Modal open onClose={onClose} wide>
      <div className="mb-3 flex items-center gap-2">
        <input
          value={note.title}
          onChange={(e) => dispatch({ type: "UPDATE_NOTE", id: note.id, patch: { title: e.target.value } })}
          placeholder="Title"
          autoFocus
          aria-label="Note title"
          className="flex-1 bg-transparent text-base font-semibold tracking-tight text-zinc-900 outline-none placeholder:text-zinc-300 dark:text-zinc-50 dark:placeholder:text-zinc-600"
        />
        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          aria-pressed={preview}
          className={`rounded-md p-1.5 transition-colors ${
            preview ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300" : "text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          }`}
          aria-label={preview ? "Edit note" : "Preview markdown"}
          title={preview ? "Edit" : "Preview"}
        >
          <Icon name="book" className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: "UPDATE_NOTE", id: note.id, patch: { pinned: !note.pinned } })}
          aria-label={note.pinned ? "Unpin note" : "Pin note"}
          className={`rounded-md p-1.5 ${
            note.pinned ? "text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10" : "text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          }`}
        >
          <Icon name="bookmark" className="h-4 w-4" />
        </button>
      </div>

      {preview ? (
        <div className="min-h-56 rounded-lg border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
          {note.body.trim() ? (
            <Markdown text={note.body} />
          ) : (
            <p className="text-sm text-zinc-400">Nothing to preview yet.</p>
          )}
        </div>
      ) : (
        <textarea
          value={note.body}
          onChange={(e) => dispatch({ type: "UPDATE_NOTE", id: note.id, patch: { body: e.target.value } })}
          placeholder="Start writing… markdown welcome: **bold**, `code`, - lists, # headings, #tags below"
          rows={10}
          aria-label="Note body"
          className="w-full resize-none bg-transparent text-sm leading-relaxed text-zinc-700 outline-none placeholder:text-zinc-300 dark:text-zinc-300 dark:placeholder:text-zinc-600"
        />
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {note.tags.map((t) => (
          <span key={t} className="group inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            {t}
            <button
              type="button"
              onClick={() => dispatch({ type: "UPDATE_NOTE", id: note.id, patch: { tags: note.tags.filter((x) => x !== t) } })}
              aria-label={`Remove tag ${t}`}
              className="text-zinc-300 transition-colors hover:text-rose-500 dark:text-zinc-500"
            >
              <Icon name="x" className="h-2.5 w-2.5" />
            </button>
          </span>
        ))}
        {note.tags.length < 8 && (
          <input
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag();
              }
            }}
            onBlur={addTag}
            placeholder="add tag…"
            aria-label="Add tag"
            className="w-24 rounded-full bg-transparent px-2 py-0.5 text-[11px] text-zinc-600 outline-none placeholder:text-zinc-300 dark:text-zinc-300 dark:placeholder:text-zinc-600"
          />
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => {
            const snapshot = note;
            runWithUndo({
              label: "Note deleted",
              perform: () => dispatch({ type: "DELETE_NOTE", id: note.id }),
              restore: () => dispatch({ type: "RESTORE_NOTE", note: snapshot }),
            });
            onClose();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <Icon name="trash" className="h-3.5 w-3.5" />
          Delete
        </button>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Edited {relativeTime(note.updatedAt)}</span>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}
