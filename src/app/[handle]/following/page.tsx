import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { handleSchema } from "@/lib/api/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";

export const dynamic = "force-dynamic";

export default async function FollowingPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const parsed = handleSchema.safeParse(decodeURIComponent(handle));
  if (!parsed.success || !isSupabaseConfigured()) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: target } = await supabase
    .from("profiles")
    .select("id, handle, display_name")
    .eq("handle", parsed.data)
    .maybeSingle();

  if (!target) notFound();

  const { data: rows } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", target.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const ids = (rows ?? []).map((r) => r.following_id as string);
  const { data: profiles } =
    ids.length > 0
      ? await supabase
          .from("profiles")
          .select("id, handle, display_name, bio, avatar_url")
          .in("id", ids)
      : { data: [] };

  const list = profiles ?? [];

  return (
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] px-4 py-3 flex items-center gap-3">
        <Link
          href={`/${encodeURIComponent(String(target.handle))}`}
          className="p-1.5 rounded-full hover:bg-[var(--surface-hover)] transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Following</h1>
          <p className="text-xs text-[var(--muted)]">@{String(target.handle)}</p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
          Not following anyone yet.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {list.map((u) => (
            <li key={u.id as string}>
              <Link
                href={`/${encodeURIComponent(String(u.handle))}`}
                className="flex items-start gap-3 px-4 py-3.5 hover:bg-[var(--surface-hover)] transition"
              >
                <Avatar
                  displayName={u.display_name as string}
                  handle={String(u.handle)}
                  avatarUrl={u.avatar_url as string | null}
                />
                <div className="min-w-0">
                  <div className="font-bold truncate">{u.display_name as string}</div>
                  <div className="text-sm text-[var(--muted)] truncate">
                    @{String(u.handle)}
                  </div>
                  {u.bio && (
                    <p className="text-sm mt-1 line-clamp-2">{u.bio as string}</p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
