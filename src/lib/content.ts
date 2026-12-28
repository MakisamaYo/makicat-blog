import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { readJsonCollection, readPostsOverrides } from "@/lib/store";

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  summary: string;
  category: string;
  tags: string[];
  cover: string;
  covers: string[];
  featured?: boolean;
  mood?: string;
  readingTime: number;
  wordCount: number;
  outline?: TocHeading[];
  highlightQuote?: string;
}

export interface PostDetail extends PostMeta {
  content: string;
  headings: TocHeading[];
}

export interface MomentItem {
  id: string;
  date: string;
  content: string;
  mood: string;
  location?: string;
  weather?: string;
  tags: string[];
  images?: string[];
  likes: number;
}

export interface AcgItem {
  id: string;
  title: string;
  originalTitle?: string;
  kind: "anime" | "game" | "music";
  status: "watching" | "completed" | "wishlist";
  rating: number;
  progress: string;
  progressPercent: number;
  cover: string;
  comment: string;
  tags: string[];
  linkUrl?: string;
  linkLabel?: string;
  updatedAt: string;
}

export interface FriendLink {
  id: string;
  name: string;
  url: string;
  avatar: string;
  desc: string;
  tag: string;
}

export interface FriendApplication {
  id: string;
  name: string;
  url: string;
  avatar: string;
  desc: string;
  tag: string;
  createdAt: string;
}

export interface BgmTrackItem {
  id: string;
  title: string;
  artist: string;
  cover: string;
  audioUrl?: string;
  duration?: string;
  lyrics?: string;
  bpm?: number;
  scale?: number[];
  chords?: number[][];
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  url: string;
  album: string;
  date: string;
  location?: string;
  camera?: string;
  featured?: boolean;
  tags?: string[];
}

const CONTENT_DIR = path.join(process.cwd(), "content");
const POSTS_DIR = path.join(CONTENT_DIR, "posts");
const MOMENTS_FILE = path.join(CONTENT_DIR, "moments.json");
const ACG_FILE = path.join(CONTENT_DIR, "acg.json");
const FRIENDS_FILE = path.join(CONTENT_DIR, "friends.json");
const BGM_FILE = path.join(CONTENT_DIR, "bgm.json");
const GALLERY_FILE = path.join(CONTENT_DIR, "gallery.json");

export const BLOB_KEYS = {
  moments: "moments-v1",
  acg: "acg-v1",
  friends: "friends-v1",
  friendApplications: "friend-applications-v1",
  bgm: "bgm-v3",
  gallery: "gallery-v1",
} as const;

export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function calculateStats(markdown: string): { wordCount: number; readingTime: number } {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`~[\]()!-]/g, " ");
  const cjkChars = (plain.match(/[\u4e00-\u9fff\u3040-\u30ff]/g) || []).length;
  const latinWords = (plain.replace(/[\u4e00-\u9fff\u3040-\u30ff]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
  const wordCount = cjkChars + latinWords;
  const readingTime = Math.max(1, Math.ceil(wordCount / 360));
  return { wordCount, readingTime };
}

export function extractHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const lines = markdown.split(/\r?\n/);
  let inCodeBlock = false;
  const seen = new Map<string, number>();

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    const rawText = match[2].replace(/\s+#*$/, "").trim();
    const baseId = slugifyHeading(rawText) || "section";
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count}`;

    headings.push({ id, text: rawText, level });
  }
  return headings;
}

function extractPostCovers(data: Record<string, unknown>): {
  cover: string;
  covers: string[];
} {
  const rawCovers = Array.isArray(data.covers)
    ? data.covers.map((c) => String(c || "").trim()).filter(Boolean)
    : [];
  const primary = String(data.cover || "").trim();

  const merged: string[] = [];
  if (rawCovers.length > 0) {
    for (const c of rawCovers) {
      if (!merged.includes(c)) merged.push(c);
    }
    if (primary && !merged.includes(primary)) {
      merged.unshift(primary);
    }
  } else if (primary) {
    merged.push(primary);
  } else {
    merged.push("/images/cover-winter-desk.svg");
  }

  return {
    cover: merged[0],
    covers: merged,
  };
}

function extractHighlightQuote(markdown: string): string | undefined {
  const quoteMatch = markdown.match(/^\s*>\s+(.+)$/m);
  if (quoteMatch && quoteMatch[1]) {
    const clean = quoteMatch[1]
      .replace(/[*_`~[\]()]/g, "")
      .trim();
    if (clean.length >= 8) return clean.slice(0, 120);
  }
  const paragraphs = markdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<[^>]+>/g, "")
    .split(/\r?\n\r?\n/)
    .map((p) => p.replace(/^#+\s+.*$/gm, "").replace(/[*_`~>!]/g, "").trim())
    .filter((p) => p.length >= 24 && !p.startsWith("http"));
  return paragraphs[0] ? paragraphs[0].slice(0, 130) : undefined;
}

function parseRawPost(slug: string, raw: string): PostDetail {
  const { data, content } = matter(raw);
  const stats = calculateStats(content);
  const { cover, covers } = extractPostCovers(data);
  const headings = extractHeadings(content);

  return {
    slug,
    title: String(data.title || slug),
    date: String(data.date || "2026-12-01"),
    summary: String(data.summary || ""),
    category: String(data.category || "生活随笔"),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    cover,
    covers,
    featured: Boolean(data.featured),
    mood: data.mood ? String(data.mood) : undefined,
    readingTime: stats.readingTime,
    wordCount: stats.wordCount,
    outline: headings.slice(0, 8),
    highlightQuote: extractHighlightQuote(content),
    content,
    headings,
  };
}

function toMeta(detail: PostDetail): PostMeta {
  const { content: _c, headings: _h, ...meta } = detail;
  void _c;
  void _h;
  return meta;
}

const localRawPostsCache = new Map<string, { mtimeMs: number; raw: string; detail: PostDetail }>();

function readLocalRawPostsMap(): Map<string, string> {
  const map = new Map<string, string>();
  if (!fs.existsSync(POSTS_DIR)) return map;
  const files = fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"));
  const seenSlugs = new Set<string>();
  for (const file of files) {
    const slug = file.replace(/\.(mdx|md)$/, "");
    seenSlugs.add(slug);
    const fullPath = path.join(POSTS_DIR, file);
    const mtimeMs = fs.statSync(fullPath).mtimeMs;
    const cached = localRawPostsCache.get(slug);
    if (cached && cached.mtimeMs === mtimeMs) {
      map.set(slug, cached.raw);
      continue;
    }
    const raw = fs.readFileSync(fullPath, "utf8");
    localRawPostsCache.set(slug, {
      mtimeMs,
      raw,
      detail: parseRawPost(slug, raw),
    });
    map.set(slug, raw);
  }
  for (const slug of Array.from(localRawPostsCache.keys())) {
    if (!seenSlugs.has(slug)) localRawPostsCache.delete(slug);
  }
  return map;
}

function getCachedParsedPost(slug: string, raw: string): PostDetail {
  const cached = localRawPostsCache.get(slug);
  if (cached && cached.raw === raw) {
    return cached.detail;
  }
  return parseRawPost(slug, raw);
}

// ---------- Synchronous Local Seed Readers (used by build-time static params) ----------

export function getAllPosts(): PostMeta[] {
  const rawMap = readLocalRawPostsMap();
  const posts = Array.from(rawMap.entries()).map(([slug, raw]) =>
    toMeta(getCachedParsedPost(slug, raw))
  );
  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string): PostDetail | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  const mdxPath = path.join(POSTS_DIR, `${safeSlug}.mdx`);
  const mdPath = path.join(POSTS_DIR, `${safeSlug}.md`);
  const fullPath = fs.existsSync(mdxPath)
    ? mdxPath
    : fs.existsSync(mdPath)
      ? mdPath
      : null;

  if (!fullPath) return null;
  const mtimeMs = fs.statSync(fullPath).mtimeMs;
  const cached = localRawPostsCache.get(safeSlug);
  if (cached && cached.mtimeMs === mtimeMs) {
    return cached.detail;
  }
  const raw = fs.readFileSync(fullPath, "utf8");
  const detail = parseRawPost(safeSlug, raw);
  localRawPostsCache.set(safeSlug, { mtimeMs, raw, detail });
  return detail;
}

export function getAllMoments(): MomentItem[] {
  if (!fs.existsSync(MOMENTS_FILE)) return [];
  try {
    const raw = fs.readFileSync(MOMENTS_FILE, "utf8");
    const parsed = JSON.parse(raw) as MomentItem[];
    return parsed.sort((a, b) => (a.date < b.date ? 1 : -1));
  } catch {
    return [];
  }
}

export function getAllAcgItems(): AcgItem[] {
  if (!fs.existsSync(ACG_FILE)) return [];
  try {
    const raw = fs.readFileSync(ACG_FILE, "utf8");
    return JSON.parse(raw) as AcgItem[];
  } catch {
    return [];
  }
}

export function getAllFriends(): FriendLink[] {
  if (!fs.existsSync(FRIENDS_FILE)) return [];
  try {
    const raw = fs.readFileSync(FRIENDS_FILE, "utf8");
    return JSON.parse(raw) as FriendLink[];
  } catch {
    return [];
  }
}

export function getAllBgmTracks(): BgmTrackItem[] {
  if (!fs.existsSync(BGM_FILE)) return [];
  try {
    const raw = fs.readFileSync(BGM_FILE, "utf8");
    return JSON.parse(raw) as BgmTrackItem[];
  } catch {
    return [];
  }
}

export function getAllGalleryPhotos(): GalleryPhoto[] {
  if (!fs.existsSync(GALLERY_FILE)) return [];
  try {
    const raw = fs.readFileSync(GALLERY_FILE, "utf8");
    const parsed = JSON.parse(raw) as GalleryPhoto[];
    return parsed.sort((a, b) => (a.date < b.date ? 1 : -1));
  } catch {
    return [];
  }
}

// ---------- Cloud-Backed Async Readers (Netlify Blobs -> Local Seed Fallback) ----------

export async function getAllPostDetailsAsync(): Promise<PostDetail[]> {
  const merged = readLocalRawPostsMap();
  const overrides = await readPostsOverrides();

  for (const deletedSlug of overrides.deleted) {
    merged.delete(deletedSlug);
  }
  for (const [slug, raw] of Object.entries(overrides.upserted)) {
    merged.set(slug, raw);
  }

  const posts = Array.from(merged.entries()).map(([slug, raw]) =>
    getCachedParsedPost(slug, raw)
  );
  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function getAllPostsAsync(): Promise<PostMeta[]> {
  const details = await getAllPostDetailsAsync();
  return details.map(toMeta);
}

export async function getPostBySlugAsync(slug: string): Promise<PostDetail | null> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "");
  if (!safeSlug) return null;

  const overrides = await readPostsOverrides();
  if (overrides.upserted[safeSlug]) {
    return parseRawPost(safeSlug, overrides.upserted[safeSlug]);
  }
  if (overrides.deleted.includes(safeSlug)) {
    return null;
  }
  return getPostBySlug(safeSlug);
}

export async function getAllCategoriesAsync(): Promise<
  { name: string; count: number }[]
> {
  const map = new Map<string, number>();
  const posts = await getAllPostsAsync();
  for (const post of posts) {
    map.set(post.category, (map.get(post.category) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getAllTagsAsync(): Promise<
  { name: string; count: number }[]
> {
  const map = new Map<string, number>();
  const posts = await getAllPostsAsync();
  for (const post of posts) {
    for (const tag of post.tags) {
      map.set(tag, (map.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getAllMomentsAsync(): Promise<MomentItem[]> {
  const list = await readJsonCollection<MomentItem[]>(
    BLOB_KEYS.moments,
    "moments.json",
    []
  );
  return [...list].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function getAllAcgItemsAsync(): Promise<AcgItem[]> {
  return readJsonCollection<AcgItem[]>(BLOB_KEYS.acg, "acg.json", []);
}

export async function getAllFriendsAsync(): Promise<FriendLink[]> {
  return readJsonCollection<FriendLink[]>(
    BLOB_KEYS.friends,
    "friends.json",
    []
  );
}

export async function getAllFriendApplicationsAsync(): Promise<
  FriendApplication[]
> {
  return readJsonCollection<FriendApplication[]>(
    BLOB_KEYS.friendApplications,
    "friend-applications.json",
    []
  );
}

export async function getAllBgmTracksAsync(): Promise<BgmTrackItem[]> {
  return readJsonCollection<BgmTrackItem[]>(BLOB_KEYS.bgm, "bgm.json", []);
}

export async function getAllGalleryPhotosAsync(): Promise<GalleryPhoto[]> {
  const list = await readJsonCollection<GalleryPhoto[]>(
    BLOB_KEYS.gallery,
    "gallery.json",
    []
  );
  return [...list].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function getSiteStatsAsync() {
  const [posts, moments, acg] = await Promise.all([
    getAllPostsAsync(),
    getAllMomentsAsync(),
    getAllAcgItemsAsync(),
  ]);
  const totalWords = posts.reduce((acc, p) => acc + p.wordCount, 0);
  return {
    postCount: posts.length,
    momentCount: moments.length,
    acgCount: acg.length,
    totalWords,
  };
}

export async function getActivityDateCountsAsync(): Promise<{
  counts: Record<string, number>;
  total: number;
}> {
  const counts: Record<string, number> = {};
  const add = (rawDate: string | undefined) => {
    const key = (rawDate || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    counts[key] = (counts[key] || 0) + 1;
  };

  const [posts, moments, acg] = await Promise.all([
    getAllPostsAsync(),
    getAllMomentsAsync(),
    getAllAcgItemsAsync(),
  ]);

  posts.forEach((p) => add(p.date));
  moments.forEach((m) => add(m.date));
  acg.forEach((a) => add(a.updatedAt));

  return {
    counts,
    total: posts.length + moments.length + acg.length,
  };
}
