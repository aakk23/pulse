"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, TrendingUp } from "lucide-react";
import type { TrendingHashtagDTO } from "@/lib/types/domain";
import { formatCompactCount } from "@/lib/text/format";

interface RightRailProps {
  hashtags: TrendingHashtagDTO[];
}

export function RightRail({ hashtags }: RightRailProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <aside className="hidden lg:flex flex-col gap-4 w-[320px] shrink-0 px-4 py-3 sticky top-0 h-screen overflow-y-auto">
      <form onSubmit={onSubmit} className="relative">
        <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search posts or @handles"
          aria-label="Search Pulse"
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[var(--surface)] border border-transparent focus:border-[var(--accent)] focus:bg-[var(--bg)] outline-none text-sm transition"
        />
      </form>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="px-4 py-3 flex items-center gap-2 border-b border-[var(--border)]">
          <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="font-bold text-[15px]">Trending now</h2>
        </div>

        {hashtags.length === 0 ? (
          <p className="px-4 py-5 text-sm text-[var(--muted)]">
            Trends appear here as conversations pick up.
          </p>
        ) : (
          <ul>
            {hashtags.slice(0, 6).map((item) => (
              <li key={item.tag}>
                <Link
                  href={`/hashtags/${encodeURIComponent(item.tag)}`}
                  className="block px-4 py-3 hover:bg-[var(--surface-hover)] transition"
                >
                  <div className="text-xs text-[var(--muted)]">
                    #{item.rank} · Trending
                  </div>
                  <div className="font-semibold text-[15px]">#{item.tag}</div>
                  <div className="text-xs text-[var(--muted)] mt-0.5">
                    {formatCompactCount(item.postCount24h)} posts in 24h
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/trending"
          className="block px-4 py-3 text-sm font-medium text-[var(--accent)] hover:bg-[var(--surface-hover)] border-t border-[var(--border)] transition"
        >
          Show more
        </Link>
      </section>

      <footer className="px-2 text-xs text-[var(--muted)] flex flex-wrap gap-x-3 gap-y-1">
        <span>Pulse MVP</span>
        <span>·</span>
        <span>Text-first</span>
        <span>·</span>
        <Link href="/trending" className="hover:underline">
          Trending
        </Link>
      </footer>
    </aside>
  );
}
