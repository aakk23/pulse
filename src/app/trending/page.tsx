import type { Metadata } from "next";
import { getShellContext } from "@/lib/server/context";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTrendingData } from "@/lib/trending/queries";
import type { TrendingResponseDTO } from "@/lib/types/domain";
import { isSupabaseConfigured } from "@/lib/utils";
import { TrendingView } from "@/components/trending/TrendingView";

export const metadata: Metadata = {
  title: "Trending",
};

export const dynamic = "force-dynamic";

export default async function TrendingPage() {
  const { currentUser } = await getShellContext();

  let data: TrendingResponseDTO = {
    hashtags: [],
    posts: [],
    computedAt: null,
    source: "empty",
  };

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      data = await getTrendingData(supabase, currentUser?.id ?? null, "all");
    } catch {
      // render empty state cleanly
    }
  }

  return <TrendingView data={data} currentUser={currentUser} />;
}
