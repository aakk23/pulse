import { decodeTimeCursor, encodeTimeCursor } from "@/lib/api/cursor";
import { badRequest } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { hashtagSchema, paginationQuerySchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { enforceRateLimit, getClientIp } from "@/lib/redis/ratelimit";
import { getOptionalAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ tag: string }> }
) {
  try {
    const { tag } = await context.params;
    const parsedTag = hashtagSchema.safeParse(tag);
    if (!parsedTag.success) throw badRequest("Invalid hashtag");

    await enforceRateLimit("feedRead", getClientIp(request));

    const { searchParams } = new URL(request.url);
    const { cursor: rawCursor, limit } = paginationQuerySchema.parse({
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const cursor = decodeTimeCursor(rawCursor);

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const { data: tagRow } = await supabase
      .from("hashtags")
      .select("id, tag, posts_count")
      .eq("tag", parsedTag.data)
      .maybeSingle();

    if (!tagRow) {
      return ok([], {
        nextCursor: null,
        meta: { tag: parsedTag.data, postsCount: 0 },
      });
    }

    let query = supabase
      .from("post_hashtags")
      .select("post_id, created_at")
      .eq("hashtag_id", tagRow.id)
      .order("created_at", { ascending: false })
      .order("post_id", { ascending: false })
      .limit(limit + 1);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.t},and(created_at.eq.${cursor.t},post_id.lt.${cursor.id})`
      );
    }

    const { data: links, error } = await query;
    if (error) throw error;

    const list = (links ?? []) as Array<{ post_id: string; created_at: string }>;
    const hasMore = list.length > limit;
    const pageRows = hasMore ? list.slice(0, limit) : list;
    const ids = pageRows.map((l) => l.post_id);

    if (ids.length === 0) {
      return ok([], {
        nextCursor: null,
        meta: { tag: String(tagRow.tag), postsCount: tagRow.posts_count },
      });
    }

    const { data: postRows } = await supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .in("id", ids)
      .is("deleted_at", null);

    const byId = new Map<string, RawPostRow>(
      ((postRows ?? []) as RawPostRow[]).map((r) => [r.id, r])
    );
    const ordered = ids
      .map((id) => byId.get(id))
      .filter((r): r is RawPostRow => Boolean(r));

    const posts = await hydratePosts(supabase, ordered, auth?.user.id ?? null);
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeTimeCursor({ t: last.created_at, id: last.post_id })
        : null;

    return ok(posts, {
      nextCursor,
      meta: { tag: String(tagRow.tag), postsCount: tagRow.posts_count },
    });
  } catch (err) {
    return fail(err);
  }
}
