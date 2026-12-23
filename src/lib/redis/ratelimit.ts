import { Ratelimit } from "@upstash/ratelimit";
import { tooManyRequests } from "@/lib/api/errors";
import { getRedis } from "./client";

export type RateLimitTier =
  | "postCreate"
  | "mutation"
  | "profileUpdate"
  | "search"
  | "feedRead";

const TIER_CONFIG: Record<RateLimitTier, { max: number; window: `${number} ${"s" | "m" | "h"}` }> = {
  postCreate: { max: 15, window: "1 m" },
  mutation: { max: 60, window: "1 m" },
  profileUpdate: { max: 10, window: "1 m" },
  search: { max: 30, window: "1 m" },
  feedRead: { max: 120, window: "1 m" },
};

const limiters = new Map<RateLimitTier, Ratelimit>();

function getLimiter(tier: RateLimitTier): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;

  let limiter = limiters.get(tier);
  if (!limiter) {
    const cfg = TIER_CONFIG[tier];
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(cfg.max, cfg.window),
      prefix: `rl:${tier}`,
      analytics: false, // saves Upstash commands on free tier
    });
    limiters.set(tier, limiter);
  }
  return limiter;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Enforces sliding-window rate limits via Upstash Redis.
 * Fails open if Redis is not configured or temporarily unavailable (e.g., quota exhausted).
 */
export async function enforceRateLimit(
  tier: RateLimitTier,
  identifier: string
): Promise<void> {
  const limiter = getLimiter(tier);
  if (!limiter) return;

  try {
    const result = await limiter.limit(identifier);
    if (!result.success) {
      const retryAfterSec = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
      throw tooManyRequests(retryAfterSec);
    }
  } catch (err) {
    if (err instanceof Error && err.name === "ApiError") {
      throw err;
    }
    console.warn(`[RateLimit] Skipped (${tier}) due to Redis error:`, err);
  }
}
