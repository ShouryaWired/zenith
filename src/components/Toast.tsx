"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const TOAST_MS = 7000;

interface UndoApi {
  /** Runs `perform` immediately, then offers a short Undo window that runs `restore`. */
  runWithUndo: (opts: { label: string; perform: () => void; restore: () => void }) => void;
}

const UndoContext = createContext<UndoApi | null>(null);

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ label: string; undo: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const runWithUndo = useCallback(({ label, perform, restore }: { label: string; perform: () => void; restore: () => void }) => {
    perform();
    if (timer.current) clearTimeout(timer.current);
    setToast({ label, undo: () => { restore(); setToast(null); } });
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const value = useMemo(() => ({ runWithUndo }), [runWithUndo]);

  return (
    <UndoContext.Provider value={value}>
      {children}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2" role="status" aria-live="polite">
          <div className="animate-toast-in flex items-center gap-3 rounded-full bg-zinc-900 py-2 pl-4 pr-2 shadow-lg dark:bg-zinc-100">
            <span className="text-sm text-white dark:text-zinc-900">{toast.label}</span>
            <button
              type="button"
              onClick={toast.undo}
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-300 transition-colors hover:bg-white/20 dark:bg-zinc-900/10 dark:text-indigo-600 dark:hover:bg-zinc-900/20"
            >
              Undo
            </button>
          </div>
        </div>
      )}
    </UndoContext.Provider>
  );
}

export function useUndo(): UndoApi {
  const ctx = useContext(UndoContext);
  if (!ctx) throw new Error("useUndo must be used within UndoProvider");
  return ctx;
}
