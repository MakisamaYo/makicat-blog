"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    const tick = () => setClock(computeClock(new Date()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const scrollToFeatured = () => {
    const el = document.getElementById("scene-featured");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="scene-hero"
      className="relative flex min-h-[clamp(440px,calc(100svh-15rem),780px)] scroll-mt-28 flex-col justify-between pb-2 [@media(min-height:980px)]:min-h-[clamp(520px,calc(100svh-10.5rem),780px)]"
    >
      {/* 1) Top Row: High-Contrast Mood Pill + Vertical Anime Poster Poetry (Strictly flush with Navbar) */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/45 bg-white/42 px-3.5 py-1.5 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur-md backdrop-saturate-150 dark:border-sky-200/22 dark:bg-slate-950/42 dark:text-sky-100">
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

      {/* 3) Unified Lower-Stage 2-Zone Composition (100% flush with Navbar left/right & bottom baseline) */}
      <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-8">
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
              className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/24 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm backdrop-blur-md backdrop-saturate-150 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/42 active:scale-[0.98] dark:border-sky-200/18 dark:bg-slate-950/35 dark:text-sky-100 dark:hover:bg-slate-950/55"
            >
              <Sparkles className="h-4 w-4 text-sky-500 dark:text-cyan-300" />
              <span>生活碎碎念</span>
            </Link>

            <Link
              href="/acg"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/28 bg-white/18 px-3.5 py-2.5 text-sm font-semibold text-sky-900 backdrop-blur-md backdrop-saturate-150 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-white/55 hover:bg-white/36 active:scale-[0.98] dark:border-sky-200/14 dark:bg-slate-950/28 dark:text-sky-200 dark:hover:bg-slate-950/50"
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

        {/* Right Zone (5 cols): Unified Water-Crystal Single-Shell Profile + Utility Console */}
        <div className="relative overflow-hidden rounded-3xl border border-white/34 bg-gradient-to-br from-white/36 via-sky-50/22 to-white/18 shadow-[0_22px_54px_-20px_rgba(12,74,110,0.22),inset_0_1px_0_rgba(255,255,255,0.46)] backdrop-blur-md backdrop-saturate-[148%] lg:col-span-5 dark:border-sky-200/14 dark:from-slate-950/40 dark:via-sky-950/28 dark:to-slate-950/34 dark:shadow-[0_24px_60px_-20px_rgba(2,8,23,0.68),inset_0_1px_0_rgba(186,230,253,0.16)]">
          {/* Subtle top specular reflection sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[1px] bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-sky-200/25"
          />

          <ProfileFlipCard
            variant="theater"
            authorName={authorName}
            authorHandle={authorHandle}
            authorRole={authorRole}
            authorLocation={authorLocation}
            authorBio={authorBio}
            bilibiliUrl={bilibiliUrl}
            stats={stats}
            gameUids={gameUids}
          />

          {/* Whisper-thin internal horizontal divider */}
          <div
            aria-hidden="true"
            className="mx-5 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent dark:via-sky-200/15"
          />

          {/* Docked Utility Footer: Live Clock + Compact Crystal Prism Switcher */}
          <div className="px-5 py-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Compact Live Digital Clock */}
              <div className="min-w-0 shrink-0">
                <div className="bg-gradient-to-r from-slate-900 via-sky-900 to-indigo-900 bg-clip-text font-mono text-xl font-extrabold leading-none tracking-wider text-transparent drop-shadow-[0_1px_10px_rgba(255,255,255,0.75)] dark:from-sky-200 dark:via-cyan-200 dark:to-pink-200 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.85)]">
                  {clock ? clock.timeStr : "--:--:--"}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] font-medium text-slate-800/85 dark:text-sky-100/80">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock3 className="h-2.5 w-2.5 text-sky-500" />
                    <span>{clock ? clock.dateStr : "同步中"}</span>
                  </span>
                  <Link
                    href="/focus"
                    className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold text-sky-900 transition hover:text-sky-600 dark:text-sky-200 dark:hover:text-sky-100"
                  >
                    <span>自习室</span>
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  </Link>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-900/14 dark:bg-sky-200/16">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-pink-400 transition-all duration-700"
                    style={{ width: `${clock ? clock.dayProgress.toFixed(1) : 0}%` }}
                  />
                </div>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-10 w-[1px] shrink-0 bg-white/32 sm:block dark:bg-sky-200/14"
              />

              {/* Compact Crystal Prism Backdrop Switcher */}
              <div className="min-w-0 flex-1 sm:max-w-[225px]">
                <HomeBackdropPrism compact />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
