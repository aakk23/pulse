import { fail, ok } from "@/lib/api/response";
import { createPostSchema } from "@/lib/api/validation";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { enforceRateLimit } from "@/lib/redis/ratelimit";
import { requireAuth } from "@/lib/supabase/auth";
import { extractHashtags } from "@/lib/text/hashtags";
import { recordTrendingEngagement } from "@/lib/trending/buckets";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("postCreate", user.id);

    const payload = createPostSchema.parse(await request.json());
    const hashtags = extractHashtags(payload.body);

    const { data, error } = await supabase.rpc("create_post_atomic", {
      p_author_id: user.id,
      p_body: payload.body,
      p_reply_to_id: payload.replyToId ?? null,
      p_quote_of_id: payload.quoteOfId ?? null,
      p_hashtags: hashtags,
    });

    if (error) throw error;

    const row = data as RawPostRow;
    const [hydrated] = await hydratePosts(supabase, [row], user.id);

    // Best-effort trending bucket increment
    await recordTrendingEngagement({
      postId: row.id,
      postWeight: 1,
      hashtags,
      hashtagWeight: 1,
    });

    if (payload.replyToId) {
      await recordTrendingEngagement({ postId: payload.replyToId, postWeight: 3 });
    }
    if (payload.quoteOfId) {
      await recordTrendingEngagement({ postId: payload.quoteOfId, postWeight: 2.5 });
    }

    return ok(hydrated, { status: 201 });
  } catch (err) {
    return fail(err);
  }
}
