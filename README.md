# Zenith

A calm, offline-first personal workspace for **tasks, habits and notes**. No account, no server — everything lives in your browser's local storage, and the app keeps working when the network doesn't.

**Live:** <https://zenith-shouryawired.vercel.app> (auto-deployed from `main`) · also on [GitHub Pages](https://shouryawired.github.io/zenith/)

![Quick add via the command palette, then dark mode](docs/screenshots/demo.gif)

| Light | Dark |
| --- | --- |
| ![Dashboard in light mode](docs/screenshots/dashboard-light.png) | ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) |
| ![Insights in light mode](docs/screenshots/insights-light.png) | ![Insights in dark mode](docs/screenshots/insights-dark.png) |

![Tasks page](docs/screenshots/tasks-light.png)

![Notes with markdown and tags](docs/screenshots/notes-light.png)

## Features

- **Dashboard** — today's plan, overdue tracking, habit progress and streak stats at a glance
- **Tasks** — projects, priorities, due dates, search, filters, notes per task
- **Recurring tasks** — daily / weekly / monthly; completing one creates the next occurrence automatically (an overdue repeat catches up to the future, month-ends clamped)
- **Habits** — weekly grid, current and best streaks, 30-day completion rate
- **Habit scheduling** — every day, specific weekdays, or N times a week; streaks and rates respect the schedule (a 3×/week habit counts weeks, not days)
- **Insights** — tasks completed per week (8-week chart), habit consistency and streaks, week-over-week trend
- **Notes** — quick capture, pinning, markdown rendering with a live preview toggle, tags with filtering
- **Command palette** — `⌘K` (or `Ctrl+K` / `/`): jump to any page, add a task with one line, create a note, toggle the theme — and search your existing tasks and notes
- **Keyboard shortcuts** — `n` new task, `g d` / `g t` / `g h` / `g n` / `g i` / `g s` to navigate
- **Dark mode** — follows your system theme, overridable, no flash on load
- **Offline-first (PWA)** — installable; a service worker caches the app shell so Zenith opens with no network
- **Undo instead of nagging** — deletes (and clear/reset) show an undo toast for a few seconds
- **Cross-tab sync** — open Zenith in two tabs; edits appear in both
- **Data safety** — versioned state with sequential migrations, defensive validation of anything read from storage or imported, completions dated in the future (a rolled-back clock) are ignored, debounced writes with a flush when the tab hides, one-click JSON backup export/import

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` or `/` | Command palette (also searches tasks and notes) |
| `n` | New task |
| `g d` `g t` `g h` `g n` `g i` `g s` | Go to Dashboard / Tasks / Habits / Notes / Insights / Settings |
| `↑↓ ↵ esc` | Navigate the palette |

## Tech

Next.js (App Router) · React · Tailwind CSS · localStorage persistence with a reducer store (`src/lib/state.ts` holds the pure logic: normalize, migrations, reducer — covered by [Vitest](src/lib) unit tests). Ships as a static site or a standard Next.js build; 34 icons hand-rolled as inline SVGs, zero icon dependencies.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # vitest unit tests
npm run lint     # eslint
```

## Deploy

**Vercel (canonical):** the project is connected to this repository — every push to `main` is built with `npm run build` (no env vars needed) and deployed to <https://zenith-shouryawired.vercel.app>. Manual deploys: `npx vercel deploy --prod`.

**GitHub Pages (secondary):** `.github/workflows/deploy.yml` builds the static export (with the `/zenith` base path) and publishes it via Actions. One-time setup on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**. The `gh-pages` branch is no longer used.

CI (`.github/workflows/ci.yml`) runs lint, tests and a build on every PR and push to `main`.

Data is per-browser and per-origin — keep using the same domain to keep your data, and export a backup from Settings from time to time.

## License

[MIT](LICENSE)
