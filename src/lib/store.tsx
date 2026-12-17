"use client";

import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import { emptyState, seedState } from "./seed";
import { normalize, reducer, type Action } from "./state";
import type { AppState } from "./types";

export const STORAGE_KEY = "zenith.state.v1";
const PERSIST_DEBOUNCE_MS = 300;
const EMPTY = emptyState();

interface StateValue {
  state: AppState;
  hydrated: boolean;
}

const StateContext = createContext<StateValue | null>(null);
const DispatchContext = createContext<React.Dispatch<Action> | null>(null);

/**
 * Owns the app state.
 * - The reducer starts with `null` (not yet hydrated) and pages render a
 *   skeleton until the first IMPORT lands; no extra "hydrated" setState needed.
 * - Writes to localStorage are debounced and flushed when the tab is hidden,
 *   so a burst of note edits is one write instead of one per keystroke.
 * - A `storage` listener keeps open tabs in sync without feedback loops.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null);
  const hydrated = state !== null;
  const stateRef = useRef<AppState | null>(null);

  // Keep the latest state reachable from listeners and the flush handler.
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Load once from localStorage (falls back to sample data on first visit).
  useEffect(() => {
    let loaded: AppState | null = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) loaded = normalize(JSON.parse(raw));
    } catch {
      loaded = null;
    }
    dispatch({ type: "IMPORT", state: loaded ?? seedState() });
  }, []);

  // Persist (debounced).
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      } catch {
        // storage unavailable — the app still works in memory
      }
    }, PERSIST_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [state]);

  // Never lose the tail of a debounced write when the tab goes away.
  useEffect(() => {
    const flush = () => {
      const latest = stateRef.current;
      if (!latest) return;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
      } catch {
        /* ignore */
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Cross-tab sync: react to writes from other tabs, ignore our own echo.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      const current = stateRef.current;
      if (e.key !== STORAGE_KEY || e.newValue == null || !current) return;
      try {
        const next = normalize(JSON.parse(e.newValue));
        if (!next) return;
        if (JSON.stringify(next) === JSON.stringify(current)) return;
        dispatch({ type: "IMPORT", state: next });
      } catch {
        /* malformed write in another tab — keep what we have */
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<StateValue>(() => ({ state: state ?? EMPTY, hydrated }), [state, hydrated]);
  return (
    <StateContext.Provider value={value}>
      <DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider>
    </StateContext.Provider>
  );
}

/** State + hydration flag. Components that only dispatch should use useAppDispatch instead. */
export function useAppState(): StateValue {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error("useAppState must be used within StoreProvider");
  return ctx;
}

/** Dispatch-only subscription — does not re-render on state changes. */
export function useAppDispatch(): React.Dispatch<Action> {
  const ctx = useContext(DispatchContext);
  if (!ctx) throw new Error("useAppDispatch must be used within StoreProvider");
  return ctx;
}

/** Convenience hook for components that need both. */
export function useStore() {
  const { state, hydrated } = useAppState();
  const dispatch = useAppDispatch();
  return { state, dispatch, hydrated };
}
