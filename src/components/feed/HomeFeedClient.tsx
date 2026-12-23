"use client";

import { useState } from "react";
import Link from "next/link";
import { Clapperboard, Flame, Sparkles } from "lucide-react";
import type { PostDTO, ProfileDTO } from "@/lib/types/domain";
import { cn } from "@/lib/utils";
import { PostComposer } from "@/components/post/PostComposer";
import { InfiniteFeed } from "./InfiniteFeed";

interface HomeFeedClientProps {
  currentUser: ProfileDTO | null;
  configured: boolean;
  publicTrendingPosts?: PostDTO[];
}

const QUICK_TOPICS = [
  { tag: "trending", label: "Trending" },
  { tag: "moviereviews", label: "Film Reviews" },
  { tag: "dailyquote", label: "Daily Quotes" },
  { tag: "ai", label: "AI & Tech" },
  { tag: "books", label: "Books" },
];

export function HomeFeedClient({
  currentUser,
  configured,
  publicTrendingPosts = [],
}: HomeFeedClientProps) {
  const [tab, setTab] = useState<"for-you" | "following">("for-you");
  const [latestPost, setLatestPost] = useState<PostDTO | null>(null);

  return (
    <div className="space-y-4">
      {/* Segmented Feed Control + Topic Jump Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-full pulse-card w-fit">
          <button
            type="button"
            onClick={() => setTab("for-you")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5",
              tab === "for-you"
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            For You
          </button>

          {currentUser && (
            <button
              type="button"
              onClick={() => setTab("following")}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
                tab === "following"
                  ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              )}
            >
              Following
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {QUICK_TOPICS.map((t) => (
            <Link
              key={t.tag}
              href={`/hashtags/${t.tag}`}
              className="shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--accent)] hover:border-[var(--accent)]/40 transition"
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      </div>

      {!configured && (
        <div className="rounded-3xl pulse-card p-5 text-sm space-y-2">
          <p className="font-bold">Connect Supabase to go live</p>
          <p className="text-[var(--muted)]">
            Copy <code>.env.example</code> to <code>.env.local</code>, add your
            Supabase keys, and apply the SQL migrations in{" "}
            <code>supabase/migrations/</code>.
          </p>
        </div>
      )}

      {currentUser ? (
        <>
          <PostComposer
            currentUser={currentUser}
            onPostCreated={(post) => setLatestPost(post)}
          />
          <InfiniteFeed
            key={tab}
            endpoint={
              tab === "for-you"
                ? "/api/v1/feeds/for-you"
                : "/api/v1/feeds/following"
            }
            currentUser={currentUser}
            prependPost={latestPost}
            emptyMessage={
              tab === "following"
                ? "Follow a few Featured Voices in the sidebar to fill this stream."
                : "No posts yet. Publish the first Pulse above!"
            }
          />
        </>
      ) : (
        <>
          {/* Editorial Hero Card for Logged-Out Visitors */}
          <div className="rounded-3xl pulse-card overflow-hidden relative">
            <div className="h-1 w-full bg-gradient-to-r from-[#ff563f] via-[#f59e0b] to-[#6366f1]" />
            <div className="p-6 sm:p-7">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold uppercase tracking-wider mb-3">
                <Flame className="w-3 h-3" />
                Live · Text-First Stream
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Signal over noise.
                <br />
                <span className="text-[var(--muted)] font-bold">
                  Quotes, reviews, and what matters right now.
                </span>
              </h1>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)]">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Daily Quotes
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)]">
                  <Clapperboard className="w-3 h-3 text-amber-500" /> Movie Reviews
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)]">
                  <Flame className="w-3 h-3 text-[var(--accent)]" /> Real-Time Radar
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href="/signup"
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#ff563f] to-[#f59e0b] text-white font-bold text-sm shadow-md hover:brightness-110 transition"
                >
                  Create free account
                </Link>
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-hover)] font-semibold text-sm transition"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>

          <InfiniteFeed
            endpoint="/api/v1/trending?kind=posts"
            currentUser={null}
            initialPosts={publicTrendingPosts}
            emptyMessage="Trending posts will appear here once people start posting."
          />
        </>
      )}
    </div>
  );
}
