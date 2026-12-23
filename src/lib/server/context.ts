import { getOptionalAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTrendingData } from "@/lib/trending/queries";
import type { ProfileDTO, TrendingHashtagDTO } from "@/lib/types/domain";
import { isSupabaseConfigured } from "@/lib/utils";

export async function getShellContext(): Promise<{
  currentUser: ProfileDTO | null;
  trendingHashtags: TrendingHashtagDTO[];
}> {
  if (!isSupabaseConfigured()) {
    return { currentUser: null, trendingHashtags: [] };
  }

  try {
    const auth = await getOptionalAuth();
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const [profileRes, trendingRes] = await Promise.all([
      auth
        ? supabase
            .from("profiles")
            .select(
              "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
            )
            .eq("id", auth.user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      getTrendingData(supabase, auth?.user.id ?? null, "hashtags"),
    ]);

    const p = profileRes.data;
    const currentUser: ProfileDTO | null = p
      ? {
          id: p.id,
          handle: String(p.handle),
          displayName: p.display_name,
          bio: p.bio,
          avatarUrl: p.avatar_url,
          followersCount: p.followers_count,
          followingCount: p.following_count,
          postsCount: p.posts_count,
          createdAt: p.created_at,
          isSelf: true,
        }
      : null;

    return {
      currentUser,
      trendingHashtags: trendingRes.hashtags,
    };
  } catch (err) {
    console.warn("[ShellContext] Failed to load context:", err);
    return { currentUser: null, trendingHashtags: [] };
  }
}
