import type { Metadata, Viewport } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import CommandPalette from "@/components/CommandPalette";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { UndoProvider } from "@/components/Toast";
import { StoreProvider } from "@/lib/store";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://zenith-shouryawired.vercel.app";

const DESCRIPTION = "A calm personal workspace for tasks, habits and notes. Offline-first, private, local-first.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Zenith — tasks, habits, notes",
    template: "%s — Zenith",
  },
  description: DESCRIPTION,
  manifest: `${BASE_PATH}/manifest.webmanifest`,
  openGraph: {
    title: "Zenith",
    description: DESCRIPTION,
    url: "/",
    siteName: "Zenith",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Zenith — a calm personal workspace" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zenith",
    description: DESCRIPTION,
    images: ["/og.png"],
  },
  appleWebApp: {
    capable: true,
    title: "Zenith",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#18181b" },
  ],
};

// Runs before first paint: applies the saved (or system) theme so there is no white flash.
const themeInit = `try{var p=localStorage.getItem("zenith.theme");var d=p?p==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="bg-white font-sans text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
        <StoreProvider>
          <UndoProvider>
            <Sidebar />
            <div className="min-h-screen md:pl-60">{children}</div>
            <CommandPalette />
            <ServiceWorkerRegister />
          </UndoProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
