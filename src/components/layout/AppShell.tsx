"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bookmark,
  Flame,
  Home,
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
  children: React.ReactNode;
}

export function AppShell({
  currentUser,
  trendingHashtags,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    {
      href: "/trending",
      label: "Trending",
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
            label: "Bookmarks",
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
    <div className="min-h-screen flex justify-center bg-[var(--bg)] text-[var(--fg)]">
      {/* Left Navigation Rail (Desktop / Tablet) */}
      <header className="hidden sm:flex flex-col justify-between sticky top-0 h-screen w-[72px] xl:w-[240px] shrink-0 px-2 xl:px-4 py-3 border-r border-[var(--border)]">
        <div className="flex flex-col gap-1">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-full hover:bg-[var(--surface-hover)] transition w-fit mb-2"
            aria-label="Pulse Home"
          >
            <span className="w-8 h-8 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </span>
            <span className="hidden xl:inline font-extrabold text-xl tracking-tight">
              Pulse
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-4 px-3.5 py-2.5 rounded-full hover:bg-[var(--surface-hover)] transition w-fit xl:w-full",
                    active ? "font-bold text-[var(--fg)]" : "font-normal text-[var(--fg)]"
                  )}
                >
                  <Icon
                    className={cn("w-6 h-6 shrink-0", active && "text-[var(--accent)]")}
                  />
                  <span className="hidden xl:inline text-[17px]">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {!currentUser && (
            <Link
              href="/login"
              className="mt-4 flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold py-2.5 px-4 transition"
            >
              <LogIn className="w-5 h-5 shrink-0" />
              <span className="hidden xl:inline">Sign in</span>
            </Link>
          )}
        </div>

        {currentUser && (
          <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
            <Link
              href={`/${currentUser.handle}`}
              className="flex items-center gap-3 p-2 rounded-full hover:bg-[var(--surface-hover)] transition"
            >
              <Avatar
                displayName={currentUser.displayName}
                handle={currentUser.handle}
                avatarUrl={currentUser.avatarUrl}
                size="sm"
              />
              <div className="hidden xl:block min-w-0">
                <div className="text-sm font-semibold truncate">
                  {currentUser.displayName}
                </div>
                <div className="text-xs text-[var(--muted)] truncate">
                  @{currentUser.handle}
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-3 px-3 py-2 rounded-full text-sm text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] transition w-fit xl:w-full cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Sign out</span>
            </button>
          </div>
        )}
      </header>

      {/* Center Column */}
      <main className="w-full max-w-[600px] min-h-screen sm:border-r border-[var(--border)] pb-16 sm:pb-0">
        {children}
      </main>

      {/* Right Rail */}
      <RightRail hashtags={trendingHashtags} />

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg)]/95 backdrop-blur border-t border-[var(--border)] flex items-center justify-around py-2"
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
                "p-2 rounded-full",
                active ? "text-[var(--accent)]" : "text-[var(--muted)]"
              )}
            >
              <Icon className="w-6 h-6" />
            </Link>
          );
        })}
        {currentUser ? (
          <Link
            href={`/${currentUser.handle}`}
            aria-label="Profile"
            className={cn(
              "p-2 rounded-full",
              pathname === `/${currentUser.handle}`
                ? "text-[var(--accent)]"
                : "text-[var(--muted)]"
            )}
          >
            <User className="w-6 h-6" />
          </Link>
        ) : (
          <Link
            href="/login"
            aria-label="Sign in"
            className="p-2 rounded-full text-[var(--accent)]"
          >
            <LogIn className="w-6 h-6" />
          </Link>
        )}
      </nav>
    </div>
  );
}
