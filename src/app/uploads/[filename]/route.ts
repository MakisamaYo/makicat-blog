import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import {
  readMediaChunkRangeFromNetlifyBlob,
  readMediaEntryFromNetlifyBlob,
} from "@/lib/store";

export const dynamic = "force-dynamic";

// Cap single Range chunk response at 2MB so large MP3/FLAC/MP4 streams stay well under Netlify's 6MB response cap
const MAX_RANGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_THUMB_WIDTHS = [320, 480, 640, 960, 1280] as const;
const RASTER_EXTS = new Set([".jpg", ".jpeg", ".jfif", ".png", ".webp", ".avif", ".bmp"]);
const THUMB_CACHE_DIR = path.join(process.cwd(), ".next", "cache", "uploads-opt");

function snapThumbWidth(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  for (const w of ALLOWED_THUMB_WIDTHS) {
    if (parsed <= w) return w;
  }
  return ALLOWED_THUMB_WIDTHS[ALLOWED_THUMB_WIDTHS.length - 1];
}

function clampQuality(raw: string | null): number {
  const parsed = raw ? Number.parseInt(raw, 10) : 80;
  if (!Number.isFinite(parsed)) return 80;
  return Math.max(60, Math.min(90, parsed));
}

async function tryBuildWebpThumbnail(
  sourceBuffer: Buffer,
  cacheKey: string,
  width: number,
  quality: number
): Promise<Buffer | null> {
  const cachePath = path.join(THUMB_CACHE_DIR, `${cacheKey}.w${width}.q${quality}.webp`);
  try {
    if (fs.existsSync(cachePath)) {
      return fs.readFileSync(cachePath);
    }
  } catch {
    // ignore cache read errors
  }

  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const out = await sharpFn(sourceBuffer, { failOn: "none" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 3 })
      .toBuffer();

    try {
      fs.mkdirSync(THUMB_CACHE_DIR, { recursive: true });
      fs.writeFileSync(cachePath, out);
    } catch {
      // non-fatal if cache dir is read-only
    }
    return out;
  } catch {
    return null;
  }
}

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".apng": "image/apng",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".ogv": "video/ogg",
  ".m4v": "video/mp4",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".opus": "audio/opus",
};

function parseRange(
  rangeHeader: string,
  totalSize: number
): { start: number; end: number } | null {
  const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
  if (!match) return null;
  let start = match[1] ? parseInt(match[1], 10) : 0;
  let end = match[2]
    ? Math.min(parseInt(match[2], 10), totalSize - 1)
    : Math.min(start + MAX_RANGE_BYTES - 1, totalSize - 1);

  if (!match[1] && match[2]) {
    // suffix range: bytes=-500
    const suffix = parseInt(match[2], 10);
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  }

  // Ensure single response never exceeds MAX_RANGE_BYTES
  if (end - start + 1 > MAX_RANGE_BYTES) {
    end = start + MAX_RANGE_BYTES - 1;
  }
  return { start, end };
}

function serveBufferWithRange(
  buffer: Buffer,
  contentType: string,
  rangeHeader: string | null,
  ifNoneMatch?: string | null
): Response {
  const totalSize = buffer.length;
  const etag = `"${crypto
    .createHash("sha1")
    .update(buffer.subarray(0, Math.min(totalSize, 4096)))
    .update(String(totalSize))
    .digest("hex")
    .slice(0, 16)}"`;

  if (!rangeHeader && ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  if (rangeHeader) {
    const parsed = parseRange(rangeHeader, totalSize);
    if (parsed) {
      const { start, end } = parsed;
      if (start >= totalSize || start > end) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const slice = buffer.subarray(start, end + 1);
      return new Response(new Uint8Array(slice), {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(slice.length),
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          ETag: etag,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(totalSize),
      "Accept-Ranges": "bytes",
      ETag: etag,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  const safeName = path.basename(filename || "");
  if (!safeName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const fallbackContentType = MIME_MAP[ext] || "application/octet-stream";
  const rangeHeader = request.headers.get("range");
  const ifNoneMatch = request.headers.get("if-none-match");
  const urlObj = new URL(request.url);
  const thumbWidth = RASTER_EXTS.has(ext)
    ? snapThumbWidth(urlObj.searchParams.get("w"))
    : null;
  const thumbQuality = clampQuality(urlObj.searchParams.get("q"));

  // 1) Check static repo uploads in public/uploads/ first
  const filePath = path.join(process.cwd(), "public", "uploads", safeName);
  if (fs.existsSync(filePath)) {
    const fileBuffer = fs.readFileSync(filePath);
    if (thumbWidth && !rangeHeader) {
      const thumbBuf = await tryBuildWebpThumbnail(
        fileBuffer,
        safeName,
        thumbWidth,
        thumbQuality
      );
      if (thumbBuf) {
        return serveBufferWithRange(thumbBuf, "image/webp", null, ifNoneMatch);
      }
    }
    return serveBufferWithRange(
      fileBuffer,
      fallbackContentType,
      rangeHeader,
      ifNoneMatch
    );
  }

  // 2) Check Netlify Blobs cloud media store (makicat-uploads: single or chunked)
  const blobEntry = await readMediaEntryFromNetlifyBlob(safeName);
  if (!blobEntry) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  if (blobEntry.kind === "single") {
    if (thumbWidth && !rangeHeader) {
      const thumbBuf = await tryBuildWebpThumbnail(
        blobEntry.buffer,
        safeName,
        thumbWidth,
        thumbQuality
      );
      if (thumbBuf) {
        return serveBufferWithRange(thumbBuf, "image/webp", null, ifNoneMatch);
      }
    }
    return serveBufferWithRange(
      blobEntry.buffer,
      blobEntry.contentType || fallbackContentType,
      rangeHeader,
      ifNoneMatch
    );
  }

  // Chunked Large File (e.g., 6MB–50MB MP3 / FLAC / MP4) -> Stream exact Range cleanly!
  const { manifest } = blobEntry;
  const contentType = manifest.contentType || fallbackContentType;
  const totalSize = manifest.totalSize;

  if (rangeHeader) {
    const parsed = parseRange(rangeHeader, totalSize);
    if (!parsed) {
      return NextResponse.json({ error: "Invalid Range" }, { status: 400 });
    }
    const { start, end } = parsed;
    if (start >= totalSize || start > end) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const slice = await readMediaChunkRangeFromNetlifyBlob(
      safeName,
      manifest,
      start,
      end
    );
    if (!slice) {
      return NextResponse.json(
        { error: "Media chunk missing" },
        { status: 404 }
      );
    }

    return new Response(new Uint8Array(slice), {
      status: 206,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(slice.length),
        "Content-Range": `bytes ${start}-${start + slice.length - 1}/${totalSize}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  // Non-range request for a chunked file: return first 2MB slice with 206 if > 4MB,
  // or full assembled buffer if <= 4MB (safe within Netlify's 6MB response limit)
  if (totalSize > 4 * 1024 * 1024) {
    const end = Math.min(MAX_RANGE_BYTES - 1, totalSize - 1);
    const slice = await readMediaChunkRangeFromNetlifyBlob(
      safeName,
      manifest,
      0,
      end
    );
    if (!slice) {
      return NextResponse.json({ error: "Media chunk missing" }, { status: 404 });
    }
    return new Response(new Uint8Array(slice), {
      status: 206,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(slice.length),
        "Content-Range": `bytes 0-${slice.length - 1}/${totalSize}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  const fullBuf = await readMediaChunkRangeFromNetlifyBlob(
    safeName,
    manifest,
    0,
    totalSize - 1
  );
  if (!fullBuf) {
    return NextResponse.json({ error: "Media chunk missing" }, { status: 404 });
  }
  return new Response(new Uint8Array(fullBuf), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(fullBuf.length),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
