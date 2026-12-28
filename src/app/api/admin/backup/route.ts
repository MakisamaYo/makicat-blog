import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  getAllAcgItemsAsync,
  getAllBgmTracksAsync,
  getAllFriendApplicationsAsync,
  getAllFriendsAsync,
  getAllGalleryPhotosAsync,
  getAllMomentsAsync,
  getAllPostDetailsAsync,
} from "@/lib/content";
import { readMomentCommentsMapAsync } from "@/lib/moment-comments";
import { getSiteSettingsAsync } from "@/lib/site-settings";
import { detectStorageProvider, readJsonCollection } from "@/lib/store";
import { readVisitorSummaryAsync } from "@/lib/visitors";

export const dynamic = "force-dynamic";

function readLocalLikesSafe(): Record<string, number> {
  try {
    const filePath = path.join(process.cwd(), "content", ".likes.json");
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<
        string,
        number
      >;
    }
  } catch {
    // ignore read error
  }
  return {};
}

function buildFilename(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `makicat-backup-${y}${m}${d}-${hh}${mm}.json`;
}

/**
 * GET /api/admin/backup — Export complete site snapshot as downloadable JSON
 */
export async function GET(request: Request) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "未授权：请先登录后端管理控制台" },
      { status: 401 }
    );
  }

  try {
    const [
      storageProvider,
      postDetails,
      moments,
      momentComments,
      acg,
      friends,
      friendApplications,
      bgm,
      gallery,
      siteSettings,
      visitors,
      views,
    ] = await Promise.all([
      detectStorageProvider(),
      getAllPostDetailsAsync(),
      getAllMomentsAsync(),
      readMomentCommentsMapAsync(),
      getAllAcgItemsAsync(),
      getAllFriendsAsync(),
      getAllFriendApplicationsAsync(),
      getAllBgmTracksAsync(),
      getAllGalleryPhotosAsync(),
      getSiteSettingsAsync(),
      readVisitorSummaryAsync(),
      readJsonCollection<Record<string, number>>("views-v1", ".views.json", {}),
    ]);

    const likes = readLocalLikesSafe();
    const posts = postDetails.map(({ content, headings: _h, ...meta }) => {
      void _h;
      return { ...meta, body: content || "" };
    });

    const totalComments = Object.values(momentComments).reduce(
      (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
      0
    );

    const payload = {
      schemaVersion: 1,
      site: "makicat.cn",
      exportedAt: new Date().toISOString(),
      storageProvider,
      counts: {
        posts: posts.length,
        moments: moments.length,
        momentComments: totalComments,
        gallery: gallery.length,
        acg: acg.length,
        friends: friends.length,
        friendApplications: friendApplications.length,
        bgm: bgm.length,
        totalVisits: visitors.totalVisits,
      },
      data: {
        siteSettings,
        posts,
        moments,
        momentComments,
        gallery,
        acg,
        friends,
        friendApplications,
        bgm,
        visitors,
        views,
        likes,
      },
    };

    const json = `${JSON.stringify(payload, null, 2)}\n`;
    const filename = buildFilename();

    return new NextResponse(json, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "导出全站数据备份失败" },
      { status: 500 }
    );
  }
}
