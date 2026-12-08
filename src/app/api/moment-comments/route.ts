import crypto from "crypto";
import { NextResponse } from "next/server";
import { extractBearerToken, verifyAdminToken } from "@/lib/auth";
import { publishContentFile } from "@/lib/github";
import {
  ALLOWED_COMMENT_AVATARS,
  readMomentCommentsMapAsync,
  saveMomentCommentsToKv,
  setMomentCommentsMemory,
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
    };

    const momentId = (body.momentId || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const content = (body.content || "").trim();
    const rawAuthor = (body.author || "").trim();
    const replyTo = (body.replyTo || "").trim().slice(0, 24) || undefined;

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

    const token = extractBearerToken(request);
    const isAuthor = verifyAdminToken(token);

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
      ...(isAuthor ? { isAuthor: true } : {}),
    };

    const store = await readMomentCommentsMapAsync();
    const list = Array.isArray(store[momentId]) ? [...store[momentId]] : [];
    list.push(newComment);
    store[momentId] = list;
    setMomentCommentsMemory(store);
    const savedToKv = await saveMomentCommentsToKv(store);

    if (!savedToKv) {
      try {
        await publishContentFile(
          "content/moment-comments.json",
          JSON.stringify(store, null, 2) + "\n",
          `feat(moments): add comment on ${momentId} by ${author}`
        );
      } catch {
        // Fall back gracefully to in-memory store if filesystem is read-only
      }
    }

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

export async function DELETE(request: Request) {
  const token = extractBearerToken(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "需要站长口令才能删除评论哦" },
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
  setMomentCommentsMemory(store);
  const savedToKv = await saveMomentCommentsToKv(store);

  if (!savedToKv) {
    try {
      await publishContentFile(
        "content/moment-comments.json",
        JSON.stringify(store, null, 2) + "\n",
        `chore(moments): delete comment ${commentId}`
      );
    } catch {
      // ignore read-only fallback
    }
  }

  return NextResponse.json({ ok: true, comments: nextList });
}
