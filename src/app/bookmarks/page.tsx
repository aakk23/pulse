import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { getShellContext } from "@/lib/server/context";
import { InfiniteFeed } from "@/components/feed/InfiniteFeed";

export const metadata: Metadata = {
  title: "Bookmarks",
};

export const dynamic = "force-dynamic";

export default async function BookmarksPage() {
  const { currentUser } = await getShellContext();
  if (!currentUser) redirect("/login");

  return (
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] px-4 py-3 flex items-center gap-2">
        <Bookmark className="w-5 h-5 text-[var(--accent)]" />
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Bookmarks</h1>
          <p className="text-xs text-[var(--muted)]">@{currentUser.handle} · Private</p>
        </div>
      </div>

      <InfiniteFeed
        endpoint="/api/v1/bookmarks"
        currentUser={currentUser}
        emptyMessage="Posts you bookmark are saved privately here."
      />
    </div>
  );
}
