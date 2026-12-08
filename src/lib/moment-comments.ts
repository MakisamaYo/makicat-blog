import fs from "fs";
import path from "path";
import { isUpstashConfigured, kvGet, kvSet } from "@/lib/kv";

export interface MomentComment {
  id: string;
  momentId: string;
  author: string;
  avatar: string;
  content: string;
  createdAt: string;
  replyTo?: string;
  isAuthor?: boolean;
}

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
        // fall through to local file seed
      }
    }
  }
  return readMomentCommentsMap();
}

export async function saveMomentCommentsToKv(
  next: MomentCommentsMap
): Promise<boolean> {
  memoryStore = next;
  if (!isUpstashConfigured()) return false;
  return kvSet(REDIS_COMMENTS_KEY, JSON.stringify(next));
}

export function setMomentCommentsMemory(next: MomentCommentsMap) {
  memoryStore = next;
}
