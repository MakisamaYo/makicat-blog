import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";
import { readMediaEntryFromNetlifyBlob } from "@/lib/store";

export const dynamic = "force-dynamic";

const ALLOWED_WIDTHS = [320, 480, 640, 960, 1280, 1600] as const;
const RASTER_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".jfif",
  ".png",
  ".webp",
  ".avif",
  ".bmp",
]);
const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
};

const THUMB_CACHE_DIR = path.join(os.tmpdir(), "makicat-thumb-cache");
const MAX_MEM_ENTRIES = 64;
const memCache = new Map<string, Buffer>();

function putMemCache(key: string, buf: Buffer) {
  if (memCache.has(key)) memCache.delete(key);
  memCache.set(key, buf);
  if (memCache.size > MAX_MEM_ENTRIES) {
    const oldest = memCache.keys().next().value;
    if (oldest) memCache.delete(oldest);
  }
}

function snapWidth(raw: string | null): number {
  const parsed = raw ? Number.parseInt(raw, 10) : 640;
  if (!Number.isFinite(parsed) || parsed <= 0) return 640;
  for (const w of ALLOWED_WIDTHS) {
    if (parsed <= w) return w;
  }
  return ALLOWED_WIDTHS[ALLOWED_WIDTHS.length - 1];
}

function clampQuality(raw: string | null): number {
  const parsed = raw ? Number.parseInt(raw, 10) : 80;
  if (!Number.isFinite(parsed)) return 80;
  return Math.max(60, Math.min(90, parsed));
}

function makeEtag(buf: Buffer): string {
  return `"${crypto
    .createHash("sha1")
    .update(buf.subarray(0, Math.min(buf.length, 4096)))
    .update(String(buf.length))
    .digest("hex")
    .slice(0, 16)}"`;
}

function respondImage(
  buf: Buffer,
  contentType: string,
  cacheStatus: string,
  ifNoneMatch: string | null
) {
  const etag = makeEtag(buf);
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "X-Thumb-Cache": cacheStatus,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }
  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buf.length),
      ETag: etag,
      "X-Thumb-Cache": cacheStatus,
      "X-Thumb-Bytes": String(buf.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawSrc = (url.searchParams.get("src") || "").trim();
  const width = snapWidth(url.searchParams.get("w"));
  const quality = clampQuality(url.searchParams.get("q"));
  const ifNoneMatch = request.headers.get("if-none-match");

  // Strict allow-list: only local /uploads/<filename> or /images/<filename>
  const match = rawSrc.match(/^\/(uploads|images)\/([a-zA-Z0-9._-]+)$/);
  if (!match) {
    return NextResponse.json({ error: "Invalid image source" }, { status: 400 });
  }

  const folder = match[1];
  const safeName = path.basename(match[2]);
  const ext = path.extname(safeName).toLowerCase();
  if (!RASTER_EXTS.has(ext)) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }

  const cacheKey = `${folder}-${safeName}.w${width}.q${quality}.webp`;

  // 1) In-memory LRU hit (0ms)
  const memHit = memCache.get(cacheKey);
  if (memHit) {
    return respondImage(memHit, "image/webp", "HIT", ifNoneMatch);
  }

  // 2) Disk cache hit (~1ms, survives PM2 restarts & builds)
  const cachePath = path.join(THUMB_CACHE_DIR, cacheKey);
  try {
    if (fs.existsSync(cachePath)) {
      const cached = fs.readFileSync(cachePath);
      putMemCache(cacheKey, cached);
      return respondImage(cached, "image/webp", "HIT", ifNoneMatch);
    }
  } catch {
    // ignore cache read error
  }

  // 3) Load original source bytes (local public/<folder>/<safeName> first, else Blobs)
  let sourceBuffer: Buffer | null = null;
  const localPath = path.join(process.cwd(), "public", folder, safeName);
  if (fs.existsSync(localPath)) {
    sourceBuffer = fs.readFileSync(localPath);
  } else if (folder === "uploads") {
    const blobEntry = await readMediaEntryFromNetlifyBlob(safeName);
    if (blobEntry && blobEntry.kind === "single") {
      sourceBuffer = blobEntry.buffer;
    }
  }

  if (!sourceBuffer) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  // 4) Build WebP thumbnail via sharp (EXIF auto-rotate + no upscaling)
  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const optimized = await sharpFn(sourceBuffer, { failOn: "none" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 3 })
      .toBuffer();

    putMemCache(cacheKey, optimized);
    try {
      fs.mkdirSync(THUMB_CACHE_DIR, { recursive: true });
      fs.writeFileSync(cachePath, optimized);
    } catch {
      // non-fatal if temp cache dir is read-only
    }

    return respondImage(optimized, "image/webp", "MISS", ifNoneMatch);
  } catch {
    // Safe fallback to original bytes if sharp is unavailable
    return respondImage(
      sourceBuffer,
      MIME_MAP[ext] || "application/octet-stream",
      "BYPASS",
      ifNoneMatch
    );
  }
}
