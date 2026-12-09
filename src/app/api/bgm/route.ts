import { NextResponse } from "next/server";
import { getAllBgmTracksAsync } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const fromStore = await getAllBgmTracksAsync();
  const tracks = fromStore.length > 0 ? fromStore : siteConfig.bgmPlaylist;
  return NextResponse.json({ ok: true, tracks });
}
