# Zenith

A calm, offline-first personal workspace for **tasks, habits and notes**. Minimal design, no account, no server — all data lives in your browser's local storage.

## Features

- **Dashboard** — today's plan, habit progress and streak stats at a glance
- **Tasks** — projects, priorities, due dates, search, overdue tracking
- **Habits** — weekly grid, current and best streaks, 30-day completion rate
- **Notes** — quick capture, pinning, search
- **Settings** — export/import JSON backups, clear or reset sample data

## Tech

Next.js (App Router) - React - Tailwind CSS - localStorage persistence. Ships as a fully static site (no server code).

## Develop

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

This site is statically deployed from the `gh-pages` branch and served at `https://shouryawired.github.io/zenith/`. To publish an updated build:

```bash
BUILD_MODE=export NEXT_PUBLIC_BASE_PATH=/zenith npm run build
# then commit the contents of ./out to the gh-pages branch and push
```

Note: a GitHub Actions workflow (auto-deploy on push) can be added instead, but workflow files must be added through the GitHub UI or a token with the `workflow` scope.

Data is per-browser and per-origin — keep using the same domain to keep your data, and export a backup from Settings from time to time.
