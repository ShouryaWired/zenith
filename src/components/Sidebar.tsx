"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { todayStr } from "@/lib/date";
import { habitDoneToday } from "@/lib/habits";
import { Icon, type IconName } from "./icons";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Dashboard", icon: "home" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/habits", label: "Habits", icon: "repeat" },
  { href: "/notes", label: "Notes", icon: "note" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function useCounts(): Record<string, string> {
  const { state, hydrated } = useStore();
  if (!hydrated) return {};
  const t = todayStr();
  const open = state.tasks.filter((x) => !x.completed && x.dueDate && x.dueDate <= t).length;
  const done = state.habits.filter(habitDoneToday).length;
  return { "/tasks": String(open || ""), "/habits": `${done}/${state.habits.length}` };
}

function Brand({ small }: { small?: boolean }) {
  return (
    <span className={`flex items-center justify-center rounded-lg bg-zinc-900 text-white ${small ? "h-6 w-6" : "h-7 w-7"}`}>
      <svg viewBox="0 0 24 24" fill="currentColor" className={small ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true">
        <path d="M3 19 10 7l4.5 7L17 10l4 9z" />
      </svg>
    </span>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const path = (pathname ?? "/").replace(/\/+$/, "") || "/";
  const counts = useCounts();

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-zinc-200 bg-zinc-50/70 md:flex">
        <Link href="/" className="flex items-center gap-2.5 px-4 pb-5 pt-6">
          <Brand />
          <span>
            <span className="block text-sm font-semibold tracking-tight text-zinc-900">Zenith</span>
            <span className="block text-[11px] text-zinc-400">personal workspace</span>
          </span>
        </Link>
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map((item) => {
            const active = path === item.href;
            const badge = counts[item.href];
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200/60"
                    : "text-zinc-500 hover:bg-zinc-200/40 hover:text-zinc-700"
                }`}
              >
                <Icon name={item.icon} className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                {badge && (
                  <span className="rounded-full bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-zinc-500">
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <p className="px-4 pb-5 text-[11px] leading-relaxed text-zinc-400">Your data stays in this browser.</p>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-1 border-b border-zinc-200 bg-white/90 px-3 backdrop-blur md:hidden">
        <Link href="/" aria-label="Zenith home" className="mr-2">
          <Brand small />
        </Link>
        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          {NAV.map((item) => {
            const active = path === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`flex items-center rounded-lg px-3 py-2 ${
                  active ? "bg-zinc-100 text-zinc-900" : "text-zinc-400 hover:text-zinc-600"
                }`}
              >
                <Icon name={item.icon} className="h-5 w-5" />
              </Link>
            );
          })}
        </div>
      </div>
      <div className="h-14 md:hidden" />
    </>
  );
}
