import { Redis } from "@upstash/redis";

let cachedRedis: Redis | null | undefined;

/**
 * Returns a shared Upstash Redis HTTP client, or `null` when env vars are unset.
 * Keeping Redis optional guarantees local dev and quota-fallback remain functional.
 */
export function getRedis(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    cachedRedis = null;
    return null;
  }

  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}
