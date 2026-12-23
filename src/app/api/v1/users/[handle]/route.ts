import { badRequest, notFound } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { handleSchema } from "@/lib/api/validation";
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

    const auth = await getOptionalAuth(request);
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const { data: profile, error } = await supabase
      .from("profiles")
      .select(
        "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
      )
      .eq("handle", parsedHandle.data)
      .maybeSingle();

    if (error) throw error;
    if (!profile) throw notFound("User not found");

    let isFollowing = false;
    const isSelf = auth?.user.id === profile.id;

    if (auth && !isSelf) {
      const { data: followRow } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", auth.user.id)
        .eq("following_id", profile.id)
        .maybeSingle();
      isFollowing = Boolean(followRow);
    }

    return ok({
      id: profile.id,
      handle: String(profile.handle),
      displayName: profile.display_name,
      bio: profile.bio,
      avatarUrl: profile.avatar_url,
      followersCount: profile.followers_count,
      followingCount: profile.following_count,
      postsCount: profile.posts_count,
      createdAt: profile.created_at,
      isFollowing,
      isSelf,
    });
  } catch (err) {
    return fail(err);
  }
}
