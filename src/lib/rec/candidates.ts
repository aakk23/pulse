import type { SupabaseClient } from "@supabase/supabase-js";
import { REC_CONFIG } from "./config";
import type { CandidatePost } from "./scorer";

interface PostCandidateRow {
  id: string;
  author_id: string;
  created_at: string;
  likes_count: number;
  replies_count: number;
  reposts_count: number;
  quotes_count: number;
  bookmarks_count: number;
}

const SELECT_COLS =
  "id, author_id, created_at, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count";

function mergeRow(
  map: Map<string, CandidatePost>,
  row: PostCandidateRow,
  patch: Partial<Pick<CandidatePost, "inNetwork" | "topicAffinity" | "fromTrending">>
) {
  const existing = map.get(row.id);
  if (existing) {
    existing.inNetwork = existing.inNetwork || Boolean(patch.inNetwork);
    existing.fromTrending = existing.fromTrending || Boolean(patch.fromTrending);
    if (patch.topicAffinity !== undefined) {
      existing.topicAffinity = Math.max(existing.topicAffinity, patch.topicAffinity);
    }
    return;
  }

  map.set(row.id, {
    id: row.id,
    authorId: row.author_id,
    createdAt: row.created_at,
    likesCount: row.likes_count,
    repliesCount: row.replies_count,
    repostsCount: row.reposts_count,
    quotesCount: row.quotes_count,
    bookmarksCount: row.bookmarks_count,
    inNetwork: Boolean(patch.inNetwork),
    topicAffinity: patch.topicAffinity ?? 0,
    socialProofCount: 0,
    fromTrending: Boolean(patch.fromTrending),
  });
}

/**
 * Multi-source candidate generation (Stage 1):
 * 1. In-network posts from followed accounts (last 72h)
 * 2. Out-of-network posts matching user's top hashtag affinities
 * 3. Global trending & recent popular posts (also serves cold-start users)
 */
export async function gatherCandidates(
  supabase: SupabaseClient,
  viewerId: string
): Promise<CandidatePost[]> {
  const sinceIso = new Date(
    Date.now() - REC_CONFIG.candidateLimits.lookbackHours * 3_600_000
  ).toISOString();

  const [followsRes, affinitiesRes, recentPopularRes] = await Promise.all([
    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", viewerId)
      .limit(500),
    supabase
      .from("user_topic_affinities")
      .select("hashtag_id, score")
      .eq("user_id", viewerId)
      .order("score", { ascending: false })
      .limit(10),
    supabase
      .from("posts")
      .select(SELECT_COLS)
      .is("deleted_at", null)
      .is("repost_of_id", null)
      .is("reply_to_id", null)
      .gte("created_at", sinceIso)
      .order("likes_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(REC_CONFIG.candidateLimits.trending),
  ]);

  const followingIds = (followsRes.data ?? []).map((f) => f.following_id as string);
  const topAffinities = (affinitiesRes.data ?? []) as Array<{
    hashtag_id: number;
    score: number;
  }>;
  const affinityByTag = new Map<number, number>(
    topAffinities.map((a) => [a.hashtag_id, a.score])
  );

  const candidates = new Map<string, CandidatePost>();

  // Pool 3: Trending / popular
  for (const row of (recentPopularRes.data ?? []) as PostCandidateRow[]) {
    mergeRow(candidates, row, { fromTrending: true });
  }

  // Pool 1 & Pool 2 in parallel
  const [inNetworkRes, topicPostLinksRes] = await Promise.all([
    followingIds.length > 0
      ? supabase
          .from("posts")
          .select(SELECT_COLS)
          .in("author_id", followingIds)
          .is("deleted_at", null)
          .is("repost_of_id", null)
          .is("reply_to_id", null)
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(REC_CONFIG.candidateLimits.inNetwork)
      : Promise.resolve({ data: [] as PostCandidateRow[] }),
    topAffinities.length > 0
      ? supabase
          .from("post_hashtags")
          .select("post_id, hashtag_id")
          .in(
            "hashtag_id",
            topAffinities.map((a) => a.hashtag_id)
          )
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(REC_CONFIG.candidateLimits.topicAffinity * 2)
      : Promise.resolve({ data: [] as Array<{ post_id: string; hashtag_id: number }> }),
  ]);

  for (const row of (inNetworkRes.data ?? []) as PostCandidateRow[]) {
    mergeRow(candidates, row, { inNetwork: true });
  }

  const topicScoreByPost = new Map<string, number>();
  for (const link of (topicPostLinksRes.data ?? []) as Array<{
    post_id: string;
    hashtag_id: number;
  }>) {
    const score = affinityByTag.get(link.hashtag_id) ?? 0;
    const prev = topicScoreByPost.get(link.post_id) ?? 0;
    if (score > prev) topicScoreByPost.set(link.post_id, score);
  }

  if (topicScoreByPost.size > 0) {
    const missingTopicPostIds = Array.from(topicScoreByPost.keys()).slice(
      0,
      REC_CONFIG.candidateLimits.topicAffinity
    );
    const { data: topicPosts } = await supabase
      .from("posts")
      .select(SELECT_COLS)
      .in("id", missingTopicPostIds)
      .is("deleted_at", null)
      .is("repost_of_id", null)
      .is("reply_to_id", null);

    for (const row of (topicPosts ?? []) as PostCandidateRow[]) {
      mergeRow(candidates, row, {
        topicAffinity: topicScoreByPost.get(row.id) ?? 0,
      });
    }
  }

  // Also tag in-network status for any trending/topic posts authored by someone we follow
  const followingSet = new Set(followingIds);
  for (const c of candidates.values()) {
    if (followingSet.has(c.authorId)) c.inNetwork = true;
  }

  // Cold-start safety net: if < 20 posts in last 72h, pull latest non-deleted posts overall
  if (candidates.size < REC_CONFIG.diversity.pageSize) {
    const { data: fallback } = await supabase
      .from("posts")
      .select(SELECT_COLS)
      .is("deleted_at", null)
      .is("repost_of_id", null)
      .is("reply_to_id", null)
      .order("created_at", { ascending: false })
      .limit(REC_CONFIG.candidateLimits.trending);

    for (const row of (fallback ?? []) as PostCandidateRow[]) {
      mergeRow(candidates, row, { inNetwork: followingSet.has(row.author_id) });
    }
  }

  // Social proof boost: count likes from followed accounts on candidate posts
  if (followingIds.length > 0 && candidates.size > 0) {
    const { data: socialLikes } = await supabase
      .from("likes")
      .select("post_id")
      .in("user_id", followingIds.slice(0, 200))
      .in("post_id", Array.from(candidates.keys()));

    for (const like of socialLikes ?? []) {
      const target = candidates.get(like.post_id as string);
      if (target) target.socialProofCount += 1;
    }
  }

  return Array.from(candidates.values());
}
