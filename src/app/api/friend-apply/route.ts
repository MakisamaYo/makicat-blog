import crypto from "crypto";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  BLOB_KEYS,
  getAllFriendApplicationsAsync,
  getAllFriendsAsync,
  type FriendApplication,
} from "@/lib/content";
import { checkRateLimit, getClientRateLimitKey } from "@/lib/rate-limit";
import { writeJsonCollection } from "@/lib/store";

export const dynamic = "force-dynamic";

function formatNow(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 240) return null;
  let candidate = "";
  if (/^https?:\/\//i.test(trimmed)) {
    candidate = trimmed;
  } else if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    candidate = `https://${trimmed}`;
  } else {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.includes(".")
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeAvatarUrl(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: "/images/avatar-maki.jpg" };
  }
  if (trimmed.length > 320) {
    return { ok: false, error: "头像链接长度不能超过 320 个字符" };
  }
  if (trimmed.startsWith("/images/") || trimmed.startsWith("/uploads/")) {
    return { ok: true, value: trimmed };
  }
  const normalized = normalizeHttpUrl(trimmed);
  if (!normalized) {
    return {
      ok: false,
      error: "头像链接格式无效，请填写以 https:// 或 http:// 开头的图片地址（或留空使用默认头像）",
    };
  }
  return { ok: true, value: normalized };
}

function canonicalUrlKey(raw: string): string {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = u.pathname.replace(/\/+$/, "");
    return `${host}${pathname}`;
  } catch {
    return raw.trim().toLowerCase().replace(/\/+$/, "");
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      url?: string;
      avatar?: string;
      tag?: string;
      desc?: string;
      hp?: string;
    };

    if (body.hp && String(body.hp).trim()) {
      return NextResponse.json({ error: "提交无效" }, { status: 400 });
    }

    const isAuthor = verifyAdminRequest(request);
    if (!isAuthor) {
      const clientKey = getClientRateLimitKey(request);
      const ipLimit = checkRateLimit(
        "friend-apply-ip",
        clientKey,
        4,
        15 * 60 * 1000
      );
      if (!ipLimit.allowed) {
        return NextResponse.json(
          {
            error: `提交太频繁啦，请在 ${ipLimit.retryAfterSec} 秒后再试~`,
          },
          {
            status: 429,
            headers: { "Retry-After": String(ipLimit.retryAfterSec) },
          }
        );
      }

      const globalLimit = checkRateLimit(
        "friend-apply-global",
        "all",
        20,
        60 * 1000
      );
      if (!globalLimit.allowed) {
        return NextResponse.json(
          { error: "当前申请通道拥挤，请稍后再试~" },
          {
            status: 429,
            headers: { "Retry-After": String(globalLimit.retryAfterSec) },
          }
        );
      }
    }

    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "请填写你的站点名称" }, { status: 400 });
    }
    if (name.length > 36) {
      return NextResponse.json(
        { error: "站点名称最多 36 个字哦" },
        { status: 400 }
      );
    }

    const safeUrl = normalizeHttpUrl(String(body.url || ""));
    if (!safeUrl) {
      return NextResponse.json(
        { error: "请填写有效的站点网址（如 https://example.com）" },
        { status: 400 }
      );
    }

    const avatarCheck = normalizeAvatarUrl(String(body.avatar || ""));
    if (!avatarCheck.ok) {
      return NextResponse.json({ error: avatarCheck.error }, { status: 400 });
    }

    const tag = String(body.tag || "").trim().slice(0, 18) || "友链";
    const desc = String(body.desc || "").trim();
    if (!desc) {
      return NextResponse.json(
        { error: "请填写一句话站点简介" },
        { status: 400 }
      );
    }
    if (desc.length > 120) {
      return NextResponse.json(
        { error: "一句话简介最多 120 字哦" },
        { status: 400 }
      );
    }

    const [friends, applications] = await Promise.all([
      getAllFriendsAsync(),
      getAllFriendApplicationsAsync(),
    ]);

    const targetKey = canonicalUrlKey(safeUrl);
    if (friends.some((f) => canonicalUrlKey(f.url) === targetKey)) {
      return NextResponse.json(
        { error: "你的小站已经在冰晶友链墙上啦，无需重复提交~" },
        { status: 409 }
      );
    }
    if (applications.some((a) => canonicalUrlKey(a.url) === targetKey)) {
      return NextResponse.json(
        { error: "你的友链申请已在待审核队列中，站长审核通过后会自动上架~" },
        { status: 409 }
      );
    }
    if (applications.length >= 100) {
      return NextResponse.json(
        { error: "待审核队列已满，请稍后再试或通过 B 站私信联系站长~" },
        { status: 429 }
      );
    }

    const application: FriendApplication = {
      id: `fapp-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      name,
      url: safeUrl,
      avatar: avatarCheck.value,
      tag,
      desc,
      createdAt: formatNow(),
    };

    const updated = [application, ...applications];
    await writeJsonCollection(
      BLOB_KEYS.friendApplications,
      "friend-applications.json",
      updated,
      `feat(friends): new application from ${name}`
    );

    return NextResponse.json({
      ok: true,
      application,
      message: "友链申请已收到！站长审核通过后会直接变成友链展示在上方冰晶友链墙~",
    });
  } catch (error) {
    console.error("[API /friend-apply POST] Error:", error);
    return NextResponse.json(
      { error: "提交友链申请失败，请稍后重试" },
      { status: 500 }
    );
  }
}
