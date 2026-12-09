import { NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/auth";
import {
  buildAdminCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string; token?: string };
    const provided = (body.password ?? body.token ?? "").trim();

    if (!verifyAdminToken(provided)) {
      return NextResponse.json(
        { error: "管理口令不正确，请重新检查后再试" },
        { status: 401 }
      );
    }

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
