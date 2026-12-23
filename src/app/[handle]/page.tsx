import { notFound } from "next/navigation";
import { handleSchema } from "@/lib/api/validation";
import { getShellContext } from "@/lib/server/context";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileDTO } from "@/lib/types/domain";
import { isSupabaseConfigured } from "@/lib/utils";
import { ProfileHeaderClient } from "@/components/profile/ProfileHeaderClient";
import { ProfilePostsClient } from "@/components/profile/ProfilePostsClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const parsed = handleSchema.safeParse(decodeURIComponent(handle));
  if (!parsed.success || !isSupabaseConfigured()) notFound();

  const { currentUser } = await getShellContext();
  const supabase = await createSupabaseServerClient();

  const { data: p } = await supabase
    .from("profiles")
    .select(
      "id, handle, display_name, bio, avatar_url, followers_count, following_count, posts_count, created_at"
    )
    .eq("handle", parsed.data)
    .maybeSingle();

  if (!p) notFound();

  const isSelf = currentUser?.id === p.id;
  let isFollowing = false;

  if (currentUser && !isSelf) {
    const { data: followRow } = await supabase
      .from("follows")
      .select("follower_id")
      .eq("follower_id", currentUser.id)
      .eq("following_id", p.id)
      .maybeSingle();
    isFollowing = Boolean(followRow);
  }

  const profile: ProfileDTO = {
    id: p.id,
    handle: String(p.handle),
    displayName: p.display_name,
    bio: p.bio,
    avatarUrl: p.avatar_url,
    followersCount: p.followers_count,
    followingCount: p.following_count,
    postsCount: p.posts_count,
    createdAt: p.created_at,
    isSelf,
    isFollowing,
  };

  return (
    <div>
      <ProfileHeaderClient
        profile={profile}
        isAuthenticated={Boolean(currentUser)}
      />
      <ProfilePostsClient handle={profile.handle} currentUser={currentUser} />
    </div>
  );
}
