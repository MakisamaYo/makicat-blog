import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { uploadImageAsset } from "@/lib/storage";
import {
  finalizeChunkedMediaInNetlifyBlob,
  saveMediaChunkToNetlifyBlob,
} from "@/lib/store";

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
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".opus": "audio/opus",
};

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/pjpeg",
  "image/png",
  "image/x-png",
  "image/webp",
  "image/gif",
  "image/apng",
  "image/avif",
  "image/bmp",
  "video/mp4",
  "video/x-m4v",
  "video/webm",
  "video/quicktime",
  "video/ogg",
  "video/x-matroska",
  "audio/mpeg",
  "audio/mpeg3",
  "audio/x-mpeg",
  "audio/x-mpeg-3",
  "audio/mp3",
  "audio/x-mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/flac",
  "audio/x-flac",
  "audio/opus",
  "audio/webm",
]);

const MAX_SIZE_BYTES = 100 * 1024 * 1024;

function normalizeMime(rawMime: string, filename: string): string {
  const baseMime = (rawMime || "").split(";")[0].trim().toLowerCase();
  if (ALLOWED_MIME.has(baseMime)) {
    if (baseMime === "image/x-png") return "image/png";
    if (baseMime === "image/pjpeg") return "image/jpeg";
    if (baseMime === "video/x-m4v") return "video/mp4";
    if (baseMime === "audio/x-wav") return "audio/wav";
    if (
      baseMime === "audio/mp3" ||
      baseMime === "audio/x-mp3" ||
      baseMime === "audio/mpeg3" ||
      baseMime === "audio/x-mpeg" ||
      baseMime === "audio/x-mpeg-3"
    ) {
      return "audio/mpeg";
    }
    if (baseMime === "audio/x-flac") return "audio/flac";
    if (baseMime === "audio/x-m4a") return "audio/mp4";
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
  if (
    mime.startsWith("video/") ||
    [".mp4", ".m4v", ".webm", ".mov", ".ogv", ".mkv"].includes(ext)
  ) {
    return "video";
  }
  if (
    mime === "image/gif" ||
    mime === "image/apng" ||
    ext === ".gif" ||
    ext === ".apng"
  ) {
    return "gif";
  }
  if (
    mime.startsWith("audio/") ||
    [".mp3", ".m4a", ".aac", ".ogg", ".wav", ".flac", ".opus"].includes(ext)
  ) {
    return "audio";
  }
  return "image";
}

function buildChunkedSafeFilename(originalName: string, uploadId: string): string {
  const ext =
    path
      .extname(originalName)
      .toLowerCase()
      .replace(/[^.a-z0-9]/g, "") || ".mp3";
  const base =
    path
      .basename(originalName, path.extname(originalName))
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "maki-media";
  const safeId =
    uploadId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) ||
    crypto.randomBytes(4).toString("hex");
  return `${base}-${safeId}${ext}`;
}

export async function POST(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { error: "未授权：请先登录后端管理控制台后再上传媒体文件" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const mode = String(formData.get("mode") || "single");

    // ---------- Chunked Upload Mode (Bypasses Serverless 6MB Limit for Large MP3/FLAC/MP4) ----------
    if (mode === "chunk") {
      const chunkFile = formData.get("file");
      const originalName = String(formData.get("filename") || "audio.mp3");
      const rawMime = String(formData.get("mimeType") || "");
      const uploadId = String(formData.get("uploadId") || "");
      const chunkIndex = Number(formData.get("chunkIndex"));
      const totalChunks = Number(formData.get("totalChunks"));
      const totalSize = Number(formData.get("totalSize"));
      const chunkSize = Number(formData.get("chunkSize"));

      if (
        !(chunkFile instanceof Blob) ||
        !uploadId ||
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(totalChunks) ||
        chunkIndex < 0 ||
        totalChunks <= 0 ||
        chunkIndex >= totalChunks
      ) {
        return NextResponse.json({ error: "分片参数无效" }, { status: 400 });
      }

      const resolvedMime = normalizeMime(rawMime, originalName);
      if (!resolvedMime) {
        return NextResponse.json(
          {
            error: `暂不支持该文件格式（${originalName}），支持 MP3/FLAC/OGG/M4A/WAV/AAC、JPG/PNG/GIF/WebP 与 MP4/WebM/MOV`,
          },
          { status: 400 }
        );
      }

      if (totalSize > MAX_SIZE_BYTES) {
        return NextResponse.json(
          { error: "单个媒体文件大小不能超过 100MB" },
          { status: 400 }
        );
      }

      const safeFilename = buildChunkedSafeFilename(originalName, uploadId);
      const buffer = Buffer.from(await chunkFile.arrayBuffer());

      const savedToBlob = await saveMediaChunkToNetlifyBlob(
        safeFilename,
        chunkIndex,
        buffer
      );

      if (savedToBlob) {
        if (chunkIndex === totalChunks - 1) {
          const finalized = await finalizeChunkedMediaInNetlifyBlob(
            safeFilename,
            {
              chunked: true,
              contentType: resolvedMime,
              totalSize,
              totalChunks,
              chunkSize,
              uploadedAt: new Date().toISOString(),
            }
          );
          if (!finalized) {
            return NextResponse.json(
              { error: "分片合并清单写入失败，请重试" },
              { status: 500 }
            );
          }
          return NextResponse.json({
            ok: true,
            done: true,
            url: `/uploads/${safeFilename}`,
            key: safeFilename,
            provider: "netlify-blobs",
            mediaType: resolveMediaType(resolvedMime, originalName),
          });
        }

        return NextResponse.json({
          ok: true,
          done: false,
          chunkIndex,
          totalChunks,
        });
      }

      // Local dev fallback: write chunks directly into public/uploads/<safeFilename>
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      fs.mkdirSync(uploadDir, { recursive: true });
      const targetPath = path.join(uploadDir, safeFilename);
      if (chunkIndex === 0) {
        fs.writeFileSync(targetPath, buffer);
      } else {
        fs.appendFileSync(targetPath, buffer);
      }

      if (chunkIndex === totalChunks - 1) {
        return NextResponse.json({
          ok: true,
          done: true,
          url: `/uploads/${safeFilename}`,
          key: safeFilename,
          provider: "local",
          mediaType: resolveMediaType(resolvedMime, originalName),
        });
      }

      return NextResponse.json({
        ok: true,
        done: false,
        chunkIndex,
        totalChunks,
      });
    }

    // ---------- Single-Shot Upload Mode (<= 3MB files) ----------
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
          error: `暂不支持该文件格式（${file.name} / ${file.type || "未知类型"}），支持 JPG/PNG/GIF/WebP/AVIF、MP4/WebM/MOV/MKV 与 MP3/FLAC/OGG/M4A/WAV/AAC`,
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
      done: true,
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
