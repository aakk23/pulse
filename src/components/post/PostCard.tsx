"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Quote,
  Repeat2,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { PostDTO, ProfileDTO } from "@/lib/types/domain";
import { formatCompactCount, formatRelativeTime } from "@/lib/text/format";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/ToastProvider";
import { PostComposer } from "./PostComposer";
import { PostText } from "./PostText";

interface PostCardProps {
  post: PostDTO;
  currentUser: ProfileDTO | null;
  onDeleted?: (postId: string) => void;
  onQuoteCreated?: (post: PostDTO) => void;
  isDetail?: boolean;
}

export function PostCard({
  post,
  currentUser,
  onDeleted,
  onQuoteCreated,
  isDetail = false,
}: PostCardProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [liked, setLiked] = useState(post.viewer.liked);
  const [likesCount, setLikesCount] = useState(post.counts.likes);
  const [reposted, setReposted] = useState(post.viewer.reposted);
  const [repostsCount, setRepostsCount] = useState(post.counts.reposts);
  const [bookmarked, setBookmarked] = useState(post.viewer.bookmarked);
  const [bookmarksCount, setBookmarksCount] = useState(post.counts.bookmarks);
  const [quoting, setQuoting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = currentUser?.id === post.author.id;

  function requireSignIn(): boolean {
    if (!currentUser) {
      showToast("Sign in to interact with posts", "error");
      router.push("/login");
      return false;
    }
    return true;
  }

  async function toggleLike(e: React.MouseEvent) {
    e.stopPropagation();
    if (!requireSignIn()) return;

    const prevLiked = liked;
    const prevCount = likesCount;
    setLiked(!prevLiked);
    setLikesCount(Math.max(0, prevCount + (prevLiked ? -1 : 1)));

    try {
      const res = await fetch(`/api/v1/posts/${post.id}/like`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to update like");
      setLiked(json.data.liked);
      setLikesCount(json.data.likesCount);
    } catch (err) {
      setLiked(prevLiked);
      setLikesCount(prevCount);
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    }
  }

  async function toggleRepost(e: React.MouseEvent) {
    e.stopPropagation();
    if (!requireSignIn()) return;

    const prev = reposted;
    const prevCount = repostsCount;
    setReposted(!prev);
    setRepostsCount(Math.max(0, prevCount + (prev ? -1 : 1)));

    try {
      const res = await fetch(`/api/v1/posts/${post.id}/repost`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to update repost");
      setReposted(json.data.reposted);
      setRepostsCount(json.data.repostsCount);
    } catch (err) {
      setReposted(prev);
      setRepostsCount(prevCount);
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    }
  }

  async function toggleBookmark(e: React.MouseEvent) {
    e.stopPropagation();
    if (!requireSignIn()) return;

    const prev = bookmarked;
    const prevCount = bookmarksCount;
    setBookmarked(!prev);
    setBookmarksCount(Math.max(0, prevCount + (prev ? -1 : 1)));

    try {
      const res = await fetch(`/api/v1/posts/${post.id}/bookmark`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to update bookmark");
      setBookmarked(json.data.bookmarked);
      setBookmarksCount(json.data.bookmarksCount);
      showToast(json.data.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
    } catch (err) {
      setBookmarked(prev);
      setBookmarksCount(prevCount);
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    }
  }

  async function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    if (deleting) return;
    if (!window.confirm("Delete this post?")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/posts/${post.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Could not delete post");
      showToast("Post deleted");
      onDeleted?.(post.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article
      className={cn(
        "border-b border-[var(--border)] transition",
        !isDetail && "hover:bg-[var(--surface)]/60 cursor-pointer"
      )}
      onClick={() => {
        if (!isDetail) router.push(`/post/${post.id}`);
      }}
    >
      <div className="px-4 pt-3 pb-2.5">
        {post.repostedBy && (
          <div className="mb-1.5 ml-8 flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <Repeat2 className="w-3.5 h-3.5" />
            <Link
              href={`/${encodeURIComponent(post.repostedBy.handle)}`}
              className="hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {post.repostedBy.displayName} reposted
            </Link>
          </div>
        )}

        {!post.repostedBy && post.reason && (
          <div className="mb-1.5 ml-8 flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{post.reason}</span>
          </div>
        )}

        <div className="flex gap-3">
          <Link
            href={`/${encodeURIComponent(post.author.handle)}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0"
          >
            <Avatar
              displayName={post.author.displayName}
              handle={post.author.handle}
              avatarUrl={post.author.avatarUrl}
            />
          </Link>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 text-[15px]">
                <Link
                  href={`/${encodeURIComponent(post.author.handle)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-bold hover:underline truncate"
                >
                  {post.author.displayName}
                </Link>
                <Link
                  href={`/${encodeURIComponent(post.author.handle)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-[var(--muted)] truncate"
                >
                  @{post.author.handle}
                </Link>
                <span className="text-[var(--muted)]">·</span>
                <time
                  dateTime={post.createdAt}
                  className="text-[var(--muted)] shrink-0 text-sm"
                >
                  {formatRelativeTime(post.createdAt)}
                </time>
              </div>

              {isOwner && (
                <button
                  type="button"
                  onClick={(e) => void handleDelete(e)}
                  aria-label="Delete post"
                  className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <PostText
              body={post.body}
              className={cn("mt-1", isDetail ? "text-[18px]" : "text-[15px]")}
            />

            {post.quoteOf && (
              <Link
                href={`/post/${post.quoteOf.id}`}
                onClick={(e) => e.stopPropagation()}
                className="mt-2.5 block rounded-xl border border-[var(--border)] p-3 hover:bg-[var(--surface-hover)] transition"
              >
                <div className="flex items-center gap-1.5 text-sm">
                  <Avatar
                    displayName={post.quoteOf.author.displayName}
                    handle={post.quoteOf.author.handle}
                    avatarUrl={post.quoteOf.author.avatarUrl}
                    size="sm"
                    className="h-5 w-5 text-[10px]"
                  />
                  <span className="font-semibold truncate">
                    {post.quoteOf.author.displayName}
                  </span>
                  <span className="text-[var(--muted)] truncate">
                    @{post.quoteOf.author.handle}
                  </span>
                </div>
                <p className="mt-1.5 text-sm whitespace-pre-wrap break-words">
                  {post.quoteOf.body}
                </p>
              </Link>
            )}

            {/* Action Bar */}
            <div className="mt-2.5 flex items-center justify-between max-w-md text-[var(--muted)] -ml-2">
              <Link
                href={`/post/${post.id}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition text-xs"
                aria-label="Reply"
              >
                <MessageCircle className="w-[18px] h-[18px]" />
                <span className="tabular-nums">
                  {post.counts.replies > 0 ? formatCompactCount(post.counts.replies) : ""}
                </span>
              </Link>

              <button
                type="button"
                onClick={(e) => void toggleRepost(e)}
                aria-label="Repost"
                className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-1 rounded-full hover:text-[var(--repost)] hover:bg-[var(--repost)]/10 transition text-xs cursor-pointer",
                  reposted && "text-[var(--repost)]"
                )}
              >
                <Repeat2 className="w-[18px] h-[18px]" />
                <span className="tabular-nums">
                  {repostsCount > 0 ? formatCompactCount(repostsCount) : ""}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!requireSignIn()) return;
                  setQuoting((prev) => !prev);
                }}
                aria-label="Quote post"
                className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-1 rounded-full hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition text-xs cursor-pointer",
                  quoting && "text-[var(--accent)]"
                )}
              >
                <Quote className="w-[17px] h-[17px]" />
                <span className="tabular-nums">
                  {post.counts.quotes > 0 ? formatCompactCount(post.counts.quotes) : ""}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => void toggleLike(e)}
                aria-label="Like"
                className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-1 rounded-full hover:text-[var(--like)] hover:bg-[var(--like)]/10 transition text-xs cursor-pointer",
                  liked && "text-[var(--like)]"
                )}
              >
                <Heart className={cn("w-[18px] h-[18px]", liked && "fill-current")} />
                <span className="tabular-nums">
                  {likesCount > 0 ? formatCompactCount(likesCount) : ""}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => void toggleBookmark(e)}
                aria-label="Bookmark"
                className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-1 rounded-full hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition text-xs cursor-pointer",
                  bookmarked && "text-[var(--accent)]"
                )}
              >
                <Bookmark
                  className={cn("w-[18px] h-[18px]", bookmarked && "fill-current")}
                />
                <span className="tabular-nums hidden sm:inline">
                  {bookmarksCount > 0 ? formatCompactCount(bookmarksCount) : ""}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {quoting && currentUser && (
        <div
          className="border-t border-[var(--border)] bg-[var(--surface)]/40"
          onClick={(e) => e.stopPropagation()}
        >
          <PostComposer
            currentUser={currentUser}
            quoteOf={post}
            placeholder="Add your thoughts…"
            submitLabel="Quote"
            autoFocus
            onCancel={() => setQuoting(false)}
            onPostCreated={(newPost) => {
              setQuoting(false);
              onQuoteCreated?.(newPost);
            }}
          />
        </div>
      )}
    </article>
  );
}
