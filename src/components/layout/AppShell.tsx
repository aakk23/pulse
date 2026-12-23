"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bookmark,
  Compass,
  Flame,
  LogIn,
  LogOut,
  Search,
  User,
} from "lucide-react";
import type { ProfileDTO, TrendingHashtagDTO } from "@/lib/types/domain";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { RightRail } from "./RightRail";

interface AppShellProps {
  currentUser: ProfileDTO | null;
  trendingHashtags: TrendingHashtagDTO[];
  featuredCurators: ProfileDTO[];
  children: React.ReactNode;
}

export function AppShell({
  currentUser,
  trendingHashtags,
  featuredCurators,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/", label: "Stream", icon: Compass, match: (p: string) => p === "/" },
    {
      href: "/trending",
      label: "Radar",
      icon: Flame,
      match: (p: string) => p.startsWith("/trending"),
    },
    {
      href: "/search",
      label: "Search",
      icon: Search,
      match: (p: string) => p.startsWith("/search"),
    },
    ...(currentUser
      ? [
          {
            href: "/bookmarks",
            label: "Saved",
            icon: Bookmark,
            match: (p: string) => p.startsWith("/bookmarks"),
          },
          {
            href: `/${currentUser.handle}`,
            label: "Profile",
            icon: User,
            match: (p: string) => p === `/${currentUser.handle}`,
          },
        ]
      : []),
  ];

  async function handleSignOut() {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Floating Modern Top Navigation Bar (Desktop & Mobile Brand Header) */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
        <div className="max-w-[1060px] mx-auto flex items-center justify-between gap-3">
          {/* Brand Mark */}
          <Link
            href="/"
            className="pointer-events-auto pulse-glass px-3.5 py-2 rounded-full flex items-center gap-2.5 hover:border-[var(--border-strong)] transition"
            aria-label="Pulse Home"
          >
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#ff563f] to-[#f59e0b] text-white flex items-center justify-center shadow-sm">
              <Activity className="w-4 h-4 stroke-[2.5]" />
            </span>
            <span className="font-extrabold text-[17px] tracking-tight">Pulse</span>
          </Link>

          {/* Centered Floating Pill Navigation (Desktop / Tablet) */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex pointer-events-auto pulse-glass p-1 rounded-full items-center gap-0.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold transition",
                    active
                      ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)]"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right User Action Pill */}
          <div className="pointer-events-auto flex items-center gap-2">
            {currentUser ? (
              <div className="pulse-glass pl-1.5 pr-2 py-1 rounded-full flex items-center gap-2">
                <Link
                  href={`/${currentUser.handle}`}
                  className="flex items-center gap-2 pr-1 hover:opacity-85 transition"
                >
                  <Avatar
                    displayName={currentUser.displayName}
                    handle={currentUser.handle}
                    avatarUrl={currentUser.avatarUrl}
                    size="sm"
                    className="rounded-full"
                  />
                  <span className="hidden md:inline text-xs font-semibold max-w-[110px] truncate">
                    @{currentUser.handle}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="pulse-glass px-4 py-2 rounded-full text-xs font-semibold hover:border-[var(--border-strong)] transition hidden sm:inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-[#ff563f] to-[#f59e0b] text-white text-xs font-bold shadow-md hover:brightness-110 transition"
                >
                  Join Pulse
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Two-Zone Bento Container */}
      <div className="flex-1 w-full max-w-[1060px] mx-auto px-3 sm:px-6 pt-3 pb-24 sm:pb-12 flex items-start gap-6 justify-center">
        <main className="w-full max-w-[680px] min-w-0">{children}</main>

        <RightRail
          hashtags={trendingHashtags}
          curators={featuredCurators}
          isAuthenticated={Boolean(currentUser)}
        />
      </div>

      {/* Floating Mobile Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 pulse-glass px-2 py-1.5 rounded-full flex items-center gap-1"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className={cn(
                "p-2.5 rounded-full transition",
                active
                  ? "bg-[var(--fg)] text-[var(--bg)]"
                  : "text-[var(--muted)]"
              )}
            >
              <Icon className="w-5 h-5" />
            </Link>
          );
        })}
        {currentUser ? (
          <Link
            href={`/${currentUser.handle}`}
            aria-label="Profile"
            className={cn(
              "p-2.5 rounded-full transition",
              pathname === `/${currentUser.handle}`
                ? "bg-[var(--fg)] text-[var(--bg)]"
                : "text-[var(--muted)]"
            )}
          >
            <User className="w-5 h-5" />
          </Link>
        ) : (
          <Link
            href="/login"
            aria-label="Sign in"
            className="p-2.5 rounded-full text-[var(--accent)]"
          >
            <LogIn className="w-5 h-5" />
          </Link>
        )}
      </nav>
    </div>
  );
}
