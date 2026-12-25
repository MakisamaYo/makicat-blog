import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NETEASE_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Referer: "https://music.163.com/",
  Origin: "https://music.163.com",
};

interface CachedUrl {
  url: string;
  expiresAt: number;
}

const URL_CACHE = new Map<string, CachedUrl>();
const CACHE_TTL_MS = 12 * 60 * 1000;

async function resolveNeteaseAudioUrl(id: string): Promise<string | null> {
  const cached = URL_CACHE.get(id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  // Try official player URL endpoint (320kbps HQ first, then 128kbps standard)
  for (const br of [320000, 128000]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const apiUrl = `https://music.163.com/api/song/enhance/player/url?ids=[${id}]&br=${br}`;
      const res = await fetch(apiUrl, {
        headers: {
          ...NETEASE_HEADERS,
          Accept: "application/json, text/plain, */*",
        },
        cache: "no-store",
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ url?: string | null; code?: number }>;
        };
        const rawUrl = data?.data?.[0]?.url;
        if (typeof rawUrl === "string" && rawUrl.trim()) {
          const resolved = rawUrl.trim();
          URL_CACHE.set(id, {
            url: resolved,
            expiresAt: Date.now() + CACHE_TTL_MS,
          });
          if (URL_CACHE.size > 300) {
            const firstKey = URL_CACHE.keys().next().value;
            if (firstKey) URL_CACHE.delete(firstKey);
          }
          return resolved;
        }
      }
    } catch {
      // try next bitrate / fallback
    } finally {
      clearTimeout(timer);
    }
  }

  // Last-resort fallback to legacy outer URL
  return `https://music.163.com/song/media/outer/url?id=${id}.mp3`;
}

async function fetchUpstreamAudio(
  upstreamUrl: string,
  range: string | null,
  method: "GET" | "HEAD"
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    return await fetch(upstreamUrl, {
      method,
      headers: {
        ...NETEASE_HEADERS,
        ...(range ? { Range: range } : {}),
      },
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function handleStream(request: Request, method: "GET" | "HEAD") {
  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") || "").trim();

  if (!/^\d{4,14}$/.test(id)) {
    return NextResponse.json({ error: "无效的网易云歌曲 ID" }, { status: 400 });
  }

  const range = request.headers.get("range");

  try {
    let upstreamUrl = await resolveNeteaseAudioUrl(id);
    if (!upstreamUrl) {
      return NextResponse.json(
        {
          error:
            "该网易云曲目受 VIP 或版权限制暂无法直接播放，请在后台为该曲目补传本地 MP3 音频",
        },
        { status: 404 }
      );
    }

    let upstreamRes = await fetchUpstreamAudio(upstreamUrl, range, method);

    // If a cached CDN token expired (403/404), evict cache and resolve once more
    if (
      (upstreamRes.status === 403 || upstreamRes.status === 404) &&
      URL_CACHE.has(id)
    ) {
      URL_CACHE.delete(id);
      upstreamUrl = await resolveNeteaseAudioUrl(id);
      if (upstreamUrl) {
        upstreamRes = await fetchUpstreamAudio(upstreamUrl, range, method);
      }
    }

    const contentType = upstreamRes.headers.get("content-type") || "";
    const isAudio =
      contentType.startsWith("audio/") ||
      contentType.includes("octet-stream") ||
      contentType.includes("mpeg") ||
      contentType.includes("mp4");

    if (!upstreamRes.ok || !isAudio || (method === "GET" && !upstreamRes.body)) {
      return NextResponse.json(
        {
          error:
            "该网易云曲目受 VIP 或版权限制暂无法直接播放，请在后台为该曲目补传本地 MP3 音频",
        },
        { status: 404 }
      );
    }

    const headers = new Headers();
    headers.set(
      "Content-Type",
      contentType.startsWith("audio/") ? contentType : "audio/mpeg"
    );
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "public, max-age=1800");

    const contentLength = upstreamRes.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);
    const contentRange = upstreamRes.headers.get("content-range");
    if (contentRange) headers.set("Content-Range", contentRange);

    return new NextResponse(method === "HEAD" ? null : upstreamRes.body, {
      status: upstreamRes.status === 206 ? 206 : 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "获取网易云音频流超时，请稍后重试" },
      { status: 502 }
    );
  }
}

/**
 * GET /api/netease/stream?id=<songId>
 * Same-origin audio proxy resolving real NetEase MP3 URLs via player URL API.
 */
export async function GET(request: Request) {
  return handleStream(request, "GET");
}

export async function HEAD(request: Request) {
  return handleStream(request, "HEAD");
}
