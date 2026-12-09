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
  rangeHeader: string | null
): Response {
  const totalSize = buffer.length;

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

  // 1) Check static repo uploads in public/uploads/ first
  const filePath = path.join(process.cwd(), "public", "uploads", safeName);
  if (fs.existsSync(filePath)) {
    const fileBuffer = fs.readFileSync(filePath);
    return serveBufferWithRange(fileBuffer, fallbackContentType, rangeHeader);
  }

  // 2) Check Netlify Blobs cloud media store (makicat-uploads: single or chunked)
  const blobEntry = await readMediaEntryFromNetlifyBlob(safeName);
  if (!blobEntry) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  if (blobEntry.kind === "single") {
    return serveBufferWithRange(
      blobEntry.buffer,
      blobEntry.contentType || fallbackContentType,
      rangeHeader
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
