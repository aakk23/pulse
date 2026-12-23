"use client";

import { useState } from "react";
import Link from "next/link";
import type { PostDTO, ProfileDTO } from "@/lib/types/domain";
import { cn } from "@/lib/utils";
import { PostComposer } from "@/components/post/PostComposer";
import { InfiniteFeed } from "./InfiniteFeed";

interface HomeFeedClientProps {
  currentUser: ProfileDTO | null;
  configured: boolean;
  publicTrendingPosts?: PostDTO[];
}

export function HomeFeedClient({
  currentUser,
  configured,
  publicTrendingPosts = [],
}: HomeFeedClientProps) {
  const [tab, setTab] = useState<"for-you" | "following">("for-you");
  const [latestPost, setLatestPost] = useState<PostDTO | null>(null);

  return (
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] flex">
        <button
          type="button"
          onClick={() => setTab("for-you")}
          className={cn(
            "flex-1 py-3.5 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
            tab === "for-you" ? "text-[var(--fg)]" : "text-[var(--muted)]"
          )}
        >
          For you
          {tab === "for-you" && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 rounded-full bg-[var(--accent)]" />
          )}
        </button>

        {currentUser && (
          <button
            type="button"
            onClick={() => setTab("following")}
            className={cn(
              "flex-1 py-3.5 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
              tab === "following" ? "text-[var(--fg)]" : "text-[var(--muted)]"
            )}
          >
            Following
            {tab === "following" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 rounded-full bg-[var(--accent)]" />
            )}
          </button>
        )}
      </div>

      {!configured && (
        <div className="m-4 p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-sm space-y-2">
          <p className="font-semibold">Connect Supabase to go live</p>
          <p className="text-[var(--muted)]">
            Copy <code>.env.example</code> to <code>.env.local</code>, add your free
            Supabase project URL/keys, and run the two SQL migrations in{" "}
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
                ? "Follow people to see their latest posts here."
                : "No posts yet. Publish the first Pulse above!"
            }
          />
        </>
      ) : (
        <>
          <div className="px-4 py-6 border-b border-[var(--border)] bg-[var(--surface)]/50">
            <h1 className="text-xl font-extrabold tracking-tight">
              Short, sharp, text-first conversations.
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              Sign in to publish 280-character posts, build your feed, and follow topics
              you care about.
            </p>
            <div className="mt-4 flex gap-2">
              <Link
                href="/signup"
                className="px-4 py-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm transition"
              >
                Create account
              </Link>
              <Link
                href="/login"
                className="px-4 py-2 rounded-full border border-[var(--border)] hover:bg-[var(--surface-hover)] font-semibold text-sm transition"
              >
                Sign in
              </Link>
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
