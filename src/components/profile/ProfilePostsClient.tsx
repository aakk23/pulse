"use client";

import { useState } from "react";
import type { ProfileDTO } from "@/lib/types/domain";
import { cn } from "@/lib/utils";
import { InfiniteFeed } from "@/components/feed/InfiniteFeed";

interface ProfilePostsClientProps {
  handle: string;
  currentUser: ProfileDTO | null;
}

export function ProfilePostsClient({ handle, currentUser }: ProfilePostsClientProps) {
  const [tab, setTab] = useState<"posts" | "replies">("posts");

  return (
    <div>
      <div className="flex border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setTab("posts")}
          className={cn(
            "flex-1 py-3 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
            tab === "posts" ? "text-[var(--fg)]" : "text-[var(--muted)]"
          )}
        >
          Posts
          {tab === "posts" && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-[var(--accent)]" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab("replies")}
          className={cn(
            "flex-1 py-3 text-sm font-semibold relative hover:bg-[var(--surface-hover)] transition cursor-pointer",
            tab === "replies" ? "text-[var(--fg)]" : "text-[var(--muted)]"
          )}
        >
          Replies
          {tab === "replies" && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-[var(--accent)]" />
          )}
        </button>
      </div>

      <InfiniteFeed
        key={tab}
        endpoint={`/api/v1/users/${encodeURIComponent(handle)}/posts?tab=${tab}`}
        currentUser={currentUser}
        emptyMessage={tab === "posts" ? "No posts yet." : "No replies yet."}
      />
    </div>
  );
}
