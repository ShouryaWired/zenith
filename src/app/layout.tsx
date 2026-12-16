import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Zenith — tasks, habits, notes",
  description: "A calm personal workspace for tasks, habits and notes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-white font-sans text-zinc-900 antialiased">
        <StoreProvider>
          <Sidebar />
          <div className="min-h-screen md:pl-60">{children}</div>
        </StoreProvider>
      </body>
    </html>
  );
}
