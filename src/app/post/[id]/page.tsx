import { notFound } from "next/navigation";
import { uuidSchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { getShellContext } from "@/lib/server/context";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import { ThreadViewClient } from "@/components/post/ThreadViewClient";

export const dynamic = "force-dynamic";

const POST_COLS =
  "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at";

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success || !isSupabaseConfigured()) notFound();

  const { currentUser } = await getShellContext();
  const supabase = await createSupabaseServerClient();

  const { data: postRow } = await supabase
    .from("posts")
    .select(POST_COLS)
    .eq("id", parsed.data)
    .is("deleted_at", null)
    .maybeSingle();

  if (!postRow || postRow.body === null) notFound();
  const row = postRow as RawPostRow;

  const ancestorRows: RawPostRow[] = [];
  let parentId = row.reply_to_id;
  let depth = 0;

  while (parentId && depth < 10) {
    const { data: parent } = await supabase
      .from("posts")
      .select(POST_COLS)
      .eq("id", parentId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!parent) break;
    const pr = parent as RawPostRow;
    ancestorRows.unshift(pr);
    parentId = pr.reply_to_id;
    depth += 1;
  }

  const { data: replyRows } = await supabase
    .from("posts")
    .select(POST_COLS)
    .eq("reply_to_id", row.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(50);

  const viewerId = currentUser?.id ?? null;
  const [ancestors, posts, replies] = await Promise.all([
    hydratePosts(supabase, ancestorRows, viewerId),
    hydratePosts(supabase, [row], viewerId),
    hydratePosts(supabase, (replyRows ?? []) as RawPostRow[], viewerId),
  ]);

  const mainPost = posts[0];
  if (!mainPost) notFound();

  return (
    <ThreadViewClient
      thread={{ ancestors, post: mainPost, replies }}
      currentUser={currentUser}
    />
  );
}
