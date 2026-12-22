import crypto from "crypto";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  ALLOWED_COMMENT_AVATARS,
  ALLOWED_NOTE_TONES,
  readMomentCommentsMapAsync,
  saveMomentCommentsAsync,
  type MomentComment,
} from "@/lib/moment-comments";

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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const momentId = (searchParams.get("momentId") || "").trim();
  const all = await readMomentCommentsMapAsync();

  if (momentId) {
    return NextResponse.json({
      momentId,
      comments: all[momentId] || [],
    });
  }

  return NextResponse.json({ comments: all });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      momentId?: string;
      author?: string;
      avatar?: string;
      content?: string;
      replyTo?: string;
      website?: string;
      noteTone?: string;
      hp?: string; // simple honeypot field
    };

    if (body.hp && String(body.hp).trim()) {
      return NextResponse.json({ error: "提交无效" }, { status: 400 });
    }

    const momentId = (body.momentId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const content = (body.content || "").trim();
    const rawAuthor = (body.author || "").trim();
    const replyTo = (body.replyTo || "").trim().slice(0, 24) || undefined;

    const rawWebsite = (body.website || "").trim().slice(0, 200);
    let safeWebsite: string | undefined = undefined;
    if (rawWebsite) {
      if (/^https?:\/\//i.test(rawWebsite)) {
        safeWebsite = rawWebsite;
      } else if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(rawWebsite)) {
        safeWebsite = `https://${rawWebsite}`;
      }
    }

    const noteTone = ALLOWED_NOTE_TONES.includes(
      body.noteTone as (typeof ALLOWED_NOTE_TONES)[number]
    )
      ? (body.noteTone as MomentComment["noteTone"])
      : undefined;

    if (!momentId) {
      return NextResponse.json({ error: "缺少动态 ID" }, { status: 400 });
    }
    if (!content) {
      return NextResponse.json({ error: "评论内容不能为空哦" }, { status: 400 });
    }
    if (content.length > 400) {
      return NextResponse.json(
        { error: "评论内容最多 400 字哦" },
        { status: 400 }
      );
    }

    const isAuthor = verifyAdminRequest(request);

    const author = (rawAuthor || (isAuthor ? "Maki Cat" : "路过的小雪花")).slice(
      0,
      24
    );

    const avatar = ALLOWED_COMMENT_AVATARS.includes(
      body.avatar as (typeof ALLOWED_COMMENT_AVATARS)[number]
    )
      ? body.avatar!
      : "🐾";

    const newComment: MomentComment = {
      id: `mc-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      momentId,
      author,
      avatar,
      content,
      createdAt: formatNow(),
      ...(replyTo ? { replyTo } : {}),
      ...(safeWebsite ? { website: safeWebsite } : {}),
      ...(noteTone ? { noteTone } : {}),
      ...(momentId === "guestbook" ? { likes: 0 } : {}),
      ...(isAuthor ? { isAuthor: true } : {}),
    };

    const store = await readMomentCommentsMapAsync();
    const list = Array.isArray(store[momentId]) ? [...store[momentId]] : [];
    list.push(newComment);
    store[momentId] = list;

    await saveMomentCommentsAsync(
      store,
      `feat(moments): add comment on ${momentId} by ${author}`
    );

    return NextResponse.json(
      {
        comment: newComment,
        comments: list,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      momentId?: string;
      commentId?: string;
      delta?: number;
    };

    const momentId = (body.momentId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const commentId = (body.commentId || "").trim();
    const delta = body.delta === -1 ? -1 : 1;

    if (!momentId || !commentId) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    const store = await readMomentCommentsMapAsync();
    const list = Array.isArray(store[momentId]) ? [...store[momentId]] : [];
    const idx = list.findIndex((c) => c.id === commentId);
    if (idx < 0) {
      return NextResponse.json({ error: "未找到该留言" }, { status: 404 });
    }

    const currentLikes = Math.max(0, Number(list[idx].likes) || 0);
    list[idx] = {
      ...list[idx],
      likes: Math.max(0, currentLikes + delta),
    };
    store[momentId] = list;

    await saveMomentCommentsAsync(
      store,
      `chore(guestbook): update like count on ${commentId}`
    );

    return NextResponse.json({
      ok: true,
      comment: list[idx],
      comments: list,
    });
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json(
      { error: "需要登录站长后台才能删除评论哦" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const momentId = (searchParams.get("momentId") || "").replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );
  const commentId = (searchParams.get("commentId") || "").trim();

  if (!momentId || !commentId) {
    return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
  }

  const store = await readMomentCommentsMapAsync();
  const list = Array.isArray(store[momentId]) ? store[momentId] : [];
  const nextList = list.filter((c) => c.id !== commentId);

  if (nextList.length === list.length) {
    return NextResponse.json({ error: "未找到该评论" }, { status: 404 });
  }

  store[momentId] = nextList;
  await saveMomentCommentsAsync(
    store,
    `chore(moments): delete comment ${commentId}`
  );

  return NextResponse.json({ ok: true, comments: nextList });
}
