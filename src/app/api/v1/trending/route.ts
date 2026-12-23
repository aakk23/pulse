import { fail, ok } from "@/lib/api/response";
import { enforceRateLimit, getClientIp } from "@/lib/redis/ratelimit";
import { getOptionalAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTrendingData } from "@/lib/trending/queries";
import { isSupabaseConfigured } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return ok({
        hashtags: [],
        posts: [],
        computedAt: null,
        source: "empty" as const,
      });
    }

    await enforceRateLimit("feedRead", getClientIp(request));

    const { searchParams } = new URL(request.url);
    const rawKind = searchParams.get("kind");
    const kind =
      rawKind === "hashtags" || rawKind === "posts" ? rawKind : "all";

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());
    const data = await getTrendingData(supabase, auth?.user.id ?? null, kind);

    return ok(data, {
      cacheControl: auth
        ? "private, max-age=30"
        : "public, s-maxage=60, stale-while-revalidate=300",
    });
  } catch (err) {
    return fail(err);
  }
}
