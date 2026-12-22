"use client";

import { useEffect, useMemo, useState } from "react";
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
import { CinemaSceneDivider } from "./CinemaSceneDivider";

const GUESTBOOK_KEY = "guestbook";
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

type NoteTone = NonNullable<MomentComment["noteTone"]>;

const TONE_OPTIONS: Array<{
  id: NoteTone;
  label: string;
  swatch: string;
  cardClass: string;
  tapeClass: string;
}> = [
  {
    id: "ice",
    label: "冰蓝",
    swatch: "bg-sky-300",
    cardClass:
      "border-sky-200/80 bg-gradient-to-br from-white/82 via-sky-50/78 to-cyan-50/65 dark:border-sky-300/25 dark:from-slate-900/72 dark:via-sky-950/55 dark:to-slate-900/65",
    tapeClass: "bg-sky-300/55 dark:bg-sky-400/35",
  },
  {
    id: "sakura",
    label: "樱粉",
    swatch: "bg-pink-300",
    cardClass:
      "border-pink-200/80 bg-gradient-to-br from-white/82 via-pink-50/72 to-rose-50/60 dark:border-pink-300/25 dark:from-slate-900/72 dark:via-pink-950/35 dark:to-slate-900/65",
    tapeClass: "bg-pink-300/55 dark:bg-pink-400/35",
  },
  {
    id: "lavender",
    label: "雾紫",
    swatch: "bg-indigo-300",
    cardClass:
      "border-indigo-200/80 bg-gradient-to-br from-white/82 via-indigo-50/72 to-violet-50/60 dark:border-indigo-300/25 dark:from-slate-900/72 dark:via-indigo-950/40 dark:to-slate-900/65",
    tapeClass: "bg-indigo-300/55 dark:bg-indigo-400/35",
  },
  {
    id: "mint",
    label: "霜青",
    swatch: "bg-teal-300",
    cardClass:
      "border-teal-200/80 bg-gradient-to-br from-white/82 via-teal-50/70 to-cyan-50/60 dark:border-teal-300/25 dark:from-slate-900/72 dark:via-teal-950/35 dark:to-slate-900/65",
    tapeClass: "bg-teal-300/55 dark:bg-teal-400/35",
  },
];

const TILTS = [
  "-rotate-[1.2deg]",
  "rotate-[1deg]",
  "-rotate-[0.6deg]",
  "rotate-[1.4deg]",
  "-rotate-[1deg]",
  "rotate-[0.5deg]",
];

const LIKED_STORAGE_KEY = "yukilog-guestbook-liked-v1";
const PROFILE_STORAGE_KEY = "yukilog-guestbook-profile-v1";

function getToneMeta(tone?: string, idx = 0) {
  return (
    TONE_OPTIONS.find((t) => t.id === tone) ||
    TONE_OPTIONS[idx % TONE_OPTIONS.length]
  );
}

export function SnowfieldGuestbook({
  initialNotes,
}: {
  initialNotes: MomentComment[];
}) {
  const [notes, setNotes] = useState<MomentComment[]>(initialNotes);
  const [author, setAuthor] = useState("");
  const [website, setWebsite] = useState("");
  const [avatar, setAvatar] = useState<string>(COMMENT_AVATARS[0]);
  const [tone, setTone] = useState<NoteTone>("ice");
  const [content, setContent] = useState("");
  const [hp, setHp] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  // Restore visitor nickname/site/avatar and liked note IDs from localStorage
  useEffect(() => {
    try {
      const savedLikes = window.localStorage.getItem(LIKED_STORAGE_KEY);
      if (savedLikes) {
        const parsed = JSON.parse(savedLikes) as Record<string, boolean>;
        if (parsed && typeof parsed === "object") setLikedIds(parsed);
      }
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
    } catch {
      // ignore storage errors
    }
  }, []);

  const orderedNotes = useMemo(() => [...notes].reverse(), [notes]);

  const showMessage = (kind: "ok" | "err", text: string) => {
    setFeedback({ kind, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      showMessage("err", "写下一句想说的话再贴上去哦~");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/moment-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          momentId: GUESTBOOK_KEY,
          author: author.trim(),
          website: website.trim(),
          avatar,
          noteTone: tone,
          content: trimmed,
          replyTo: replyTo || undefined,
          hp,
        }),
      });
      const data = (await res.json()) as {
        comments?: MomentComment[];
        pending?: boolean;
        error?: string;
      };
      if (!res.ok) {
        showMessage("err", data.error || "留言发布失败，请稍后再试");
        return;
      }

      if (Array.isArray(data.comments)) {
        setNotes(data.comments);
      }
      setContent("");
      setReplyTo(null);
      showMessage(
        "ok",
        data.pending
          ? "便签已提交！站长审核通过后就会贴上留言墙哦~"
          : "你的雪境便签已成功贴上留言墙！"
      );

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

  const handleToggleLike = async (noteId: string) => {
    const alreadyLiked = Boolean(likedIds[noteId]);
    const delta = alreadyLiked ? -1 : 1;

    // Optimistic UI update
    const nextLiked = { ...likedIds, [noteId]: !alreadyLiked };
    setLikedIds(nextLiked);
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? { ...n, likes: Math.max(0, (n.likes || 0) + delta) }
          : n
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
          momentId: GUESTBOOK_KEY,
          commentId: noteId,
          delta,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { comments?: MomentComment[] };
        if (Array.isArray(data.comments)) {
          setNotes(data.comments);
        }
      }
    } catch {
      // ignore transient errors; optimistic state remains
    }
  };

  return (
    <section id="guestbook" className="scroll-mt-24 space-y-6">
      <CinemaSceneDivider
        cut="CUT 03"
        title="GUESTBOOK WALL"
        meta={`${notes.length} NOTES · NO LOGIN NEEDED`}
        heading="雪境留言贴纸墙"
        subtitle="免登录留下一句问候、交换友链或贴一张心情便签"
      />

      {/* ==================== COMPOSER CARD ==================== */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="ice-glass-editorial relative overflow-hidden rounded-[2rem] p-5 sm:p-7"
      >
        {/* Top Pastel Accent Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        {/* Hidden honeypot against naive bots */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-sm">
              <MessageSquareHeart className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[var(--fg-primary)]">
                写一张冰晶便签
              </h3>
              <p className="text-[11px] text-[var(--fg-muted)]">
                无需登录 · 提交后经站长审核通过即会贴上留言墙
              </p>
            </div>
          </div>

          {replyTo && (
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
          )}
        </div>

        {/* Inputs Row: Nickname + Optional Site URL */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={24}
            placeholder="你的昵称（留空则叫「路过的小雪花」）"
            className="w-full rounded-xl border border-sky-300/45 bg-white/70 px-3.5 py-2.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
          />
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              maxLength={200}
              placeholder="你的小站 / B站链接（选填）"
              className="w-full rounded-xl border border-sky-300/45 bg-white/70 py-2.5 pl-9 pr-3.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
            />
          </div>
        </div>

        {/* Message Textarea */}
        <div className="mt-3">
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={400}
            placeholder="嗨～来串个门、打个卡，或者留下你的友链信息吧..."
            className="w-full resize-none rounded-2xl border border-sky-300/45 bg-white/75 p-3.5 text-sm leading-relaxed text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
          />
        </div>

        {/* Picker Bar + Submit */}
        <div className="mt-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Emoji Avatar Selector */}
            <div className="flex items-center gap-1 rounded-2xl border border-sky-300/35 bg-white/55 p-1 dark:border-sky-200/15 dark:bg-slate-900/45">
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

            {/* Sticker Paper Tone Selector */}
            <div className="flex items-center gap-1.5 rounded-2xl border border-sky-300/35 bg-white/55 px-2.5 py-1.5 dark:border-sky-200/15 dark:bg-slate-900/45">
              <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                便签色
              </span>
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTone(opt.id)}
                  title={opt.label}
                  aria-label={`便签颜色：${opt.label}`}
                  className={`h-4 w-4 rounded-full transition ${opt.swatch} ${
                    tone === opt.id
                      ? "scale-115 ring-2 ring-sky-600/70 ring-offset-1 dark:ring-white/80 dark:ring-offset-slate-900"
                      : "opacity-65 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              {content.length} / 400
            </span>
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>贴上留言墙</span>
            </button>
          </div>
        </div>

        {feedback && (
          <p
            className={`mt-3 text-xs font-semibold ${
              feedback.kind === "ok"
                ? "text-emerald-600 dark:text-emerald-300"
                : "text-rose-600 dark:text-rose-300"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </form>

      {/* ==================== STICKER WALL GRID ==================== */}
      {orderedNotes.length === 0 ? (
        <div className="ice-glass flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <Snowflake className="h-8 w-8 animate-spin-slow text-sky-400/75" />
          <p className="mt-3 text-sm font-bold text-[var(--fg-primary)]">
            留言墙还没有第一张便签
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            快来贴上第一张雪境贴纸，留个爪印吧！
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {orderedNotes.map((note, idx) => {
            const toneMeta = getToneMeta(note.noteTone, idx);
            const liked = Boolean(likedIds[note.id]);
            const tilt = TILTS[idx % TILTS.length];

            return (
              <article
                key={note.id}
                className={`group relative flex flex-col justify-between rounded-2xl border p-5 pt-6 shadow-[0_14px_34px_-16px_rgba(12,74,110,0.22)] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-10 hover:-translate-y-1 hover:rotate-0 hover:shadow-[0_20px_42px_-16px_rgba(14,165,233,0.32)] ${toneMeta.cardClass} ${tilt}`}
              >
                {/* Frosted Washi Tape Strip at Top Center */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 rounded-sm backdrop-blur-sm ${toneMeta.tapeClass}`}
                />

                <div>
                  {/* Sticker Header: Avatar + Author + Author Crown / Site Link */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-base shadow-sm dark:border-sky-200/20 dark:bg-slate-900/65">
                        {note.avatar || "🐾"}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-extrabold text-[var(--fg-primary)]">
                            {note.author}
                          </span>
                          {note.isAuthor && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                              <Crown className="h-2.5 w-2.5" />
                              站长
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                          {note.createdAt}
                        </p>
                      </div>
                    </div>

                    {note.website && (
                      <a
                        href={note.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`访问 ${note.author} 的小站`}
                        aria-label={`访问 ${note.author} 的小站`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-300/40 bg-white/60 text-sky-600 transition hover:border-sky-400 hover:bg-sky-500/15 dark:border-sky-200/20 dark:bg-slate-900/50 dark:text-sky-300"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Reply Tag */}
                  {note.replyTo && (
                    <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                      <CornerDownRight className="h-2.5 w-2.5" />
                      <span>回复 @{note.replyTo}</span>
                    </div>
                  )}

                  {/* Note Body */}
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--fg-primary)]">
                    {note.content}
                  </p>
                </div>

                {/* Sticker Footer: Like + Reply */}
                <div className="mt-4 flex items-center justify-between border-t border-sky-900/10 pt-3 text-[11px] dark:border-sky-200/12">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike(note.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition active:scale-95 ${
                      liked
                        ? "bg-pink-500/15 text-pink-600 dark:text-pink-300"
                        : "text-[var(--fg-muted)] hover:bg-white/60 hover:text-pink-500 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`}
                    />
                    <span className="font-mono">{note.likes || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(note.author);
                      document
                        .getElementById("guestbook")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-[var(--fg-muted)] transition hover:bg-white/60 hover:text-sky-700 dark:hover:bg-slate-800/60 dark:hover:text-sky-200"
                  >
                    <CornerDownRight className="h-3 w-3" />
                    <span>回复</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
