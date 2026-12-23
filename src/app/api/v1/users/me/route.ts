import { conflict, notFound } from "@/lib/api/errors";
import { fail, ok } from "@/lib/api/response";
import { updateProfileSchema } from "@/lib/api/validation";
import { enforceRateLimit } from "@/lib/redis/ratelimit";
import { requireAuth } from "@/lib/supabase/auth";

export async function GET(request: Request) {
  try {
    const { user, supabase } = await requireAuth(request);
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
      )
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) throw notFound("Profile not found");

    return ok({
      id: data.id,
      handle: String(data.handle),
      displayName: data.display_name,
      bio: data.bio,
      avatarUrl: data.avatar_url,
      followersCount: data.followers_count,
      followingCount: data.following_count,
      postsCount: data.posts_count,
      createdAt: data.created_at,
      isSelf: true,
    });
  } catch (err) {
    return fail(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuth(request);
    await enforceRateLimit("profileUpdate", user.id);

    const payload = updateProfileSchema.parse(await request.json());

    const updates: Record<string, string> = {};
    if (payload.handle !== undefined) updates.handle = payload.handle.toLowerCase();
    if (payload.displayName !== undefined) updates.display_name = payload.displayName;
    if (payload.bio !== undefined) updates.bio = payload.bio.trim();

    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .select(
        "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
      )
      .single();

    if (error) {
      if (error.code === "23505") {
        throw conflict("That @handle is already taken");
      }
      throw error;
    }

    return ok({
      id: data.id,
      handle: String(data.handle),
      displayName: data.display_name,
      bio: data.bio,
      avatarUrl: data.avatar_url,
      followersCount: data.followers_count,
      followingCount: data.following_count,
      postsCount: data.posts_count,
      createdAt: data.created_at,
      isSelf: true,
    });
  } catch (err) {
    return fail(err);
  }
}
