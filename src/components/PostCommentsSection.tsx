"use client";

import { useEffect, useRef, useState } from "react";
import {
  CornerDownRight,
  Crown,
  ExternalLink,
  Heart,
  Link2,
  Loader2,
  MessageSquareHeart,
  Send,
  Snowflake,
  X,
} from "lucide-react";
import type { MomentComment } from "@/lib/moment-comments";

const COMMENT_AVATARS = [
  "🐾",
  "❄️",
  "🌸",
  "🐱",
  "✨",
  "🎮",
  "🍓",
  "☕",
] as const;

const PROFILE_STORAGE_KEY = "yukilog-guestbook-profile-v1";
const LIKED_STORAGE_KEY = "yukilog-post-comments-liked-v1";

export function PostCommentsSection({
  slug,
  postTitle,
  initialComments,
}: {
  slug: string;
  postTitle: string;
  initialComments: MomentComment[];
}) {
  const threadKey = `post-${slug}`.replace(/[^a-zA-Z0-9_-]/g, "");
  const [comments, setComments] = useState<MomentComment[]>(initialComments);
  const [author, setAuthor] = useState("");
  const [website, setWebsite] = useState("");
  const [avatar, setAvatar] = useState<string>(COMMENT_AVATARS[0]);
  const [content, setContent] = useState("");
  const [hp, setHp] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync saved visitor profile & liked IDs from localStorage
  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedProfile) {
        const p = JSON.parse(savedProfile) as {
          author?: string;
          website?: string;
          avatar?: string;
        };
        if (p.author) setAuthor(p.author);
        if (p.website) setWebsite(p.website);
        if (
          p.avatar &&
          COMMENT_AVATARS.includes(
            p.avatar as (typeof COMMENT_AVATARS)[number]
          )
        ) {
          setAvatar(p.avatar);
        }
      }
      const savedLikes = window.localStorage.getItem(LIKED_STORAGE_KEY);
      if (savedLikes) {
        const parsed = JSON.parse(savedLikes) as Record<string, boolean>;
        if (parsed && typeof parsed === "object") setLikedIds(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const showMessage = (kind: "ok" | "err", text: string) => {
    setFeedback({ kind, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/moment-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          momentId: threadKey,
          author: author.trim(),
          website: website.trim(),
          avatar,
          content: trimmed,
          replyTo: replyTo || undefined,
          hp,
        }),
      });
      const data = (await res.json()) as {
        comments?: MomentComment[];
        error?: string;
      };
      if (!res.ok) {
        showMessage("err", data.error || "评论发布失败，请稍后再试");
        return;
      }

      if (Array.isArray(data.comments)) {
        setComments(data.comments);
      }
      setContent("");
      setReplyTo(null);
      showMessage("ok", "评论已发布！");

      try {
        window.localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify({
            author: author.trim(),
            website: website.trim(),
            avatar,
          })
        );
      } catch {
        // ignore
      }
    } catch {
      showMessage("err", "网络开小差啦，请重试一次");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (commentId: string) => {
    const alreadyLiked = Boolean(likedIds[commentId]);
    const delta = alreadyLiked ? -1 : 1;

    const nextLiked = { ...likedIds, [commentId]: !alreadyLiked };
    setLikedIds(nextLiked);
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, likes: Math.max(0, (c.likes || 0) + delta) }
          : c
      )
    );
    try {
      window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(nextLiked));
    } catch {
      // ignore
    }

    try {
      const res = await fetch("/api/moment-comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          momentId: threadKey,
          commentId,
          delta,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { comments?: MomentComment[] };
        if (Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      }
    } catch {
      // keep optimistic update
    }
  };

  return (
    <section
      id="post-comments"
      aria-label={`《${postTitle}》评论区`}
      className="ice-glass relative mt-8 overflow-hidden rounded-[2rem] border border-white/60 p-6 shadow-[0_18px_50px_-18px_rgba(14,165,233,0.22)] sm:p-8 dark:border-sky-300/25"
    >
      {/* Top Pastel Ice-to-Sakura Hairline Ribbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
      />

      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-400 text-white shadow-sm">
            <MessageSquareHeart className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                文章评论区
              </h2>
              <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-200">
                {comments.length} 条评论
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              免登录直发 · 欢迎交流想法、提问或留个爪印
            </p>
          </div>
        </div>
      </div>

      {/* Composer Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl border border-sky-300/35 bg-white/55 p-4 backdrop-blur-sm sm:p-5 dark:border-sky-200/18 dark:bg-slate-900/45"
      >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />

        {replyTo && (
          <div className="mb-3 flex items-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/50 bg-sky-500/12 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-200">
              <CornerDownRight className="h-3 w-3" />
              <span>回复 @{replyTo}</span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="取消回复"
                className="ml-0.5 rounded-full p-0.5 hover:bg-sky-500/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={24}
            placeholder="你的昵称（留空则叫「路过的小雪花」）"
            className="w-full rounded-xl border border-sky-300/45 bg-white/75 px-3.5 py-2 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-950/50"
          />
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              maxLength={200}
              placeholder="你的小站 / B站链接（选填）"
              className="w-full rounded-xl border border-sky-300/45 bg-white/75 py-2 pl-9 pr-3.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-950/50"
            />
          </div>
        </div>

        <textarea
          ref={textareaRef}
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={400}
          placeholder={
            replyTo
              ? `回复 @${replyTo}...`
              : "写下你的读后感、技术交流或小吐槽...（Ctrl+Enter 快速发布）"
          }
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void handleSubmit(e);
            }
          }}
          className="mt-3 w-full resize-none rounded-2xl border border-sky-300/45 bg-white/80 p-3.5 text-sm leading-relaxed text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-950/50"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-2xl border border-sky-300/35 bg-white/60 p-1 dark:border-sky-200/15 dark:bg-slate-950/40">
            {COMMENT_AVATARS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setAvatar(em)}
                aria-label={`选择头像 ${em}`}
                className={`flex h-7 w-7 items-center justify-center rounded-xl text-sm transition ${
                  avatar === em
                    ? "scale-110 bg-sky-500/20 ring-1 ring-sky-400/70"
                    : "opacity-70 hover:bg-sky-500/10 hover:opacity-100"
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              {content.length} / 400
            </span>
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>发表评论</span>
            </button>
          </div>
        </div>

        {feedback && (
          <p
            className={`mt-2.5 text-xs font-semibold ${
              feedback.kind === "ok"
                ? "text-emerald-600 dark:text-emerald-300"
                : "text-rose-600 dark:text-rose-300"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </form>

      {/* Comments Thread */}
      <div className="mt-6 space-y-3.5">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-300/25 bg-white/35 py-10 text-center dark:border-sky-200/12 dark:bg-slate-900/30">
            <Snowflake className="h-6 w-6 animate-spin-slow text-sky-400/70" />
            <p className="mt-2.5 text-xs font-semibold text-[var(--fg-secondary)]">
              还没有小伙伴评论呢，来抢第一个沙发吧～
            </p>
          </div>
        ) : (
          comments.map((c) => {
            const liked = Boolean(likedIds[c.id]);
            return (
              <article
                key={c.id}
                className="rounded-2xl border border-sky-300/30 bg-white/55 p-4 transition hover:border-sky-400/55 dark:border-sky-200/15 dark:bg-slate-900/45"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-white/80 text-base shadow-sm dark:border-sky-200/20 dark:bg-slate-900/70">
                      {c.avatar || "🐾"}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-extrabold text-[var(--fg-primary)]">
                          {c.author}
                        </span>
                        {c.isAuthor && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                            <Crown className="h-2.5 w-2.5" />
                            站长
                          </span>
                        )}
                        {c.replyTo && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                            <CornerDownRight className="h-2.5 w-2.5" />@
                            {c.replyTo}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                        {c.createdAt}
                      </p>
                    </div>
                  </div>

                  {c.website && (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`访问 ${c.author} 的小站`}
                      aria-label={`访问 ${c.author} 的小站`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-300/40 bg-white/60 text-sky-600 transition hover:border-sky-400 hover:bg-sky-500/15 dark:border-sky-200/20 dark:bg-slate-900/50 dark:text-sky-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--fg-primary)]">
                  {c.content}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-sky-900/8 pt-2.5 text-[11px] dark:border-sky-200/10">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike(c.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition active:scale-95 ${
                      liked
                        ? "bg-pink-500/15 text-pink-600 dark:text-pink-300"
                        : "text-[var(--fg-muted)] hover:bg-white/70 hover:text-pink-500 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`}
                    />
                    <span className="font-mono">{c.likes || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(c.author);
                      textareaRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-[var(--fg-muted)] transition hover:bg-white/70 hover:text-sky-700 dark:hover:bg-slate-800/60 dark:hover:text-sky-200"
                  >
                    <CornerDownRight className="h-3 w-3" />
                    <span>回复</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
