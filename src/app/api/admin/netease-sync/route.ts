import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminRequest } from "@/lib/auth";
import {
  BLOB_KEYS,
  getAllBgmTracksAsync,
  type BgmTrackItem,
} from "@/lib/content";
import { writeJsonCollection } from "@/lib/store";

export const dynamic = "force-dynamic";

const NETEASE_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Referer: "https://music.163.com/",
  Origin: "https://music.163.com",
  Accept: "application/json, text/plain, */*",
};

function parsePlaylistId(raw: string): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  if (/^\d{5,15}$/.test(trimmed)) return trimmed;

  const queryMatch = trimmed.match(/[?&#]id=(\d{5,15})/i);
  if (queryMatch) return queryMatch[1];

  const pathMatch = trimmed.match(/playlist\/(\d{5,15})/i);
  if (pathMatch) return pathMatch[1];

  return null;
}

function formatDurationMs(ms?: number): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return "";
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function normalizeCoverUrl(raw?: string): string {
  if (!raw || typeof raw !== "string") return "/images/cover-acg-crystal.svg";
  const httpsUrl = raw.trim().replace(/^http:\/\//i, "https://");
  if (!httpsUrl) return "/images/cover-acg-crystal.svg";
  return httpsUrl.includes("?") ? httpsUrl : `${httpsUrl}?param=400y400`;
}

interface RawNeteaseSong {
  id: number;
  name?: string;
  fee?: number;
  dt?: number;
  duration?: number;
  ar?: { name?: string }[];
  artists?: { name?: string }[];
  al?: { picUrl?: string };
  album?: { picUrl?: string };
}

interface RawPlaylistResponse {
  code?: number;
  playlist?: {
    name?: string;
    tracks?: RawNeteaseSong[];
    trackIds?: { id: number }[];
  };
  result?: {
    name?: string;
    tracks?: RawNeteaseSong[];
  };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: NETEASE_HEADERS,
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSongDetailsBatch(ids: number[]): Promise<RawNeteaseSong[]> {
  if (ids.length === 0) return [];
  const cParam = encodeURIComponent(JSON.stringify(ids.map((id) => ({ id }))));
  const data = await fetchJsonWithTimeout<{ songs?: RawNeteaseSong[] }>(
    `https://music.163.com/api/v3/song/detail?c=${cParam}`,
    10000
  );
  return Array.isArray(data.songs) ? data.songs : [];
}

async function fetchLyricsForSong(songId: number): Promise<string> {
  try {
    const data = await fetchJsonWithTimeout<{
      lrc?: { lyric?: string };
      tlyric?: { lyric?: string };
    }>(
      `https://music.163.com/api/song/lyric?id=${songId}&lv=1&tv=1`,
      6000
    );
    const main = (data.lrc?.lyric || "").replace(/\r\n/g, "\n").trim();
    const trans = (data.tlyric?.lyric || "").replace(/\r\n/g, "\n").trim();
    if (!main) return "";
    if (!trans) return main;
    return `${main}\n${trans}`;
  } catch {
    return "";
  }
}

async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        results[idx] = await fn(items[idx]);
      }
    }
  );
  await Promise.all(workers);
  return results;
}

/**
 * POST /api/admin/netease-sync — Sync tracks & LRC lyrics from a NetEase Cloud Music playlist
 */
export async function POST(request: Request) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "未授权：请先登录后端管理控制台" },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      playlistInput?: string;
      mode?: "append" | "replace_netease";
      limit?: number;
      fetchLyrics?: boolean;
    };

    const playlistId = parsePlaylistId(body.playlistInput || "");
    if (!playlistId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "未能识别网易云歌单 ID，请粘贴完整歌单链接或纯数字歌单 ID（如 3778678）",
        },
        { status: 400 }
      );
    }

    const limit = Math.max(1, Math.min(50, Math.round(Number(body.limit) || 20)));
    const mode = body.mode === "replace_netease" ? "replace_netease" : "append";
    const shouldFetchLyrics = body.fetchLyrics !== false;

    let playlistName = `网易云歌单 #${playlistId}`;
    let songs: RawNeteaseSong[] = [];

    try {
      const v6 = await fetchJsonWithTimeout<RawPlaylistResponse>(
        `https://music.163.com/api/v6/playlist/detail?id=${playlistId}&n=${limit}`,
        12000
      );
      if (v6.playlist) {
        if (v6.playlist.name) playlistName = v6.playlist.name;
        const initialTracks = Array.isArray(v6.playlist.tracks)
          ? v6.playlist.tracks
          : [];
        const allIds = Array.isArray(v6.playlist.trackIds)
          ? v6.playlist.trackIds.slice(0, limit).map((t) => t.id)
          : [];

        if (allIds.length > initialTracks.length) {
          const existingMap = new Map<number, RawNeteaseSong>();
          initialTracks.forEach((t) => existingMap.set(t.id, t));
          const missingIds = allIds.filter((id) => !existingMap.has(id));
          if (missingIds.length > 0) {
            try {
              const extra = await fetchSongDetailsBatch(missingIds);
              extra.forEach((t) => existingMap.set(t.id, t));
            } catch {
              // Fallback to whatever initialTracks we already have
            }
          }
          songs = allIds
            .map((id) => existingMap.get(id))
            .filter((x): x is RawNeteaseSong => Boolean(x));
        } else {
          songs = initialTracks.slice(0, limit);
        }
      }
    } catch {
      // Fall back to legacy endpoint below
    }

    if (songs.length === 0) {
      const legacy = await fetchJsonWithTimeout<RawPlaylistResponse>(
        `https://music.163.com/api/playlist/detail?id=${playlistId}`,
        12000
      );
      if (legacy.result?.name) playlistName = legacy.result.name;
      if (Array.isArray(legacy.result?.tracks)) {
        songs = legacy.result.tracks.slice(0, limit);
      }
    }

    if (songs.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "未从网易云获取到歌曲，请确认该歌单为「公开」状态且 ID 正确后重试",
        },
        { status: 404 }
      );
    }

    const lyricsList = shouldFetchLyrics
      ? await mapConcurrent(songs, 5, (song) => fetchLyricsForSong(song.id))
      : songs.map(() => "");

    const existing = await getAllBgmTracksAsync();
    const existingByNeteaseId = new Map<string, BgmTrackItem>();
    existing.forEach((item) => {
      if (item.neteaseId) existingByNeteaseId.set(item.neteaseId, item);
      else if (item.id.startsWith("netease-")) {
        existingByNeteaseId.set(item.id.replace(/^netease-/, ""), item);
      }
    });

    let vipCount = 0;
    const syncedTracks: BgmTrackItem[] = songs.map((song, idx) => {
      const songId = String(song.id);
      const prev = existingByNeteaseId.get(songId);
      const artistsArr = song.ar || song.artists || [];
      const artist =
        artistsArr
          .map((a) => a?.name?.trim())
          .filter(Boolean)
          .join(" / ") || "网易云音乐";
      const cover = normalizeCoverUrl(song.al?.picUrl || song.album?.picUrl);
      const duration = formatDurationMs(song.dt || song.duration);
      const isVip = song.fee === 1 || song.fee === 4;
      if (isVip) vipCount += 1;

      // Preserve manually uploaded local MP3 override if admin already provided one
      const hasCustomLocalAudio =
        prev?.audioUrl && !prev.audioUrl.startsWith("/api/netease/stream");

      return {
        id: `netease-${songId}`,
        title: (song.name || `曲目 ${songId}`).trim(),
        artist,
        cover,
        audioUrl: hasCustomLocalAudio
          ? prev.audioUrl
          : `/api/netease/stream?id=${songId}`,
        duration: duration || prev?.duration || "",
        lyrics: lyricsList[idx] || prev?.lyrics || "",
        source: "netease",
        neteaseId: songId,
        isVip,
      };
    });

    const syncedIds = new Set(syncedTracks.map((t) => t.id));
    const keptExisting =
      mode === "replace_netease"
        ? existing.filter(
            (item) => item.source !== "netease" && !item.id.startsWith("netease-")
          )
        : existing.filter((item) => !syncedIds.has(item.id));

    const merged = [...syncedTracks, ...keptExisting];

    await writeJsonCollection(
      BLOB_KEYS.bgm,
      "bgm.json",
      merged,
      `feat(bgm): sync ${syncedTracks.length} tracks from NetEase playlist ${playlistId}`
    );

    revalidatePath("/api/bgm");
    revalidatePath("/music");

    return NextResponse.json({
      ok: true,
      playlistId,
      playlistName,
      syncedCount: syncedTracks.length,
      vipCount,
      freeCount: syncedTracks.length - vipCount,
      totalTracks: merged.length,
      tracks: merged,
      message: `已同步「${playlistName}」共 ${syncedTracks.length} 首曲目（含 ${syncedTracks.length - vipCount} 首直链可播，${vipCount} 首 VIP 曲目可单独补传本地音频）`,
    });
  } catch (err) {
    console.error("[API /admin/netease-sync] Error:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? `同步网易云歌单失败：${err.message}`
            : "同步网易云歌单失败，请检查网络连接或稍后重试",
      },
      { status: 500 }
    );
  }
}
