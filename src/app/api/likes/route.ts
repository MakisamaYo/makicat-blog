import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { isUpstashConfigured, kvGet, kvIncrBy, kvSet } from "@/lib/kv";
import { checkRateLimit, getClientRateLimitKey } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const LIKES_FILE = path.join(process.cwd(), "content", ".likes.json");
const MAX_LOCAL_KEYS = 500;
const memoryFallback = new Map<string, number>();

function readLikesStore(): Record<string, number> {
  try {
    if (fs.existsSync(LIKES_FILE)) {
      return JSON.parse(fs.readFileSync(LIKES_FILE, "utf8")) as Record<
        string,
        number
      >;
    }
  } catch {
    // ignore read error on serverless
  }
  return Object.fromEntries(memoryFallback.entries());
}

function writeLikesStore(data: Record<string, number>) {
  for (const [k, v] of Object.entries(data)) {
    memoryFallback.set(k, v);
  }
  try {
    fs.mkdirSync(path.dirname(LIKES_FILE), { recursive: true });
    fs.writeFileSync(LIKES_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Read-only filesystem fallback (e.g., Vercel serverless)
  }
}

function defaultCountForKey(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 48;
  }
  return 18 + Math.abs(hash);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = (searchParams.get("key") || "")
    .replace(/[^a-zA-Z0-9-_:]/g, "")
    .slice(0, 64);
  if (!key) {
    return NextResponse.json({ error: "Missing key" }, { status: 400 });
  }

  if (isUpstashConfigured()) {
    const raw = await kvGet(`yukilog:like:${key}`);
    const parsed = raw !== null ? Number(raw) : NaN;
    const count = Number.isFinite(parsed) ? parsed : defaultCountForKey(key);
    return NextResponse.json({ key, count, provider: "upstash" });
  }

  const store = readLikesStore();
  const count = store[key] ?? defaultCountForKey(key);
  return NextResponse.json({ key, count, provider: "local" });
}

export async function POST(request: Request) {
  try {
    const clientKey = getClientRateLimitKey(request);
    const rate = checkRateLimit("likes-post", clientKey, 30, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "点赞太快啦，请稍后再试" },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = (await request.json()) as { key?: string };
    const key = (body.key || "")
      .replace(/[^a-zA-Z0-9-_:]/g, "")
      .slice(0, 64);
    if (!key) {
      return NextResponse.json({ error: "Missing key" }, { status: 400 });
    }

    if (isUpstashConfigured()) {
      const redisKey = `yukilog:like:${key}`;
      const existingRaw = await kvGet(redisKey);
      let nextCount: number;
      if (existingRaw === null || !Number.isFinite(Number(existingRaw))) {
        nextCount = defaultCountForKey(key) + 1;
        await kvSet(redisKey, String(nextCount));
      } else {
        const incremented = await kvIncrBy(redisKey, 1);
        nextCount = incremented ?? Number(existingRaw) + 1;
      }
      return NextResponse.json({ key, count: nextCount, provider: "upstash" });
    }

    const store = readLikesStore();
    if (!(key in store) && Object.keys(store).length >= MAX_LOCAL_KEYS) {
      return NextResponse.json(
        { error: "Storage capacity limit reached" },
        { status: 429 }
      );
    }
    const current = store[key] ?? defaultCountForKey(key);
    const nextCount = current + 1;
    store[key] = nextCount;
    writeLikesStore(store);

    return NextResponse.json({ key, count: nextCount, provider: "local" });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
