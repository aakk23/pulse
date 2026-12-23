"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Flame, Search, Sparkles, Users } from "lucide-react";
import type { ProfileDTO, TrendingHashtagDTO } from "@/lib/types/domain";
import { formatCompactCount } from "@/lib/text/format";
import { Avatar } from "@/components/ui/Avatar";
import { FollowButton } from "@/components/profile/FollowButton";

interface RightRailProps {
  hashtags: TrendingHashtagDTO[];
  curators: ProfileDTO[];
  isAuthenticated: boolean;
}

export function RightRail({
  hashtags,
  curators,
  isAuthenticated,
}: RightRailProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  const maxScore = Math.max(1, ...hashtags.map((h) => h.score));

  return (
    <aside className="hidden lg:flex flex-col gap-4 w-[330px] shrink-0 sticky top-20 h-fit pb-10">
      {/* Compact Search Card */}
      <form onSubmit={onSubmit} className="relative">
        <Search className="w-4 h-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search quotes, films, @handles…"
          aria-label="Search Pulse"
          className="w-full pl-11 pr-4 py-3 rounded-2xl pulse-card focus:border-[var(--accent)] outline-none text-sm placeholder:text-[var(--muted)] transition"
        />
      </form>

      {/* Pulse Radar — velocity heat bars */}
      <section className="rounded-3xl pulse-card overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] animate-pulse-dot" />
            <h2 className="font-bold text-[15px] tracking-tight">Pulse Radar</h2>
          </div>
          <Link
            href="/trending"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            All trends
          </Link>
        </div>

        {hashtags.length === 0 ? (
          <p className="px-5 py-6 text-sm text-[var(--muted)]">
            Radar updates automatically as conversations spike.
          </p>
        ) : (
          <ul className="p-2 space-y-1">
            {hashtags.slice(0, 6).map((item) => {
              const pct = Math.max(16, Math.round((item.score / maxScore) * 100));
              return (
                <li key={item.tag}>
                  <Link
                    href={`/hashtags/${encodeURIComponent(item.tag)}`}
                    className="block px-3 py-2.5 rounded-2xl hover:bg-[var(--surface-hover)] transition group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-num text-[11px] font-semibold text-[var(--muted)] w-5">
                          0{item.rank}
                        </span>
                        <span className="font-semibold text-[14px] truncate group-hover:text-[var(--accent)] transition">
                          #{item.tag}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-[var(--muted)] shrink-0">
                        {formatCompactCount(item.postCount24h)}
                      </span>
                    </div>
                    <div className="mt-1.5 ml-7 h-1 rounded-full bg-[var(--border)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--quote)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Featured Curators Card */}
      {curators.length > 0 && (
        <section className="rounded-3xl pulse-card overflow-hidden">
          <div className="px-5 py-4 flex items-center gap-2 border-b border-[var(--border)]">
            <Users className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-bold text-[15px] tracking-tight">Featured Voices</h2>
          </div>

          <ul className="p-2 space-y-1">
            {curators.map((user) => (
              <li
                key={user.id}
                className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl hover:bg-[var(--surface-hover)] transition"
              >
                <Link
                  href={`/${encodeURIComponent(user.handle)}`}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <Avatar
                    displayName={user.displayName}
                    handle={user.handle}
                    avatarUrl={user.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate leading-tight">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-[var(--muted)] truncate">
                      @{user.handle}
                    </div>
                  </div>
                </Link>
                <FollowButton
                  handle={user.handle}
                  initialFollowing={Boolean(user.isFollowing)}
                  isAuthenticated={isAuthenticated}
                  compact
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Subtle Brand Footer */}
      <div className="px-3 flex items-center justify-between text-[11px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1">
          <Flame className="w-3 h-3 text-[var(--accent)]" />
          Pulse · Signal over noise
        </span>
        <span className="inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[var(--quote)]" />
          Text-first
        </span>
      </div>
    </aside>
  );
}
