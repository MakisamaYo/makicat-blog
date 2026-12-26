import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { checkRateLimit, getClientRateLimitKey } from "@/lib/rate-limit";
import {
  ALLOWED_COMMENT_AVATARS,
  ALLOWED_NOTE_TONES,
  filterApprovedCommentsMap,
  isCommentApproved,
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
  const includePending =
    searchParams.get("includePending") === "1" && verifyAdminRequest(request);
  const rawAll = await readMomentCommentsMapAsync();
  const all = includePending ? rawAll : filterApprovedCommentsMap(rawAll);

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

    const momentId = (body.momentId || "")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 64);
    const content = (body.content || "").trim();
    const rawAuthor = (body.author || "").trim();
    const replyTo = (body.replyTo || "").trim().slice(0, 24) || undefined;

    const rawWebsite = (body.website || "").trim().slice(0, 200);
    let safeWebsite: string | undefined = undefined;
    if (rawWebsite) {
      let candidate = "";
      if (/^https?:\/\//i.test(rawWebsite)) {
        candidate = rawWebsite;
      } else if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(rawWebsite)) {
        candidate = `https://${rawWebsite}`;
      }
      if (candidate) {
        try {
          const parsed = new URL(candidate);
          if (
            (parsed.protocol === "http:" || parsed.protocol === "https:") &&
            parsed.hostname.includes(".")
          ) {
            safeWebsite = parsed.toString();
          }
        } catch {
          safeWebsite = undefined;
        }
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
    if (!isAuthor) {
      const clientKey = getClientRateLimitKey(request);
      const ipLimit = checkRateLimit(
        "comment-post-ip",
        clientKey,
        6,
        10 * 60 * 1000
      );
      if (!ipLimit.allowed) {
        return NextResponse.json(
          { error: "留言太快啦，请稍等几分钟再发哦" },
          {
            status: 429,
            headers: { "Retry-After": String(ipLimit.retryAfterSec) },
          }
        );
      }
      const globalLimit = checkRateLimit(
        "comment-post-global",
        "all",
        30,
        60 * 1000
      );
      if (!globalLimit.allowed) {
        return NextResponse.json(
          { error: "当前留言人数较多，请稍后再试" },
          {
            status: 429,
            headers: { "Retry-After": String(globalLimit.retryAfterSec) },
          }
        );
      }
    }

    const isPostComment = momentId.startsWith("post-");
    const needsModeration = !isAuthor && !isPostComment;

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
      status: needsModeration ? "pending" : "approved",
      ...(replyTo ? { replyTo } : {}),
      ...(safeWebsite ? { website: safeWebsite } : {}),
      ...(noteTone ? { noteTone } : {}),
      ...(momentId === "guestbook" || isPostComment ? { likes: 0 } : {}),
      ...(isAuthor ? { isAuthor: true } : {}),
    };

    const store = await readMomentCommentsMapAsync();
    const list = Array.isArray(store[momentId]) ? [...store[momentId]] : [];
    if (!isAuthor && list.length >= 300) {
      return NextResponse.json(
        { error: "该条内容留言数量已达上限" },
        { status: 429 }
      );
    }
    list.push(newComment);
    store[momentId] = list;

    await saveMomentCommentsAsync(
      store,
      `feat(comments): add ${needsModeration ? "pending" : "approved"} comment on ${momentId} by ${author}`
    );

    if (!needsModeration) {
      revalidatePath("/friends");
      revalidatePath("/moments");
      if (isPostComment) {
        revalidatePath("/posts", "layout");
      }
    }

    return NextResponse.json(
      {
        comment: newComment,
        pending: needsModeration,
        comments: list.filter(isCommentApproved),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const clientKey = getClientRateLimitKey(request);
    const likeLimit = checkRateLimit(
      "comment-like-ip",
      clientKey,
      30,
      5 * 60 * 1000
    );
    if (!likeLimit.allowed) {
      return NextResponse.json(
        { error: "操作过于频繁，请稍后再试" },
        {
          status: 429,
          headers: { "Retry-After": String(likeLimit.retryAfterSec) },
        }
      );
    }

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
    if (idx < 0 || !isCommentApproved(list[idx])) {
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
      comments: list.filter(isCommentApproved),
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
