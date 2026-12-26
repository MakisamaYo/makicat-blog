import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientRateLimitKey } from "@/lib/rate-limit";
import {
  detectStorageProvider,
  readJsonCollection,
  writeJsonCollection,
} from "@/lib/store";

export const dynamic = "force-dynamic";

const BLOB_KEY = "views-v1";
const LOCAL_FILENAME = ".views.json";
const LOCAL_PATH = path.join(process.cwd(), "content", LOCAL_FILENAME);
const MAX_LOCAL_KEYS = 500;
const memoryMap = new Map<string, number>();

function seedBaseline(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) % 95;
  }
  return key.startsWith("fish:") ? 12 + (Math.abs(h) % 24) : 42 + Math.abs(h);
}

async function loadMap(): Promise<Record<string, number>> {
  const fromStore = await readJsonCollection<Record<string, number>>(
    BLOB_KEY,
    LOCAL_FILENAME,
    {}
  );
  const merged: Record<string, number> = { ...fromStore };
  for (const [k, v] of memoryMap.entries()) {
    merged[k] = Math.max(merged[k] ?? 0, v);
  }
  return merged;
}

async function saveMap(data: Record<string, number>): Promise<void> {
  for (const [k, v] of Object.entries(data)) {
    memoryMap.set(k, v);
  }
  const provider = await detectStorageProvider();
  if (provider === "netlify-blobs") {
    await writeJsonCollection(BLOB_KEY, LOCAL_FILENAME, data, "chore: update views");
    return;
  }
  try {
    fs.mkdirSync(path.dirname(LOCAL_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_PATH, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  } catch {
    // read-only fallback
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = (searchParams.get("key") || "")
    .replace(/[^a-zA-Z0-9-_:]/g, "")
    .slice(0, 64);
  if (!key) {
    return NextResponse.json({ error: "Missing key" }, { status: 400 });
  }
  const map = await loadMap();
  const count = map[key] ?? seedBaseline(key);
  return NextResponse.json({ ok: true, key, count });
}

export async function POST(request: Request) {
  try {
    const clientKey = getClientRateLimitKey(request);
    const rate = checkRateLimit("views-post", clientKey, 40, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many requests" },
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
    const map = await loadMap();
    if (!(key in map) && Object.keys(map).length >= MAX_LOCAL_KEYS) {
      return NextResponse.json(
        { ok: false, error: "Storage capacity limit reached" },
        { status: 429 }
      );
    }
    const current = map[key] ?? seedBaseline(key);
    const next = current + 1;
    map[key] = next;
    await saveMap(map);
    return NextResponse.json({ ok: true, key, count: next });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
