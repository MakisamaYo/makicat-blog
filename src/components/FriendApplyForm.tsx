"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  Send,
  Sparkles,
  Tag,
  UserPlus,
} from "lucide-react";
import { CinemaSceneDivider } from "./CinemaSceneDivider";

const DEFAULT_PREVIEW_AVATAR = "/images/avatar-maki.jpg";

function extractPreviewHost(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "your-site.example";
  try {
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    return new URL(candidate).hostname.replace(/^www\./i, "");
  } catch {
    return trimmed.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0] || "your-site.example";
  }
}

export function FriendApplyForm() {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [avatar, setAvatar] = useState("");
  const [tag, setTag] = useState("");
  const [desc, setDesc] = useState("");
  const [hp, setHp] = useState("");
  const [avatarError, setAvatarError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const previewAvatarSrc =
    !avatarError &&
    avatar.trim() &&
    (/^https?:\/\//i.test(avatar.trim()) ||
      avatar.trim().startsWith("/images/") ||
      avatar.trim().startsWith("/uploads/"))
      ? avatar.trim()
      : DEFAULT_PREVIEW_AVATAR;

  const canSubmit = Boolean(name.trim() && url.trim() && desc.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedback({ kind: "err", text: "请先填写你的站点名称~" });
      return;
    }
    if (!url.trim()) {
      setFeedback({ kind: "err", text: "请填写你的站点链接（如 https://example.com）~" });
      return;
    }
    if (!desc.trim()) {
      setFeedback({ kind: "err", text: "请填写一句话站点简介~" });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/friend-apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          url: url.trim(),
          avatar: avatar.trim(),
          tag: tag.trim(),
          desc: desc.trim(),
          hp,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          kind: "err",
          text: data.error || "友链申请提交失败，请稍后重试",
        });
        return;
      }

      setName("");
      setUrl("");
      setAvatar("");
      setTag("");
      setDesc("");
      setAvatarError(false);
      setFeedback({
        kind: "ok",
        text:
          data.message ||
          "友链申请已收到！站长审核通过后会直接变成友链展示在上方冰晶友链墙~",
      });
    } catch {
      setFeedback({ kind: "err", text: "网络开小差啦，请重试一次" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="friend-apply" className="scroll-mt-24 space-y-5">
      <CinemaSceneDivider
        cut="CUT 02"
        title="FRIEND APPLICATION"
        meta="DIRECT TO FRIENDS WALL · NO LOGIN NEEDED"
        heading="申请加入友链"
        subtitle="按下方友链格式填写站点信息，站长审核通过后将直接上架冰晶友链墙"
      />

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

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-sm">
              <UserPlus className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[var(--fg-primary)]">
                自助提交友链信息
              </h3>
              <p className="text-[11px] text-[var(--fg-muted)]">
                无需登录 · 按标准友链格式填写，站长后台一键通过即直接成为友链
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/45 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-sky-700 dark:border-sky-300/25 dark:text-sky-200">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>站长通过审核之后你的小站就可以显示啦~</span>
          </span>
        </div>

        {/* Friend Link Standard Fields */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]">
              站点名称 <span className="text-rose-500">*</span>
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={36}
              placeholder="例如：Maki Cat の小破站"
              className="w-full rounded-xl border border-sky-300/45 bg-white/75 px-3.5 py-2.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]">
              站点链接 <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                maxLength={240}
                placeholder="https://your-site.com"
                className="w-full rounded-xl border border-sky-300/45 bg-white/75 py-2.5 pl-9 pr-3.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]">
              头像链接（选填）
            </label>
            <div className="relative">
              <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                value={avatar}
                onChange={(e) => {
                  setAvatar(e.target.value);
                  setAvatarError(false);
                }}
                maxLength={320}
                placeholder="https://your-site.com/avatar.jpg（留空用默认头像）"
                className="w-full rounded-xl border border-sky-300/45 bg-white/75 py-2.5 pl-9 pr-3.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]">
              站点标签（选填）
            </label>
            <div className="relative">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                maxLength={18}
                placeholder="例如：二次元 / 技术博客 / 日常随笔"
                className="w-full rounded-xl border border-sky-300/45 bg-white/75 py-2.5 pl-9 pr-3.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
              />
            </div>
          </div>
        </div>

        {/* One-line Description */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--fg-secondary)]">
              一句话简介 <span className="text-rose-500">*</span>
            </label>
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              {desc.length} / 120
            </span>
          </div>
          <textarea
            required
            rows={2}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            maxLength={120}
            placeholder="用一句话介绍你的小站，审核通过后将展示在冰晶友链卡片上..."
            className="w-full resize-none rounded-2xl border border-sky-300/45 bg-white/75 p-3.5 text-sm leading-relaxed text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:border-sky-200/20 dark:bg-slate-900/55"
          />
        </div>

        {/* Live Friend Card Preview */}
        <div className="mt-4 rounded-2xl border border-sky-300/35 bg-white/45 p-3.5 dark:border-sky-200/18 dark:bg-slate-900/45">
          <p className="mb-2.5 text-[11px] font-bold tracking-wide text-[var(--fg-muted)]">
            友链卡片实时预览
          </p>
          <div className="relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-white/70 bg-white/70 p-3.5 pl-4 shadow-sm dark:border-sky-200/18 dark:bg-slate-900/65">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-sky-400 via-cyan-300 to-sky-300/60"
            />
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-sky-200/80 bg-white/80 shadow-sm dark:border-sky-300/30">
              <img
                src={previewAvatarSrc}
                alt={name.trim() || "友链预览头像"}
                onError={() => setAvatarError(true)}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-extrabold text-[var(--fg-primary)]">
                  {name.trim() || "你的站点名称"}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-300/35 bg-white/60 px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)] dark:border-sky-200/15 dark:bg-slate-900/55">
                  <span>访问</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </div>
              <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                {desc.trim() || "这里会显示你填写的一句话站点简介"}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-sky-300/45 bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:border-sky-300/30 dark:text-sky-200">
                  {tag.trim() || "友链"}
                </span>
                <span className="truncate font-mono text-[10px] text-[var(--fg-muted)]">
                  {extractPreviewHost(url)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions & Feedback */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-[var(--fg-muted)]">
            建议先将本站加入你的友链页面，可在下方「交换友链名片」一键复制本站信息
          </p>
          <button
            type="submit"
            disabled={submitting || !canSubmit}
            className="ice-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>{submitting ? "正在提交..." : "提交友链申请"}</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-3.5 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              feedback.kind === "ok"
                ? "border-emerald-400/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200"
                : "border-rose-400/45 bg-rose-500/12 text-rose-600 dark:text-rose-300"
            }`}
          >
            {feedback.kind === "ok" && (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </form>
    </section>
  );
}
