import crypto from "crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminRequest } from "@/lib/auth";
import {
  BLOB_KEYS,
  getAllAcgItemsAsync,
  getAllBgmTracksAsync,
  getAllFriendApplicationsAsync,
  getAllFriendsAsync,
  getAllGalleryPhotosAsync,
  getAllMomentsAsync,
  getAllPostDetailsAsync,
  type AcgItem,
  type BgmTrackItem,
  type FriendApplication,
  type FriendLink,
  type GalleryPhoto,
  type MomentItem,
} from "@/lib/content";
import {
  readMomentCommentsMapAsync,
  saveMomentCommentsAsync,
  type MomentComment,
} from "@/lib/moment-comments";
import {
  getSiteSettingsAsync,
  normalizeBackgroundScenes,
  saveSiteSettingsAsync,
  type SiteSettings,
} from "@/lib/site-settings";
import {
  normalizeBackdropSettings,
  normalizeGalleryAlbum,
  normalizeGreetingSettings,
  normalizeMagicQuoteSettings,
  normalizeMascotSettings,
  normalizePaperPlaneSettings,
  normalizeThemePalette,
} from "@/lib/site-customization";
import {
  deletePostContent,
  detectStorageProvider,
  writeJsonCollection,
} from "@/lib/store";
import { readVisitorSummaryAsync } from "@/lib/visitors";

export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "未授权：请先登录后端管理控制台" },
    { status: 401 }
  );
}

function formatNow(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

/**
 * GET /api/manage — Return full editable backend inventory
 */
export async function GET(request: Request) {
  if (!verifyAdminRequest(request)) return unauthorized();

  const [
    storageProvider,
    postDetails,
    moments,
    acg,
    friends,
    friendApplications,
    bgm,
    gallery,
    momentComments,
    siteSettings,
    visitorSummary,
  ] = await Promise.all([
    detectStorageProvider(),
    getAllPostDetailsAsync(),
    getAllMomentsAsync(),
    getAllAcgItemsAsync(),
    getAllFriendsAsync(),
    getAllFriendApplicationsAsync(),
    getAllBgmTracksAsync(),
    getAllGalleryPhotosAsync(),
    readMomentCommentsMapAsync(),
    getSiteSettingsAsync(),
    readVisitorSummaryAsync(),
  ]);

  const posts = postDetails.map(({ content, headings: _h, ...meta }) => {
    void _h;
    return {
      ...meta,
      body: content || "",
    };
  });

  return NextResponse.json({
    ok: true,
    storageProvider,
    posts,
    moments,
    acg,
    friends,
    friendApplications,
    bgm,
    gallery,
    momentComments,
    siteSettings,
    visitorSummary,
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
    linkUrl?: string;
    linkLabel?: string;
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

interface ReorderFriendsPayload {
  action: "reorder_friends";
  ids: string[];
}

interface ApproveFriendApplicationPayload {
  action: "approve_friend_application";
  id: string;
}

interface RejectFriendApplicationPayload {
  action: "reject_friend_application";
  id: string;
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
    lyrics?: string;
  };
}

interface UpsertGalleryPayload {
  action: "upsert_gallery";
  item: {
    id?: string;
    title: string;
    caption?: string;
    url: string;
    album: string;
    date?: string;
    location?: string;
    camera?: string;
    featured?: boolean;
    tags?: string[];
  };
}

interface UpsertSettingsPayload {
  action: "upsert_settings";
  settings: SiteSettings;
}

interface ReplyCommentPayload {
  action: "reply_comment";
  momentId: string;
  content: string;
  replyTo?: string;
}

interface ModerateCommentPayload {
  action: "moderate_comment";
  momentId: string;
  commentId: string;
  status: "approved" | "pending";
}

interface BatchDeletePayload {
  action: "batch_delete";
  kind: "post" | "moment" | "acg" | "friend" | "bgm" | "gallery";
  ids: string[];
}

interface BatchGalleryAlbumPayload {
  action: "batch_gallery_album";
  ids: string[];
  album: string;
}

interface BatchCommentsPayload {
  action: "batch_comments";
  op: "approved" | "pending" | "delete";
  items: Array<{ momentId: string; id: string }>;
}

type ManagePostPayload =
  | UpsertAcgPayload
  | UpdateMomentPayload
  | UpsertFriendPayload
  | ReorderFriendsPayload
  | ApproveFriendApplicationPayload
  | RejectFriendApplicationPayload
  | UpsertBgmPayload
  | UpsertGalleryPayload
  | UpsertSettingsPayload
  | ReplyCommentPayload
  | ModerateCommentPayload
  | BatchDeletePayload
  | BatchGalleryAlbumPayload
  | BatchCommentsPayload;

/**
 * POST /api/manage — Create/update ACG, Friends, BGM, Moments, Settings, or Admin Comment Replies
 */
export async function POST(request: Request) {
  try {
    if (!verifyAdminRequest(request)) return unauthorized();

    const payload = (await request.json()) as ManagePostPayload;

    if (payload.action === "upsert_acg") {
      const input = payload.item;
      if (!input?.title?.trim()) {
        return NextResponse.json({ error: "作品名称不能为空" }, { status: 400 });
      }

      const existing = await getAllAcgItemsAsync();
      const today = new Date().toISOString().slice(0, 10);
      const id = input.id?.trim() || `acg-${Date.now()}`;

      const rawLinkUrl = input.linkUrl?.trim() || "";
      let safeLinkUrl: string | undefined = undefined;
      if (rawLinkUrl) {
        if (rawLinkUrl.startsWith("/")) {
          safeLinkUrl = rawLinkUrl;
        } else if (/^https?:\/\//i.test(rawLinkUrl)) {
          safeLinkUrl = rawLinkUrl;
        } else if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(rawLinkUrl)) {
          safeLinkUrl = `https://${rawLinkUrl}`;
        }
      }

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
        linkUrl: safeLinkUrl,
        linkLabel: input.linkLabel?.trim() || undefined,
        updatedAt: today,
      };

      const idx = existing.findIndex((x) => x.id === id);
      const updated =
        idx >= 0
          ? existing.map((x, i) => (i === idx ? normalized : x))
          : [normalized, ...existing];

      const result = await writeJsonCollection(
        BLOB_KEYS.acg,
        "acg.json",
        updated,
        `feat(acg): ${idx >= 0 ? "update" : "add"} ${normalized.title}`
      );

      revalidatePath("/");
      revalidatePath("/acg");
      revalidatePath("/about");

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

      const existing = await getAllMomentsAsync();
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
      const result = await writeJsonCollection(
        BLOB_KEYS.moments,
        "moments.json",
        updated,
        `fix(moment): update moment ${input.id}`
      );

      revalidatePath("/");
      revalidatePath("/moments");
      revalidatePath("/friends");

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

      const existing = await getAllFriendsAsync();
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

      const result = await writeJsonCollection(
        BLOB_KEYS.friends,
        "friends.json",
        updated,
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

    if (payload.action === "reorder_friends") {
      const requestedIds = Array.isArray(payload.ids)
        ? payload.ids.map((id) => String(id || "").trim()).filter(Boolean)
        : [];
      if (requestedIds.length === 0) {
        return NextResponse.json(
          { error: "友链排序列表不能为空" },
          { status: 400 }
        );
      }

      const existing = await getAllFriendsAsync();
      const byId = new Map(existing.map((f) => [f.id, f]));
      const ordered: FriendLink[] = [];
      const seen = new Set<string>();

      for (const id of requestedIds) {
        const item = byId.get(id);
        if (item && !seen.has(id)) {
          ordered.push(item);
          seen.add(id);
        }
      }
      for (const item of existing) {
        if (!seen.has(item.id)) {
          ordered.push(item);
        }
      }

      const result = await writeJsonCollection(
        BLOB_KEYS.friends,
        "friends.json",
        ordered,
        "chore(friends): reorder friend links"
      );

      revalidatePath("/friends");

      return NextResponse.json({
        ...result,
        ok: true,
        friends: ordered,
        url: "/friends",
        message: "友链展示顺序已更新！",
      });
    }

    if (payload.action === "approve_friend_application") {
      const appId = String(payload.id || "").trim();
      if (!appId) {
        return NextResponse.json({ error: "缺少友链申请 ID" }, { status: 400 });
      }

      const [applications, existingFriends] = await Promise.all([
        getAllFriendApplicationsAsync(),
        getAllFriendsAsync(),
      ]);

      const target: FriendApplication | undefined = applications.find(
        (a) => a.id === appId
      );
      if (!target) {
        return NextResponse.json(
          { error: "未找到该条友链申请（可能已处理）" },
          { status: 404 }
        );
      }

      const newFriend: FriendLink = {
        id: `friend-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
        name: target.name.trim(),
        url: target.url.trim(),
        avatar: target.avatar?.trim() || "/images/avatar-maki.jpg",
        desc: target.desc?.trim() || "欢迎来到我的小站做客~",
        tag: target.tag?.trim() || "好友",
      };

      const updatedFriends = [...existingFriends, newFriend];
      const updatedApplications = applications.filter((a) => a.id !== appId);

      await writeJsonCollection(
        BLOB_KEYS.friends,
        "friends.json",
        updatedFriends,
        `feat(friends): approve application ${newFriend.name}`
      );
      await writeJsonCollection(
        BLOB_KEYS.friendApplications,
        "friend-applications.json",
        updatedApplications,
        `chore(friends): remove approved application ${appId}`
      );

      revalidatePath("/friends");

      return NextResponse.json({
        ok: true,
        friend: newFriend,
        friends: updatedFriends,
        friendApplications: updatedApplications,
        url: "/friends",
        message: `已通过「${newFriend.name}」的友链申请并直接上架冰晶友链墙！`,
      });
    }

    if (payload.action === "reject_friend_application") {
      const appId = String(payload.id || "").trim();
      if (!appId) {
        return NextResponse.json({ error: "缺少友链申请 ID" }, { status: 400 });
      }

      const applications = await getAllFriendApplicationsAsync();
      const updatedApplications = applications.filter((a) => a.id !== appId);
      if (updatedApplications.length === applications.length) {
        return NextResponse.json(
          { error: "未找到该条友链申请" },
          { status: 404 }
        );
      }

      await writeJsonCollection(
        BLOB_KEYS.friendApplications,
        "friend-applications.json",
        updatedApplications,
        `chore(friends): reject application ${appId}`
      );

      return NextResponse.json({
        ok: true,
        friendApplications: updatedApplications,
        message: "已拒绝并删除该条友链申请",
      });
    }

    if (payload.action === "upsert_bgm") {
      const input = payload.item;
      if (!input?.title?.trim()) {
        return NextResponse.json({ error: "曲目名称不能为空" }, { status: 400 });
      }

      const existing = await getAllBgmTracksAsync();
      const id = input.id?.trim() || `bgm-${Date.now()}`;
      const prevTrack = existing.find((b) => b.id === id);
      const normalized: BgmTrackItem = {
        ...(prevTrack || {}),
        id,
        title: input.title.trim(),
        artist: input.artist?.trim() || "Maki Cat Playlist",
        cover: input.cover?.trim() || "/images/cover-acg-crystal.svg",
        audioUrl: input.audioUrl?.trim() || "",
        duration:
          input.duration?.trim() || (input.audioUrl?.trim() ? "" : "Synth"),
        lyrics:
          typeof input.lyrics === "string"
            ? input.lyrics.replace(/\r\n/g, "\n").trim()
            : prevTrack?.lyrics || "",
      };

      const idx = existing.findIndex((b) => b.id === id);
      const updated =
        idx >= 0
          ? existing.map((b, i) => (i === idx ? normalized : b))
          : [normalized, ...existing];

      const result = await writeJsonCollection(
        BLOB_KEYS.bgm,
        "bgm.json",
        updated,
        `feat(bgm): ${idx >= 0 ? "update" : "add"} ${normalized.title}`
      );

      revalidatePath("/api/bgm");
      revalidatePath("/music");

      return NextResponse.json({
        ok: true,
        item: normalized,
        url: "/music",
        ...result,
      });
    }

    if (payload.action === "upsert_gallery") {
      const input = payload.item;
      if (!input?.title?.trim() || !input?.url?.trim()) {
        return NextResponse.json(
          { error: "相册照片标题与图片链接不能为空" },
          { status: 400 }
        );
      }

      const existing = await getAllGalleryPhotosAsync();
      const id = input.id?.trim() || `gal-${Date.now()}`;
      const normalized: GalleryPhoto = {
        id,
        title: input.title.trim(),
        caption: input.caption?.trim() || "",
        url: input.url.trim(),
        album: normalizeGalleryAlbum(input.album),
        date: input.date?.trim() || new Date().toISOString().slice(0, 10),
        location: input.location?.trim() || "雪境观测站",
        camera: input.camera?.trim() || "收藏画廊",
        featured: Boolean(input.featured),
        tags: (input.tags || []).map((t) => t.trim()).filter(Boolean),
      };

      const idx = existing.findIndex((g) => g.id === id);
      const updated =
        idx >= 0
          ? existing.map((g, i) => (i === idx ? normalized : g))
          : [normalized, ...existing];

      const result = await writeJsonCollection(
        BLOB_KEYS.gallery,
        "gallery.json",
        updated,
        `feat(gallery): ${idx >= 0 ? "update" : "add"} ${normalized.title}`
      );

      revalidatePath("/gallery");

      return NextResponse.json({
        ok: true,
        item: normalized,
        url: "/gallery",
        ...result,
      });
    }

    if (payload.action === "upsert_settings") {
      const input = payload.settings;
      if (!input || !input.authorName?.trim()) {
        return NextResponse.json(
          { error: "博主昵称不能为空" },
          { status: 400 }
        );
      }

      const current = await getSiteSettingsAsync();
      const next: SiteSettings = {
        tagline: input.tagline?.trim() || current.tagline,
        authorName: input.authorName.trim(),
        authorHandle: input.authorHandle?.trim() || current.authorHandle,
        authorRole: input.authorRole?.trim() || current.authorRole,
        authorLocation: input.authorLocation?.trim() || current.authorLocation,
        authorBio: input.authorBio?.trim() || current.authorBio,
        authorMood: input.authorMood?.trim() || current.authorMood,
        authorEmail: input.authorEmail?.trim() || current.authorEmail,
        authorGithub: input.authorGithub?.trim() || current.authorGithub,
        themePalette:
          typeof input.themePalette === "string"
            ? normalizeThemePalette(input.themePalette)
            : current.themePalette,
        backdrop:
          input.backdrop && typeof input.backdrop === "object"
            ? normalizeBackdropSettings(input.backdrop)
            : current.backdrop,
        mascot:
          input.mascot && typeof input.mascot === "object"
            ? normalizeMascotSettings(input.mascot)
            : current.mascot,
        paperPlane:
          input.paperPlane && typeof input.paperPlane === "object"
            ? normalizePaperPlaneSettings(input.paperPlane)
            : current.paperPlane,
        greetings:
          input.greetings && typeof input.greetings === "object"
            ? normalizeGreetingSettings(input.greetings)
            : current.greetings,
        magicQuote:
          input.magicQuote && typeof input.magicQuote === "object"
            ? normalizeMagicQuoteSettings(input.magicQuote)
            : current.magicQuote,
        gameUids: Array.isArray(input.gameUids)
          ? input.gameUids.map((g, idx) => {
              const fb = current.gameUids[idx] || current.gameUids[0];
              return {
                id: g.id || fb.id,
                game: g.game?.trim() || fb.game,
                englishName: g.englishName?.trim() || fb.englishName,
                server: g.server?.trim() || fb.server,
                uid: g.uid?.trim() || fb.uid,
                nickname: g.nickname?.trim() || fb.nickname,
                note: g.note?.trim() || fb.note,
                cover: g.cover?.trim() || fb.cover,
                accent: g.accent?.trim() || fb.accent,
              };
            })
          : current.gameUids,
        backgrounds: Array.isArray(input.backgrounds)
          ? normalizeBackgroundScenes(input.backgrounds)
          : current.backgrounds,
      };

      const result = await saveSiteSettingsAsync(next);
      revalidatePath("/", "layout");
      revalidatePath("/");
      revalidatePath("/about");
      revalidatePath("/api/backgrounds");

      return NextResponse.json({
        ok: true,
        siteSettings: next,
        url: "/about",
        ...result,
      });
    }

    if (payload.action === "reply_comment") {
      const momentId = (payload.momentId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const content = (payload.content || "").trim();
      if (!momentId || !content) {
        return NextResponse.json(
          { error: "动态 ID 与回复内容不能为空" },
          { status: 400 }
        );
      }

      const settings = await getSiteSettingsAsync();
      const map = await readMomentCommentsMapAsync();
      const list = Array.isArray(map[momentId]) ? [...map[momentId]] : [];
      const newReply: MomentComment = {
        id: `mc-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        momentId,
        author: settings.authorName || "Maki Cat",
        avatar: "🐱",
        content: content.slice(0, 400),
        createdAt: formatNow(),
        status: "approved",
        ...(payload.replyTo?.trim()
          ? { replyTo: payload.replyTo.trim().slice(0, 24) }
          : {}),
        isAuthor: true,
      };
      list.push(newReply);
      map[momentId] = list;

      await saveMomentCommentsAsync(
        map,
        `feat(moments): admin reply on ${momentId}`
      );
      revalidatePath("/moments");
      revalidatePath("/friends");
      if (momentId.startsWith("post-")) {
        revalidatePath("/posts", "layout");
      }

      return NextResponse.json({
        ok: true,
        comment: newReply,
        momentComments: map,
        message: "已以「👑 站长」身份发布回复！",
      });
    }

    if (payload.action === "moderate_comment") {
      const momentId = (payload.momentId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const commentId = (payload.commentId || "").trim();
      const nextStatus: "approved" | "pending" =
        payload.status === "pending" ? "pending" : "approved";
      if (!momentId || !commentId) {
        return NextResponse.json(
          { error: "缺少动态 ID 或评论 ID" },
          { status: 400 }
        );
      }

      const map = await readMomentCommentsMapAsync();
      const list = Array.isArray(map[momentId]) ? [...map[momentId]] : [];
      const idx = list.findIndex((c) => c.id === commentId);
      if (idx < 0) {
        return NextResponse.json({ error: "未找到该条评论" }, { status: 404 });
      }
      list[idx] = { ...list[idx], status: nextStatus };
      map[momentId] = list;

      await saveMomentCommentsAsync(
        map,
        `chore(moderation): mark ${commentId} as ${nextStatus}`
      );
      revalidatePath("/friends");
      revalidatePath("/moments");
      if (momentId.startsWith("post-")) {
        revalidatePath("/posts", "layout");
      }

      return NextResponse.json({
        ok: true,
        comment: list[idx],
        momentComments: map,
        message:
          nextStatus === "approved"
            ? "已通过审核并公开展示！"
            : "已撤回为待审核隐藏状态",
      });
    }

    if (payload.action === "batch_delete") {
      const idSet = new Set(
        (Array.isArray(payload.ids) ? payload.ids : [])
          .map((x) => String(x || "").trim())
          .filter(Boolean)
      );
      if (idSet.size === 0) {
        return NextResponse.json(
          { error: "请先勾选至少一条记录" },
          { status: 400 }
        );
      }

      if (payload.kind === "post") {
        let deletedCount = 0;
        for (const slug of idSet) {
          await deletePostContent(slug, `chore(post): batch delete ${slug}`);
          deletedCount += 1;
        }
        revalidatePath("/");
        revalidatePath("/posts");
        revalidatePath("/archive");
        revalidatePath("/rss.xml");
        revalidatePath("/sitemap.xml");
        return NextResponse.json({
          ok: true,
          deletedCount,
          message: `已批量删除 ${deletedCount} 篇文章！`,
        });
      }

      if (payload.kind === "moment") {
        const existing = await getAllMomentsAsync();
        const updated = existing.filter((m) => !idSet.has(m.id));
        const deletedCount = existing.length - updated.length;
        if (deletedCount === 0) {
          return NextResponse.json({ error: "未找到选中的碎碎念" }, { status: 404 });
        }
        await writeJsonCollection(
          BLOB_KEYS.moments,
          "moments.json",
          updated,
          `chore(moment): batch delete ${deletedCount} items`
        );
        revalidatePath("/");
        revalidatePath("/moments");
        return NextResponse.json({
          ok: true,
          deletedCount,
          message: `已批量删除 ${deletedCount} 条碎碎念！`,
        });
      }

      if (payload.kind === "acg") {
        const existing = await getAllAcgItemsAsync();
        const updated = existing.filter((a) => !idSet.has(a.id));
        const deletedCount = existing.length - updated.length;
        if (deletedCount === 0) {
          return NextResponse.json({ error: "未找到选中的二次元记录" }, { status: 404 });
        }
        await writeJsonCollection(
          BLOB_KEYS.acg,
          "acg.json",
          updated,
          `chore(acg): batch delete ${deletedCount} items`
        );
        revalidatePath("/");
        revalidatePath("/acg");
        revalidatePath("/about");
        return NextResponse.json({
          ok: true,
          deletedCount,
          message: `已批量删除 ${deletedCount} 条二次元记录！`,
        });
      }

      if (payload.kind === "friend") {
        const existing = await getAllFriendsAsync();
        const updated = existing.filter((f) => !idSet.has(f.id));
        const deletedCount = existing.length - updated.length;
        if (deletedCount === 0) {
          return NextResponse.json({ error: "未找到选中的友链" }, { status: 404 });
        }
        await writeJsonCollection(
          BLOB_KEYS.friends,
          "friends.json",
          updated,
          `chore(friends): batch delete ${deletedCount} items`
        );
        revalidatePath("/friends");
        return NextResponse.json({
          ok: true,
          deletedCount,
          message: `已批量删除 ${deletedCount} 条友链！`,
        });
      }

      if (payload.kind === "bgm") {
        const existing = await getAllBgmTracksAsync();
        const updated = existing.filter((b) => !idSet.has(b.id));
        const deletedCount = existing.length - updated.length;
        if (deletedCount === 0) {
          return NextResponse.json({ error: "未找到选中的曲目" }, { status: 404 });
        }
        await writeJsonCollection(
          BLOB_KEYS.bgm,
          "bgm.json",
          updated,
          `chore(bgm): batch delete ${deletedCount} tracks`
        );
        revalidatePath("/api/bgm");
        revalidatePath("/music");
        return NextResponse.json({
          ok: true,
          deletedCount,
          message: `已批量删除 ${deletedCount} 首曲目！`,
        });
      }

      if (payload.kind === "gallery") {
        const existing = await getAllGalleryPhotosAsync();
        const updated = existing.filter((g) => !idSet.has(g.id));
        const deletedCount = existing.length - updated.length;
        if (deletedCount === 0) {
          return NextResponse.json({ error: "未找到选中的相册作品" }, { status: 404 });
        }
        await writeJsonCollection(
          BLOB_KEYS.gallery,
          "gallery.json",
          updated,
          `chore(gallery): batch delete ${deletedCount} photos`
        );
        revalidatePath("/gallery");
        revalidatePath("/");
        return NextResponse.json({
          ok: true,
          deletedCount,
          message: `已批量删除 ${deletedCount} 张相册作品！`,
        });
      }

      return NextResponse.json({ error: "不支持的批量删除类型" }, { status: 400 });
    }

    if (payload.action === "batch_gallery_album") {
      const idSet = new Set(
        (Array.isArray(payload.ids) ? payload.ids : [])
          .map((x) => String(x || "").trim())
          .filter(Boolean)
      );
      if (idSet.size === 0) {
        return NextResponse.json(
          { error: "请先勾选至少一张相册作品" },
          { status: 400 }
        );
      }
      const nextAlbum = normalizeGalleryAlbum(payload.album);
      const existing = await getAllGalleryPhotosAsync();
      let updatedCount = 0;
      const updated = existing.map((photo) => {
        if (!idSet.has(photo.id)) return photo;
        updatedCount += 1;
        return { ...photo, album: nextAlbum };
      });
      if (updatedCount === 0) {
        return NextResponse.json({ error: "未找到选中的相册作品" }, { status: 404 });
      }
      await writeJsonCollection(
        BLOB_KEYS.gallery,
        "gallery.json",
        updated,
        `chore(gallery): move ${updatedCount} photos to ${nextAlbum}`
      );
      revalidatePath("/gallery");
      revalidatePath("/");
      return NextResponse.json({
        ok: true,
        updatedCount,
        message: `已将 ${updatedCount} 张作品移至「${nextAlbum}」！`,
      });
    }

    if (payload.action === "batch_comments") {
      const items = Array.isArray(payload.items) ? payload.items : [];
      if (items.length === 0) {
        return NextResponse.json(
          { error: "请先勾选至少一条评论" },
          { status: 400 }
        );
      }
      const map = await readMomentCommentsMapAsync();
      const targetByMoment = new Map<string, Set<string>>();
      for (const item of items) {
        const mId = String(item?.momentId || "").trim();
        const cId = String(item?.id || "").trim();
        if (!mId || !cId) continue;
        if (!targetByMoment.has(mId)) targetByMoment.set(mId, new Set());
        targetByMoment.get(mId)!.add(cId);
      }

      let affectedCount = 0;
      let touchedPost = false;
      for (const [mId, cIds] of targetByMoment.entries()) {
        if (mId.startsWith("post-")) touchedPost = true;
        const list = Array.isArray(map[mId]) ? map[mId] : [];
        if (payload.op === "delete") {
          const next = list.filter((c) => !cIds.has(c.id));
          affectedCount += list.length - next.length;
          map[mId] = next;
        } else {
          const nextStatus = payload.op === "approved" ? "approved" : "pending";
          map[mId] = list.map((c) => {
            if (!cIds.has(c.id)) return c;
            affectedCount += 1;
            return { ...c, status: nextStatus };
          });
        }
      }

      if (affectedCount === 0) {
        return NextResponse.json({ error: "未找到选中的评论" }, { status: 404 });
      }

      await saveMomentCommentsAsync(
        map,
        `chore(comments): batch ${payload.op} ${affectedCount} comments`
      );
      revalidatePath("/moments");
      revalidatePath("/friends");
      if (touchedPost) {
        revalidatePath("/posts", "layout");
      }

      const opLabel =
        payload.op === "delete"
          ? "永久删除"
          : payload.op === "approved"
            ? "通过展示"
            : "撤回隐藏";
      return NextResponse.json({
        ok: true,
        affectedCount,
        momentComments: map,
        message: `已批量${opLabel} ${affectedCount} 条评论！`,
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
 * DELETE /api/manage — Delete a post, moment, ACG item, friend link, BGM track, or moment comment
 */
export async function DELETE(request: Request) {
  try {
    if (!verifyAdminRequest(request)) return unauthorized();

    const body = (await request.json()) as {
      kind: "post" | "moment" | "acg" | "friend" | "bgm" | "gallery" | "comment";
      id: string;
      momentId?: string;
    };

    if (!body?.kind || !body?.id) {
      return NextResponse.json({ error: "缺少删除目标参数" }, { status: 400 });
    }

    if (body.kind === "post") {
      const safeSlug = body.id.replace(/[^a-zA-Z0-9-_]/g, "");
      if (!safeSlug) {
        return NextResponse.json({ error: "无效的文章 Slug" }, { status: 400 });
      }
      const result = await deletePostContent(
        safeSlug,
        `chore(post): delete ${safeSlug}`
      );
      revalidatePath("/");
      revalidatePath("/posts");
      revalidatePath(`/posts/${safeSlug}`);
      revalidatePath("/archive");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "moment") {
      const existing = await getAllMomentsAsync();
      const updated = existing.filter((m) => m.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该条碎碎念" }, { status: 404 });
      }
      const result = await writeJsonCollection(
        BLOB_KEYS.moments,
        "moments.json",
        updated,
        `chore(moment): delete ${body.id}`
      );
      revalidatePath("/");
      revalidatePath("/moments");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "acg") {
      const existing = await getAllAcgItemsAsync();
      const updated = existing.filter((a) => a.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json(
          { error: "未找到该条 ACG 记录" },
          { status: 404 }
        );
      }
      const result = await writeJsonCollection(
        BLOB_KEYS.acg,
        "acg.json",
        updated,
        `chore(acg): delete ${body.id}`
      );
      revalidatePath("/");
      revalidatePath("/acg");
      revalidatePath("/about");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "friend") {
      const existing = await getAllFriendsAsync();
      const updated = existing.filter((f) => f.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该条友链" }, { status: 404 });
      }
      const result = await writeJsonCollection(
        BLOB_KEYS.friends,
        "friends.json",
        updated,
        `chore(friends): delete ${body.id}`
      );
      revalidatePath("/friends");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "bgm") {
      const existing = await getAllBgmTracksAsync();
      const updated = existing.filter((b) => b.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该首曲目" }, { status: 404 });
      }
      const result = await writeJsonCollection(
        BLOB_KEYS.bgm,
        "bgm.json",
        updated,
        `chore(bgm): delete ${body.id}`
      );
      revalidatePath("/api/bgm");
      revalidatePath("/music");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "gallery") {
      const existing = await getAllGalleryPhotosAsync();
      const updated = existing.filter((g) => g.id !== body.id);
      if (updated.length === existing.length) {
        return NextResponse.json({ error: "未找到该张相册照片" }, { status: 404 });
      }
      const result = await writeJsonCollection(
        BLOB_KEYS.gallery,
        "gallery.json",
        updated,
        `chore(gallery): delete ${body.id}`
      );
      revalidatePath("/gallery");
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.kind === "comment") {
      const momentId = (body.momentId || "").trim();
      if (!momentId) {
        return NextResponse.json({ error: "缺少动态 ID" }, { status: 400 });
      }
      const map = await readMomentCommentsMapAsync();
      const list = Array.isArray(map[momentId]) ? map[momentId] : [];
      const nextList = list.filter((c) => c.id !== body.id);
      if (nextList.length === list.length) {
        return NextResponse.json({ error: "未找到该条评论" }, { status: 404 });
      }
      map[momentId] = nextList;
      await saveMomentCommentsAsync(
        map,
        `chore(moments): delete comment ${body.id}`
      );
      revalidatePath("/moments");
      revalidatePath("/friends");
      if (momentId.startsWith("post-")) {
        revalidatePath("/posts", "layout");
      }
      return NextResponse.json({
        ok: true,
        momentComments: map,
        message: "评论已永久删除！",
      });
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
