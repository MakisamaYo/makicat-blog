import { NextResponse } from "next/server";
import { getAllBgmTracks } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const fromFile = getAllBgmTracks();
  const tracks = fromFile.length > 0 ? fromFile : siteConfig.bgmPlaylist;
  return NextResponse.json({ ok: true, tracks });
}
