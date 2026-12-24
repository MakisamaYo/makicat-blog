"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock3,
  Copy,
  Gamepad2,
  MapPin,
  Snowflake,
  Sparkles,
  Tv,
  X,
} from "lucide-react";
import type { GameUidEntry } from "@/lib/site-settings";
import { BilibiliTvIcon } from "./BilibiliTvIcon";
import { HeroKittyTitle } from "./HeroKittyTitle";
import { HomeBackdropPrism } from "./HomeBackdropPrism";
import { InteractiveAvatar } from "./InteractiveAvatar";

interface HomeTheaterHeroProps {
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorLocation: string;
  authorBio: string;
  authorMood: string;
  tagline: string;
  bilibiliUrl: string;
  stats: {
    postCount: number;
    momentCount: number;
    acgCount: number;
    totalWords: number;
  };
  gameUids: GameUidEntry[];
}

const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

interface ClockSnap {
  timeStr: string;
  dateStr: string;
  dayProgress: number;
}

function computeClock(d: Date): ClockSnap {
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  return {
    timeStr: `${pad2(h)}:${pad2(m)}:${pad2(s)}`,
    dateStr: `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${WEEKDAYS[d.getDay()] || ""}`,
    dayProgress: Math.min(100, Math.max(0, ((h * 3600 + m * 60 + s) / 86400) * 100)),
  };
}

export function HomeTheaterHero({
  authorName,
  authorHandle,
  authorRole,
  authorLocation,
  authorBio,
  authorMood,
  tagline,
  bilibiliUrl,
  stats,
  gameUids,
}: HomeTheaterHeroProps) {
  const [clock, setClock] = useState<ClockSnap | null>(null);
  const [mounted, setMounted] = useState(false);
  const [uidModalOpen, setUidModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const tick = () => setClock(computeClock(new Date()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!uidModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUidModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [uidModalOpen]);

  const handleCopyUid = async (entry: GameUidEntry) => {
    try {
      await navigator.clipboard.writeText(entry.uid);
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === entry.id ? null : curr));
      }, 1600);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = entry.uid;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopiedId(entry.id);
        window.setTimeout(() => {
          setCopiedId((curr) => (curr === entry.id ? null : curr));
        }, 1600);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const scrollToFeatured = () => {
    const el = document.getElementById("scene-featured");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section
        id="scene-hero"
        className="relative flex min-h-[clamp(440px,calc(100svh-15rem),780px)] scroll-mt-28 flex-col justify-between pb-2 [@media(min-height:980px)]:min-h-[clamp(520px,calc(100svh-10.5rem),780px)]"
      >
        {/* 1) Top Row: Crisp Ice-Frosted Mood Pill + Vertical Anime Poster Poetry (Strictly flush with Navbar) */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/65 bg-white/62 px-3.5 py-1.5 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur-md dark:border-sky-200/22 dark:bg-slate-900/58 dark:text-sky-100">
              <Snowflake className="h-3.5 w-3.5 animate-spin-slow text-sky-500 dark:text-cyan-300" />
              <span>{authorMood}</span>
            </div>
            <span className="hidden font-mono text-[10px] font-bold tracking-[0.22em] text-slate-800/80 drop-shadow-[0_1px_10px_rgba(255,255,255,0.92)] sm:inline dark:text-sky-200/85 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.92)]">
              EP.01 // SNOWFIELD ARCHIVE
            </span>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 hidden shrink-0 flex-col items-end gap-3 sm:flex"
          >
            <div className="flex items-start gap-2.5">
              <span
                style={{ writingMode: "vertical-rl" }}
                className="text-[12px] font-semibold tracking-[0.34em] text-slate-800/85 drop-shadow-[0_2px_12px_rgba(255,255,255,0.95)] dark:text-sky-100/85 dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.92)]"
              >
                雪の降る、青い時間。
              </span>
              <span className="mt-1 h-24 w-[1px] bg-gradient-to-b from-sky-400/85 via-cyan-300/65 to-transparent" />
            </div>
            <span className="font-mono text-[9.5px] font-bold tracking-[0.22em] text-slate-700/75 drop-shadow-[0_1px_6px_rgba(255,255,255,0.9)] dark:text-sky-200/75 dark:drop-shadow-[0_1px_6px_rgba(2,8,23,0.92)]">
              35°41&apos;N · BLUE HOUR
            </span>
          </div>
        </div>

        {/* 2) Open Center Wallpaper Canvas */}
        <div className="min-h-[28px] flex-1 sm:min-h-[40px] [@media(min-height:850px)]:min-h-[68px] [@media(min-height:980px)]:min-h-[160px]" />

        {/* 3) Unified Lower-Stage Borderless 2-Zone Editorial Composition (100% flush with Navbar) */}
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Zone (7 cols): Borderless Title + Tagline + Primary CTAs + Inline Scroll Cue */}
          <div className="relative lg:col-span-7">
            {/* Whisper-soft borderless readability veil (zero box, zero border) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10 rounded-full bg-white/44 blur-3xl dark:bg-slate-950/56"
            />

            <HeroKittyTitle variant="theater" />

            <p className="mt-4 max-w-xl text-pretty text-sm font-medium leading-relaxed text-slate-800/95 drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)] sm:text-[15px] dark:text-sky-50/90 dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.88)]">
              {tagline}。这里收纳着我的日常散步、架构随笔、二次元番剧与冬夜歌单，每一页都覆着一层清透的雪花冰晶记录~
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/posts"
                className="ice-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(14,165,233,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <BookOpen className="h-4 w-4" />
                <span>探索文章馆</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/moments"
                className="inline-flex items-center gap-2 rounded-xl border border-white/60 bg-white/50 px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sky-400/75 hover:bg-white/78 active:scale-[0.98] dark:border-sky-200/20 dark:bg-slate-900/50 dark:text-sky-100 dark:hover:bg-slate-900/75"
              >
                <Sparkles className="h-4 w-4 text-sky-500 dark:text-cyan-300" />
                <span>生活碎碎念</span>
              </Link>

              <Link
                href="/acg"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/48 bg-white/38 px-3.5 py-2.5 text-sm font-semibold text-sky-900 backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sky-400/65 hover:bg-white/66 active:scale-[0.98] dark:border-sky-200/16 dark:bg-slate-900/38 dark:text-sky-200 dark:hover:bg-slate-900/62"
              >
                <Tv className="h-4 w-4" />
                <span>二次元角落</span>
              </Link>

              <button
                type="button"
                onClick={scrollToFeatured}
                aria-label="下滑浏览雪境精选"
                className="ml-auto hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-700/80 transition hover:bg-white/45 hover:text-sky-700 sm:inline-flex dark:text-sky-200/75 dark:hover:bg-slate-900/45 dark:hover:text-sky-100"
              >
                <span>下滑浏览</span>
                <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
              </button>
            </div>
          </div>

          {/* Right Zone (5 cols): Borderless Japanese Official-Site Editorial Profile Dossier */}
          <div className="relative lg:col-span-5">
            {/* Whisper-soft borderless optical readability veil (zero rectangular box or edge) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-8 -inset-y-8 -z-10 rounded-full bg-white/46 blur-3xl dark:bg-slate-950/60"
            />

            {/* Row 1: Micro-Editorial Hairline Header (mirrors left side's SCENE.01) */}
            <div className="mb-3.5 flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-sky-800/90 dark:text-sky-300/90">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.9)] dark:bg-sky-300" />
                <span>PROFILE // 01</span>
              </span>
              <span
                aria-hidden="true"
                className="h-[1px] flex-1 bg-gradient-to-r from-sky-500/45 via-slate-500/20 to-transparent dark:from-sky-300/40"
              />
              <button
                type="button"
                onClick={() => setUidModalOpen(true)}
                aria-label="查看游戏 UID 亚克力通行证"
                title="点击查看并复制游戏 UID 名片"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/65 bg-white/55 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-sky-800 shadow-sm backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/80 hover:bg-white/85 active:scale-95 dark:border-sky-200/22 dark:bg-slate-900/55 dark:text-sky-200 dark:hover:bg-slate-900/80"
              >
                <Gamepad2 className="h-3 w-3 text-sky-500 dark:text-cyan-300" />
                <span>UID</span>
                <ArrowUpRight className="h-2.5 w-2.5 opacity-75" />
              </button>
            </div>

            {/* Row 2: Borderless Identity Lockup */}
            <div className="flex items-center gap-4">
              <InteractiveAvatar size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="text-2xl font-black tracking-tight text-slate-900 drop-shadow-[0_2px_14px_rgba(255,255,255,0.92)] dark:text-white dark:drop-shadow-[0_2px_16px_rgba(2,8,23,0.92)]">
                    {authorName}
                  </h2>
                  <span className="font-mono text-xs font-semibold text-sky-800/90 drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)] dark:text-sky-300/90 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)]">
                    {authorHandle}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <a
                    href={bilibiliUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="访问真纪Makiovo的哔哩哔哩个人空间"
                    title="哔哩哔哩 · 真纪Makiovo 的个人空间"
                    className="group/bili inline-flex items-center gap-1.5 rounded-full border border-[#fb7299]/40 bg-white/65 px-2.5 py-0.5 text-[11px] font-semibold text-[#c92a5d] shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#fb7299]/75 hover:bg-white/88 active:scale-[0.97] dark:border-pink-400/35 dark:bg-slate-900/58 dark:text-pink-200 dark:hover:bg-slate-900/82"
                  >
                    <BilibiliTvIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover/bili:scale-110" />
                    <span>Bilibili · 真纪Makiovo</span>
                  </a>
                </div>

                <p className="mt-1.5 text-xs font-bold text-sky-900 drop-shadow-[0_1px_10px_rgba(255,255,255,0.88)] dark:text-sky-300 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)]">
                  {authorRole}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-800/90 drop-shadow-[0_1px_10px_rgba(255,255,255,0.88)] dark:text-sky-100/80 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)]">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{authorLocation}</span>
                </p>
              </div>
            </div>

            {/* Row 3: Bio Copy */}
            <p className="mt-3.5 text-pretty text-sm font-medium leading-relaxed text-slate-900/92 drop-shadow-[0_1px_12px_rgba(255,255,255,0.92)] dark:text-sky-50/92 dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.9)]">
              {authorBio}
            </p>

            {/* Row 4: Minimalist Hairline 4-Column Stats Ledger (zero box) */}
            <div className="mt-4 grid grid-cols-4 divide-x divide-slate-900/12 border-y border-slate-900/12 py-3 dark:divide-sky-200/16 dark:border-sky-200/16">
              {[
                { label: "文章", value: stats.postCount, href: "/posts" },
                { label: "瞬间", value: stats.momentCount, href: "/moments" },
                { label: "ACG", value: stats.acgCount, href: "/acg" },
                {
                  label: "千字",
                  value: (stats.totalWords / 1000).toFixed(1),
                  href: "/archive",
                },
              ].map((s) => (
                <Link
                  key={s.label}
                  href={s.href}
                  className="group py-0.5 text-center transition duration-200"
                >
                  <div className="font-mono text-lg font-bold tracking-tight text-slate-900 drop-shadow-[0_1px_10px_rgba(255,255,255,0.88)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-sky-700 dark:text-sky-200 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)] dark:group-hover:text-white">
                    {s.value}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-slate-700/90 drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)] dark:text-sky-100/78 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.85)]">
                    {s.label}
                  </div>
                </Link>
              ))}
            </div>

            {/* Row 5: Borderless Live Clock + Compact Prism Utility Footer */}
            <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Compact Live Digital Clock */}
              <div className="min-w-0 shrink-0">
                <div className="bg-gradient-to-r from-slate-900 via-sky-900 to-indigo-900 bg-clip-text font-mono text-xl font-extrabold leading-none tracking-wider text-transparent drop-shadow-[0_1px_10px_rgba(255,255,255,0.88)] dark:from-sky-200 dark:via-cyan-200 dark:to-pink-200 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)]">
                  {clock ? clock.timeStr : "--:--:--"}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold text-slate-800/90 drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)] dark:text-sky-100/82">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock3 className="h-2.5 w-2.5 text-sky-500 dark:text-cyan-300" />
                    <span>{clock ? clock.dateStr : "同步中"}</span>
                  </span>
                  <Link
                    href="/focus"
                    className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold text-sky-900 transition hover:text-sky-600 dark:text-sky-200 dark:hover:text-white"
                  >
                    <span>自习室</span>
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  </Link>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-900/15 dark:bg-sky-200/18">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-pink-400 transition-all duration-700"
                    style={{ width: `${clock ? clock.dayProgress.toFixed(1) : 0}%` }}
                  />
                </div>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-9 w-[1px] shrink-0 bg-slate-900/15 sm:block dark:bg-sky-200/18"
              />

              {/* Compact Crystal Prism Backdrop Switcher */}
              <div className="min-w-0 flex-1 sm:max-w-[225px]">
                <HomeBackdropPrism compact />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Portaled Frosted Acrylic Game UID Pass Modal */}
      {mounted &&
        uidModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="游戏 UID 亚克力通行证"
            className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/38 p-4 backdrop-blur-sm"
            onClick={() => setUidModalOpen(false)}
          >
            <div
              className="ice-glass-strong relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/75 p-5 shadow-[0_28px_72px_-20px_rgba(14,116,144,0.5)] sm:p-6 dark:border-sky-300/25"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
              />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-sm">
                    <Gamepad2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-sky-700 dark:text-cyan-300">
                      MAKI PASS // GAME UID
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      点击任意卡片一键复制好友位 UID
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setUidModalOpen(false)}
                  aria-label="关闭游戏 UID 通行证"
                  className="rounded-full border border-sky-300/40 bg-white/60 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] dark:bg-slate-900/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {gameUids.slice(0, 4).map((entry) => {
                  const isCopied = copiedId === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => void handleCopyUid(entry)}
                      className={`group/uid flex flex-col justify-between rounded-2xl border px-3 py-2.5 text-left transition duration-200 active:scale-[0.98] ${
                        isCopied
                          ? "border-emerald-400/70 bg-emerald-500/12"
                          : "border-sky-900/10 bg-white/60 hover:border-sky-400/70 hover:bg-white/90 dark:border-sky-200/16 dark:bg-slate-900/50 dark:hover:bg-slate-900/80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold text-[var(--fg-primary)]">
                          {entry.game}
                        </span>
                        <span className="shrink-0 text-[10px] text-[var(--fg-muted)]">
                          {isCopied ? (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-300">
                              <Check className="h-3 w-3" />
                              已复制
                            </span>
                          ) : (
                            <Copy className="h-3 w-3 opacity-55 transition group-hover/uid:text-sky-500 group-hover/uid:opacity-100" />
                          )}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-1">
                        <span className="truncate font-mono text-[11px] font-semibold tracking-tight text-sky-700 dark:text-sky-300">
                          {entry.uid}
                        </span>
                        <span className="shrink-0 text-[9px] text-[var(--fg-muted)]">
                          {entry.server}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-sky-900/10 pt-3 text-xs dark:border-sky-200/14">
                <a
                  href={bilibiliUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#d93b6b] transition hover:opacity-80 dark:text-pink-300"
                >
                  <BilibiliTvIcon className="h-3.5 w-3.5" />
                  <span>Bilibili 空间</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
                <Link
                  href="/about"
                  onClick={() => setUidModalOpen(false)}
                  className="inline-flex items-center gap-1 font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-200"
                >
                  <span>完整名片</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
