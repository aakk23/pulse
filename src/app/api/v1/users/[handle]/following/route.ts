import { decodeTimeCursor, encodeTimeCursor } from "@/lib/api/cursor";
import { badRequest, notFound } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { handleSchema, paginationQuerySchema } from "@/lib/api/validation";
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
    const { cursor: rawCursor, limit } = paginationQuerySchema.parse({
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const cursor = decodeTimeCursor(rawCursor);

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const { data: target } = await supabase
      .from("profiles")
      .select("id")
      .eq("handle", parsedHandle.data)
      .maybeSingle();

    if (!target) throw notFound("User not found");

    let query = supabase
      .from("follows")
      .select("following_id, created_at")
      .eq("follower_id", target.id)
      .order("created_at", { ascending: false })
      .order("following_id", { ascending: false })
      .limit(limit + 1);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.t},and(created_at.eq.${cursor.t},following_id.lt.${cursor.id})`
      );
    }

    const { data: rows, error } = await query;
    if (error) throw error;

    const list = (rows ?? []) as Array<{ following_id: string; created_at: string }>;
    const hasMore = list.length > limit;
    const pageRows = hasMore ? list.slice(0, limit) : list;
    const ids = pageRows.map((r) => r.following_id);

    if (ids.length === 0) return ok([], { nextCursor: null });

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at")
      .in("id", ids);

    const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
    const users = ids
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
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

    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeTimeCursor({ t: last.created_at, id: last.following_id })
        : null;

    return ok(users, { nextCursor });
  } catch (err) {
    return fail(err);
  }
}
