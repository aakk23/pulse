import type { SupabaseClient } from "@supabase/supabase-js";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { getRedis } from "@/lib/redis/client";
import type { PostDTO, TrendingHashtagDTO, TrendingResponseDTO } from "@/lib/types/domain";

const TRENDING_HASHTAGS_KEY = "trending:current:hashtags";
const TRENDING_POSTS_KEY = "trending:current:posts";

interface CachedTrending<T> {
  items: T[];
  computedAt: string;
}

interface SnapshotRow {
  kind: "hashtag" | "post";
  entity_key: string;
  score: number;
  velocity_1h: number;
  post_count_24h: number;
  rank: number;
  computed_at: string;
}

export async function getTrendingData(
  supabase: SupabaseClient,
  viewerId: string | null,
  kind: "all" | "hashtags" | "posts" = "all"
): Promise<TrendingResponseDTO> {
  let hashtags: TrendingHashtagDTO[] = [];
  let postIds: string[] = [];
  let computedAt: string | null = null;
  let source: TrendingResponseDTO["source"] = "empty";

  // 1. Try Redis cache first
  const redis = getRedis();
  if (redis) {
    try {
      const [cachedTags, cachedPosts] = await Promise.all([
        kind === "posts"
          ? Promise.resolve(null)
          : redis.get<CachedTrending<{ key: string; score: number; velocity1h: number; postCount24h: number; rank: number }>>(
              TRENDING_HASHTAGS_KEY
            ),
        kind === "hashtags"
          ? Promise.resolve(null)
          : redis.get<CachedTrending<{ key: string }>>(TRENDING_POSTS_KEY),
      ]);

      if (cachedTags?.items?.length || cachedPosts?.items?.length) {
        source = "redis";
        computedAt = cachedTags?.computedAt ?? cachedPosts?.computedAt ?? null;
        hashtags = (cachedTags?.items ?? []).map((t) => ({
          tag: t.key,
          score: t.score,
          velocity1h: t.velocity1h,
          postCount24h: t.postCount24h,
          rank: t.rank,
        }));
        postIds = (cachedPosts?.items ?? []).map((p) => p.key);
      }
    } catch (err) {
      console.warn("[Trending] Redis read failed, falling back to Postgres:", err);
    }
  }

  // 2. Fallback to latest persisted snapshots in Postgres
  if (source === "empty") {
    const fetchKind = async (k: "hashtag" | "post", limit: number) => {
      const { data: latest } = await supabase
        .from("trending_snapshots")
        .select("computed_at")
        .eq("kind", k)
        .order("computed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!latest?.computed_at) return [] as SnapshotRow[];

      const { data: rows } = await supabase
        .from("trending_snapshots")
        .select("kind, entity_key, score, velocity_1h, post_count_24h, rank, computed_at")
        .eq("kind", k)
        .eq("computed_at", latest.computed_at)
        .order("rank", { ascending: true })
        .limit(limit);

      return (rows ?? []) as SnapshotRow[];
    };

    const [tagRows, postRows] = await Promise.all([
      kind === "posts" ? Promise.resolve([]) : fetchKind("hashtag", 20),
      kind === "hashtags" ? Promise.resolve([]) : fetchKind("post", 30),
    ]);

    if (tagRows.length > 0 || postRows.length > 0) {
      source = "postgres";
      computedAt = tagRows[0]?.computed_at ?? postRows[0]?.computed_at ?? null;
      hashtags = tagRows.map((r) => ({
        tag: r.entity_key,
        score: r.score,
        velocity1h: r.velocity_1h,
        postCount24h: r.post_count_24h,
        rank: r.rank,
      }));
      postIds = postRows.map((r) => r.entity_key);
    }
  }

  // 3. Hydrate trending posts (or fallback to recent popular posts if no snapshot exists yet)
  let posts: PostDTO[] = [];
  if (kind !== "hashtags") {
    if (postIds.length > 0) {
      const { data: rows } = await supabase
        .from("posts")
        .select(
          "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
        )
        .in("id", postIds)
        .is("deleted_at", null);

      const byId = new Map<string, RawPostRow>(
        ((rows ?? []) as RawPostRow[]).map((r) => [r.id, r])
      );
      const ordered = postIds
        .map((id) => byId.get(id))
        .filter((r): r is RawPostRow => Boolean(r));
      posts = await hydratePosts(supabase, ordered, viewerId);
    } else {
      const { data: fallbackRows } = await supabase
        .from("posts")
        .select(
          "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
        )
        .is("deleted_at", null)
        .is("repost_of_id", null)
        .is("reply_to_id", null)
        .order("likes_count", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(20);

      posts = await hydratePosts(supabase, (fallbackRows ?? []) as RawPostRow[], viewerId);
      if (posts.length > 0 && source === "empty") source = "postgres";
    }
  }

  return { hashtags, posts, computedAt, source };
}
