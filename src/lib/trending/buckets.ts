import { getRedis } from "@/lib/redis/client";

const BUCKET_TTL_SECONDS = 26 * 3600; // 26h auto-expiry

export function hourBucketSuffix(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const h = String(date.getUTCHours()).padStart(2, "0");
  return `${y}${m}${d}${h}`;
}

export function tagBucketKey(date: Date = new Date()): string {
  return `trend:tag:${hourBucketSuffix(date)}`;
}

export function postBucketKey(date: Date = new Date()): string {
  return `trend:post:${hourBucketSuffix(date)}`;
}

/**
 * Best-effort batched increment into Redis hourly trending buckets.
 * Fails silently when Redis is unconfigured or near quota so user writes stay fast.
 */
export async function recordTrendingEngagement(params: {
  postId: string;
  postWeight: number;
  hashtags?: string[];
  hashtagWeight?: number;
}): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    const now = new Date();
    const pKey = postBucketKey(now);
    const tKey = tagBucketKey(now);

    const pipe = redis.pipeline();
    if (params.postWeight > 0) {
      pipe.zincrby(pKey, params.postWeight, params.postId);
      pipe.expire(pKey, BUCKET_TTL_SECONDS);
    }

    if (params.hashtags?.length && (params.hashtagWeight ?? 0) > 0) {
      const weight = params.hashtagWeight ?? 0;
      for (const tag of params.hashtags.slice(0, 10)) {
        pipe.zincrby(tKey, weight, tag.toLowerCase());
      }
      pipe.expire(tKey, BUCKET_TTL_SECONDS);
    }

    await pipe.exec();
  } catch (err) {
    console.warn("[Trending] Bucket increment skipped:", err);
  }
}
