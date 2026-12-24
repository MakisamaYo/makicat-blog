import fs from "fs";
import path from "path";
import {
  detectStorageProvider,
  readJsonCollection,
  writeJsonCollection,
} from "@/lib/store";
import {
  VISITOR_MOOD_TAGS,
  type VisitorDailyPoint,
  type VisitorMoodTag,
  type VisitorSummary,
} from "@/lib/visitor-types";

export {
  VISITOR_MOOD_TAGS,
  type VisitorDailyPoint,
  type VisitorMoodTag,
  type VisitorSummary,
};

/**
 * Privacy-first zero-IP visitor telemetry state.
 * - Never reads, hashes, or stores IP addresses, geolocation, or browser/OS fingerprints.
 * - Tracks only aggregate arrival counts, daily counts (for calendar), and anonymous active sessions.
 */
interface StoredVisitorState {
  totalVisits: number;
  dailyCounts: Record<string, number>;
  /** Anonymous random sessionId -> lastSeen timestamp (ms), pruned after 10 min */
  activeSessions: Record<string, number>;
  /** Today's anonymous random visitor keys only (pruned on day rollover) to keep daily counts honest on F5 */
  todayKeysDate: string;
  todayVisitorKeys: string[];
  /** Aggregate mood stamp tallies */
  moodCounts: Record<string, number>;
}

const BLOB_KEY = "visitors-v1";
const LOCAL_FILENAME = ".visitors.json";
const LOCAL_PATH = path.join(process.cwd(), "content", LOCAL_FILENAME);

const ONLINE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_DAILY_DAYS = 366;
const MAX_TODAY_KEYS = 10000;

let memoryState: StoredVisitorState | null = null;

export function getShanghaiDateKey(date = new Date()): string {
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
    dailyCounts: {},
    activeSessions: {},
    todayKeysDate: getShanghaiDateKey(),
    todayVisitorKeys: [],
    moodCounts: {},
  };
}

function sanitizeToken(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
}

function normalizeState(raw: unknown): StoredVisitorState {
  if (!raw || typeof raw !== "object") return buildEmptyState();
  const obj = raw as Partial<StoredVisitorState>;
  const todayKey = getShanghaiDateKey();

  const dailyCounts: Record<string, number> = {};
  if (obj.dailyCounts && typeof obj.dailyCounts === "object") {
    for (const [k, v] of Object.entries(obj.dailyCounts)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && Number.isFinite(v) && v >= 0) {
        dailyCounts[k] = Math.floor(v);
      }
    }
  }

  const dailySum = Object.values(dailyCounts).reduce((acc, n) => acc + n, 0);
  const totalVisits =
    typeof obj.totalVisits === "number" && Number.isFinite(obj.totalVisits) && obj.totalVisits >= 0
      ? Math.max(Math.floor(obj.totalVisits), dailySum)
      : dailySum;

  const activeSessions: Record<string, number> = {};
  if (obj.activeSessions && typeof obj.activeSessions === "object") {
    const now = Date.now();
    for (const [k, v] of Object.entries(obj.activeSessions)) {
      const cleanKey = sanitizeToken(k);
      if (cleanKey && typeof v === "number" && now - v <= ONLINE_WINDOW_MS) {
        activeSessions[cleanKey] = v;
      }
    }
  }

  const sameDay = obj.todayKeysDate === todayKey;
  const todayVisitorKeys =
    sameDay && Array.isArray(obj.todayVisitorKeys)
      ? obj.todayVisitorKeys
          .map(sanitizeToken)
          .filter(Boolean)
          .slice(-MAX_TODAY_KEYS)
      : [];

  const moodCounts: Record<string, number> = {};
  if (obj.moodCounts && typeof obj.moodCounts === "object") {
    for (const tag of VISITOR_MOOD_TAGS) {
      const val = (obj.moodCounts as Record<string, unknown>)[tag];
      if (typeof val === "number" && Number.isFinite(val) && val > 0) {
        moodCounts[tag] = Math.floor(val);
      }
    }
  }

  return {
    totalVisits,
    dailyCounts,
    activeSessions,
    todayKeysDate: todayKey,
    todayVisitorKeys,
    moodCounts,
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
  // Retain up to 366 days of calendar history
  const sortedDates = Object.keys(state.dailyCounts).sort();
  if (sortedDates.length > MAX_DAILY_DAYS) {
    for (const oldKey of sortedDates.slice(0, sortedDates.length - MAX_DAILY_DAYS)) {
      delete state.dailyCounts[oldKey];
    }
  }

  // Prune stale online sessions
  const now = Date.now();
  for (const [k, ts] of Object.entries(state.activeSessions)) {
    if (now - ts > ONLINE_WINDOW_MS) {
      delete state.activeSessions[k];
    }
  }

  // Roll over today's deduplication list if date changed
  const todayKey = getShanghaiDateKey();
  if (state.todayKeysDate !== todayKey) {
    state.todayKeysDate = todayKey;
    state.todayVisitorKeys = [];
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

export function isBotUserAgent(ua: string): boolean {
  return /bot|crawler|spider|slurp|bingpreview|lighthouse|headlesschrome\/.*google|curl|wget|python-requests/i.test(
    ua || ""
  );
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

function toSummary(state: StoredVisitorState, ensureAtLeastOneOnline = false): VisitorSummary {
  const now = Date.now();
  const todayKey = getShanghaiDateKey();
  const onlineCount = Object.values(state.activeSessions).filter(
    (ts) => now - ts <= ONLINE_WINDOW_MS
  ).length;

  return {
    totalVisits: state.totalVisits,
    todayVisits: state.dailyCounts[todayKey] || 0,
    onlineNow: ensureAtLeastOneOnline ? Math.max(onlineCount, 1) : onlineCount,
    todayKey,
    dailyCounts: { ...state.dailyCounts },
    dailySeries: buildDailySeries(state.dailyCounts, 14),
    moodCounts: { ...state.moodCounts },
  };
}

export async function readVisitorSummaryAsync(): Promise<VisitorSummary> {
  const state = await loadState();
  return toSummary(state, false);
}

export async function resetVisitorsAsync(): Promise<VisitorSummary> {
  const empty = buildEmptyState();
  await saveState(empty);
  return toSummary(empty, false);
}

export async function recordVisitAsync(params: {
  sessionId: string;
  visitorKey: string;
}): Promise<VisitorSummary> {
  const state = await loadState();
  const now = Date.now();
  const todayKey = getShanghaiDateKey(new Date(now));

  if (state.todayKeysDate !== todayKey) {
    state.todayKeysDate = todayKey;
    state.todayVisitorKeys = [];
  }

  const cleanSession = sanitizeToken(params.sessionId) || `s_${now.toString(36)}`;
  const cleanVisitor = sanitizeToken(params.visitorKey) || cleanSession;

  // Refresh online presence (anonymous random session token, no IP)
  state.activeSessions[cleanSession] = now;

  // Count at most once per anonymous browser key per calendar day so F5 refreshes stay honest
  if (!state.todayVisitorKeys.includes(cleanVisitor)) {
    state.todayVisitorKeys.push(cleanVisitor);
    if (state.todayVisitorKeys.length > MAX_TODAY_KEYS) {
      state.todayVisitorKeys = state.todayVisitorKeys.slice(-MAX_TODAY_KEYS);
    }
    state.totalVisits += 1;
    state.dailyCounts[todayKey] = (state.dailyCounts[todayKey] || 0) + 1;
  }

  await saveState(state);
  return toSummary(state, true);
}

export async function stampVisitorMoodAsync(
  moodTag: VisitorMoodTag,
  sessionId?: string
): Promise<VisitorSummary> {
  const state = await loadState();
  const cleanSession = sanitizeToken(sessionId);
  if (cleanSession) {
    state.activeSessions[cleanSession] = Date.now();
  }
  state.moodCounts[moodTag] = (state.moodCounts[moodTag] || 0) + 1;
  await saveState(state);
  return toSummary(state, Boolean(cleanSession));
}
