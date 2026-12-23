import Link from "next/link";
import { ArrowLeft, Hash } from "lucide-react";
import { getShellContext } from "@/lib/server/context";
import { InfiniteFeed } from "@/components/feed/InfiniteFeed";

export const dynamic = "force-dynamic";

export default async function HashtagPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const cleanTag = decodeURIComponent(tag).toLowerCase();
  const { currentUser } = await getShellContext();

  return (
    <div className="space-y-4">
      <div className="rounded-3xl pulse-card p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/trending"
            aria-label="Back to Pulse Radar"
            className="p-2 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--surface-hover)] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-1.5">
            <Hash className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="text-xl font-extrabold tracking-tight">{cleanTag}</h1>
          </div>
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
          Topic
        </span>
      </div>

      <InfiniteFeed
        endpoint={`/api/v1/hashtags/${encodeURIComponent(cleanTag)}`}
        currentUser={currentUser}
        emptyMessage={`No posts with #${cleanTag} yet.`}
      />
    </div>
  );
}
