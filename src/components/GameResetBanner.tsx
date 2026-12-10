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
    <section className="ice-glass rounded-[1.75rem] px-5 py-4 sm:px-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
            <Gamepad2 className="h-4 w-4" />
          </span>
          <div>
            <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-sky-700/85 dark:text-sky-300/85">
              SERVER RESET TELEMETRY · CN 04:00
            </div>
            <p className="text-xs font-semibold text-[var(--fg-secondary)]">
              原神 · 星穹铁道 · 绝区零 · 鸣潮 日常与周本刷新倒计时
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-900/10 bg-white/55 px-3.5 py-2 dark:border-sky-200/15 dark:bg-slate-900/45">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[var(--fg-muted)]">
              <RefreshCw className="h-2.5 w-2.5 text-sky-500" />
              <span>DAILY RESET // 每日 04:00</span>
            </div>
            <div className="mt-0.5 font-mono text-base font-black tracking-tight text-slate-900 dark:text-sky-100">
              {dailyLeft}
            </div>
          </div>

          <div className="rounded-xl border border-slate-900/10 bg-white/55 px-3.5 py-2 dark:border-sky-200/15 dark:bg-slate-900/45">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[var(--fg-muted)]">
              <RefreshCw className="h-2.5 w-2.5 text-pink-500" />
              <span>WEEKLY RESET // 周一 04:00</span>
            </div>
            <div className="mt-0.5 font-mono text-base font-black tracking-tight text-slate-900 dark:text-pink-200">
              {weeklyLeft}
            </div>
          </div>

          <div className="rounded-xl border border-slate-900/10 bg-white/55 px-3.5 py-2 dark:border-sky-200/15 dark:bg-slate-900/45">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[var(--fg-muted)]">
              <Clock className="h-2.5 w-2.5 text-indigo-500" />
              <span>LOCAL TIME // 当前时间</span>
            </div>
            <div className="mt-0.5 font-mono text-base font-black tracking-tight text-sky-700 dark:text-sky-300">
              {clockStr}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
