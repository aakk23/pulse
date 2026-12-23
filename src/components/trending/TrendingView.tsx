"use client";

import { useState } from "react";
import Link from "next/link";
import { Flame, TrendingUp } from "lucide-react";
import type { ProfileDTO, TrendingResponseDTO } from "@/lib/types/domain";
import { formatCompactCount } from "@/lib/text/format";
import { cn } from "@/lib/utils";
import { PostCard } from "@/components/post/PostCard";

interface TrendingViewProps {
  data: TrendingResponseDTO;
  currentUser: ProfileDTO | null;
}

export function TrendingView({ data, currentUser }: TrendingViewProps) {
  const [tab, setTab] = useState<"hashtags" | "posts">("hashtags");

  return (
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)]">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="text-lg font-extrabold">Trending</h1>
          </div>
          {data.computedAt && (
            <span className="text-xs text-[var(--muted)]">
              Updated {new Date(data.computedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
        </div>

        <div className="flex">
          <button
            type="button"
            onClick={() => setTab("hashtags")}
            className={cn(
              "flex-1 py-3 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
              tab === "hashtags" ? "text-[var(--fg)]" : "text-[var(--muted)]"
            )}
          >
            Hashtags
            {tab === "hashtags" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 rounded-full bg-[var(--accent)]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("posts")}
            className={cn(
              "flex-1 py-3 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
              tab === "posts" ? "text-[var(--fg)]" : "text-[var(--muted)]"
            )}
          >
            Top Posts
            {tab === "posts" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 rounded-full bg-[var(--accent)]" />
            )}
          </button>
        </div>
      </div>

      {tab === "hashtags" ? (
        data.hashtags.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
            No trending hashtags yet. Use #hashtags in posts and trigger a recompute to
            populate trends.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {data.hashtags.map((item) => (
              <li key={item.tag}>
                <Link
                  href={`/hashtags/${encodeURIComponent(item.tag)}`}
                  className="flex items-center justify-between px-4 py-3.5 hover:bg-[var(--surface-hover)] transition"
                >
                  <div>
                    <div className="text-xs text-[var(--muted)]">
                      #{item.rank} · Trending
                    </div>
                    <div className="font-bold text-[16px] mt-0.5">#{item.tag}</div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {formatCompactCount(item.postCount24h)} posts in 24h
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 rounded-full">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{item.score.toFixed(1)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : data.posts.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
          No trending posts yet.
        </div>
      ) : (
        <div>
          {data.posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))}
        </div>
      )}
    </div>
  );
}
