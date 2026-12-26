import { NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/auth";
import {
  buildAdminCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-session";
import {
  checkRateLimit,
  clearRateLimit,
  getClientRateLimitKey,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_PER_IP = 6;
const MAX_GLOBAL_PER_MIN = 24;

export async function POST(request: Request) {
  try {
    const clientKey = getClientRateLimitKey(request);

    // Global flood ceiling to protect the server from distributed brute-force
    const globalCheck = checkRateLimit(
      "admin-login-global",
      "all",
      MAX_GLOBAL_PER_MIN,
      60 * 1000
    );
    if (!globalCheck.allowed) {
      return NextResponse.json(
        { error: "当前登录请求过于频繁，请稍后再试" },
        {
          status: 429,
          headers: { "Retry-After": String(globalCheck.retryAfterSec) },
        }
      );
    }

    const body = (await request.json()) as { password?: string; token?: string };
    const provided = (body.password ?? body.token ?? "").trim();

    if (!verifyAdminToken(provided)) {
      const ipCheck = checkRateLimit(
        "admin-login-fail",
        clientKey,
        MAX_FAILED_PER_IP,
        LOGIN_WINDOW_MS
      );
      if (!ipCheck.allowed) {
        return NextResponse.json(
          {
            error: `错误次数过多，已触发安全锁定，请 ${Math.ceil(ipCheck.retryAfterSec / 60)} 分钟后再试`,
          },
          {
            status: 429,
            headers: { "Retry-After": String(ipCheck.retryAfterSec) },
          }
        );
      }

      return NextResponse.json(
        { error: "管理口令不正确，请重新检查后再试" },
        { status: 401 }
      );
    }

    clearRateLimit("admin-login-fail", clientKey);

    const sessionToken = createAdminSessionToken();
    if (!sessionToken) {
      return NextResponse.json(
        { error: "服务端未配置管理口令环境变量 STUDIO_ADMIN_TOKEN" },
        { status: 500 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      message: "登录成功，欢迎回到 Maki Cat 后端控制台！",
    });
    response.cookies.set({
      ...buildAdminCookieOptions(),
      value: sessionToken,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }
}
