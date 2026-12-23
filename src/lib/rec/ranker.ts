import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { decodeSnapshotCursor, encodeSnapshotCursor } from "@/lib/api/cursor";
import { hydratePosts, type RawPostRow } from "@/lib/posts/hydrate";
import { getRedis } from "@/lib/redis/client";
import type { PostDTO } from "@/lib/types/domain";
import { gatherCandidates } from "./candidates";
import { REC_CONFIG } from "./config";
import { applyAuthorDiversity } from "./diversity";
import { scoreAndSortCandidates } from "./scorer";

export interface FeedPage {
  posts: PostDTO[];
  nextCursor: string | null;
  snapshotId: string;
}

/**
 * Clean interface so future ML rankers (pgvector / LightGBM microservice) can
 * drop in without changing API routes or UI code.
 */
export interface FeedRanker {
  getForYouFeed(
    supabase: SupabaseClient,
    viewerId: string,
    rawCursor?: string | null,
    limit?: number
  ): Promise<FeedPage>;
}

interface CachedSnapshotItem {
  id: string;
  reason?: string;
}

function snapshotKey(viewerId: string, snapshotId: string): string {
  return `feed:fy:${viewerId}:${snapshotId}`;
}

export class HeuristicFeedRanker implements FeedRanker {
  async getForYouFeed(
    supabase: SupabaseClient,
    viewerId: string,
    rawCursor?: string | null,
    limit: number = REC_CONFIG.diversity.pageSize
  ): Promise<FeedPage> {
    const redis = getRedis();
    const decoded = decodeSnapshotCursor(rawCursor);

    let snapshotId = decoded?.s ?? randomUUID().replace(/-/g, "").slice(0, 12);
    let offset = decoded?.o ?? 0;
    let rankedItems: CachedSnapshotItem[] | null = null;

    if (decoded && redis) {
      try {
        const cached = await redis.get<CachedSnapshotItem[]>(
          snapshotKey(viewerId, decoded.s)
        );
        if (Array.isArray(cached) && cached.length > 0) {
          rankedItems = cached;
        }
      } catch (err) {
        console.warn("[FeedRanker] Redis snapshot read failed:", err);
      }
    }

    // Recompute ranked snapshot on page 1 or expired snapshot
    if (!rankedItems) {
      if (decoded) {
        // Snapshot expired — start fresh cleanly at offset 0
        snapshotId = randomUUID().replace(/-/g, "").slice(0, 12);
        offset = 0;
      }

      const candidates = await gatherCandidates(supabase, viewerId);
      const scored = scoreAndSortCandidates(candidates);
      const diversified = applyAuthorDiversity(scored, { pageSize: limit });

      rankedItems = diversified
        .slice(0, REC_CONFIG.candidateLimits.maxRankedSnapshot)
        .map((item) => ({
          id: item.candidate.id,
          ...(item.reason ? { reason: item.reason } : {}),
        }));

      if (redis && rankedItems.length > 0) {
        try {
          await redis.set(snapshotKey(viewerId, snapshotId), rankedItems, {
            ex: REC_CONFIG.cache.snapshotTtlSeconds,
          });
        } catch (err) {
          console.warn("[FeedRanker] Redis snapshot write failed:", err);
        }
      }
    }

    const slice = rankedItems.slice(offset, offset + limit);
    if (slice.length === 0) {
      return { posts: [], nextCursor: null, snapshotId };
    }

    const ids = slice.map((item) => item.id);
    const reasonMap = new Map<string, string>();
    for (const item of slice) {
      if (item.reason) reasonMap.set(item.id, item.reason);
    }

    const { data: rows } = await supabase
      .from("posts")
      .select(
        "id, author_id, body, reply_to_id, root_post_id, repost_of_id, quote_of_id, likes_count, replies_count, reposts_count, quotes_count, bookmarks_count, created_at"
      )
      .in("id", ids)
      .is("deleted_at", null);

    // Preserve exact ranked order
    const byId = new Map<string, RawPostRow>(
      ((rows ?? []) as RawPostRow[]).map((r) => [r.id, r])
    );
    const orderedRows = ids
      .map((id) => byId.get(id))
      .filter((r): r is RawPostRow => Boolean(r));

    const posts = await hydratePosts(supabase, orderedRows, viewerId, reasonMap);
    const nextOffset = offset + slice.length;
    const nextCursor =
      nextOffset < rankedItems.length
        ? encodeSnapshotCursor({ s: snapshotId, o: nextOffset })
        : null;

    return { posts, nextCursor, snapshotId };
  }
}

export const defaultFeedRanker: FeedRanker = new HeuristicFeedRanker();
