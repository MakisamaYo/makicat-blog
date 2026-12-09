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

const CONTENT_STORE_NAME = "makicat-content";
const UPLOADS_STORE_NAME = "makicat-uploads";
const POSTS_OVERRIDES_KEY = "collection:posts-overrides:v1";

function getContentBlobStore() {
  try {
    return getStore({ name: CONTENT_STORE_NAME, consistency: "strong" });
  } catch {
    return null;
  }
}

function getUploadsBlobStore() {
  try {
    return getStore(UPLOADS_STORE_NAME);
  } catch {
    return null;
  }
}

export function isGitHubStorageConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_TOKEN &&
      process.env.GITHUB_OWNER &&
      process.env.GITHUB_REPO
  );
}

/**
 * Detect whether Netlify Blobs runtime is currently active.
 */
export async function detectStorageProvider(): Promise<StorageProvider> {
  const store = getContentBlobStore();
  if (store) {
    try {
      await store.get("health:ping", { type: "text" });
      return "netlify-blobs";
    } catch {
      // Not in a live Netlify Blobs environment (e.g., local dev / build)
    }
  }
  if (isGitHubStorageConfigured()) {
    return "github";
  }
  return "local";
}

/**
 * Read a JSON collection from Netlify Blobs first, falling back to local content/<filename>.
 */
export async function readJsonCollection<T>(
  blobKey: string,
  localFilename: string,
  fallback: T
): Promise<T> {
  const store = getContentBlobStore();
  if (store) {
    try {
      const data = await store.get(blobKey, { type: "json" });
      if (data !== null && data !== undefined) {
        return data as T;
      }
    } catch {
      // Fall through to local seed file
    }
  }

  const localPath = path.join(process.cwd(), "content", localFilename);
  try {
    if (fs.existsSync(localPath)) {
      const raw = fs.readFileSync(localPath, "utf8");
      return JSON.parse(raw) as T;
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
  const store = getContentBlobStore();
  if (store) {
    try {
      await store.setJSON(blobKey, data);
      return {
        provider: "netlify-blobs",
        filePath: `blobs://${CONTENT_STORE_NAME}/${blobKey}`,
        message: "已写入 Netlify Blobs 云端持久化存储，全站即时生效！",
      };
    } catch {
      // Not in live Netlify Blobs runtime; fall back to local / GitHub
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
  const store = getContentBlobStore();
  if (store) {
    try {
      const raw = (await store.get(POSTS_OVERRIDES_KEY, {
        type: "json",
      })) as Partial<PostsOverrides> | null;
      if (raw && typeof raw === "object") {
        return {
          upserted:
            raw.upserted && typeof raw.upserted === "object"
              ? raw.upserted
              : {},
          deleted: Array.isArray(raw.deleted) ? raw.deleted.map(String) : [],
        };
      }
    } catch {
      // Outside Netlify Blobs runtime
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
  const store = getContentBlobStore();
  if (store) {
    try {
      const overrides = await readPostsOverrides();
      overrides.upserted[slug] = fullMdx;
      overrides.deleted = overrides.deleted.filter((s) => s !== slug);
      await store.setJSON(POSTS_OVERRIDES_KEY, overrides);
      return {
        provider: "netlify-blobs",
        filePath: `blobs://${CONTENT_STORE_NAME}/post/${slug}.mdx`,
        message: "文章已发布至 Netlify Blobs 云端存储，全站即时上线！",
      };
    } catch {
      // Fall back to local / GitHub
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
  const store = getContentBlobStore();
  if (store) {
    try {
      const overrides = await readPostsOverrides();
      delete overrides.upserted[slug];
      if (!overrides.deleted.includes(slug)) {
        overrides.deleted.push(slug);
      }
      await store.setJSON(POSTS_OVERRIDES_KEY, overrides);
      return {
        provider: "netlify-blobs",
        filePath: `blobs://${CONTENT_STORE_NAME}/post/${slug}.mdx`,
        message: "文章已从云端存储移除并即时生效！",
      };
    } catch {
      // Fall back to local / GitHub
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
    await store.set(filename, arrayBuffer, {
      metadata: {
        contentType,
        size: buffer.byteLength,
        uploadedAt: new Date().toISOString(),
      },
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Retrieve an uploaded media binary from Netlify Blobs.
 */
export async function readMediaFromNetlifyBlob(filename: string): Promise<{
  buffer: Buffer;
  contentType?: string;
} | null> {
  const store = getUploadsBlobStore();
  if (!store) return null;
  try {
    const entry = await store.getWithMetadata(filename, {
      type: "arrayBuffer",
    });
    if (!entry || !entry.data) return null;
    const meta = (entry.metadata || {}) as { contentType?: string };
    return {
      buffer: Buffer.from(entry.data),
      contentType: meta.contentType,
    };
  } catch {
    return null;
  }
}
