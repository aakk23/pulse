import { getShellContext } from "@/lib/server/context";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTrendingData } from "@/lib/trending/queries";
import type { PostDTO } from "@/lib/types/domain";
import { isSupabaseConfigured } from "@/lib/utils";
import { HomeFeedClient } from "@/components/feed/HomeFeedClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();
  const { currentUser } = await getShellContext();

  let publicTrendingPosts: PostDTO[] = [];
  if (configured && !currentUser) {
    try {
      const supabase = await createSupabaseServerClient();
      const trending = await getTrendingData(supabase, null, "posts");
      publicTrendingPosts = trending.posts;
    } catch {
      publicTrendingPosts = [];
    }
  }

  return (
    <HomeFeedClient
      currentUser={currentUser}
      configured={configured}
      publicTrendingPosts={publicTrendingPosts}
    />
  );
}
