"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { PostDTO, ProfileDTO, ThreadDTO } from "@/lib/types/domain";
import { formatFullTimestamp } from "@/lib/text/format";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";

interface ThreadViewClientProps {
  thread: ThreadDTO;
  currentUser: ProfileDTO | null;
}

export function ThreadViewClient({ thread, currentUser }: ThreadViewClientProps) {
  const router = useRouter();
  const [replies, setReplies] = useState<PostDTO[]>(thread.replies);

  return (
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="p-1.5 rounded-full hover:bg-[var(--surface-hover)] transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-extrabold">Post</h1>
      </div>

      {thread.ancestors.map((ancestor) => (
        <PostCard
          key={ancestor.id}
          post={ancestor}
          currentUser={currentUser}
        />
      ))}

      <div className="bg-[var(--surface)]/30">
        <PostCard
          post={thread.post}
          currentUser={currentUser}
          isDetail
          onDeleted={() => router.push("/")}
        />
        <div className="px-4 py-2 text-xs text-[var(--muted)] border-b border-[var(--border)]">
          {formatFullTimestamp(thread.post.createdAt)}
        </div>
      </div>

      {currentUser ? (
        <PostComposer
          currentUser={currentUser}
          replyToId={thread.post.id}
          placeholder={`Reply to @${thread.post.author.handle}…`}
          submitLabel="Reply"
          onPostCreated={(newReply) => setReplies((prev) => [...prev, newReply])}
        />
      ) : (
        <div className="px-4 py-4 border-b border-[var(--border)] text-sm text-[var(--muted)] flex items-center justify-between">
          <span>Sign in to join this conversation.</span>
          <Link
            href="/login"
            className="px-3.5 py-1.5 rounded-full bg-[var(--accent)] text-white font-semibold text-xs"
          >
            Sign in
          </Link>
        </div>
      )}

      <div>
        {replies.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[var(--muted)]">
            No replies yet. Start the thread!
          </div>
        ) : (
          replies.map((reply) => (
            <PostCard
              key={reply.id}
              post={reply}
              currentUser={currentUser}
              onDeleted={(id) =>
                setReplies((prev) => prev.filter((r) => r.id !== id))
              }
            />
          ))
        )}
      </div>
    </div>
  );
}
