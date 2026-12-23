import { fail, ok } from "@/lib/api/response";
import { paginationQuerySchema } from "@/lib/api/validation";
import { defaultFeedRanker } from "@/lib/rec/ranker";
import { enforceRateLimit } from "@/lib/redis/ratelimit";
import { requireAuth } from "@/lib/supabase/auth";

export async function GET(request: Request) {
  try {
    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("feedRead", user.id);

    const { searchParams } = new URL(request.url);
    const query = paginationQuerySchema.parse({
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    const page = await defaultFeedRanker.getForYouFeed(
      supabase,
      user.id,
      query.cursor,
      query.limit
    );

    return ok(page.posts, {
      nextCursor: page.nextCursor,
      meta: { snapshotId: page.snapshotId },
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return fail(err);
  }
}
