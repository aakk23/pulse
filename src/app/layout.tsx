import type { Metadata, Viewport } from "next";
import { getShellContext } from "@/lib/server/context";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Pulse",
    template: "%s · Pulse",
  },
  description:
    "Fast, text-first conversations with transparent recommendations and real-time trending.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#1d9bf0",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser, trendingHashtags } = await getShellContext();

  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <AppShell currentUser={currentUser} trendingHashtags={trendingHashtags}>
            {children}
          </AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
