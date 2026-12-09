import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { readMediaFromNetlifyBlob } from "@/lib/store";

export const dynamic = "force-dynamic";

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
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
};

function serveBufferWithRange(
  buffer: Buffer,
  contentType: string,
  rangeHeader: string | null
): Response {
  const totalSize = buffer.length;

  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2]
        ? Math.min(parseInt(match[2], 10), totalSize - 1)
        : totalSize - 1;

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

  // 2) Check Netlify Blobs cloud media store (makicat-uploads)
  const blobEntry = await readMediaFromNetlifyBlob(safeName);
  if (blobEntry) {
    return serveBufferWithRange(
      blobEntry.buffer,
      blobEntry.contentType || fallbackContentType,
      rangeHeader
    );
  }

  return NextResponse.json({ error: "File not found" }, { status: 404 });
}
