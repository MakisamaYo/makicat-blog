import crypto from "crypto";

/**
 * Lightweight, privacy-first in-memory sliding-window rate limiter.
 * - Derives a short one-way ephemeral hash of the request IP strictly in RAM
 *   (never written to disk, logs, or API responses).
 * - CDN-aware header resolution: prefers explicit CDN real-IP headers and
 *   the first client entry in `x-forwarded-for` BEFORE `x-real-ip`, preventing
 *   false global rate-limiting when Nginx sets `X-Real-IP $remote_addr` behind a CDN.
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

function normalizeIpCandidate(raw?: string | null): string {
  if (!raw) return "";
  let ip = raw.trim().replace(/^"|"$/g, "");
  // Strip IPv6 brackets + optional port: [2001:db8::1]:443 -> 2001:db8::1
  if (ip.startsWith("[")) {
    const end = ip.indexOf("]");
    if (end > 1) ip = ip.slice(1, end);
  } else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) {
    // Strip IPv4 port: 1.2.3.4:12345 -> 1.2.3.4
    ip = ip.slice(0, ip.lastIndexOf(":"));
  }
  if (ip.toLowerCase().startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  if (!/^[0-9a-fA-F:.]{3,45}$/.test(ip)) return "";
  return ip.toLowerCase();
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip) return true;
  if (
    ip === "::1" ||
    ip.startsWith("127.") ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    ip.startsWith("169.254.") ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("fe80:")
  ) {
    return true;
  }
  const m172 = ip.match(/^172\.(\d{1,3})\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function extractRealClientIp(request: Request): string {
  // 1) Dedicated CDN real-IP headers (never overwritten by Nginx's `X-Real-IP $remote_addr`)
  const cdnHeaders = [
    "cf-connecting-ip", // Cloudflare
    "eo-connecting-ip", // Tencent EdgeOne
    "ali-cdn-real-ip", // Aliyun CDN
    "true-client-ip", // Akamai / Cloudflare Enterprise / CDN
    "x-client-ip",
    "x-original-forwarded-for",
  ];
  for (const name of cdnHeaders) {
    const val = request.headers.get(name);
    if (!val) continue;
    const first = normalizeIpCandidate(val.split(",")[0]);
    if (first) return first;
  }

  // 2) `x-forwarded-for` chain: `<visitor-ip>, <cdn-node-ip>, ...`
  // Checked BEFORE `x-real-ip` because default Baota Nginx sets `X-Real-IP $remote_addr` (the CDN node IP!)
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const candidates = xff
      .split(",")
      .map((part) => normalizeIpCandidate(part))
      .filter(Boolean);
    const firstPublic = candidates.find((ip) => !isPrivateOrLoopbackIp(ip));
    if (firstPublic) return firstPublic;
    if (candidates[0]) return candidates[0];
  }

  // 3) Fallback to `x-real-ip` (direct origin / local reverse proxy without CDN)
  const realIp = normalizeIpCandidate(request.headers.get("x-real-ip"));
  if (realIp) return realIp;

  return "unknown";
}

export function getClientRateLimitKey(request: Request): string {
  const raw = extractRealClientIp(request);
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
