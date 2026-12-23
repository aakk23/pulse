"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PostDTO, ProfileDTO } from "@/lib/types/domain";
import { PostCard } from "@/components/post/PostCard";

interface InfiniteFeedProps {
  endpoint: string;
  currentUser: ProfileDTO | null;
  initialPosts?: PostDTO[];
  initialCursor?: string | null;
  emptyMessage?: string;
  prependPost?: PostDTO | null;
}

export function InfiniteFeed({
  endpoint,
  currentUser,
  initialPosts,
  initialCursor = null,
  emptyMessage = "No posts yet.",
  prependPost = null,
}: InfiniteFeedProps) {
  const [posts, setPosts] = useState<PostDTO[]>(initialPosts ?? []);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loading, setLoading] = useState(!initialPosts);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadPage = useCallback(
    async (nextCursor: string | null, reset: boolean) => {
      try {
        setError(null);
        if (reset) setLoading(true);
        else setLoadingMore(true);

        const sep = endpoint.includes("?") ? "&" : "?";
        const url = nextCursor
          ? `${endpoint}${sep}cursor=${encodeURIComponent(nextCursor)}`
          : endpoint;

        const res = await fetch(url);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error?.message || "Failed to load feed");
        }

        const fetched = (json.data ?? []) as PostDTO[];
        setPosts((prev) => {
          if (reset) return fetched;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...fetched.filter((p) => !seen.has(p.id))];
        });
        setCursor(json.nextCursor ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load posts");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [endpoint]
  );

  useEffect(() => {
    if (!initialPosts) {
      void loadPage(null, true);
    }
  }, [endpoint, initialPosts, loadPage]);

  useEffect(() => {
    if (!prependPost) return;
    setPosts((prev) =>
      prev.some((p) => p.id === prependPost.id) ? prev : [prependPost, ...prev]
    );
  }, [prependPost]);

  useEffect(() => {
    if (!cursor || loading || loadingMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadPage(cursor, false);
        }
      },
      { rootMargin: "260px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, loading, loadingMore, loadPage]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-3xl pulse-card p-5 animate-pulse space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--surface-hover)] shrink-0" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-32 rounded-full bg-[var(--surface-hover)]" />
                <div className="h-2.5 w-20 rounded-full bg-[var(--surface-hover)]" />
              </div>
            </div>
            <div className="h-3.5 w-full rounded-full bg-[var(--surface-hover)]" />
            <div className="h-3.5 w-3/4 rounded-full bg-[var(--surface-hover)]" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl pulse-card px-6 py-10 text-center">
        <p className="text-sm text-[var(--danger)]">{error}</p>
        <button
          type="button"
          onClick={() => void loadPage(null, true)}
          className="mt-4 px-5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="rounded-3xl pulse-card px-6 py-12 text-center text-[var(--muted)] text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <PostCard
          key={`${post.id}-${post.repostedBy?.id ?? "orig"}`}
          post={post}
          currentUser={currentUser}
          onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
          onQuoteCreated={(q) => setPosts((prev) => [q, ...prev])}
        />
      ))}

      <div ref={sentinelRef} className="py-6 flex justify-center">
        {loadingMore && (
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full pulse-card text-xs text-[var(--muted)] font-medium">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse-dot" />
            Loading more…
          </span>
        )}
      </div>
    </div>
  );
}
