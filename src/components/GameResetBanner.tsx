"use client";

import { useEffect, useState } from "react";
import { Clock, Gamepad2, RefreshCw } from "lucide-react";

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hms = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return days > 0 ? `${days}天 ${hms}` : hms;
}

function getNextDailyReset(now: Date): Date {
  const next = new Date(now);
  next.setHours(4, 0, 0, 0);
  if (now.getTime() >= next.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

function getNextWeeklyReset(now: Date): Date {
  const next = new Date(now);
  const day = next.getDay(); // 0=Sun, 1=Mon
  const daysUntilMon = (8 - day) % 7;
  next.setDate(next.getDate() + daysUntilMon);
  next.setHours(4, 0, 0, 0);
  if (now.getTime() >= next.getTime()) {
    next.setDate(next.getDate() + 7);
  }
  return next;
}

/**
 * Slim Single-Row Game Server Reset Telemetry Bar (zero nested box clutter)
 */
export function GameResetBanner() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dailyLeft = now
    ? formatCountdown(getNextDailyReset(now).getTime() - now.getTime())
    : "--:--:--";
  const weeklyLeft = now
    ? formatCountdown(getNextWeeklyReset(now).getTime() - now.getTime())
    : "--天 --:--:--";
  const clockStr = now
    ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
    : "--:--:--";

  return (
    <section
      aria-label="游戏服务器刷新倒计时"
      className="ice-glass-whisper flex flex-col gap-3 rounded-2xl px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-300">
          <Gamepad2 className="h-3.5 w-3.5" />
        </span>
        <p className="text-xs font-medium text-[var(--fg-secondary)]">
          <span className="font-mono font-semibold tracking-wider text-sky-700 dark:text-sky-300">
            CN 04:00
          </span>
          <span aria-hidden="true" className="mx-2 opacity-35">
            /
          </span>
          <span>原神 · 星铁 · 绝区零 · 鸣潮 日常与周本刷新</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-sky-900/10 pt-2.5 text-xs lg:border-t-0 lg:pt-0 dark:border-sky-200/12">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-3 w-3 text-sky-500" />
          <span className="text-[var(--fg-muted)]">日常</span>
          <span className="font-mono text-sm font-semibold tracking-tight text-[var(--fg-primary)]">
            {dailyLeft}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px bg-sky-900/12 sm:inline-block dark:bg-sky-200/15"
        />

        <div className="flex items-center gap-2">
          <RefreshCw className="h-3 w-3 text-pink-400" />
          <span className="text-[var(--fg-muted)]">周本</span>
          <span className="font-mono text-sm font-semibold tracking-tight text-[var(--fg-primary)]">
            {weeklyLeft}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px bg-sky-900/12 sm:inline-block dark:bg-sky-200/15"
        />

        <div className="flex items-center gap-2">
          <Clock className="h-3 w-3 text-indigo-400" />
          <span className="font-mono text-sm font-semibold tracking-tight text-sky-700 dark:text-sky-300">
            {clockStr}
          </span>
        </div>
      </div>
    </section>
  );
}
