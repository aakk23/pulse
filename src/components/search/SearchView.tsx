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
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)]">
        <form onSubmit={onSubmit} className="px-4 py-3 relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-7.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search posts or @handles"
            aria-label="Search Pulse"
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[var(--surface)] border border-transparent focus:border-[var(--accent)] focus:bg-[var(--bg)] outline-none text-sm transition"
          />
        </form>

        <div className="flex">
          <button
            type="button"
            onClick={() => setType("posts")}
            className={cn(
              "flex-1 py-3 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
              type === "posts" ? "text-[var(--fg)]" : "text-[var(--muted)]"
            )}
          >
            Posts
            {type === "posts" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-[var(--accent)]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setType("users")}
            className={cn(
              "flex-1 py-3 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
              type === "users" ? "text-[var(--fg)]" : "text-[var(--muted)]"
            )}
          >
            People
            {type === "users" && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-[var(--accent)]" />
            )}
          </button>
        </div>
      </div>

      {!activeQuery.trim() ? (
        <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
          Try searching keywords from posts or a partial @handle.
        </div>
      ) : loading ? (
        <div className="px-6 py-10 text-center text-sm text-[var(--muted)]">
          Searching…
        </div>
      ) : error ? (
        <div className="px-6 py-10 text-center text-sm text-[var(--danger)]">
          {error}
        </div>
      ) : type === "users" ? (
        users.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
            No people found for “{activeQuery}”.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {users.map((user) => (
              <li key={user.id}>
                <Link
                  href={`/${encodeURIComponent(user.handle)}`}
                  className="flex items-start gap-3 px-4 py-3.5 hover:bg-[var(--surface-hover)] transition"
                >
                  <Avatar
                    displayName={user.displayName}
                    handle={user.handle}
                    avatarUrl={user.avatarUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold truncate">{user.displayName}</div>
                    <div className="text-sm text-[var(--muted)] truncate">
                      @{user.handle} · {formatCompactCount(user.followersCount)} followers
                    </div>
                    {user.bio && (
                      <p className="text-sm mt-1 line-clamp-2">{user.bio}</p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : posts.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
          No posts found for “{activeQuery}”.
        </div>
      ) : (
        <div>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))}
        </div>
      )}
    </div>
  );
}
