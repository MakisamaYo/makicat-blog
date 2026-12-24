"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  Snowflake,
  Sparkles,
  Tv,
  X,
} from "lucide-react";
import type { GameUidEntry } from "@/lib/site-settings";
import { HeroKittyTitle } from "./HeroKittyTitle";
import { HomeBackdropPrism } from "./HomeBackdropPrism";
import { ProfileFlipCard } from "./ProfileFlipCard";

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

function getTimeGreeting(hour: number) {
  if (hour >= 5 && hour < 11) return "早安初雪";
  if (hour >= 11 && hour < 14) return "午间小憩";
  if (hour >= 14 && hour < 18) return "午后热可可";
  if (hour >= 18 && hour < 22) return "蓝调晚霞";
  return "星夜猫猫";
}

interface ClockSnap {
  timeStr: string;
  dateStr: string;
  greeting: string;
  dayProgress: number;
}

function computeClock(d: Date): ClockSnap {
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  return {
    timeStr: `${pad2(h)}:${pad2(m)}:${pad2(s)}`,
    dateStr: `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${WEEKDAYS[d.getDay()] || ""}`,
    greeting: getTimeGreeting(h),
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
  const [profileOpen, setProfileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const tick = () => setClock(computeClock(new Date()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  const scrollToFeatured = () => {
    const el = document.getElementById("scene-featured");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section
        id="scene-hero"
        className="relative flex min-h-[calc(100svh-7.25rem)] scroll-mt-28 flex-col justify-between pb-1 sm:pb-2"
      >
        {/* 1) Top Minimal Telemetry Row + Anime Movie Poster Vertical Poetry */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="ice-pill inline-flex w-fit items-center gap-2 rounded-full border border-white/70 bg-white/55 px-3.5 py-1.5 text-xs font-semibold text-sky-800 shadow-sm backdrop-blur-md dark:border-sky-200/25 dark:bg-slate-900/50 dark:text-sky-200">
              <Snowflake className="h-3.5 w-3.5 animate-spin-slow text-sky-500 dark:text-cyan-300" />
              <span>{authorMood}</span>
            </div>
            <span className="hidden font-mono text-[10px] font-bold tracking-[0.22em] text-slate-700/75 drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)] sm:inline dark:text-sky-200/80 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.9)]">
              EP.01 // SNOWFIELD ARCHIVE
            </span>
          </div>

          <div
            aria-hidden="true"
            className="hidden shrink-0 flex-col items-end gap-3 sm:flex"
          >
            <div className="flex items-start gap-2.5">
              <span
                style={{ writingMode: "vertical-rl" }}
                className="text-[12px] font-semibold tracking-[0.34em] text-slate-800/85 drop-shadow-[0_2px_12px_rgba(255,255,255,0.92)] dark:text-sky-100/85 dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.9)]"
              >
                雪の降る、青い時間。
              </span>
              <span className="mt-1 h-24 w-[1px] bg-gradient-to-b from-sky-400/80 via-cyan-300/60 to-transparent" />
            </div>
            <span className="font-mono text-[9.5px] font-bold tracking-[0.22em] text-slate-700/70 drop-shadow-[0_1px_6px_rgba(255,255,255,0.85)] dark:text-sky-200/75 dark:drop-shadow-[0_1px_6px_rgba(2,8,23,0.9)]">
              35°41&apos;N · BLUE HOUR
            </span>
          </div>
        </div>

        {/* 2) Intentionally Unobstructed Center Canvas — Lets the UHD Anime Wallpaper Breathe */}
        <div className="min-h-[48px] flex-1 sm:min-h-[64px] [@media(min-height:920px)]:min-h-[200px]" />

        {/* 3) Lower-Left Borderless Theatrical Title Lockup */}
        <div className="theater-hero-title-wrap relative max-w-3xl">
          {/* Whisper-soft borderless readability veil (zero box, zero border) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10 rounded-full bg-white/46 blur-3xl dark:bg-slate-950/58"
          />

          <HeroKittyTitle variant="theater" />

          <p className="mt-3 max-w-xl text-pretty text-sm font-medium leading-relaxed text-slate-800/95 drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)] sm:text-[15px] [@media(min-height:920px)]:mt-4 dark:text-sky-50/90 dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.88)]">
            {tagline}。这里收纳着我的日常散步、架构随笔、二次元番剧与冬夜歌单，每一页都覆着一层清透的雪花冰晶记录~
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3 [@media(min-height:920px)]:mt-6">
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
              className="inline-flex items-center gap-2 rounded-xl border border-white/75 bg-white/62 px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sky-400/75 hover:bg-white/85 active:scale-[0.98] dark:border-sky-200/22 dark:bg-slate-900/58 dark:text-sky-100 dark:hover:bg-slate-900/80"
            >
              <Sparkles className="h-4 w-4 text-sky-500 dark:text-cyan-300" />
              <span>生活碎碎念</span>
            </Link>

            <Link
              href="/acg"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/55 bg-white/44 px-3.5 py-2.5 text-sm font-semibold text-sky-800 backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sky-400/65 hover:bg-white/72 active:scale-[0.98] dark:border-sky-200/15 dark:bg-slate-900/42 dark:text-sky-200 dark:hover:bg-slate-900/68"
            >
              <Tv className="h-4 w-4" />
              <span>二次元角落</span>
            </Link>
          </div>
        </div>

        {/* 4) Bottom Floating Frosted Glass Control Dock */}
        <div className="ice-glass-strong theater-hero-dock relative mt-5 overflow-hidden rounded-[26px] border border-white/75 px-4 py-2.5 shadow-[0_20px_54px_-16px_rgba(14,116,198,0.28)] sm:px-5 sm:py-3 [@media(min-height:920px)]:mt-7 [@media(min-height:920px)]:py-3.5 dark:border-sky-200/20 dark:shadow-[0_24px_60px_-16px_rgba(2,8,23,0.65)]">
          {/* Subtle top ice-to-sakura sheen ribbon */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-sky-400/80 via-cyan-300/75 to-pink-300/80"
          />

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:flex lg:items-center lg:justify-between lg:gap-5">
            {/* Slot 1: Interactive Author Identity Chip -> Opens Full 3D ProfileFlipCard Modal */}
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="group flex min-w-0 items-center gap-3 rounded-2xl p-1 text-left transition hover:bg-white/45 active:scale-[0.99] dark:hover:bg-slate-800/45"
            >
              <div className="relative shrink-0">
                <img
                  src="/images/avatar-maki.jpg"
                  alt={authorName}
                  className="h-11 w-11 rounded-2xl border border-white/80 object-cover shadow-sm transition duration-300 group-hover:scale-105 dark:border-sky-200/30"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)] dark:border-slate-900"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-extrabold text-[var(--fg-primary)]">
                    {authorName}
                  </span>
                  <span className="shrink-0 rounded-full border border-sky-300/50 bg-sky-500/12 px-2 py-0.5 text-[9.5px] font-bold text-sky-700 transition group-hover:border-sky-400 group-hover:bg-sky-500/20 dark:text-sky-200">
                    名片 · UID
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[var(--fg-muted)]">
                  <span>{authorRole}</span>
                  <span className="theater-hero-stats">
                    {" "}· {stats.postCount} 文章 · {stats.momentCount} 瞬间 · {stats.acgCount} ACG
                  </span>
                </p>
              </div>
            </button>

            <span
              aria-hidden="true"
              className="hidden h-10 w-[1px] shrink-0 bg-sky-900/10 lg:block dark:bg-sky-200/15"
            />

            {/* Slot 2: Compact Live Digital Clock + Day Progress */}
            <div className="flex items-center gap-3.5">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="ice-text-gradient font-mono text-2xl font-extrabold leading-none tracking-wider">
                    {clock ? clock.timeStr : "--:--:--"}
                  </span>
                  <span className="hidden rounded-full bg-pink-400/12 px-1.5 py-0.5 text-[9.5px] font-semibold text-pink-600 sm:inline dark:text-pink-300">
                    {clock ? clock.greeting : "同步中"}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2.5 text-[10.5px] font-medium text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock3 className="h-3 w-3 text-sky-500" />
                    <span>{clock ? clock.dateStr : "加载日历..."}</span>
                  </span>
                  <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-sky-900/12 sm:inline-block dark:bg-sky-200/15">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-pink-400 transition-all duration-700"
                      style={{ width: `${clock ? clock.dayProgress.toFixed(1) : 0}%` }}
                    />
                  </span>
                  <Link
                    href="/focus"
                    className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold text-sky-600 transition hover:text-sky-500 dark:text-sky-300"
                  >
                    <span>自习室</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>

            <span
              aria-hidden="true"
              className="hidden h-10 w-[1px] shrink-0 bg-sky-900/10 lg:block dark:bg-sky-200/15"
            />

            {/* Slot 3: Compact Crystal Prism Backdrop Switcher */}
            <HomeBackdropPrism compact />

            {/* Slot 4: Minimal Theatrical Scroll Cue */}
            <button
              type="button"
              onClick={scrollToFeatured}
              aria-label="向下滚动查看雪境精选"
              className="theater-hero-scroll shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-1 text-[9px] font-bold tracking-[0.22em] text-sky-700/80 transition hover:bg-white/50 hover:text-sky-600 dark:text-sky-200/80 dark:hover:bg-slate-800/50"
            >
              <span>SCROLL</span>
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
            </button>
          </div>
        </div>
      </section>

      {/* Centered 3D Flippable Profile & Game UID Collector's Pass Modal */}
      {mounted &&
        profileOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Maki Cat 个人名片与游戏 UID"
            className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/42 p-4 backdrop-blur-sm"
            onClick={() => setProfileOpen(false)}
          >
            <div
              className="relative w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="关闭名片弹窗"
                className="absolute -right-2 -top-11 z-10 inline-flex items-center gap-1 rounded-full border border-white/60 bg-white/85 px-3 py-1 text-xs font-bold text-slate-700 shadow-md backdrop-blur-md transition hover:bg-white dark:border-sky-200/25 dark:bg-slate-900/85 dark:text-sky-100"
              >
                <X className="h-3.5 w-3.5" />
                <span>关闭</span>
              </button>
              <ProfileFlipCard
                authorName={authorName}
                authorHandle={authorHandle}
                authorRole={authorRole}
                authorLocation={authorLocation}
                authorBio={authorBio}
                bilibiliUrl={bilibiliUrl}
                stats={stats}
                gameUids={gameUids}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
