"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { POST_MAX_CHARS } from "@/lib/api/validation";
import { extractHashtags } from "@/lib/text/hashtags";
import type { PostDTO, ProfileDTO } from "@/lib/types/domain";
import { Avatar } from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/ToastProvider";

interface PostComposerProps {
  currentUser: ProfileDTO;
  replyToId?: string | null;
  quoteOf?: PostDTO | null;
  placeholder?: string;
  submitLabel?: string;
  onPostCreated?: (post: PostDTO) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}

export function PostComposer({
  currentUser,
  replyToId = null,
  quoteOf = null,
  placeholder = "What's happening?",
  submitLabel = "Post",
  onPostCreated,
  onCancel,
  autoFocus = false,
}: PostComposerProps) {
  const { showToast } = useToast();
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const charCount = body.length;
  const remaining = POST_MAX_CHARS - charCount;
  const isOver = remaining < 0;
  const canSubmit = body.trim().length > 0 && !isOver && !submitting;
  const tags = extractHashtags(body);

  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, charCount / POST_MAX_CHARS);
  const strokeDashoffset = circumference * (1 - progress);

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: body.trim(),
          replyToId,
          quoteOfId: quoteOf?.id ?? null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || "Failed to publish post");
      }
      setBody("");
      showToast(replyToId ? "Reply posted" : "Post published");
      onPostCreated?.(json.data as PostDTO);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not publish post", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-4 py-3 border-b border-[var(--border)] flex gap-3">
      <Avatar
        displayName={currentUser.displayName}
        handle={currentUser.handle}
        avatarUrl={currentUser.avatarUrl}
      />

      <div className="flex-1 min-w-0">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void handleSubmit();
            }
          }}
          placeholder={placeholder}
          rows={quoteOf || replyToId ? 2 : 3}
          autoFocus={autoFocus}
          aria-label={placeholder}
          className="w-full resize-none bg-transparent outline-none text-[17px] placeholder:text-[var(--muted)] leading-snug"
        />

        {quoteOf && (
          <div className="mt-2 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm">
            <div className="flex items-center gap-1.5 text-xs text-[var(--muted)] mb-1">
              <span className="font-semibold text-[var(--fg)]">
                {quoteOf.author.displayName}
              </span>
              <span>@{quoteOf.author.handle}</span>
            </div>
            <p className="line-clamp-3">{quoteOf.body}</p>
          </div>
        )}

        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <div className="text-xs text-[var(--muted)]">
            {onCancel ? (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            ) : (
              <span>Text only · ⌘/Ctrl + Enter</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {charCount > 0 && (
              <div className="flex items-center gap-1.5">
                <svg className="w-6 h-6 -rotate-90" viewBox="0 0 24 24">
                  <circle
                    cx="12"
                    cy="12"
                    r={radius}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r={radius}
                    fill="none"
                    stroke={
                      isOver
                        ? "var(--danger)"
                        : remaining <= 20
                          ? "#f59e0b"
                          : "var(--accent)"
                    }
                    strokeWidth="2.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                {remaining <= 20 && (
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isOver ? "text-[var(--danger)]" : "text-amber-500"
                    }`}
                  >
                    {remaining}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void handleSubmit()}
              className="px-4 py-1.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition cursor-pointer"
            >
              {submitting ? "Posting…" : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
