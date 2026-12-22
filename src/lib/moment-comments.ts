import fs from "fs";
import path from "path";
import { isUpstashConfigured, kvGet, kvSet } from "@/lib/kv";
import { readJsonCollection, writeJsonCollection } from "@/lib/store";

export interface MomentComment {
  id: string;
  momentId: string;
  author: string;
  avatar: string;
  content: string;
  createdAt: string;
  replyTo?: string;
  isAuthor?: boolean;
  website?: string;
  likes?: number;
  noteTone?: "ice" | "sakura" | "lavender" | "mint";
  status?: "pending" | "approved";
}

export function isCommentApproved(c: MomentComment): boolean {
  return c.status !== "pending";
}

export function filterApprovedCommentsMap(
  map: MomentCommentsMap
): MomentCommentsMap {
  const next: MomentCommentsMap = {};
  for (const [key, list] of Object.entries(map || {})) {
    next[key] = Array.isArray(list) ? list.filter(isCommentApproved) : [];
  }
  return next;
}

export const GUESTBOOK_KEY = "guestbook";

export const ALLOWED_NOTE_TONES = [
  "ice",
  "sakura",
  "lavender",
  "mint",
] as const;

export type MomentCommentsMap = Record<string, MomentComment[]>;

export const ALLOWED_COMMENT_AVATARS = [
  "🐾",
  "❄️",
  "🌸",
  "🐱",
  "✨",
  "🎮",
  "🍓",
  "☕",
] as const;

const COMMENTS_FILE = path.join(process.cwd(), "content", "moment-comments.json");
const REDIS_COMMENTS_KEY = "yukilog:moment-comments:v1";
const BLOB_COMMENTS_KEY = "moment-comments-v1";

// In-memory fallback for read-only serverless runtimes
let memoryStore: MomentCommentsMap | null = null;

export function readMomentCommentsMap(): MomentCommentsMap {
  try {
    if (fs.existsSync(COMMENTS_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(COMMENTS_FILE, "utf8")
      ) as MomentCommentsMap;
      if (parsed && typeof parsed === "object") {
        memoryStore = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore read error and fall back to memory store
  }
  return memoryStore ? { ...memoryStore } : {};
}

export async function readMomentCommentsMapAsync(): Promise<MomentCommentsMap> {
  if (isUpstashConfigured()) {
    const raw = await kvGet(REDIS_COMMENTS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as MomentCommentsMap;
        if (parsed && typeof parsed === "object") {
          memoryStore = parsed;
          return parsed;
        }
      } catch {
        // fall through
      }
    }
  }

  const fromStore = await readJsonCollection<MomentCommentsMap>(
    BLOB_COMMENTS_KEY,
    "moment-comments.json",
    {}
  );
  if (fromStore && typeof fromStore === "object") {
    memoryStore = fromStore;
    return fromStore;
  }
  return readMomentCommentsMap();
}

export async function saveMomentCommentsAsync(
  next: MomentCommentsMap,
  commitMessage: string
): Promise<boolean> {
  memoryStore = next;
  if (isUpstashConfigured()) {
    const savedKv = await kvSet(REDIS_COMMENTS_KEY, JSON.stringify(next));
    if (savedKv) return true;
  }

  try {
    await writeJsonCollection(
      BLOB_COMMENTS_KEY,
      "moment-comments.json",
      next,
      commitMessage
    );
    return true;
  } catch {
    return false;
  }
}

export function setMomentCommentsMemory(next: MomentCommentsMap) {
  memoryStore = next;
}
