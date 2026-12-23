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

    const { data: followRows } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id)
      .limit(1000);

    const authorIds = [
      user.id,
      ...(followRows ?? []).map((f) => f.following_id as string),
    ];

    let query = supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .in("author_id", authorIds)
      .is("deleted_at", null)
      .is("reply_to_id", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.t},and(created_at.eq.${cursor.t},id.lt.${cursor.id})`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    const rawRows = (data ?? []) as RawPostRow[];
    const hasMore = rawRows.length > limit;
    const pageRows = hasMore ? rawRows.slice(0, limit) : rawRows;

    const posts = await hydratePosts(supabase, pageRows, user.id);
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeTimeCursor({ t: last.created_at, id: last.id })
        : null;

    return ok(posts, { nextCursor, cacheControl: "private, no-store" });
  } catch (err) {
    return fail(err);
  }
}
