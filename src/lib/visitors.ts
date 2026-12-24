import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  detectStorageProvider,
  readJsonCollection,
  writeJsonCollection,
} from "@/lib/store";
import {
  VISITOR_MOOD_TAGS,
  type CurrentVisitorInfo,
  type VisitorDailyPoint,
  type VisitorEntry,
  type VisitorMoodTag,
  type VisitorSummary,
} from "@/lib/visitor-types";

export {
  VISITOR_MOOD_TAGS,
  type CurrentVisitorInfo,
  type VisitorDailyPoint,
  type VisitorEntry,
  type VisitorMoodTag,
  type VisitorSummary,
};

interface StoredVisitorState {
  totalVisits: number;
  nextVisitorNo: number;
  uniqueHashes: string[];
  dailyCounts: Record<string, number>;
  activeSessions: Record<string, number>;
  recent: VisitorEntry[];
}

const BLOB_KEY = "visitors-v1";
const LOCAL_FILENAME = ".visitors.json";
const LOCAL_PATH = path.join(process.cwd(), "content", LOCAL_FILENAME);

const ONLINE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_RECENT_ENTRIES = 30;
const MAX_UNIQUE_HASHES = 5000;
const MAX_DAILY_DAYS = 90;
const GEO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let memoryState: StoredVisitorState | null = null;
const geoCache = new Map<string, { region: string; expiresAt: number }>();

function getShanghaiDateKey(date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const y = parts.find((p) => p.type === "year")?.value ?? "2026";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const d = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${d}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function buildEmptyState(): StoredVisitorState {
  return {
    totalVisits: 0,
    nextVisitorNo: 1,
    uniqueHashes: [],
    dailyCounts: {},
    activeSessions: {},
    recent: [],
  };
}

function normalizeState(raw: unknown): StoredVisitorState {
  if (!raw || typeof raw !== "object") return buildEmptyState();
  const obj = raw as Partial<StoredVisitorState>;
  const totalVisits =
    typeof obj.totalVisits === "number" && Number.isFinite(obj.totalVisits) && obj.totalVisits >= 0
      ? Math.floor(obj.totalVisits)
      : 0;
  const recent = Array.isArray(obj.recent)
    ? obj.recent
        .filter((item): item is VisitorEntry => Boolean(item && typeof item === "object" && item.id))
        .slice(0, MAX_RECENT_ENTRIES)
    : [];
  const nextVisitorNo =
    typeof obj.nextVisitorNo === "number" && obj.nextVisitorNo >= 1
      ? Math.floor(obj.nextVisitorNo)
      : Math.max(totalVisits + 1, (recent[0]?.visitorNo ?? 0) + 1);
  const uniqueHashes = Array.isArray(obj.uniqueHashes)
    ? obj.uniqueHashes.map(String).slice(-MAX_UNIQUE_HASHES)
    : [];
  const dailyCounts: Record<string, number> = {};
  if (obj.dailyCounts && typeof obj.dailyCounts === "object") {
    for (const [k, v] of Object.entries(obj.dailyCounts)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v >= 0) {
        dailyCounts[k] = Math.floor(v);
      }
    }
  }
  const activeSessions: Record<string, number> = {};
  if (obj.activeSessions && typeof obj.activeSessions === "object") {
    const now = Date.now();
    for (const [k, v] of Object.entries(obj.activeSessions)) {
      if (typeof v === "number" && now - v <= ONLINE_WINDOW_MS) {
        activeSessions[k] = v;
      }
    }
  }
  return {
    totalVisits,
    nextVisitorNo,
    uniqueHashes,
    dailyCounts,
    activeSessions,
    recent,
  };
}

async function loadState(): Promise<StoredVisitorState> {
  if (memoryState) {
    return memoryState;
  }
  const fromStore = await readJsonCollection<StoredVisitorState | null>(
    BLOB_KEY,
    LOCAL_FILENAME,
    null
  );
  memoryState = normalizeState(fromStore);
  return memoryState;
}

async function saveState(state: StoredVisitorState): Promise<void> {
  // Prune old daily keys to keep file tiny
  const sortedDates = Object.keys(state.dailyCounts).sort();
  if (sortedDates.length > MAX_DAILY_DAYS) {
    for (const oldKey of sortedDates.slice(0, sortedDates.length - MAX_DAILY_DAYS)) {
      delete state.dailyCounts[oldKey];
    }
  }
  // Prune stale active sessions
  const now = Date.now();
  for (const [k, ts] of Object.entries(state.activeSessions)) {
    if (now - ts > ONLINE_WINDOW_MS) {
      delete state.activeSessions[k];
    }
  }

  memoryState = state;

  const provider = await detectStorageProvider();
  if (provider === "netlify-blobs") {
    await writeJsonCollection(BLOB_KEY, LOCAL_FILENAME, state, "chore: update visitors");
    return;
  }
  try {
    fs.mkdirSync(path.dirname(LOCAL_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_PATH, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  } catch {
    // read-only fallback
  }
}

export function resolvePageLabel(rawPath: string): string {
  const clean = (rawPath || "/").split("?")[0].split("#")[0].trim() || "/";
  if (clean === "/") return "雪境首页";
  if (clean === "/posts") return "文章馆";
  if (clean.startsWith("/posts/")) return "文章阅读";
  if (clean.startsWith("/moments")) return "生活碎碎念";
  if (clean.startsWith("/gallery")) return "冰晶相册";
  if (clean.startsWith("/music")) return "雪境音乐屋";
  if (clean.startsWith("/acg")) return "番剧和游戏";
  if (clean.startsWith("/about")) return "关于我";
  if (clean.startsWith("/friends")) return "友链驿站";
  if (clean.startsWith("/focus")) return "雪境自习室";
  if (clean.startsWith("/archive")) return "时间归档";
  if (clean.startsWith("/admin")) return "观测后台";
  return "雪境漫游";
}

export function parseUserAgent(ua: string): {
  os: string;
  browser: string;
  deviceType: "desktop" | "mobile";
} {
  const s = ua || "";
  const isMobile = /Mobile|Android|iPhone|iPad|iPod|HarmonyOS/i.test(s);

  let os = "未知系统";
  if (/Windows NT/i.test(s)) os = "Windows";
  else if (/iPhone|iPad|iPod/i.test(s)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(s)) os = "macOS";
  else if (/HarmonyOS/i.test(s)) os = "HarmonyOS";
  else if (/Android/i.test(s)) os = "Android";
  else if (/Linux/i.test(s)) os = "Linux";

  let browser = "浏览器";
  if (/Edg\//i.test(s)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(s)) browser = "Opera";
  else if (/MicroMessenger/i.test(s)) browser = "微信";
  else if (/QQBrowser|MQQBrowser/i.test(s)) browser = "QQ浏览器";
  else if (/Firefox\//i.test(s)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//i.test(s)) browser = "Chrome";
  else if (/Safari\//i.test(s)) browser = "Safari";

  return {
    os,
    browser,
    deviceType: isMobile ? "mobile" : "desktop",
  };
}

export function isBotUserAgent(ua: string): boolean {
  return /bot|crawler|spider|slurp|bingpreview|lighthouse|headlesschrome\/.*google|curl|wget|python-requests/i.test(
    ua || ""
  );
}

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/, "").trim();
  if (!clean) return true;
  if (
    clean === "::1" ||
    clean === "127.0.0.1" ||
    clean === "localhost" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    clean.startsWith("fc") ||
    clean.startsWith("fd") ||
    clean.startsWith("fe80:")
  ) {
    return true;
  }
  const m = clean.match(/^172\.(\d+)\./);
  if (m) {
    const second = Number(m[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function computeVisitorHash(ip: string, userAgent: string): string {
  const cleanIp = ip.replace(/^::ffff:/, "").trim() || "local";
  const salt = process.env.ADMIN_SESSION_SECRET || "makicat-snowfield-visitor-v1";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${cleanIp}:${userAgent.slice(0, 120)}`)
    .digest("hex")
    .slice(0, 16);
}

export async function resolveVisitorRegion(
  ip: string,
  headerRegion?: string | null
): Promise<string> {
  if (headerRegion && headerRegion.trim()) {
    return headerRegion.trim().slice(0, 24);
  }
  const cleanIp = ip.replace(/^::ffff:/, "").trim();
  if (isPrivateOrLocalIp(cleanIp)) {
    return "本地雪境 · 观测站";
  }

  const cached = geoCache.get(cleanIp);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.region;
  }

  let resolved = "远方雪境";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1100);
    try {
      const res = await fetch(
        `http://ip-api.com/json/${encodeURIComponent(cleanIp)}?lang=zh-CN&fields=status,country,regionName,city`,
        { signal: controller.signal, cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          status?: string;
          country?: string;
          regionName?: string;
          city?: string;
        };
        if (data.status === "success") {
          const regionName = (data.regionName || "").replace(/省$|市$|自治区$|特别行政区$/, "").trim();
          const city = (data.city || "").replace(/市$/, "").trim();
          const country = (data.country || "").trim();

          if (country === "中国" || country === "China") {
            if (regionName && city && regionName !== city) {
              resolved = `${regionName} · ${city}`;
            } else if (city || regionName) {
              resolved = city || regionName;
            } else {
              resolved = "中国 · 雪境";
            }
          } else if (country && city && country !== city) {
            resolved = `${country} · ${city}`;
          } else if (country || city) {
            resolved = country || city;
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Non-blocking fallback when geo lookup times out or offline
  }

  geoCache.set(cleanIp, {
    region: resolved,
    expiresAt: Date.now() + GEO_CACHE_TTL_MS,
  });
  return resolved;
}

function buildDailySeries(dailyCounts: Record<string, number>, days = 14): VisitorDailyPoint[] {
  const result: VisitorDailyPoint[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = getShanghaiDateKey(d);
    result.push({
      date: key,
      count: dailyCounts[key] || 0,
    });
  }
  return result;
}

function toSummary(
  state: StoredVisitorState,
  currentVisitor?: CurrentVisitorInfo,
  recentLimit = 12
): VisitorSummary {
  const now = Date.now();
  const todayKey = getShanghaiDateKey();
  const onlineCount = Object.values(state.activeSessions).filter(
    (ts) => now - ts <= ONLINE_WINDOW_MS
  ).length;
  const safeLimit = Math.max(1, Math.min(MAX_RECENT_ENTRIES, Math.floor(recentLimit)));

  return {
    totalVisits: state.totalVisits,
    uniqueVisitors: Math.max(state.uniqueHashes.length, state.totalVisits > 0 ? 1 : 0),
    todayVisits: state.dailyCounts[todayKey] || 0,
    onlineNow: Math.max(onlineCount, currentVisitor ? 1 : 0),
    dailySeries: buildDailySeries(state.dailyCounts, 14),
    recent: state.recent.slice(0, safeLimit),
    currentVisitor,
  };
}

export async function readVisitorSummaryAsync(recentLimit = 12): Promise<VisitorSummary> {
  const state = await loadState();
  return toSummary(state, undefined, recentLimit);
}

export async function resetVisitorsAsync(): Promise<VisitorSummary> {
  const empty = buildEmptyState();
  await saveState(empty);
  return toSummary(empty, undefined, 24);
}

export async function deleteVisitorEntryAsync(
  entryId: string
): Promise<VisitorSummary> {
  const state = await loadState();
  const cleanId = entryId.trim();
  if (cleanId) {
    state.recent = state.recent.filter((item) => item.id !== cleanId);
    await saveState(state);
  }
  return toSummary(state, undefined, 24);
}

export async function recordVisitAsync(params: {
  ip: string;
  userAgent: string;
  pathname: string;
  headerRegion?: string | null;
  isNewSession?: boolean;
}): Promise<VisitorSummary> {
  const state = await loadState();
  const hash = computeVisitorHash(params.ip, params.userAgent);
  const hashPrefix = hash.slice(0, 6);
  const parsedUa = parseUserAgent(params.userAgent);
  const region = await resolveVisitorRegion(params.ip, params.headerRegion);
  const cleanPath = (params.pathname || "/").slice(0, 120);
  const pageLabel = resolvePageLabel(cleanPath);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const todayKey = getShanghaiDateKey(new Date(now));

  const isReturning = state.uniqueHashes.includes(hash);
  if (!isReturning) {
    state.uniqueHashes.push(hash);
    if (state.uniqueHashes.length > MAX_UNIQUE_HASHES) {
      state.uniqueHashes = state.uniqueHashes.slice(-MAX_UNIQUE_HASHES);
    }
  }

  state.activeSessions[hash] = now;

  // Check if the same visitor already logged a visit within the last 15 minutes
  const existingIdx = state.recent.findIndex((item) => item.hashPrefix === hashPrefix);
  const existingEntry = existingIdx >= 0 ? state.recent[existingIdx] : null;
  const recentlyLogged =
    existingEntry && now - new Date(existingEntry.visitedAt).getTime() < 15 * 60 * 1000;

  let visitorNo: number;
  let moodTag: string | undefined;

  if (existingEntry && recentlyLogged && !params.isNewSession) {
    // Update current route & timestamp on existing recent visit without inflating F5 refreshes
    existingEntry.path = cleanPath;
    existingEntry.pageLabel = pageLabel;
    existingEntry.visitedAt = nowIso;
    existingEntry.region = region;
    visitorNo = existingEntry.visitorNo;
    moodTag = existingEntry.moodTag;
    if (existingIdx > 0) {
      state.recent.splice(existingIdx, 1);
      state.recent.unshift(existingEntry);
    }
  } else if (existingEntry && recentlyLogged && params.isNewSession) {
    // Same visitor within 15m starting a new tab: refresh timestamp + route, keep visit count honest
    existingEntry.path = cleanPath;
    existingEntry.pageLabel = pageLabel;
    existingEntry.visitedAt = nowIso;
    existingEntry.region = region;
    visitorNo = existingEntry.visitorNo;
    moodTag = existingEntry.moodTag;
    if (existingIdx > 0) {
      state.recent.splice(existingIdx, 1);
      state.recent.unshift(existingEntry);
    }
  } else {
    // Genuine new visit
    state.totalVisits += 1;
    visitorNo = state.nextVisitorNo;
    state.nextVisitorNo += 1;
    state.dailyCounts[todayKey] = (state.dailyCounts[todayKey] || 0) + 1;

    const entry: VisitorEntry = {
      id: `${now}-${hashPrefix}`,
      visitorNo,
      hashPrefix,
      region,
      os: parsedUa.os,
      browser: parsedUa.browser,
      deviceType: parsedUa.deviceType,
      path: cleanPath,
      pageLabel,
      visitedAt: nowIso,
    };
    state.recent.unshift(entry);
    if (state.recent.length > MAX_RECENT_ENTRIES) {
      state.recent = state.recent.slice(0, MAX_RECENT_ENTRIES);
    }
  }

  await saveState(state);

  return toSummary(state, {
    visitorNo,
    hashPrefix,
    region,
    os: parsedUa.os,
    browser: parsedUa.browser,
    moodTag,
    isReturning,
  });
}

export async function stampVisitorMoodAsync(params: {
  ip: string;
  userAgent: string;
  moodTag: VisitorMoodTag;
  headerRegion?: string | null;
}): Promise<VisitorSummary> {
  const state = await loadState();
  const hash = computeVisitorHash(params.ip, params.userAgent);
  const hashPrefix = hash.slice(0, 6);
  const parsedUa = parseUserAgent(params.userAgent);
  const region = await resolveVisitorRegion(params.ip, params.headerRegion);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const todayKey = getShanghaiDateKey(new Date(now));

  const isReturning = state.uniqueHashes.includes(hash);
  if (!isReturning) {
    state.uniqueHashes.push(hash);
  }
  state.activeSessions[hash] = now;

  const existingIdx = state.recent.findIndex((item) => item.hashPrefix === hashPrefix);
  let visitorNo: number;

  if (existingIdx >= 0) {
    const entry = state.recent[existingIdx];
    entry.moodTag = params.moodTag;
    entry.visitedAt = nowIso;
    visitorNo = entry.visitorNo;
    if (existingIdx > 0) {
      state.recent.splice(existingIdx, 1);
      state.recent.unshift(entry);
    }
  } else {
    state.totalVisits += 1;
    visitorNo = state.nextVisitorNo;
    state.nextVisitorNo += 1;
    state.dailyCounts[todayKey] = (state.dailyCounts[todayKey] || 0) + 1;

    state.recent.unshift({
      id: `${now}-${hashPrefix}`,
      visitorNo,
      hashPrefix,
      region,
      os: parsedUa.os,
      browser: parsedUa.browser,
      deviceType: parsedUa.deviceType,
      path: "/",
      pageLabel: "雪境首页",
      moodTag: params.moodTag,
      visitedAt: nowIso,
    });
    if (state.recent.length > MAX_RECENT_ENTRIES) {
      state.recent = state.recent.slice(0, MAX_RECENT_ENTRIES);
    }
  }

  await saveState(state);

  return toSummary(state, {
    visitorNo,
    hashPrefix,
    region,
    os: parsedUa.os,
    browser: parsedUa.browser,
    moodTag: params.moodTag,
    isReturning,
  });
}
