"use client";

import React, { useEffect, useState } from "react";
import { Icon, type IconName } from "./icons";

const THEME_KEY = "zenith.theme";

export type ThemePref = "system" | "light" | "dark";

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* private mode — session-only theme is fine */
  }
  window.dispatchEvent(new CustomEvent("zenith:theme", { detail: pref }));
}

/** Icon button that flips the effective mode. Also keeps a live link to the OS preference while "System" is set. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    window.addEventListener("zenith:theme", sync);
    return () => window.removeEventListener("zenith:theme", sync);
  }, []);

  // Follow the OS while the preference is "system".
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (getThemePref() === "system") {
        document.documentElement.classList.toggle("dark", mq.matches);
        window.dispatchEvent(new CustomEvent("zenith:theme", { detail: "system" }));
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const isDark = dark === true;
  return (
    <button
      type="button"
      onClick={() => applyTheme(isDark ? "light" : "dark")}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/50 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 ${className}`}
    >
      <Icon name={isDark ? "sun" : "moon"} className="h-4 w-4" />
    </button>
  );
}

/** Three-way picker used in Settings. Renders neutral until mounted to stay hydration-safe. */
export function ThemeSegmented() {
  const [pref, setPref] = useState<ThemePref | null>(null);

  useEffect(() => {
    const sync = () => setPref(getThemePref());
    sync();
    window.addEventListener("zenith:theme", sync);
    return () => window.removeEventListener("zenith:theme", sync);
  }, []);

  if (pref === null) return <div className="h-9 w-64 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />;

  const options: { key: ThemePref; label: string; icon: IconName }[] = [
    { key: "system", label: "System", icon: "repeat" },
    { key: "light", label: "Light", icon: "sun" },
    { key: "dark", label: "Dark", icon: "moon" },
  ];

  return (
    <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => applyTheme(o.key)}
          aria-pressed={pref === o.key}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            pref === o.key
              ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100"
              : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          }`}
        >
          <Icon name={o.icon} className="h-3.5 w-3.5" />
          {o.label}
        </button>
      ))}
    </div>
  );
}
