import { NextResponse } from "next/server";
import { getSiteSettingsAsync } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getSiteSettingsAsync();
    return NextResponse.json(
      { ok: true, backgrounds: settings.backgrounds },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[API /backgrounds GET] Error:", error);
    return NextResponse.json(
      { ok: false, backgrounds: [] },
      { status: 500 }
    );
  }
}
