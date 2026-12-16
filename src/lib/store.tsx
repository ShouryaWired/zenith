"use client";

import React, { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { emptyState, seedState, uid } from "./seed";
import type { AppState, Habit, Note, Priority, Task } from "./types";

const STORAGE_KEY = "zenith.state.v1";

export type Action =
  | { type: "IMPORT"; state: AppState }
  | { type: "ADD_TASK"; title: string; projectId: string | null; priority: Priority; dueDate: string | null }
  | { type: "UPDATE_TASK"; id: string; patch: Partial<Task> }
  | { type: "TOGGLE_TASK"; id: string }
  | { type: "DELETE_TASK"; id: string }
  | { type: "ADD_PROJECT"; name: string; color: string }
  | { type: "DELETE_PROJECT"; id: string }
  | { type: "ADD_HABIT"; name: string; icon: string; color: string }
  | { type: "UPDATE_HABIT"; id: string; patch: Partial<Habit> }
  | { type: "TOGGLE_HABIT_DAY"; id: string; date: string }
  | { type: "DELETE_HABIT"; id: string }
  | { type: "ADD_NOTE"; id?: string; title: string; body: string }
  | { type: "UPDATE_NOTE"; id: string; patch: Partial<Note> }
  | { type: "DELETE_NOTE"; id: string }
  | { type: "CLEAR_ALL" }
  | { type: "RESET_SAMPLE" };

function reducer(state: AppState, action: Action): AppState {
  const now = new Date().toISOString();
  switch (action.type) {
    case "IMPORT":
      return action.state;
    case "ADD_TASK":
      return {
        ...state,
        tasks: [
          {
            id: uid(),
            title: action.title,
            notes: "",
            projectId: action.projectId,
            priority: action.priority,
            dueDate: action.dueDate,
            completed: false,
            completedAt: null,
            createdAt: now,
            updatedAt: now,
          },
          ...state.tasks,
        ],
      };
    case "UPDATE_TASK":
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.patch, updatedAt: now } : t)) };
    case "TOGGLE_TASK":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id ? { ...t, completed: !t.completed, completedAt: t.completed ? null : now, updatedAt: now } : t
        ),
      };
    case "DELETE_TASK":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case "ADD_PROJECT":
      return { ...state, projects: [...state.projects, { id: uid(), name: action.name, color: action.color }] };
    case "DELETE_PROJECT":
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.id),
        tasks: state.tasks.map((t) => (t.projectId === action.id ? { ...t, projectId: null } : t)),
      };
    case "ADD_HABIT":
      return {
        ...state,
        habits: [...state.habits, { id: uid(), name: action.name, icon: action.icon, color: action.color, createdAt: now, completions: [] }],
      };
    case "UPDATE_HABIT":
      return { ...state, habits: state.habits.map((h) => (h.id === action.id ? { ...h, ...action.patch } : h)) };
    case "TOGGLE_HABIT_DAY":
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id !== action.id) return h;
          const has = h.completions.includes(action.date);
          return { ...h, completions: has ? h.completions.filter((c) => c !== action.date) : [...h.completions, action.date] };
        }),
      };
    case "DELETE_HABIT":
      return { ...state, habits: state.habits.filter((h) => h.id !== action.id) };
    case "ADD_NOTE":
      return {
        ...state,
        notes: [{ id: action.id ?? uid(), title: action.title, body: action.body, pinned: false, createdAt: now, updatedAt: now }, ...state.notes],
      };
    case "UPDATE_NOTE":
      return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, ...action.patch, updatedAt: now } : n)) };
    case "DELETE_NOTE":
      return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };
    case "CLEAR_ALL":
      return emptyState();
    case "RESET_SAMPLE":
      return seedState();
    default:
      return state;
  }
}

/** Defensive parsing for data read from localStorage or imported from a file. */
export function normalize(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as { tasks?: unknown; projects?: unknown; habits?: unknown; notes?: unknown };
  if (!Array.isArray(p.tasks) || !Array.isArray(p.projects) || !Array.isArray(p.habits) || !Array.isArray(p.notes)) return null;

  const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
  const hex = (v: unknown, fallback: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);
  const dateOr = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const isoOr = (v: unknown) => (typeof v === "string" ? v : null);
  const prio = (v: unknown): Priority => (v === "low" || v === "high" ? v : "medium");
  const now = new Date().toISOString();

  return {
    version: 1,
    projects: (p.projects as unknown[])
      .map((x) => x as { id?: unknown; name?: unknown; color?: unknown })
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({ id: x.id as string, name: str(x.name, "Untitled"), color: hex(x.color, "#4f46e5") })),
    tasks: (p.tasks as unknown[])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({
        id: x.id as string,
        title: str(x.title, "Untitled"),
        notes: str(x.notes),
        projectId: typeof x.projectId === "string" ? x.projectId : null,
        priority: prio(x.priority),
        dueDate: dateOr(x.dueDate),
        completed: x.completed === true,
        completedAt: isoOr(x.completedAt),
        createdAt: isoOr(x.createdAt) ?? now,
        updatedAt: isoOr(x.updatedAt) ?? now,
      })),
    habits: (p.habits as unknown[])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({
        id: x.id as string,
        name: str(x.name, "Habit"),
        icon: str(x.icon, "check"),
        color: hex(x.color, "#4f46e5"),
        createdAt: isoOr(x.createdAt) ?? now,
        completions: Array.isArray(x.completions)
          ? (x.completions as unknown[]).filter((c): c is string => typeof c === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c))
          : [],
      })),
    notes: (p.notes as unknown[])
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x?.id === "string")
      .map((x) => ({
        id: x.id as string,
        title: str(x.title, "Untitled"),
        body: str(x.body),
        pinned: x.pinned === true,
        createdAt: isoOr(x.createdAt) ?? now,
        updatedAt: isoOr(x.updatedAt) ?? now,
      })),
  };
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  hydrated: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, emptyState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let loaded: AppState | null = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) loaded = normalize(JSON.parse(raw));
    } catch {
      loaded = null;
    }
    dispatch({ type: "IMPORT", state: loaded ?? seedState() });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage unavailable — the app still works in memory
    }
  }, [state, hydrated]);

  const value = useMemo(() => ({ state, dispatch, hydrated }), [state, hydrated]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
