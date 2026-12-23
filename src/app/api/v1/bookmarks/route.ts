import { decodeTimeCursor, encodeTimeCursor } from "@/lib/api/cursor";
import { fail, ok } from "@/lib/api/response";
import { paginationQuerySchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { enforceRateLimit } from "@/lib/redis/ratelimit";
import { requireAuth } from "@/lib/supabase/auth";

export async function GET(request: Request) {
  try {
    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("feedRead", user.id);

    const { searchParams } = new URL(request.url);
    const { cursor: rawCursor, limit } = paginationQuerySchema.parse({
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const cursor = decodeTimeCursor(rawCursor);

    let query = supabase
      .from("bookmarks")
      .select("post_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .order("post_id", { ascending: false })
      .limit(limit + 1);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.t},and(created_at.eq.${cursor.t},post_id.lt.${cursor.id})`
      );
    }

    const { data: bookmarkRows, error } = await query;
    if (error) throw error;

    const rows = (bookmarkRows ?? []) as Array<{ post_id: string; created_at: string }>;
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const postIds = pageRows.map((r) => r.post_id);

    if (postIds.length === 0) {
      return ok([], { nextCursor: null, cacheControl: "private, no-store" });
    }

    const { data: postRows } = await supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .in("id", postIds)
      .is("deleted_at", null);

    const byId = new Map<string, RawPostRow>(
      ((postRows ?? []) as RawPostRow[]).map((r) => [r.id, r])
    );
    const ordered = postIds
      .map((id) => byId.get(id))
      .filter((r): r is RawPostRow => Boolean(r));

    const posts = await hydratePosts(supabase, ordered, user.id);
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeTimeCursor({ t: last.created_at, id: last.post_id })
        : null;

    return ok(posts, { nextCursor, cacheControl: "private, no-store" });
  } catch (err) {
    return fail(err);
  }
}
