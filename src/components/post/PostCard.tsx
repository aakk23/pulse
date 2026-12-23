"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Clapperboard,
  Flame,
  Heart,
  Link2,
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

function detectMood(hashtags: string[]): {
  label: string;
  className: string;
  kind: "movie" | "quote" | "trend";
} | null {
  const set = new Set(hashtags.map((h) => h.toLowerCase()));
  if (set.has("moviereviews") || set.has("cinema") || set.has("film") || set.has("scifi")) {
    return {
      label: "Film",
      className: "bg-amber-500/12 text-amber-500 border-amber-500/25",
      kind: "movie",
    };
  }
  if (set.has("dailyquote") || set.has("stoicism") || set.has("mindset") || set.has("books")) {
    return {
      label: "Quote",
      className: "bg-indigo-500/12 text-indigo-400 border-indigo-500/25",
      kind: "quote",
    };
  }
  if (set.has("trending") || set.has("ai") || set.has("tech") || set.has("space")) {
    return {
      label: "Signal",
      className: "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25",
      kind: "trend",
    };
  }
  return null;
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
  const mood = detectMood(post.hashtags);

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
      showToast(json.data.bookmarked ? "Saved for later" : "Removed from saved");
    } catch (err) {
      setBookmarked(prev);
      setBookmarksCount(prevCount);
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    }
  }

  async function copyLink(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      const url = `${window.location.origin}/post/${post.id}`;
      await navigator.clipboard.writeText(url);
      showToast("Link copied");
    } catch {
      showToast("Could not copy link", "error");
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
        "rounded-3xl pulse-card overflow-hidden transition-all duration-150",
        !isDetail && "hover:border-[var(--border-strong)] hover:-translate-y-[1px] cursor-pointer"
      )}
      onClick={() => {
        if (!isDetail) router.push(`/post/${post.id}`);
      }}
    >
      <div className="p-4 sm:p-5">
        {/* Context Pills (Repost / Recommendation Reason) */}
        {(post.repostedBy || post.reason) && (
          <div className="mb-2.5 flex items-center gap-2">
            {post.repostedBy ? (
              <Link
                href={`/${encodeURIComponent(post.repostedBy.handle)}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--repost)]/10 text-[var(--repost)] hover:underline"
              >
                <Repeat2 className="w-3 h-3" />
                Amplified by {post.repostedBy.displayName}
              </Link>
            ) : (
              post.reason && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles className="w-3 h-3" />
                  {post.reason}
                </span>
              )
            )}
          </div>
        )}

        {/* Author Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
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

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  href={`/${encodeURIComponent(post.author.handle)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-bold text-[15px] hover:text-[var(--accent)] transition truncate"
                >
                  {post.author.displayName}
                </Link>
                {mood && (
                  <span
                    className={cn(
                      "hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                      mood.className
                    )}
                  >
                    {mood.kind === "movie" && <Clapperboard className="w-2.5 h-2.5" />}
                    {mood.kind === "quote" && <Sparkles className="w-2.5 h-2.5" />}
                    {mood.kind === "trend" && <Flame className="w-2.5 h-2.5" />}
                    {mood.label}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <Link
                  href={`/${encodeURIComponent(post.author.handle)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="truncate hover:underline"
                >
                  @{post.author.handle}
                </Link>
                <span>·</span>
                <time dateTime={post.createdAt} className="font-mono-num shrink-0">
                  {formatRelativeTime(post.createdAt)}
                </time>
              </div>
            </div>
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={(e) => void handleDelete(e)}
              aria-label="Delete post"
              className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 transition cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Post Body */}
        <PostText
          body={post.body}
          className={cn(
            "mt-3.5 text-[var(--fg)]",
            isDetail
              ? "text-[20px] font-medium leading-[1.5]"
              : mood?.kind === "quote"
                ? "text-[16px] font-medium leading-[1.58] tracking-[-0.01em]"
                : "text-[15.5px] leading-[1.55]"
          )}
        />

        {/* Quote Embed Card */}
        {post.quoteOf && (
          <Link
            href={`/post/${post.quoteOf.id}`}
            onClick={(e) => e.stopPropagation()}
            className="mt-3.5 block rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] border-l-[3px] border-l-[var(--quote)] p-3.5 hover:bg-[var(--surface-hover)] transition"
          >
            <div className="flex items-center gap-2 text-xs">
              <Avatar
                displayName={post.quoteOf.author.displayName}
                handle={post.quoteOf.author.handle}
                avatarUrl={post.quoteOf.author.avatarUrl}
                size="sm"
                className="h-5 w-5 text-[9px] rounded-md"
              />
              <span className="font-bold truncate">{post.quoteOf.author.displayName}</span>
              <span className="text-[var(--muted)] truncate">
                @{post.quoteOf.author.handle}
              </span>
            </div>
            <p className="mt-1.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words">
              {post.quoteOf.body}
            </p>
          </Link>
        )}

        {/* Modern Pill-Grouped Action Bar */}
        <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={(e) => void toggleLike(e)}
              aria-label="Like"
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer",
                liked
                  ? "bg-[var(--like)]/12 text-[var(--like)]"
                  : "text-[var(--muted)] bg-[var(--bg-subtle)] hover:bg-[var(--like)]/12 hover:text-[var(--like)]"
              )}
            >
              <Heart className={cn("w-3.5 h-3.5", liked && "fill-current")} />
              <span className="font-mono-num">
                {likesCount > 0 ? formatCompactCount(likesCount) : "Like"}
              </span>
            </button>

            <Link
              href={`/post/${post.id}`}
              onClick={(e) => e.stopPropagation()}
              aria-label="Reply"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[var(--muted)] bg-[var(--bg-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="font-mono-num">
                {post.counts.replies > 0 ? formatCompactCount(post.counts.replies) : "Reply"}
              </span>
            </Link>

            <button
              type="button"
              onClick={(e) => void toggleRepost(e)}
              aria-label="Repost"
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer",
                reposted
                  ? "bg-[var(--repost)]/12 text-[var(--repost)]"
                  : "text-[var(--muted)] bg-[var(--bg-subtle)] hover:bg-[var(--repost)]/12 hover:text-[var(--repost)]"
              )}
            >
              <Repeat2 className="w-3.5 h-3.5" />
              <span className="font-mono-num">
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
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer",
                quoting
                  ? "bg-[var(--quote)]/15 text-[var(--quote)]"
                  : "text-[var(--muted)] bg-[var(--bg-subtle)] hover:bg-[var(--quote)]/15 hover:text-[var(--quote)]"
              )}
            >
              <Quote className="w-3.5 h-3.5" />
              {post.counts.quotes > 0 && (
                <span className="font-mono-num">{formatCompactCount(post.counts.quotes)}</span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => void toggleBookmark(e)}
              aria-label="Bookmark"
              className={cn(
                "p-1.5 rounded-full transition cursor-pointer",
                bookmarked
                  ? "bg-[var(--bookmark)]/14 text-[var(--bookmark)]"
                  : "text-[var(--muted)] hover:bg-[var(--bookmark)]/12 hover:text-[var(--bookmark)]"
              )}
            >
              <Bookmark className={cn("w-4 h-4", bookmarked && "fill-current")} />
            </button>

            <button
              type="button"
              onClick={(e) => void copyLink(e)}
              aria-label="Copy link"
              className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {quoting && currentUser && (
        <div
          className="p-3 pt-0"
          onClick={(e) => e.stopPropagation()}
        >
          <PostComposer
            currentUser={currentUser}
            quoteOf={post}
            placeholder="Add your take…"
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
