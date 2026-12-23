import { badRequest, notFound } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { handleSchema } from "@/lib/api/validation";
import { enforceRateLimit } from "@/lib/redis/ratelimit";
import { requireAuth } from "@/lib/supabase/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await context.params;
    const parsedHandle = handleSchema.safeParse(handle);
    if (!parsedHandle.success) throw badRequest("Invalid handle");

    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("mutation", user.id);

    const { data: target } = await supabase
      .from("profiles")
      .select("id")
      .eq("handle", parsedHandle.data)
      .maybeSingle();

    if (!target) throw notFound("User not found");

    const { data, error } = await supabase.rpc("toggle_follow", {
      p_follower_id: user.id,
      p_following_id: target.id,
    });

    if (error) throw error;
    return ok(data);
  } catch (err) {
    return fail(err);
  }
}
