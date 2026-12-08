import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { extractBearerToken, verifyAdminToken } from "@/lib/auth";
import {
  getAllAcgItems,
  getAllBgmTracks,
  getAllFriends,
  getAllMoments,
  getAllPosts,
  getPostBySlug,
  type AcgItem,
  type BgmTrackItem,
  type FriendLink,
  type MomentItem,
} from "@/lib/content";
import { deleteContentFile, publishContentFile } from "@/lib/github";

export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "未授权：请输入正确的管理口令" },
    { status: 401 }
  );
}

/**
 * GET /api/manage — Return full editable inventory of posts, moments, ACG, friends, and BGM
 */
export async function GET(request: Request) {
  const token = extractBearerToken(request);
  if (!verifyAdminToken(token)) return unauthorized();

  const posts = getAllPosts().map((meta) => {
    const detail = getPostBySlug(meta.slug);
    return {
      ...meta,
      body: detail?.content || "",
    };
  });

  const moments = getAllMoments();
  const acg = getAllAcgItems();
  const friends = getAllFriends();
  const bgm = getAllBgmTracks();

  return NextResponse.json({
    ok: true,
    posts,
    moments,
    acg,
    friends,
    bgm,
  });
}

interface UpsertAcgPayload {
  action: "upsert_acg";
  item: {
    id?: string;
    title: string;
    originalTitle?: string;
    kind: "anime" | "game" | "music";
    status: "watching" | "completed" | "wishlist";
    rating: number;
    progress: string;
    progressPercent: number;
    cover: string;
    comment: string;
    tags: string[];
  };
}

interface UpdateMomentPayload {
  action: "update_moment";
  item: {
    id: string;
    content: string;
    mood: string;
    location?: string;
    weather?: string;
    tags: string[];
    images?: string[];
  };
}

interface UpsertFriendPayload {
  action: "upsert_friend";
  item: {
    id?: string;
    name: string;
    url: string;
    avatar: string;
    desc: string;
    tag: string;
  };
}

interface UpsertBgmPayload {
  action: "upsert_bgm";
  item: {
    id?: string;
    title: string;
    artist: string;
    cover: string;
    audioUrl: string;
    duration?: string;
  };
}

type ManagePostPayload =
  | UpsertAcgPayload
  | UpdateMomentPayload
  | UpsertFriendPayload
  | UpsertBgmPayload;

/**
 * POST /api/manage — Create/update ACG, Friends, BGM tracks, or update an existing Moment
 */
export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!verifyAdminToken(token)) return unauthorized();

    const payload = (await request.json()) as ManagePostPayload;

    if (payload.action === "upsert_acg") {
      const input = payload.item;
      if (!input?.title?.trim()) {
        return NextResponse.json({ error: "作品名称不能为空" }, { status: 400 });
      }

      const existing = getAllAcgItems();
      const today = new Date().toISOString().slice(0, 10);
      const id = input.id?.trim() || `acg-${Date.now()}`;

      const normalized: AcgItem = {
        id,
        title: input.title.trim(),
        originalTitle: input.originalTitle?.trim() || undefined,
        kind: input.kind || "anime",
        status: input.status || "watching",
        rating: Math.min(10, Math.max(0, Number(input.rating) || 9.0)),
        progress: input.progress?.trim() || "进行中",
        progressPercent: Math.min(
          100,
          Math.max(0, Math.round(Number(input.progressPercent) || 0))
        ),
        cover: input.cover?.trim() || "/images/cover-acg-crystal.svg",
        comment: input.comment?.trim() || "",
        tags: (input.tags || []).map((t) => t.trim()).filter(Boolean),
        updatedAt: today,
      };

      const idx = existing.findIndex((x) => x.id === id);
      const updated =
        idx >= 0
          ? existing.map((x, i) => (i === idx ? normalized : x))
          : [normalized, ...existing];

      const result = await publishContentFile(
        "content/acg.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `feat(acg): ${idx >= 0 ? "update" : "add"} ${normalized.title}`
      );

      revalidatePath("/");
      revalidatePath("/acg");

      return NextResponse.json({
        ok: true,
        item: normalized,
        url: "/acg",
        ...result,
      });
    }

    if (payload.action === "update_moment") {
      const input = payload.item;
      if (!input?.id || !input.content?.trim()) {
        return NextResponse.json(
          { error: "碎碎念 ID 与正文不能为空" },
          { status: 400 }
        );
      }

      const existing = getAllMoments();
      const target = existing.find((m) => m.id === input.id);
      if (!target) {
        return NextResponse.json({ error: "未找到该条碎碎念" }, { status: 404 });
      }

      const nextMoment: MomentItem = {
        ...target,
        content: input.content.trim(),
        mood: input.mood || target.mood,
        location: input.location?.trim() || "",
        weather: input.weather?.trim() || "",
        tags: (input.tags || []).map((t) => t.trim()).filter(Boolean),
        images: (input.images || []).filter(Boolean),
      };

      const updated = existing.map((m) => (m.id === input.id ? nextMoment : m));
      const result = await publishContentFile(
        "content/moments.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `fix(moment): update moment ${input.id}`
      );

      revalidatePath("/");
      revalidatePath("/moments");

      return NextResponse.json({
        ok: true,
        item: nextMoment,
        url: "/moments",
        ...result,
      });
    }

    if (payload.action === "upsert_friend") {
      const input = payload.item;
      if (!input?.name?.trim() || !input?.url?.trim()) {
        return NextResponse.json(
          { error: "友链名称和网址不能为空" },
          { status: 400 }
        );
      }
      if (!/^https?:\/\//i.test(input.url.trim())) {
        return NextResponse.json(
          { error: "友链网址必须以 http:// 或 https:// 开头" },
          { status: 400 }
        );
      }

      const existing = getAllFriends();
      const id = input.id?.trim() || `friend-${Date.now()}`;
      const normalized: FriendLink = {
        id,
        name: input.name.trim(),
        url: input.url.trim(),
        avatar: input.avatar?.trim() || "/images/avatar-maki.jpg",
        desc: input.desc?.trim() || "欢迎来到我的小站做客~",
        tag: input.tag?.trim() || "好友",
      };

      const idx = existing.findIndex((f) => f.id === id);
      const updated =
        idx >= 0
          ? existing.map((f, i) => (i === idx ? normalized : f))
          : [normalized, ...existing];

      const result = await publishContentFile(
        "content/friends.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `feat(friends): ${idx >= 0 ? "update" : "add"} ${normalized.name}`
      );

      revalidatePath("/friends");

      return NextResponse.json({
        ok: true,
        item: normalized,
        url: "/friends",
        ...result,
      });
    }

    if (payload.action === "upsert_bgm") {
      const input = payload.item;
      if (!input?.title?.trim()) {
        return NextResponse.json({ error: "曲目名称不能为空" }, { status: 400 });
      }

      const existing = getAllBgmTracks();
      const id = input.id?.trim() || `bgm-${Date.now()}`;
      const prevTrack = existing.find((b) => b.id === id);
      const normalized: BgmTrackItem = {
        ...(prevTrack || {}),
        id,
        title: input.title.trim(),
        artist: input.artist?.trim() || "Maki Cat Playlist",
        cover: input.cover?.trim() || "/images/cover-acg-crystal.svg",
        audioUrl: input.audioUrl?.trim() || "",
        duration: input.duration?.trim() || (input.audioUrl?.trim() ? "" : "Synth"),
      };

      const idx = existing.findIndex((b) => b.id === id);
      const updated =
        idx >= 0
          ? existing.map((b, i) => (i === idx ? normalized : b))
          : [normalized, ...existing];

      const result = await publishContentFile(
        "content/bgm.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `feat(bgm): ${idx >= 0 ? "update" : "add"} ${normalized.title}`
      );

      revalidatePath("/api/bgm");

      return NextResponse.json({
        ok: true,
        item: normalized,
        url: "/",
        ...result,
      });
    }

    return NextResponse.json({ error: "不支持的操作类型" }, { status: 400 });
  } catch (error) {
    console.error("[API /manage POST] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "保存失败" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/manage — Delete a post (.mdx), moment, ACG item, friend link, or BGM track
 */
export async function DELETE(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!verifyAdminToken(token)) return unauthorized();

    const body = (await request.json()) as {
      kind: "post" | "moment" | "acg" | "friend" | "bgm";
      id: string;
    };

    if (!body?.kind || !body?.id) {
      return NextResponse.json({ error: "缺少删除目标参数" }, { status: 400 });
    }

    if (body.kind === "post") {
      const safeSlug = body.id.replace(/[^a-zA-Z0-9-_]/g, "");
      if (!safeSlug) {
        return NextResponse.json({ error: "无效的文章 Slug" }, { status: 400 });
      }
      const result = await deleteContentFile(
        `content/posts/${safeSlug}.mdx`,
        `chore(post): delete ${safeSlug}`
      );
      revalidatePath("/");
      revalidatePath("/posts");
      revalidatePath(`/posts/${safeSlug}`);
      revalidatePath("/archive");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "moment") {
      const existing = getAllMoments();
      const updated = existing.filter((m) => m.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该条碎碎念" }, { status: 404 });
      }
      const result = await publishContentFile(
        "content/moments.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `chore(moment): delete ${body.id}`
      );
      revalidatePath("/");
      revalidatePath("/moments");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "acg") {
      const existing = getAllAcgItems();
      const updated = existing.filter((a) => a.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该条 ACG 记录" }, { status: 404 });
      }
      const result = await publishContentFile(
        "content/acg.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `chore(acg): delete ${body.id}`
      );
      revalidatePath("/");
      revalidatePath("/acg");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "friend") {
      const existing = getAllFriends();
      const updated = existing.filter((f) => f.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该条友链" }, { status: 404 });
      }
      const result = await publishContentFile(
        "content/friends.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `chore(friends): delete ${body.id}`
      );
      revalidatePath("/friends");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "bgm") {
      const existing = getAllBgmTracks();
      const updated = existing.filter((b) => b.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该首曲目" }, { status: 404 });
      }
      const result = await publishContentFile(
        "content/bgm.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `chore(bgm): delete ${body.id}`
      );
      revalidatePath("/api/bgm");
      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json({ error: "不支持的删除类型" }, { status: 400 });
  } catch (error) {
    console.error("[API /manage DELETE] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
