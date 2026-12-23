import { badRequest } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { uuidSchema } from "@/lib/api/validation";
import { enforceRateLimit } from "@/lib/redis/ratelimit";
import { requireAuth } from "@/lib/supabase/auth";
import { recordTrendingEngagement } from "@/lib/trending/buckets";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsedId = uuidSchema.safeParse(id);
    if (!parsedId.success) throw badRequest("Invalid post ID");

    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("mutation", user.id);

    const { data, error } = await supabase.rpc("toggle_bookmark", {
      p_user_id: user.id,
      p_post_id: parsedId.data,
    });
    if (error) throw error;

    const result = data as { bookmarked: boolean; bookmarksCount: number };
    if (result.bookmarked) {
      await recordTrendingEngagement({ postId: parsedId.data, postWeight: 1.5 });
    }

    return ok(result);
  } catch (err) {
    return fail(err);
  }
}
