import { getRedis } from "@/lib/redis/client";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { rankTrendingItems, type TrendingInput, type TrendingScoredItem } from "./score";

const TRENDING_HASHTAGS_KEY = "trending:current:hashtags";
const TRENDING_POSTS_KEY = "trending:current:posts";
const CURRENT_TTL_SECONDS = 2 * 3600;

export interface RecomputeResult {
  hashtagsCount: number;
  postsCount: number;
  computedAt: string;
  source: "postgres_hybrid";
}

/**
 * Recomputes top trending hashtags & posts using the last 24h of activity from Postgres
 * (authoritative even if Redis buckets were cold), stores snapshots in `trending_snapshots`
 * (which also keeps Supabase Free Tier active), prunes >48h history, and warms Redis cache.
 */
export async function recomputeTrending(): Promise<RecomputeResult> {
  const admin = createSupabaseAdminClient();
  const now = new Date();
  const nowMs = now.getTime();
  const since24h = new Date(nowMs - 24 * 3_600_000).toISOString();
  const cutoff1h = nowMs - 3_600_000;
  const cutoff2h = nowMs - 2 * 3_600_000;
  const pruneBefore = new Date(nowMs - 48 * 3_600_000).toISOString();

  // 1. Fetch last 24h of non-deleted original posts / quotes
  const { data: recentPosts } = await admin
    .from("posts")
    .select(
      "id, author_id, created_at, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count"
    )
    .is("deleted_at", null)
    .is("repost_of_id", null)
    .gte("created_at", since24h)
    .order("created_at", { ascending: false })
    .limit(2000);

  const posts = recentPosts ?? [];
  const postInputs: TrendingInput[] = [];
  const postEngagementMap = new Map<string, { score: number; createdMs: number; authorId: string }>();

  for (const p of posts) {
    const createdMs = new Date(p.created_at as string).getTime();
    const eng =
      1 +
      (p.likes_count as number) * 1.0 +
      (p.bookmarks_count as number) * 1.5 +
      (p.reposts_count as number) * 2.0 +
      (p.quotes_count as number) * 2.5 +
      (p.replies_count as number) * 3.0;

    postEngagementMap.set(p.id as string, {
      score: eng,
      createdMs,
      authorId: p.author_id as string,
    });

    postInputs.push({
      key: p.id as string,
      current1h: createdMs >= cutoff1h ? eng : eng * 0.25,
      prev1h: createdMs >= cutoff2h && createdMs < cutoff1h ? eng : 0,
      baseline22hTotal: createdMs < cutoff2h ? eng : 0,
      postCount24h: Math.round(eng),
    });
  }

  const rankedPosts: TrendingScoredItem[] = rankTrendingItems(postInputs, {
    limit: 30,
  });

  // 2. Fetch hashtags attached to last 24h posts
  const { data: tagLinks } = await admin
    .from("post_hashtags")
    .select("post_id, created_at, hashtags!inner(tag)")
    .gte("created_at", since24h)
    .limit(5000);

  const tagAgg = new Map<
    string,
    { cur: number; prev: number; base: number; count: number; authors: Set<string> }
  >();

  for (const link of tagLinks ?? []) {
    const hashtagRel = link.hashtags as unknown as { tag: string } | Array<{ tag: string }>;
    const rawTag = Array.isArray(hashtagRel) ? hashtagRel[0]?.tag : hashtagRel?.tag;
    if (!rawTag) continue;
    const tag = rawTag.toLowerCase();

    const postMeta = postEngagementMap.get(link.post_id as string);
    const weight = postMeta ? Math.min(20, postMeta.score) : 1;
    const createdMs = new Date(link.created_at as string).getTime();

    let entry = tagAgg.get(tag);
    if (!entry) {
      entry = { cur: 0, prev: 0, base: 0, count: 0, authors: new Set<string>() };
      tagAgg.set(tag, entry);
    }

    entry.count += 1;
    if (postMeta?.authorId) entry.authors.add(postMeta.authorId);

    if (createdMs >= cutoff1h) entry.cur += weight;
    else if (createdMs >= cutoff2h) entry.prev += weight;
    else entry.base += weight;
  }

  const tagInputs: TrendingInput[] = Array.from(tagAgg.entries()).map(([tag, agg]) => ({
    key: tag,
    current1h: agg.cur,
    prev1h: agg.prev,
    baseline22hTotal: agg.base,
    uniqueAuthors: agg.authors.size,
    postCount24h: agg.count,
  }));

  const rankedTags: TrendingScoredItem[] = rankTrendingItems(tagInputs, {
    limit: 20,
    requireMultiAuthor: true,
  });

  // 3. Persist snapshot to Postgres (small: max 50 rows per run)
  const computedAt = now.toISOString();
  const snapshotRows = [
    ...rankedTags.map((t) => ({
      kind: "hashtag",
      entity_key: t.key,
      score: t.score,
      velocity_1h: t.velocity1h,
      post_count_24h: t.postCount24h,
      rank: t.rank,
      computed_at: computedAt,
    })),
    ...rankedPosts.map((p) => ({
      kind: "post",
      entity_key: p.key,
      score: p.score,
      velocity_1h: p.velocity1h,
      post_count_24h: p.postCount24h,
      rank: p.rank,
      computed_at: computedAt,
    })),
  ];

  if (snapshotRows.length > 0) {
    await admin.from("trending_snapshots").insert(snapshotRows);
  }

  // Keep DB small: prune snapshots older than 48 hours
  await admin.from("trending_snapshots").delete().lt("computed_at", pruneBefore);

  // 4. Warm Redis cache for low-latency reads
  const redis = getRedis();
  if (redis) {
    try {
      const pipe = redis.pipeline();
      pipe.set(TRENDING_HASHTAGS_KEY, { items: rankedTags, computedAt }, { ex: CURRENT_TTL_SECONDS });
      pipe.set(TRENDING_POSTS_KEY, { items: rankedPosts, computedAt }, { ex: CURRENT_TTL_SECONDS });
      await pipe.exec();
    } catch (err) {
      console.warn("[Trending] Redis cache warm failed:", err);
    }
  }

  return {
    hashtagsCount: rankedTags.length,
    postsCount: rankedPosts.length,
    computedAt,
    source: "postgres_hybrid",
  };
}
