"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock3, Sparkles } from "lucide-react";

const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

function getTimeGreeting(hour: number) {
  if (hour >= 5 && hour < 11) return { text: "早安初雪 ☀️", tip: "新的一天也要元气满满哦" };
  if (hour >= 11 && hour < 14) return { text: "午间小憩 🍱", tip: "记得好好吃饭与休息呀" };
  if (hour >= 14 && hour < 18) return { text: "午后热可可 ☕", tip: "听着雪声摸鱼最治愈啦" };
  if (hour >= 18 && hour < 22) return { text: "蓝调晚霞 🌙", tip: "夜晚的冰晶小破站最温柔" };
  return { text: "星夜猫猫 ✦", tip: "夜深啦，别忘记早点休息哦" };
}

interface ClockSnapshot {
  timeStr: string;
  dateStr: string;
  weekday: string;
  greeting: string;
  tip: string;
  dayProgress: number;
}

function computeSnapshot(d: Date): ClockSnapshot {
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  const totalSec = h * 3600 + m * 60 + s;
  const dayProgress = Math.min(100, Math.max(0, (totalSec / 86400) * 100));
  const greet = getTimeGreeting(h);

  return {
    timeStr: `${pad2(h)}:${pad2(m)}:${pad2(s)}`,
    dateStr: `${d.getFullYear()}年${pad2(d.getMonth() + 1)}月${pad2(d.getDate())}日`,
    weekday: WEEKDAYS[d.getDay()] || "",
    greeting: greet.text,
    tip: greet.tip,
    dayProgress,
  };
}

export function HomeClockCard() {
  const [snap, setSnap] = useState<ClockSnapshot | null>(null);

  useEffect(() => {
    const update = () => setSnap(computeSnapshot(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="ice-glass relative flex h-full flex-col justify-between overflow-hidden rounded-3xl px-4 py-4 sm:px-5 sm:py-4">
      {/* Pastel ice-to-sakura top ribbon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-8 h-28 w-28 rounded-full bg-pink-400/18 blur-2xl"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--fg-primary)]">
          <Clock3 className="h-3.5 w-3.5 text-sky-500" />
          <span>🌸 雪境时光</span>
        </span>
        <span className="ice-pill inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-200">
          <Sparkles className="h-2.5 w-2.5 text-pink-400" />
          <span>{snap ? snap.greeting : "同步中..."}</span>
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <div className="ice-text-gradient font-mono text-[26px] font-bold leading-none tracking-wider xl:text-[28px]">
          {snap ? snap.timeStr : "--:--:--"}
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold text-[var(--fg-primary)]">
            {snap ? `${snap.dateStr} · ${snap.weekday}` : "加载雪境日历..."}
          </p>
          <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
            {snap ? snap.tip : "🐾 Maki Cat 正在对表"}
          </p>
        </div>
      </div>

      {/* Cute Day Progress Bar + Focus Studio Quick Entry */}
      <div className="mt-2.5">
        <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-[var(--fg-muted)]">
          <span>✨ 今日进度</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sky-600 dark:text-sky-300">
              {snap ? `${snap.dayProgress.toFixed(1)}% ♡` : "--%"}
            </span>
            <Link
              href="/focus"
              className="inline-flex items-center gap-0.5 rounded-full border border-sky-300/45 bg-white/60 px-2 py-0.5 text-[10px] font-bold text-sky-700 transition hover:border-sky-400 hover:bg-sky-500/12 dark:bg-slate-900/50 dark:text-sky-200"
            >
              <span>自习室</span>
              <ArrowUpRight className="h-2.5 w-2.5" />
            </Link>
          </div>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-200/45 dark:bg-slate-800/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300 transition-all duration-700"
            style={{ width: `${snap ? snap.dayProgress : 0}%` }}
          />
        </div>
      </div>
    </div>
  );
}
