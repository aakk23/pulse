"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { PostDTO, ProfileDTO } from "@/lib/types/domain";
import { formatCompactCount } from "@/lib/text/format";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { PostCard } from "@/components/post/PostCard";

interface SearchViewProps {
  initialQuery: string;
  initialType: "posts" | "users";
  currentUser: ProfileDTO | null;
}

export function SearchView({
  initialQuery,
  initialType,
  currentUser,
}: SearchViewProps) {
  const router = useRouter();
  const [input, setInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [type, setType] = useState<"posts" | "users">(initialType);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [users, setUsers] = useState<ProfileDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInput(initialQuery);
    setActiveQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!activeQuery.trim()) {
      setPosts([]);
      setUsers([]);
      return;
    }

    let cancelled = false;
    async function run() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/v1/search?q=${encodeURIComponent(activeQuery.trim())}&type=${type}`
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || "Search failed");
        if (cancelled) return;
        if (type === "users") setUsers((json.data ?? []) as ProfileDTO[]);
        else setPosts((json.data ?? []) as PostDTO[]);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Search failed");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [activeQuery, type]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setActiveQuery(trimmed);
    router.replace(`/search?q=${encodeURIComponent(trimmed)}&type=${type}`);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl pulse-card p-4 space-y-3">
        <form onSubmit={onSubmit} className="relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search movie reviews, quotes, keywords, or @handles…"
            aria-label="Search Pulse"
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm transition"
          />
        </form>

        <div className="inline-flex p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => setType("posts")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
              type === "posts"
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            )}
          >
            Posts
          </button>
          <button
            type="button"
            onClick={() => setType("users")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
              type === "users"
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            )}
          >
            People
          </button>
        </div>
      </div>

      {!activeQuery.trim() ? (
        <div className="rounded-3xl pulse-card px-6 py-12 text-center text-sm text-[var(--muted)]">
          Try searching “Nolan”, “discipline”, “AI”, or a handle like “cinephile”.
        </div>
      ) : loading ? (
        <div className="rounded-3xl pulse-card px-6 py-10 text-center text-sm text-[var(--muted)]">
          Searching…
        </div>
      ) : error ? (
        <div className="rounded-3xl pulse-card px-6 py-10 text-center text-sm text-[var(--danger)]">
          {error}
        </div>
      ) : type === "users" ? (
        users.length === 0 ? (
          <div className="rounded-3xl pulse-card px-6 py-12 text-center text-sm text-[var(--muted)]">
            No people found for “{activeQuery}”.
          </div>
        ) : (
          <div className="space-y-3">
            {users.map((user) => (
              <Link
                key={user.id}
                href={`/${encodeURIComponent(user.handle)}`}
                className="flex items-start gap-3.5 rounded-3xl pulse-card p-4 hover:border-[var(--border-strong)] transition"
              >
                <Avatar
                  displayName={user.displayName}
                  handle={user.handle}
                  avatarUrl={user.avatarUrl}
                />
                <div className="min-w-0 flex-1">
                  <div className="font-bold truncate">{user.displayName}</div>
                  <div className="text-xs text-[var(--muted)] font-mono-num">
                    @{user.handle} · {formatCompactCount(user.followersCount)} followers
                  </div>
                  {user.bio && (
                    <p className="text-sm mt-1.5 line-clamp-2 text-[var(--fg)]/90">
                      {user.bio}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )
      ) : posts.length === 0 ? (
        <div className="rounded-3xl pulse-card px-6 py-12 text-center text-sm text-[var(--muted)]">
          No posts found for “{activeQuery}”.
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))}
        </div>
      )}
    </div>
  );
}
