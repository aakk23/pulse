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
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] px-4 py-3 flex items-center gap-3">
        <Link
          href="/trending"
          aria-label="Back to Trending"
          className="p-1.5 rounded-full hover:bg-[var(--surface-hover)] transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-1.5">
          <Hash className="w-5 h-5 text-[var(--accent)]" />
          <h1 className="text-lg font-extrabold">{cleanTag}</h1>
        </div>
      </div>

      <InfiniteFeed
        endpoint={`/api/v1/hashtags/${encodeURIComponent(cleanTag)}`}
        currentUser={currentUser}
        emptyMessage={`No posts with #${cleanTag} yet.`}
      />
    </div>
  );
}
