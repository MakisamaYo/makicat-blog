import path from "path";
import { NextResponse } from "next/server";
import { extractBearerToken, verifyAdminToken } from "@/lib/auth";
import { uploadImageAsset } from "@/lib/storage";

export const dynamic = "force-dynamic";

const EXT_TO_MIME: Record<string, string> = {
  // Static & Animated Images
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".apng": "image/apng",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  // Videos
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".ogv": "video/ogg",
  ".mkv": "video/x-matroska",
  // Audio (for BGM playlist)
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
};

const ALLOWED_MIME = new Set([
  // Static & Animated Images
  "image/jpeg",
  "image/pjpeg",
  "image/png",
  "image/x-png",
  "image/webp",
  "image/gif",
  "image/apng",
  "image/avif",
  "image/bmp",
  // Videos
  "video/mp4",
  "video/x-m4v",
  "video/webm",
  "video/quicktime",
  "video/ogg",
  "video/x-matroska",
  // Audio (for BGM playlist)
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/flac",
  "audio/webm",
]);

const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100MB for video/audio/animated media

function normalizeMime(rawMime: string, filename: string): string {
  const baseMime = (rawMime || "").split(";")[0].trim().toLowerCase();
  if (ALLOWED_MIME.has(baseMime)) {
    if (baseMime === "image/x-png") return "image/png";
    if (baseMime === "image/pjpeg") return "image/jpeg";
    if (baseMime === "video/x-m4v") return "video/mp4";
    if (baseMime === "audio/x-wav") return "audio/wav";
    return baseMime;
  }
  const ext = path.extname(filename || "").toLowerCase();
  return EXT_TO_MIME[ext] || "";
}

function resolveMediaType(
  mime: string,
  filename: string
): "video" | "gif" | "audio" | "image" {
  const ext = path.extname(filename || "").toLowerCase();
  if (mime.startsWith("video/") || [".mp4", ".m4v", ".webm", ".mov", ".ogv", ".mkv"].includes(ext)) {
    return "video";
  }
  if (mime === "image/gif" || mime === "image/apng" || ext === ".gif" || ext === ".apng") {
    return "gif";
  }
  if (mime.startsWith("audio/") || [".mp3", ".m4a", ".ogg", ".wav", ".flac"].includes(ext)) {
    return "audio";
  }
  return "image";
}

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!verifyAdminToken(token)) {
      return NextResponse.json(
        { error: "未授权：请先在上方输入正确的管理口令后再上传媒体文件" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "请选择需要上传的图片、动态图、视频或音频文件" },
        { status: 400 }
      );
    }

    const resolvedMime = normalizeMime(file.type, file.name);
    if (!resolvedMime) {
      return NextResponse.json(
        {
          error: `暂不支持该文件格式（${file.name} / ${file.type || "未知类型"}），支持 JPG/PNG/GIF/WebP/AVIF、MP4/WebM/MOV/MKV 与 MP3/FLAC/OGG/M4A/WAV`,
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "单个媒体文件大小不能超过 100MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const result = await uploadImageAsset(buffer, file.name, resolvedMime);

    return NextResponse.json({
      ok: true,
      mediaType: resolveMediaType(resolvedMime, file.name),
      ...result,
    });
  } catch (error) {
    console.error("[API /upload] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "媒体文件上传失败" },
      { status: 500 }
    );
  }
}
