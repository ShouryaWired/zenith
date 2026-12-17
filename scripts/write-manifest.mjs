// Writes public/manifest.webmanifest with paths adapted to the deploy target.
// - Vercel (default): no env vars -> root paths ("/", "/icon-192.png", ...)
// - GitHub Pages: NEXT_PUBLIC_BASE_PATH=/zenith -> prefixed paths
// Runs automatically before every build via the "prebuild" npm hook.
import { writeFileSync } from "node:fs";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const manifest = {
  name: "Zenith — tasks, habits, notes",
  short_name: "Zenith",
  description: "A calm personal workspace for tasks, habits and notes.",
  start_url: `${base}/`,
  scope: `${base}/`,
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#4f46e5",
  icons: [
    { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png" },
    { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png" },
    { src: `${base}/icon-512-maskable.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

writeFileSync("public/manifest.webmanifest", JSON.stringify(manifest, null, 2) + "\n");
console.log(`manifest written for base path "${base || "/"}"`);
