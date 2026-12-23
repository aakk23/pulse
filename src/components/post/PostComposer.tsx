"use client";

import { useState } from "react";
import { Send, X } from "lucide-react";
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
  placeholder = "Share a sharp thought, quote, or review…",
  submitLabel = "Publish",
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
  const pct = Math.min(100, (charCount / POST_MAX_CHARS) * 100);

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
      showToast(replyToId ? "Reply published" : "Pulse published");
      onPostCreated?.(json.data as PostDTO);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not publish post", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl pulse-card overflow-hidden">
      {/* Subtle signature top accent line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#ff563f] via-[#f59e0b] to-transparent opacity-80" />

      <div className="p-4 sm:p-5 flex gap-3.5">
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
            className="w-full resize-none bg-transparent outline-none text-[16px] placeholder:text-[var(--muted)] leading-relaxed"
          />

          {quoteOf && (
            <div className="mt-2.5 pl-3.5 py-2 pr-3 rounded-xl bg-[var(--bg-subtle)] border-l-2 border-[var(--quote)] text-sm">
              <div className="flex items-center gap-1.5 text-xs text-[var(--muted)] mb-0.5">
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
                  className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-[11px] text-[var(--muted)]">
              {onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1 hover:text-[var(--fg)] cursor-pointer font-medium"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              ) : (
                <span>⌘/Ctrl + Enter to post</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {charCount > 0 && (
                <span
                  className={`font-mono-num text-[11px] font-medium ${
                    isOver
                      ? "text-[var(--danger)]"
                      : remaining <= 25
                        ? "text-[var(--quote)]"
                        : "text-[var(--muted)]"
                  }`}
                >
                  {remaining}
                </span>
              )}

              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => void handleSubmit()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#ff563f] to-[#f59e0b] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs tracking-wide transition shadow-sm cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? "Sending…" : submitLabel}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live character bar along bottom edge */}
      {charCount > 0 && (
        <div className="h-[2.5px] w-full bg-[var(--border)]">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${pct}%`,
              backgroundColor: isOver
                ? "var(--danger)"
                : remaining <= 25
                  ? "var(--quote)"
                  : "var(--accent)",
            }}
          />
        </div>
      )}
    </div>
  );
}
