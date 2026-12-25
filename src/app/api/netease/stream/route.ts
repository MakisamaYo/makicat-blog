import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/netease/stream?id=<songId>
 * Same-origin audio proxy for public NetEase Cloud Music outer URLs.
 * Keeps audio same-origin so BgmPlayer's Web Audio FFT spectrum & DSP EQ work cleanly.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") || "").trim();

  if (!/^\d{4,14}$/.test(id)) {
    return NextResponse.json({ error: "无效的网易云歌曲 ID" }, { status: 400 });
  }

  const upstreamUrl = `https://music.163.com/song/media/outer/url?id=${id}.mp3`;
  const range = request.headers.get("range");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: "https://music.163.com/",
        ...(range ? { Range: range } : {}),
      },
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    const contentType = upstreamRes.headers.get("content-type") || "";
    const isAudio =
      contentType.startsWith("audio/") ||
      contentType.includes("octet-stream") ||
      contentType.includes("mpeg");

    if (!upstreamRes.ok || !isAudio || !upstreamRes.body) {
      return NextResponse.json(
        {
          error:
            "该网易云曲目受 VIP 或版权限制暂无法直接外链播放，请在后台为该曲目补传本地 MP3 音频",
        },
        { status: 404 }
      );
    }

    const headers = new Headers();
    headers.set("Content-Type", contentType.startsWith("audio/") ? contentType : "audio/mpeg");
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "public, max-age=3600");

    const contentLength = upstreamRes.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);
    const contentRange = upstreamRes.headers.get("content-range");
    if (contentRange) headers.set("Content-Range", contentRange);

    return new NextResponse(upstreamRes.body, {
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
