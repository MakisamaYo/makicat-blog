import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminRequest } from "@/lib/auth";
import { checkRateLimit, getClientRateLimitKey } from "@/lib/rate-limit";
import {
  isBotUserAgent,
  readVisitorSummaryAsync,
  recordVisitAsync,
  resetVisitorsAsync,
  stampVisitorMoodAsync,
  VISITOR_MOOD_TAGS,
  type VisitorMoodTag,
} from "@/lib/visitors";

export const dynamic = "force-dynamic";

export async function GET() {
  const summary = await readVisitorSummaryAsync();
  return NextResponse.json(
    { ok: true, summary },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  try {
    const clientKey = getClientRateLimitKey(request);
    const rate = checkRateLimit("visitors-post", clientKey, 24, 5 * 60 * 1000);
    if (!rate.allowed) {
      const summary = await readVisitorSummaryAsync();
      return NextResponse.json(
        { ok: true, summary, throttled: true },
        {
          status: 200,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const userAgent = request.headers.get("user-agent") || "";
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      sessionId?: string;
      visitorKey?: string;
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
      const summary = await stampVisitorMoodAsync(tag, body.sessionId);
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
      sessionId: typeof body.sessionId === "string" ? body.sessionId : "",
      visitorKey: typeof body.visitorKey === "string" ? body.visitorKey : "",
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
    const summary = await resetVisitorsAsync();
    revalidatePath("/");
    return NextResponse.json(
      {
        ok: true,
        summary,
        message: "到访统计与每日日历记录已全部清空",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "清空访客记录失败" },
      { status: 500 }
    );
  }
}
