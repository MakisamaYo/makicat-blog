import { NextResponse } from "next/server";
import {
  isBotUserAgent,
  readVisitorSummaryAsync,
  recordVisitAsync,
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

export async function GET() {
  const summary = await readVisitorSummaryAsync();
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
