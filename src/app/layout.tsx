import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { getShellContext } from "@/lib/server/context";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pulse — Signal Over Noise",
    template: "%s · Pulse",
  },
  description:
    "A modern, text-first stream for daily quotes, sharp movie reviews, and what's spiking right now.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#ff563f",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser, trendingHashtags, featuredCurators } = await getShellContext();

  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body>
        <ToastProvider>
          <AppShell
            currentUser={currentUser}
            trendingHashtags={trendingHashtags}
            featuredCurators={featuredCurators}
          >
            {children}
          </AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
