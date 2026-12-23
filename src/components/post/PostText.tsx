import Link from "next/link";
import { tokenizePostBody } from "@/lib/text/hashtags";

interface PostTextProps {
  body: string;
  className?: string;
}

/**
 * Safely renders plain post text with clickable #hashtags and @mentions.
 * Never injects raw HTML.
 */
export function PostText({ body, className }: PostTextProps) {
  const segments = tokenizePostBody(body);

  return (
    <p className={`whitespace-pre-wrap break-words leading-relaxed ${className ?? ""}`}>
      {segments.map((seg, i) => {
        if (seg.type === "hashtag" && seg.normalized) {
          return (
            <Link
              key={i}
              href={`/hashtags/${encodeURIComponent(seg.normalized)}`}
              className="text-[var(--accent)] hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {seg.value}
            </Link>
          );
        }
        if (seg.type === "mention" && seg.normalized) {
          return (
            <Link
              key={i}
              href={`/${encodeURIComponent(seg.normalized)}`}
              className="text-[var(--accent)] hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {seg.value}
            </Link>
          );
        }
        return <span key={i}>{seg.value}</span>;
      })}
    </p>
  );
}
