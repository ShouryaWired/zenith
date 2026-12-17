"use client";

import { useEffect } from "react";

/** Registers the service worker in production builds only (never in dev, where it would fight HMR). */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    navigator.serviceWorker.register(`${base}/sw.js`).catch(() => {
      // offline support is best-effort; the app works online regardless
    });
  }, []);
  return null;
}
