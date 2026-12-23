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
    <div className="space-y-4 mt-4">
      <div className="inline-flex p-1 rounded-full pulse-card">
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
          Posts
        </button>
        <button
          type="button"
          onClick={() => setTab("replies")}
          className={cn(
            "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
            tab === "replies"
              ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
              : "text-[var(--muted)] hover:text-[var(--fg)]"
          )}
        >
          Replies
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
