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

The included GitHub Actions workflow (`.github/workflows/deploy.yml`) builds the app as a static site and publishes it to GitHub Pages on every push to `main`. The site is served at `https://<user>.github.io/<repo>/`.

Data is per-browser and per-origin — keep using the same domain to keep your data, and export a backup from Settings from time to time.
