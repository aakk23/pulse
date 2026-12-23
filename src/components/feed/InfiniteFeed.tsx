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
      { rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, loading, loadingMore, loadPage]);

  if (loading) {
    return (
      <div className="divide-y divide-[var(--border)]">
        {[1, 2, 3].map((i) => (
          <div key={i} className="px-4 py-4 animate-pulse flex gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--surface-hover)] shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-40 rounded bg-[var(--surface-hover)]" />
              <div className="h-3.5 w-full rounded bg-[var(--surface-hover)]" />
              <div className="h-3.5 w-2/3 rounded bg-[var(--surface-hover)]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-10 text-center">
        <p className="text-sm text-[var(--danger)]">{error}</p>
        <button
          type="button"
          onClick={() => void loadPage(null, true)}
          className="mt-3 px-4 py-1.5 rounded-full bg-[var(--accent)] text-white text-sm font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="px-6 py-12 text-center text-[var(--muted)] text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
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
          <span className="text-xs text-[var(--muted)]">Loading more…</span>
        )}
      </div>
    </div>
  );
}
