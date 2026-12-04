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
