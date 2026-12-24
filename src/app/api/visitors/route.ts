import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminRequest } from "@/lib/auth";
import {
  deleteVisitorEntryAsync,
  isBotUserAgent,
  readVisitorSummaryAsync,
  recordVisitAsync,
  resetVisitorsAsync,
  stampVisitorMoodAsync,
  VISITOR_MOOD_TAGS,
  type VisitorMoodTag,
} from "@/lib/visitors";

export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string {
  const candidates = [
    request.headers.get("cf-connecting-ip"),
    request.headers.get("x-nf-client-connection-ip"),
    request.headers.get("x-real-ip"),
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
  ];
  for (const ip of candidates) {
    if (ip && ip.trim()) return ip.trim();
  }
  return "127.0.0.1";
}

function extractHeaderRegion(request: Request): string | null {
  const nfGeo = request.headers.get("x-nf-geo");
  if (nfGeo) {
    try {
      const parsed = JSON.parse(
        Buffer.from(nfGeo, "base64").toString("utf8")
      ) as {
        city?: string;
        subdivision?: { name?: string };
        country?: { name?: string };
      };
      const parts = [parsed.subdivision?.name, parsed.city]
        .filter(Boolean)
        .map((s) => String(s).trim());
      if (parts.length > 0) return Array.from(new Set(parts)).join(" · ");
      if (parsed.country?.name) return parsed.country.name;
    } catch {
      // ignore invalid x-nf-geo header
    }
  }

  const city = request.headers.get("x-vercel-ip-city");
  const region = request.headers.get("x-vercel-ip-country-region");
  if (city) {
    try {
      const decodedCity = decodeURIComponent(city);
      return region ? `${region} · ${decodedCity}` : decodedCity;
    } catch {
      return city;
    }
  }
  return null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get("limit"));
  const isAdmin = verifyAdminRequest(request);
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(isAdmin ? 30 : 12, Math.floor(rawLimit))
      : 12;
  const summary = await readVisitorSummaryAsync(limit);
  return NextResponse.json(
    { ok: true, summary },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get("user-agent") || "";
    const ip = extractClientIp(request);
    const headerRegion = extractHeaderRegion(request);
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      path?: string;
      isNewSession?: boolean;
      moodTag?: string;
    };

    if (body.action === "mood") {
      const tag = (body.moodTag || "").trim() as VisitorMoodTag;
      if (!VISITOR_MOOD_TAGS.includes(tag)) {
        return NextResponse.json(
          { ok: false, error: "Invalid mood tag" },
          { status: 400 }
        );
      }
      const summary = await stampVisitorMoodAsync({
        ip,
        userAgent,
        moodTag: tag,
        headerRegion,
      });
      return NextResponse.json(
        { ok: true, summary },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (isBotUserAgent(userAgent)) {
      const summary = await readVisitorSummaryAsync();
      return NextResponse.json(
        { ok: true, summary },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const summary = await recordVisitAsync({
      ip,
      userAgent,
      pathname: typeof body.path === "string" ? body.path : "/",
      headerRegion,
      isNewSession: Boolean(body.isNewSession),
    });

    return NextResponse.json(
      { ok: true, summary },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to record visit" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "未授权：请先登录后端管理控制台" },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      id?: string;
    };

    if (body.action === "reset") {
      const summary = await resetVisitorsAsync();
      revalidatePath("/");
      return NextResponse.json(
        {
          ok: true,
          summary,
          message: "访客记录已全部清空，编号已重置为 #001",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (typeof body.id === "string" && body.id.trim()) {
      const summary = await deleteVisitorEntryAsync(body.id.trim());
      revalidatePath("/");
      return NextResponse.json(
        {
          ok: true,
          summary,
          message: "已移除该条访客足迹",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { ok: false, error: "缺少有效操作参数" },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "操作访客记录失败" },
      { status: 500 }
    );
  }
}
