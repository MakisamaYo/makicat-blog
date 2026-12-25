import fs from "fs";
import path from "path";
import { getStore } from "@netlify/blobs";
import { deleteContentFile, publishContentFile } from "@/lib/github";

export type StorageProvider = "netlify-blobs" | "github" | "local";

export interface StoreWriteResult {
  provider: StorageProvider;
  filePath?: string;
  commitUrl?: string;
  message: string;
}

export interface PostsOverrides {
  upserted: Record<string, string>;
  deleted: string[];
}

export interface ChunkedMediaManifest {
  chunked: true;
  contentType: string;
  totalSize: number;
  totalChunks: number;
  chunkSize: number;
  uploadedAt: string;
}

const CONTENT_STORE_NAME = "makicat-content";
const UPLOADS_STORE_NAME = "makicat-uploads";
const POSTS_OVERRIDES_KEY = "posts-overrides-v1";
const BLOB_READ_TIMEOUT_MS = 3500;
const BLOB_MEDIA_TIMEOUT_MS = 20000;

/**
 * Custom fetch wrapper for @netlify/blobs:
 * 1) Normalizes HTTP method to uppercase and disables Next.js fetch cache.
 * 2) Enforces a strict per-request timeout (3.5s for SSR reads, 20s for media uploads).
 * 3) Prevents @netlify/blobs' internal 5x5s (25s+) retry loop from ever causing
 *    a 30s Netlify Function 502 Invocation Failed timeout.
 */
function createSafeBlobsFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const method = (init?.method || "GET").toUpperCase();
      const res = await fetch(input, {
        ...init,
        method,
        cache: "no-store",
        signal: controller.signal,
      });

      if (res.status === 429 || res.status >= 500) {
        const bodyPreview = await res.text().catch(() => "");
        console.error(
          `[Blobs] Fast-failing HTTP ${res.status} for ${String(input)}: ${bodyPreview.slice(0, 200)}`
        );
        return new Response(bodyPreview || `Blobs upstream ${res.status}`, {
          status: 418,
        });
      }

      return res;
    } catch (err) {
      console.error(
        `[Blobs] Fetch error for ${String(input)}:`,
        err instanceof Error ? err.message : String(err)
      );
      return new Response(
        err instanceof Error ? err.message : "Blobs fetch timeout",
        { status: 418 }
      );
    } finally {
      clearTimeout(timer);
    }
  };
}

const safeContentFetch = createSafeBlobsFetch(BLOB_READ_TIMEOUT_MS);
const safeMediaFetch = createSafeBlobsFetch(BLOB_MEDIA_TIMEOUT_MS);

// Skip @netlify/blobs immediately on Linux/Baota/local runtimes (zero exception overhead per SSR request!)
const HAS_NETLIFY_RUNTIME = Boolean(
  process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT
);

// Zero-stale mtimeMs-validated in-memory cache for local content/*.json files
const localJsonCache = new Map<string, { mtimeMs: number; data: unknown }>();

function getContentBlobStore(consistency: "strong" | "eventual" = "strong") {
  if (!HAS_NETLIFY_RUNTIME) return null;
  try {
    return getStore({
      name: CONTENT_STORE_NAME,
      consistency,
      fetch: safeContentFetch,
    });
  } catch {
    return null;
  }
}

function getUploadsBlobStore() {
  if (!HAS_NETLIFY_RUNTIME) return null;
  try {
    return getStore({
      name: UPLOADS_STORE_NAME,
      consistency: "strong",
      fetch: safeMediaFetch,
    });
  } catch {
    return null;
  }
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms = BLOB_READ_TIMEOUT_MS + 500
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Blobs operation timed out")),
      ms
    );
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function isGitHubStorageConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_TOKEN &&
      process.env.GITHUB_OWNER &&
      process.env.GITHUB_REPO
  );
}

/**
 * Detect whether Netlify Blobs runtime is currently active and reachable.
 */
export async function detectStorageProvider(): Promise<StorageProvider> {
  for (const consistency of ["strong", "eventual"] as const) {
    const store = getContentBlobStore(consistency);
    if (!store) continue;
    try {
      await withTimeout(store.get("health-ping", { type: "text" }));
      return "netlify-blobs";
    } catch {
      // try next consistency or fallback
    }
  }
  if (isGitHubStorageConfigured()) {
    return "github";
  }
  return "local";
}

/**
 * Read a JSON collection from Netlify Blobs first, falling back cleanly to local content/<filename>.
 */
export async function readJsonCollection<T>(
  blobKey: string,
  localFilename: string,
  fallback: T
): Promise<T> {
  for (const consistency of ["strong", "eventual"] as const) {
    const store = getContentBlobStore(consistency);
    if (!store) break;
    try {
      const data = await withTimeout(store.get(blobKey, { type: "json" }));
      if (data !== null && data !== undefined) {
        return data as T;
      }
      break;
    } catch {
      // fall through
    }
  }

  const localPath = path.join(process.cwd(), "content", localFilename);
  try {
    if (fs.existsSync(localPath)) {
      const mtimeMs = fs.statSync(localPath).mtimeMs;
      const cached = localJsonCache.get(localPath);
      if (cached && cached.mtimeMs === mtimeMs) {
        return cached.data as T;
      }
      const raw = fs.readFileSync(localPath, "utf8");
      const parsed = JSON.parse(raw) as T;
      localJsonCache.set(localPath, { mtimeMs, data: parsed });
      return parsed;
    }
  } catch {
    // ignore malformed local seed
  }
  return fallback;
}

/**
 * Write a JSON collection to Netlify Blobs (when available), or fall back to GitHub / local content/.
 */
export async function writeJsonCollection<T>(
  blobKey: string,
  localFilename: string,
  data: T,
  commitMessage: string
): Promise<StoreWriteResult> {
  const localPath = path.join(process.cwd(), "content", localFilename);
  localJsonCache.delete(localPath);
  const store = getContentBlobStore("strong") || getContentBlobStore("eventual");
  if (store) {
    try {
      await withTimeout(store.setJSON(blobKey, data), 6000);
      return {
        provider: "netlify-blobs",
        filePath: `blobs://${CONTENT_STORE_NAME}/${blobKey}`,
        message: "已写入 Netlify Blobs 云端持久化存储，全站即时生效！",
      };
    } catch (err) {
      console.error("[Blobs] writeJsonCollection failed:", err);
    }
  }

  const result = await publishContentFile(
    `content/${localFilename}`,
    `${JSON.stringify(data, null, 2)}\n`,
    commitMessage
  );
  return {
    provider: result.provider,
    filePath: result.filePath,
    commitUrl: result.commitUrl,
    message: result.message,
  };
}

/**
 * Read cloud post overrides (created/edited MDX strings + deleted repo slug tombstones).
 */
export async function readPostsOverrides(): Promise<PostsOverrides> {
  for (const consistency of ["strong", "eventual"] as const) {
    const store = getContentBlobStore(consistency);
    if (!store) break;
    try {
      const raw = (await withTimeout(
        store.get(POSTS_OVERRIDES_KEY, { type: "json" })
      )) as Partial<PostsOverrides> | null;
      if (raw && typeof raw === "object") {
        return {
          upserted:
            raw.upserted && typeof raw.upserted === "object"
              ? raw.upserted
              : {},
          deleted: Array.isArray(raw.deleted) ? raw.deleted.map(String) : [],
        };
      }
      break;
    } catch {
      // fall through
    }
  }
  return { upserted: {}, deleted: [] };
}

/**
 * Upsert a post MDX file in Netlify Blobs (when live) or local/GitHub content/posts/.
 */
export async function upsertPostContent(
  slug: string,
  fullMdx: string,
  commitMessage: string
): Promise<StoreWriteResult> {
  const store = getContentBlobStore("strong") || getContentBlobStore("eventual");
  if (store) {
    try {
      const overrides = await readPostsOverrides();
      overrides.upserted[slug] = fullMdx;
      overrides.deleted = overrides.deleted.filter((s) => s !== slug);
      await withTimeout(store.setJSON(POSTS_OVERRIDES_KEY, overrides), 6000);
      return {
        provider: "netlify-blobs",
        filePath: `blobs://${CONTENT_STORE_NAME}/${POSTS_OVERRIDES_KEY}/${slug}`,
        message: "文章已发布至 Netlify Blobs 云端存储，全站即时上线！",
      };
    } catch (err) {
      console.error("[Blobs] upsertPostContent failed:", err);
    }
  }

  const result = await publishContentFile(
    `content/posts/${slug}.mdx`,
    fullMdx,
    commitMessage
  );
  return {
    provider: result.provider,
    filePath: result.filePath,
    commitUrl: result.commitUrl,
    message: result.message,
  };
}

/**
 * Delete a post by slug in Netlify Blobs (with tombstone for repo posts) or local/GitHub.
 */
export async function deletePostContent(
  slug: string,
  commitMessage: string
): Promise<StoreWriteResult> {
  const store = getContentBlobStore("strong") || getContentBlobStore("eventual");
  if (store) {
    try {
      const overrides = await readPostsOverrides();
      delete overrides.upserted[slug];
      if (!overrides.deleted.includes(slug)) {
        overrides.deleted.push(slug);
      }
      await withTimeout(store.setJSON(POSTS_OVERRIDES_KEY, overrides), 6000);
      return {
        provider: "netlify-blobs",
        filePath: `blobs://${CONTENT_STORE_NAME}/${POSTS_OVERRIDES_KEY}/${slug}`,
        message: "文章已从云端存储移除并即时生效！",
      };
    } catch (err) {
      console.error("[Blobs] deletePostContent failed:", err);
    }
  }

  const result = await deleteContentFile(
    `content/posts/${slug}.mdx`,
    commitMessage
  );
  return {
    provider: result.provider,
    filePath: result.filePath,
    commitUrl: result.commitUrl,
    message: result.message,
  };
}

/**
 * Save an uploaded media binary to Netlify Blobs (returns true if saved to Blobs).
 */
export async function saveMediaToNetlifyBlob(
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<boolean> {
  const store = getUploadsBlobStore();
  if (!store) return false;
  try {
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
    await withTimeout(
      store.set(filename, arrayBuffer, {
        metadata: {
          contentType,
          size: buffer.byteLength,
          uploadedAt: new Date().toISOString(),
        },
      }),
      BLOB_MEDIA_TIMEOUT_MS
    );
    return true;
  } catch (err) {
    console.error("[Blobs] saveMediaToNetlifyBlob failed:", err);
    return false;
  }
}

/**
 * Save a single chunk of a large media file (>3MB MP3/FLAC/MP4) to Netlify Blobs.
 */
export async function saveMediaChunkToNetlifyBlob(
  filename: string,
  chunkIndex: number,
  buffer: Buffer
): Promise<boolean> {
  const store = getUploadsBlobStore();
  if (!store) return false;
  try {
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
    await withTimeout(
      store.set(`chunk-${filename}-${chunkIndex}`, arrayBuffer),
      BLOB_MEDIA_TIMEOUT_MS
    );
    return true;
  } catch (err) {
    console.error(
      `[Blobs] saveMediaChunkToNetlifyBlob (${filename}#${chunkIndex}) failed:`,
      err
    );
    return false;
  }
}

/**
 * Finalize a chunked media upload by saving its manifest blob under `filename`.
 */
export async function finalizeChunkedMediaInNetlifyBlob(
  filename: string,
  manifest: ChunkedMediaManifest
): Promise<boolean> {
  const store = getUploadsBlobStore();
  if (!store) return false;
  try {
    await withTimeout(
      store.setJSON(filename, manifest, {
        metadata: {
          chunked: true,
          contentType: manifest.contentType,
          totalSize: manifest.totalSize,
          totalChunks: manifest.totalChunks,
          chunkSize: manifest.chunkSize,
        },
      }),
      BLOB_MEDIA_TIMEOUT_MS
    );
    return true;
  } catch (err) {
    console.error("[Blobs] finalizeChunkedMediaInNetlifyBlob failed:", err);
    return false;
  }
}

/**
 * Read a specific byte range [start, end] across one or more chunks in Netlify Blobs.
 */
export async function readMediaChunkRangeFromNetlifyBlob(
  filename: string,
  manifest: ChunkedMediaManifest,
  start: number,
  end: number
): Promise<Buffer | null> {
  const store = getUploadsBlobStore();
  if (!store) return null;
  try {
    const firstChunk = Math.floor(start / manifest.chunkSize);
    const lastChunk = Math.min(
      manifest.totalChunks - 1,
      Math.floor(end / manifest.chunkSize)
    );

    const parts: Buffer[] = [];
    for (let idx = firstChunk; idx <= lastChunk; idx++) {
      const raw = await withTimeout(
        store.get(`chunk-${filename}-${idx}`, { type: "arrayBuffer" }),
        BLOB_MEDIA_TIMEOUT_MS
      );
      if (!raw) return null;
      const chunkBuf = Buffer.from(raw);
      const chunkGlobalStart = idx * manifest.chunkSize;
      const sliceStart = Math.max(0, start - chunkGlobalStart);
      const sliceEnd = Math.min(chunkBuf.length, end - chunkGlobalStart + 1);
      if (sliceEnd > sliceStart) {
        parts.push(chunkBuf.subarray(sliceStart, sliceEnd));
      }
    }
    return Buffer.concat(parts);
  } catch (err) {
    console.error("[Blobs] readMediaChunkRangeFromNetlifyBlob failed:", err);
    return null;
  }
}

/**
 * Retrieve either a single binary blob or a chunked-media manifest from Netlify Blobs.
 */
export async function readMediaEntryFromNetlifyBlob(filename: string): Promise<
  | { kind: "single"; buffer: Buffer; contentType?: string }
  | { kind: "chunked"; manifest: ChunkedMediaManifest }
  | null
> {
  const store = getUploadsBlobStore();
  if (!store) return null;
  try {
    const entry = await withTimeout(
      store.getWithMetadata(filename, { type: "arrayBuffer" }),
      BLOB_MEDIA_TIMEOUT_MS
    );
    if (!entry || !entry.data) return null;
    const meta = (entry.metadata || {}) as Partial<ChunkedMediaManifest>;
    if (meta.chunked) {
      const parsed = JSON.parse(
        Buffer.from(entry.data).toString("utf8")
      ) as ChunkedMediaManifest;
      return { kind: "chunked", manifest: parsed };
    }
    return {
      kind: "single",
      buffer: Buffer.from(entry.data),
      contentType: meta.contentType,
    };
  } catch {
    return null;
  }
}
