import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "./redis";

/**
 * Sliding-window rate limiter with a shared Upstash Redis store when
 * configured, falling back to the in-memory implementation otherwise.
 *
 * Suitable for single-instance deployments (the default on Render's free tier)
 * via the in-memory Map. When UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN are set, limits are shared across instances
 * through Upstash Redis (sliding window), so a user cannot dodge a limit by
 * hitting a different instance.
 *
 * If a Redis call fails (network error, bad credentials, ...), the check
 * falls back to the in-memory limiter for that call (fail-open to in-memory)
 * and logs a warning — the request is never crashed by a Redis outage.
 */

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();

// Prevent unbounded memory growth: cap tracked keys.
const MAX_KEYS = 10000;

function prune(bucket: Bucket, now: number, windowMs: number): void {
  const cutoff = now - windowMs;
  while (bucket.hits.length > 0 && bucket.hits[0] <= cutoff) {
    bucket.hits.shift();
  }
}

export interface RateLimitResult {
  allowed: boolean;
  /** Milliseconds until the oldest hit falls out of the window (for Retry-After). */
  retryAfterMs: number;
  remaining: number;
}

/** The original in-memory sliding-window check (unchanged behaviour). */
function checkInMemory(
  key: string,
  maxHits: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket) {
    if (buckets.size >= MAX_KEYS) {
      // Shed oldest key to bound memory (fail-open would be worse for abuse,
      // fail-closed would be worse for users; evicting LRU-ish is a middle path).
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
    bucket = { hits: [] };
    buckets.set(key, bucket);
  }
  prune(bucket, now, windowMs);
  if (bucket.hits.length >= maxHits) {
    return {
      allowed: false,
      retryAfterMs: Math.max(0, bucket.hits[0] + windowMs - now),
      remaining: 0,
    };
  }
  bucket.hits.push(now);
  return { allowed: true, retryAfterMs: 0, remaining: maxHits - bucket.hits.length };
}

// One @upstash/ratelimit instance per (maxHits, windowMs) pair.
const redisLimiters = new Map<string, Ratelimit>();

function getRedisLimiter(maxHits: number, windowMs: number): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  const cacheKey = `${maxHits}:${windowMs}`;
  let limiter = redisLimiters.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(maxHits, `${windowMs} ms`),
      prefix: "storagevault:ratelimit",
    });
    redisLimiters.set(cacheKey, limiter);
  }
  return limiter;
}

/**
 * Check whether `key` is within `maxHits` per `windowMs`.
 * Records a hit when allowed.
 */
export async function checkRateLimit(
  key: string,
  maxHits: number,
  windowMs: number
): Promise<RateLimitResult> {
  const limiter = getRedisLimiter(maxHits, windowMs);
  if (!limiter) return checkInMemory(key, maxHits, windowMs);
  try {
    const { success, remaining, reset } = await limiter.limit(key);
    return {
      allowed: success,
      retryAfterMs: success ? 0 : Math.max(0, reset - Date.now()),
      remaining,
    };
  } catch (err) {
    console.warn("[rateLimit] Redis check failed, falling back to in-memory:", err);
    return checkInMemory(key, maxHits, windowMs);
  }
}

/**
 * Best-effort client IP for rate-limit keying.
 *
 * Trust model (Render): Render's edge is Cloudflare. Cloudflare writes the
 * real client IP into CF-Connecting-IP (and True-Client-IP), overwriting any
 * client-supplied value, so these headers are unforgeable and are preferred.
 * Do NOT trust the first X-Forwarded-For entry: it is client-supplied and
 * can be forged — the old code trusted it, so an attacker could rotate it
 * for a fresh rate-limit bucket on every request and bypass the per-IP
 * registration cap (5/hr) entirely, enabling unlimited account creation.
 * Do NOT take the last X-Forwarded-For entry either: Render's proxy
 * appends the Cloudflare egress IP last, so the last entry is a Cloudflare
 * server address shared by many users — keying on it would put unrelated
 * users in one rate-limit bucket. The last entry is kept only as a late
 * fallback (it is correct when no CDN sits in front of Render).
 *
 * Fallback order: CF-Connecting-IP, True-Client-IP, last X-Forwarded-For
 * entry, x-real-ip, then "unknown".
 */
export function getClientIp(req: NextRequest): string {
  // Render's edge is Cloudflare: it writes the real client IP into
  // CF-Connecting-IP (and True-Client-IP), overwriting any client-supplied
  // value, so these are unforgeable. Do NOT take the last X-Forwarded-For
  // entry: Render's proxy appends the Cloudflare egress IP last, so the
  // last entry is a Cloudflare server address shared by many users — keying
  // on it would put unrelated users in one rate-limit bucket.
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const trueClientIp = req.headers.get("true-client-ip");
  if (trueClientIp && trueClientIp.trim()) return trueClientIp.trim();
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const entries = forwarded
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);
    if (entries.length > 0) return entries[entries.length - 1];
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();
  return "unknown";
}

/** Build a 429 JSON response with a Retry-After header. */
export function rateLimitedResponse(retryAfterMs: number) {
  const res = NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    { status: 429 }
  );
  res.headers.set("Retry-After", String(Math.ceil(retryAfterMs / 1000)));
  return res;
}
