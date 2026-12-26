import crypto from "crypto";

/**
 * Lightweight, privacy-first in-memory sliding-window rate limiter.
 * - Derives a short one-way ephemeral hash of the request IP strictly in RAM
 *   (never written to disk, logs, or API responses).
 * - Protects admin login against brute-force and public write endpoints
 *   against spam/disk-bloat floods on self-hosted servers.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();
const EPHEMERAL_SALT = crypto.randomBytes(16).toString("hex");
const MAX_BUCKETS = 4096;

function pruneBuckets(now: number, maxAgeMs: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets.entries()) {
    const latest = bucket.timestamps[bucket.timestamps.length - 1] ?? 0;
    if (now - latest > maxAgeMs) {
      buckets.delete(key);
    }
  }
  if (buckets.size >= MAX_BUCKETS) {
    const excess = buckets.size - Math.floor(MAX_BUCKETS * 0.75);
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function getClientRateLimitKey(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const raw = cfIp || realIp || forwarded || "unknown";
  return crypto
    .createHash("sha256")
    .update(`${EPHEMERAL_SALT}:${raw}`)
    .digest("hex")
    .slice(0, 20);
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  namespace: string,
  clientKey: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneBuckets(now, Math.max(windowMs, 15 * 60 * 1000));

  const bucketKey = `${namespace}:${clientKey}`;
  const existing = buckets.get(bucketKey);
  const cutoff = now - windowMs;
  const fresh = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (fresh.length >= limit) {
    const oldest = fresh[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(bucketKey, { timestamps: fresh });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  fresh.push(now);
  buckets.set(bucketKey, { timestamps: fresh });
  return {
    allowed: true,
    remaining: Math.max(0, limit - fresh.length),
    retryAfterSec: 0,
  };
}

export function clearRateLimit(namespace: string, clientKey: string) {
  buckets.delete(`${namespace}:${clientKey}`);
}
