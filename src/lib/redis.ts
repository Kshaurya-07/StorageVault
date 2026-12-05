import { Redis } from "@upstash/redis";

/**
 * Lazily-created Upstash Redis client (REST).
 *
 * The client exists only when BOTH env vars are set:
 *   UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 * (set them on Render; locally they are usually absent).
 *
 * Never throws when env vars are missing — callers get `null` and fall back
 * to the in-memory implementation, so local dev and deploys without Redis
 * keep working unchanged.
 */

let client: Redis | null | undefined;

export function getRedis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    client = null;
    return client;
  }
  client = new Redis({ url, token });
  return client;
}

/** True when Upstash Redis env vars are configured. */
export function isRedisConfigured(): boolean {
  return getRedis() !== null;
}

/**
 * Small reusable Redis cache helpers (string values, e.g. JSON payloads).
 *
 * Both are no-ops when Redis is not configured, and neither ever throws:
 * a Redis outage must never break the feature using the cache — callers
 * just proceed as if the cache were empty.
 */

/** Read a cached string, or null when absent / unconfigured / on error. */
export async function cacheGet(key: string): Promise<string | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return await redis.get(key);
  } catch (err) {
    console.warn("[redis] cache get failed:", err);
    return null;
  }
}

/** Store a string with a TTL (seconds). Best-effort — never throws. */
export async function cacheSet(
  key: string,
  value: string,
  ttlSeconds: number
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch (err) {
    console.warn("[redis] cache set failed:", err);
  }
}
