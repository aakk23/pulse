import { decodeTimeCursor, encodeTimeCursor } from "@/lib/api/cursor";
import { badRequest, notFound } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { handleSchema, paginationQuerySchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { enforceRateLimit, getClientIp } from "@/lib/redis/ratelimit";
import { getOptionalAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await context.params;
    const parsedHandle = handleSchema.safeParse(handle);
    if (!parsedHandle.success) throw badRequest("Invalid handle");

    await enforceRateLimit("feedRead", getClientIp(request));

    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") === "replies" ? "replies" : "posts";
    const { cursor: rawCursor, limit } = paginationQuerySchema.parse({
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const cursor = decodeTimeCursor(rawCursor);

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("handle", parsedHandle.data)
      .maybeSingle();

    if (!profile) throw notFound("User not found");

    let query = supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .eq("author_id", profile.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1);

    if (tab === "replies") {
      query = query.not("reply_to_id", "is", null);
    } else {
      query = query.is("reply_to_id", null);
    }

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

    const posts = await hydratePosts(supabase, pageRows, auth?.user.id ?? null);
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeTimeCursor({ t: last.created_at, id: last.id })
        : null;

    return ok(posts, { nextCursor });
  } catch (err) {
    return fail(err);
  }
}
