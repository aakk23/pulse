import { badRequest, notFound } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { uuidSchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { enforceRateLimit, getClientIp } from "@/lib/redis/ratelimit";
import { getOptionalAuth, requireAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const POST_COLS =
  "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsedId = uuidSchema.safeParse(id);
    if (!parsedId.success) throw badRequest("Invalid post ID");

    await enforceRateLimit("feedRead", getClientIp(request));

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const { data: postRow, error } = await supabase
      .from("posts")
      .select(POST_COLS)
      .eq("id", parsedId.data)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) throw error;
    if (!postRow || postRow.body === null) throw notFound("Post not found");

    const row = postRow as RawPostRow;

    // Fetch thread ancestors (walk up reply_to_id chain, capped at 10)
    const ancestorRows: RawPostRow[] = [];
    let currentParentId = row.reply_to_id;
    let depth = 0;

    while (currentParentId && depth < 10) {
      const { data: parent } = await supabase
        .from("posts")
        .select(POST_COLS)
        .eq("id", currentParentId)
        .is("deleted_at", null)
        .maybeSingle();

      if (!parent) break;
      const parentRow = parent as RawPostRow;
      ancestorRows.unshift(parentRow);
      currentParentId = parentRow.reply_to_id;
      depth += 1;
    }

    // Fetch direct replies ordered oldest-first (conversational flow)
    const { data: replyRows } = await supabase
      .from("posts")
      .select(POST_COLS)
      .eq("reply_to_id", row.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(50);

    const viewerId = auth?.user.id ?? null;
    const [ancestors, postList, replies] = await Promise.all([
      hydratePosts(supabase, ancestorRows, viewerId),
      hydratePosts(supabase, [row], viewerId),
      hydratePosts(supabase, (replyRows ?? []) as RawPostRow[], viewerId),
    ]);

    return ok({
      ancestors,
      post: postList[0],
      replies,
    });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsedId = uuidSchema.safeParse(id);
    if (!parsedId.success) throw badRequest("Invalid post ID");

    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("mutation", user.id);

    const { data: deleted, error } = await supabase.rpc("soft_delete_post", {
      p_user_id: user.id,
      p_post_id: parsedId.data,
    });

    if (error) throw error;
    if (!deleted) throw notFound("Post not found");

    return ok({ deleted: true, id: parsedId.data });
  } catch (err) {
    return fail(err);
  }
}
