import fs from "fs";
import path from "path";
import crypto from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { saveMediaToNetlifyBlob } from "@/lib/store";

export interface UploadResult {
  url: string;
  key: string;
  provider: "s3" | "netlify-blobs" | "local";
}

function isS3Configured(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
  );
}

function sanitizeFilename(originalName: string): string {
  const ext =
    path
      .extname(originalName)
      .toLowerCase()
      .replace(/[^.a-z0-9]/g, "") || ".png";
  const base =
    path
      .basename(originalName, path.extname(originalName))
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 36) || "yuki-img";
  const hash = crypto.randomBytes(4).toString("hex");
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `${stamp}-${base}-${hash}${ext}`;
}

export async function uploadImageAsset(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<UploadResult> {
  const filename = sanitizeFilename(originalName);
  const yearMonth = new Date().toISOString().slice(0, 7);
  const key = `yukilog/${yearMonth}/${filename}`;

  if (isS3Configured()) {
    const client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    });

    await client.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET!,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    const baseUrl = (
      process.env.S3_PUBLIC_BASE_URL ||
      `${process.env.S3_ENDPOINT?.replace(/\/$/, "")}/${process.env.S3_BUCKET}`
    ).replace(/\/$/, "");

    return {
      url: `${baseUrl}/${key}`,
      key,
      provider: "s3",
    };
  }

  // Try Netlify Blobs cloud media store (persisted across serverless cold starts)
  const savedToBlob = await saveMediaToNetlifyBlob(filename, buffer, mimeType);
  if (savedToBlob) {
    return {
      url: `/uploads/${filename}`,
      key: filename,
      provider: "netlify-blobs",
    };
  }

  // Local development fallback: save directly into public/uploads/
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(uploadDir, { recursive: true });
  const targetPath = path.join(uploadDir, filename);
  fs.writeFileSync(targetPath, buffer);

  return {
    url: `/uploads/${filename}`,
    key: filename,
    provider: "local",
  };
}
