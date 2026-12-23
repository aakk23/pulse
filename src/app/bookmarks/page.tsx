import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { getShellContext } from "@/lib/server/context";
import { InfiniteFeed } from "@/components/feed/InfiniteFeed";

export const metadata: Metadata = {
  title: "Saved",
};

export const dynamic = "force-dynamic";

export default async function BookmarksPage() {
  const { currentUser } = await getShellContext();
  if (!currentUser) redirect("/login");

  return (
    <div className="space-y-4">
      <div className="rounded-3xl pulse-card p-5 flex items-center gap-3">
        <span className="w-10 h-10 rounded-2xl bg-[var(--bookmark)]/15 text-[var(--bookmark)] flex items-center justify-center">
          <Bookmark className="w-5 h-5" />
        </span>
        <div>
          <h1 className="text-xl font-extrabold leading-tight">Saved</h1>
          <p className="text-xs text-[var(--muted)]">
            @{currentUser.handle} · Private collection
          </p>
        </div>
      </div>

      <InfiniteFeed
        endpoint="/api/v1/bookmarks"
        currentUser={currentUser}
        emptyMessage="Posts you save are kept privately here."
      />
    </div>
  );
}
