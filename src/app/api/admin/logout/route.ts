import { NextResponse } from "next/server";
import { buildAdminCookieOptions } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({
    ok: true,
    message: "已安全退出后端管理会话",
  });
  response.cookies.set({
    ...buildAdminCookieOptions(0),
    value: "",
  });
  return response;
}
