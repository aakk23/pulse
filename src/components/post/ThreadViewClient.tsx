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
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full pulse-card text-xs font-semibold hover:border-[var(--border-strong)] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
        <span className="text-xs text-[var(--muted)] font-mono-num">
          {formatFullTimestamp(thread.post.createdAt)}
        </span>
      </div>

      {thread.ancestors.length > 0 && (
        <div className="space-y-3 pl-4 border-l-2 border-[var(--border-strong)]">
          {thread.ancestors.map((ancestor) => (
            <PostCard
              key={ancestor.id}
              post={ancestor}
              currentUser={currentUser}
            />
          ))}
        </div>
      )}

      <div className="ring-1 ring-[var(--accent)]/30 rounded-3xl">
        <PostCard
          post={thread.post}
          currentUser={currentUser}
          isDetail
          onDeleted={() => router.push("/")}
        />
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
        <div className="rounded-3xl pulse-card px-5 py-4 text-sm text-[var(--muted)] flex items-center justify-between gap-3">
          <span>Sign in to add your reply to this thread.</span>
          <Link
            href="/login"
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#ff563f] to-[#f59e0b] text-white font-bold text-xs shrink-0"
          >
            Sign in
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {replies.length === 0 ? (
          <div className="rounded-3xl pulse-card px-6 py-10 text-center text-sm text-[var(--muted)]">
            No replies yet. Start the conversation!
          </div>
        ) : (
          <>
            <div className="px-2 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Replies ({replies.length})
            </div>
            {replies.map((reply) => (
              <PostCard
                key={reply.id}
                post={reply}
                currentUser={currentUser}
                onDeleted={(id) =>
                  setReplies((prev) => prev.filter((r) => r.id !== id))
                }
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
