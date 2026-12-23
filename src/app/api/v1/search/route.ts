import { decodeTimeCursor, encodeTimeCursor } from "@/lib/api/cursor";
import { fail, ok } from "@/lib/api/response";
import { searchQuerySchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { enforceRateLimit, getClientIp } from "@/lib/redis/ratelimit";
import { getOptionalAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    await enforceRateLimit("search", getClientIp(request));

    const { searchParams } = new URL(request.url);
    const parsed = searchQuerySchema.parse({
      q: searchParams.get("q") ?? "",
      type: searchParams.get("type") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    if (parsed.type === "users") {
      const cleanTerm = parsed.q.replace(/^@/, "").replace(/[%_\\]/g, "");
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select(
          "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
        )
        .or(`handle.ilike.%${cleanTerm}%,display_name.ilike.%${cleanTerm}%`)
        .order("followers_count", { ascending: false })
        .limit(parsed.limit);

      if (error) throw error;

      const users = (profiles ?? []).map((p) => ({
        id: p.id,
        handle: String(p.handle),
        displayName: p.display_name,
        bio: p.bio,
        avatarUrl: p.avatar_url,
        followersCount: p.followers_count,
        followingCount: p.following_count,
        postsCount: p.posts_count,
        createdAt: p.created_at,
      }));

      return ok(users, { nextCursor: null, meta: { type: "users", query: parsed.q } });
    }

    const cursor = decodeTimeCursor(parsed.cursor);

    let query = supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .is("deleted_at", null)
      .is("repost_of_id", null)
      .textSearch("search_tsv", parsed.q, { type: "websearch", config: "english" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(parsed.limit + 1);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.t},and(created_at.eq.${cursor.t},id.lt.${cursor.id})`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    const rawRows = (data ?? []) as RawPostRow[];
    const hasMore = rawRows.length > parsed.limit;
    const pageRows = hasMore ? rawRows.slice(0, parsed.limit) : rawRows;

    const posts = await hydratePosts(supabase, pageRows, auth?.user.id ?? null);
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeTimeCursor({ t: last.created_at, id: last.id })
        : null;

    return ok(posts, {
      nextCursor,
      meta: { type: "posts", query: parsed.q },
    });
  } catch (err) {
    return fail(err);
  }
}
