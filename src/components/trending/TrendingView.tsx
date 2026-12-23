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
  const maxScore = Math.max(1, ...data.hashtags.map((h) => h.score));

  return (
    <div className="space-y-4">
      <div className="rounded-3xl pulse-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </span>
            <h1 className="text-xl font-extrabold tracking-tight">Pulse Radar</h1>
          </div>
          <p className="text-xs text-[var(--muted)] mt-1">
            Velocity-ranked topics spiking over the last 24 hours
            {data.computedAt
              ? ` · Updated ${new Date(data.computedAt).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}`
              : ""}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] w-fit">
          <button
            type="button"
            onClick={() => setTab("hashtags")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
              tab === "hashtags"
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            )}
          >
            Topics
          </button>
          <button
            type="button"
            onClick={() => setTab("posts")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
              tab === "posts"
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            )}
          >
            Top Posts
          </button>
        </div>
      </div>

      {tab === "hashtags" ? (
        data.hashtags.length === 0 ? (
          <div className="rounded-3xl pulse-card px-6 py-12 text-center text-sm text-[var(--muted)]">
            No trending topics yet.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {data.hashtags.map((item) => {
              const pct = Math.max(14, Math.round((item.score / maxScore) * 100));
              return (
                <Link
                  key={item.tag}
                  href={`/hashtags/${encodeURIComponent(item.tag)}`}
                  className="rounded-3xl pulse-card p-5 hover:border-[var(--border-strong)] hover:-translate-y-[1px] transition group flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-num text-xs font-semibold text-[var(--muted)]">
                      #{String(item.rank).padStart(2, "0")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 rounded-full font-mono-num">
                      <TrendingUp className="w-3 h-3" />
                      {item.score.toFixed(1)}
                    </span>
                  </div>

                  <div>
                    <div className="font-extrabold text-lg group-hover:text-[var(--accent)] transition">
                      #{item.tag}
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5 font-mono-num">
                      {formatCompactCount(item.postCount24h)} posts in 24h
                    </div>
                  </div>

                  <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--quote)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )
      ) : data.posts.length === 0 ? (
        <div className="rounded-3xl pulse-card px-6 py-12 text-center text-sm text-[var(--muted)]">
          No trending posts yet.
        </div>
      ) : (
        <div className="space-y-3">
          {data.posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))}
        </div>
      )}
    </div>
  );
}
