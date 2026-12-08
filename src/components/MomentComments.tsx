"use client";

import { useEffect, useRef, useState } from "react";
import { CornerDownRight, Crown, Send, Trash2, X } from "lucide-react";
import type { MomentComment } from "@/lib/moment-comments";

const AVATAR_CHOICES = ["🐾", "❄️", "🌸", "🐱", "✨", "🎮", "🍓", "☕"] as const;
const QUICK_KAOMOJI = [
  "(｡•̀ᴗ-)✧",
  "贴贴~",
  "太可爱啦！",
  "❄️",
  "🐾",
  "🌸",
  "✨",
];

const NICKNAME_KEY = "yukilog-commenter-name";
const AVATAR_KEY = "yukilog-commenter-avatar";

export function MomentComments({
  momentId,
  comments,
  onCommentsChange,
}: {
  momentId: string;
  comments: MomentComment[];
  onCommentsChange: (next: MomentComment[]) => void;
}) {
  const [author, setAuthor] = useState("");
  const [avatar, setAvatar] = useState<string>("🐾");
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Remember commenter nickname & sticker avatar across visits
  useEffect(() => {
    try {
      const savedName = localStorage.getItem(NICKNAME_KEY);
      const savedAvatar = localStorage.getItem(AVATAR_KEY);
      if (savedName) setAuthor(savedName);
      if (savedAvatar && AVATAR_CHOICES.includes(savedAvatar as (typeof AVATAR_CHOICES)[number])) {
        setAvatar(savedAvatar);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const savedAuthor = author.trim();
      try {
        if (savedAuthor) localStorage.setItem(NICKNAME_KEY, savedAuthor);
        localStorage.setItem(AVATAR_KEY, avatar);
      } catch {
        // ignore storage errors
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      try {
        const studioToken =
          localStorage.getItem("yukilog-studio-token-v2") ||
          sessionStorage.getItem("yukilog-studio-token-v2") ||
          localStorage.getItem("yukilog-studio-token");
        if (studioToken) headers["x-studio-token"] = studioToken;
      } catch {
        // ignore
      }

      const res = await fetch("/api/moment-comments", {
        method: "POST",
        headers,
        body: JSON.stringify({
          momentId,
          author: savedAuthor || "路过的小雪花",
          avatar,
          content: trimmed,
          replyTo: replyTo || undefined,
        }),
      });

      const data = (await res.json()) as {
        comments?: MomentComment[];
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "发送失败，请稍后再试");
        return;
      }

      if (Array.isArray(data.comments)) {
        onCommentsChange(data.comments);
      }
      setContent("");
      setReplyTo(null);
    } catch {
      setError("网络似乎开小差了，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    let token = "";
    try {
      token = localStorage.getItem("yukilog-studio-token") || "";
    } catch {
      // ignore
    }

    if (!token) {
      const entered = window.prompt("请输入站长管理口令以删除该评论：");
      if (!entered) return;
      token = entered.trim();
    }

    setDeletingId(commentId);
    setError(null);

    try {
      const res = await fetch(
        `/api/moment-comments?momentId=${encodeURIComponent(momentId)}&commentId=${encodeURIComponent(commentId)}`,
        {
          method: "DELETE",
          headers: { "x-studio-token": token },
        }
      );
      const data = (await res.json()) as {
        comments?: MomentComment[];
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "删除失败，口令可能不正确哦");
        return;
      }

      try {
        localStorage.setItem("yukilog-studio-token", token);
      } catch {
        // ignore
      }

      if (Array.isArray(data.comments)) {
        onCommentsChange(data.comments);
      }
    } catch {
      setError("删除请求失败");
    } finally {
      setDeletingId(null);
    }
  };

  const startReply = (targetAuthor: string) => {
    setReplyTo(targetAuthor);
    inputRef.current?.focus();
  };

  const insertSnippet = (snippet: string) => {
    setContent((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${snippet}`);
    inputRef.current?.focus();
  };

  return (
    <div className="mt-4 rounded-2xl border border-sky-300/30 bg-white/40 p-3.5 backdrop-blur-md sm:p-4 dark:bg-slate-950/35">
      {/* Existing Comments List */}
      {comments.length === 0 ? (
        <p className="pb-3 text-center text-xs text-[var(--fg-muted)]">
          ❄️ 还没有小伙伴留言呢，来抢第一个软萌沙发吧 🐾
        </p>
      ) : (
        <div className="mb-3.5 space-y-2.5">
          {comments.map((c) => (
            <div
              key={c.id}
              className="group/comment flex items-start gap-2.5 rounded-2xl border border-white/55 bg-white/55 px-3 py-2.5 transition hover:border-sky-300/60 dark:border-sky-300/15 dark:bg-slate-900/50"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400/20 via-cyan-300/20 to-pink-300/25 text-base shadow-sm"
              >
                {c.avatar || "🐾"}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--fg-primary)]">
                      {c.author}
                    </span>
                    {c.isAuthor && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400/25 to-pink-400/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        <Crown className="h-2.5 w-2.5" />
                        站长
                      </span>
                    )}
                    {c.replyTo && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
                        <CornerDownRight className="h-2.5 w-2.5" />
                        @{c.replyTo}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <time className="font-mono text-[10px] text-[var(--fg-muted)]">
                      {c.createdAt}
                    </time>
                    <button
                      type="button"
                      onClick={() => startReply(c.author)}
                      className="text-[11px] font-medium text-sky-600 transition hover:text-pink-500 dark:text-sky-300"
                    >
                      回复
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(c.id)}
                      disabled={deletingId === c.id}
                      title="站长删除评论"
                      aria-label="删除评论"
                      className="rounded p-0.5 text-[var(--fg-muted)] opacity-0 transition hover:text-rose-500 group-hover/comment:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--fg-secondary)] sm:text-[13px]">
                  {c.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cute Inline Comment Composer */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-2.5 border-t border-sky-300/25 pt-3"
      >
        {/* Reply banner */}
        {replyTo && (
          <div className="flex items-center justify-between rounded-xl bg-pink-400/12 px-3 py-1 text-[11px] font-semibold text-pink-600 dark:text-pink-300">
            <span>正在回复 @{replyTo}</span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="inline-flex items-center gap-0.5 hover:underline"
            >
              取消 <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Nickname + Cute Avatar Sticker Picker */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={24}
            placeholder="你的昵称（默认：路过的小雪花）"
            aria-label="评论昵称"
            className="w-full rounded-xl border border-sky-300/40 bg-white/70 px-3 py-1.5 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none sm:w-52 dark:bg-slate-900/55"
          />

          <div className="flex flex-wrap items-center gap-1">
            {AVATAR_CHOICES.map((emo) => (
              <button
                key={emo}
                type="button"
                onClick={() => setAvatar(emo)}
                aria-label={`选择头像 ${emo}`}
                className={`flex h-7 w-7 items-center justify-center rounded-xl text-sm transition ${
                  avatar === emo
                    ? "scale-105 bg-gradient-to-br from-sky-400/35 to-pink-400/35 ring-2 ring-sky-400/70"
                    : "bg-white/50 hover:bg-sky-500/15 dark:bg-slate-900/45"
                }`}
              >
                {emo}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea */}
        <textarea
          ref={inputRef}
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={400}
          placeholder={
            replyTo
              ? `回复 @${replyTo} 一句温暖的话吧...`
              : "写下你的想法、吐槽或贴贴留言... 🐾"
          }
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void handleSubmit(e);
            }
          }}
          className="w-full resize-none rounded-2xl border border-sky-300/40 bg-white/75 px-3.5 py-2 text-xs leading-relaxed text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none sm:text-[13px] dark:bg-slate-900/55"
        />

        {/* Quick Kaomoji + Submit Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {QUICK_KAOMOJI.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => insertSnippet(k)}
                className="rounded-full border border-sky-300/30 bg-white/55 px-2 py-0.5 text-[11px] text-[var(--fg-secondary)] transition hover:border-pink-300 hover:bg-pink-400/12 hover:text-[var(--fg-primary)] dark:bg-slate-900/45"
              >
                {k}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] text-[var(--fg-muted)]">
              {content.length}/400
            </span>
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? "发送中..." : "发送评论"}</span>
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-500">{error}</p>
        )}
      </form>
    </div>
  );
}
