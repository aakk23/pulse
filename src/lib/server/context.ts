import { getOptionalAuth } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTrendingData } from "@/lib/trending/queries";
import type { ProfileDTO, TrendingHashtagDTO } from "@/lib/types/domain";
import { isSupabaseConfigured } from "@/lib/utils";

export async function getShellContext(): Promise<{
  currentUser: ProfileDTO | null;
  trendingHashtags: TrendingHashtagDTO[];
  featuredCurators: ProfileDTO[];
}> {
  if (!isSupabaseConfigured()) {
    return { currentUser: null, trendingHashtags: [], featuredCurators: [] };
  }

  try {
    const auth = await getOptionalAuth();
    const supabase = auth?.supabase ?? (await createSupabaseServerClient());

    const [profileRes, trendingRes, curatorsRes] = await Promise.all([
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
      supabase
        .from("profiles")
        .select(
          "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
        )
        .order("posts_count", { ascending: false })
        .order("followers_count", { ascending: false })
        .limit(6),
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

    const rawCurators = (curatorsRes.data ?? []).filter(
      (c) => !currentUser || c.id !== currentUser.id
    );

    const followedSet = new Set<string>();
    if (currentUser && rawCurators.length > 0) {
      const { data: followRows } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", currentUser.id)
        .in(
          "following_id",
          rawCurators.map((c) => c.id as string)
        );
      for (const row of followRows ?? []) {
        followedSet.add(row.following_id as string);
      }
    }

    const featuredCurators: ProfileDTO[] = rawCurators.slice(0, 4).map((c) => ({
      id: c.id as string,
      handle: String(c.handle),
      displayName: c.display_name as string,
      bio: c.bio as string,
      avatarUrl: c.avatar_url as string | null,
      followersCount: c.followers_count as number,
      followingCount: c.following_count as number,
      postsCount: c.posts_count as number,
      createdAt: c.created_at as string,
      isFollowing: followedSet.has(c.id as string),
      isSelf: false,
    }));

    return {
      currentUser,
      trendingHashtags: trendingRes.hashtags,
      featuredCurators,
    };
  } catch (err) {
    console.warn("[ShellContext] Failed to load context:", err);
    return { currentUser: null, trendingHashtags: [], featuredCurators: [] };
  }
}
