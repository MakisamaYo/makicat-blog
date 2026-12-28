"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  VISITOR_MOOD_TAGS,
  type VisitorMoodTag,
  type VisitorSummary,
} from "@/lib/visitor-types";
import { getOrCreateAnonVisitorTokens } from "@/components/VisitorTracker";

const WEEKDAY_HEADERS = ["一", "二", "三", "四", "五", "六", "日"];
const LOCAL_STAMP_KEY = "yukilog-visitor-mood-stamp-v2";

function parseYearMonth(dateKey: string): { year: number; month: number } {
  const m = dateKey.match(/^(\d{4})-(\d{2})/);
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]) };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function monthDiff(y1: number, m1: number, y2: number, m2: number): number {
  return (y1 - y2) * 12 + (m1 - m2);
}

interface CalendarCell {
  key: string;
  day: number | null;
  dateKey: string | null;
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

function buildMonthGrid(
  year: number,
  month: number,
  todayKey: string,
  dailyCounts: Record<string, number>
): CalendarCell[] {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=Sun..6=Sat
  const leadingBlanks = (firstDow + 6) % 7; // Mon=0..Sun=6
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: CalendarCell[] = [];

  for (let i = 0; i < leadingBlanks; i++) {
    cells.push({
      key: `blank-pre-${year}-${month}-${i}`,
      day: null,
      dateKey: null,
      count: 0,
      isToday: false,
      isFuture: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = formatDateKey(year, month, day);
    cells.push({
      key: dateKey,
      day,
      dateKey,
      count: dailyCounts[dateKey] || 0,
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    });
  }

  const trailingBlanks = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailingBlanks; i++) {
    cells.push({
      key: `blank-post-${year}-${month}-${i}`,
      day: null,
      dateKey: null,
      count: 0,
      isToday: false,
      isFuture: false,
    });
  }

  return cells;
}

export function HomeVisitorLog({
  initialSummary,
}: {
  initialSummary: VisitorSummary;
}) {
  const [summary, setSummary] = useState<VisitorSummary>(initialSummary);
  const initialYM = parseYearMonth(initialSummary.todayKey);
  const [viewYear, setViewYear] = useState<number>(initialYM.year);
  const [viewMonth, setViewMonth] = useState<number>(initialYM.month);
  const [selectedDate, setSelectedDate] = useState<string>(initialSummary.todayKey);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [activeMood, setActiveMood] = useState<VisitorMoodTag | null>(null);
  const [stampingTag, setStampingTag] = useState<VisitorMoodTag | null>(null);

  // Restore locally chosen mood stamp (stored only in browser sessionStorage)
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(LOCAL_STAMP_KEY) as VisitorMoodTag | null;
      if (saved && VISITOR_MOOD_TAGS.includes(saved)) {
        setActiveMood(saved);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  // Listen for live updates emitted by VisitorTracker
  useEffect(() => {
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<VisitorSummary>).detail;
      if (detail && typeof detail.totalVisits === "number") {
        setSummary(detail);
      }
    };
    window.addEventListener("yukilog:visitors-updated", onUpdated);
    return () => window.removeEventListener("yukilog:visitors-updated", onUpdated);
  }, []);

  const todayYM = useMemo(
    () => parseYearMonth(summary.todayKey),
    [summary.todayKey]
  );

  const calendarCells = useMemo(
    () =>
      buildMonthGrid(
        viewYear,
        viewMonth,
        summary.todayKey,
        summary.dailyCounts || {}
      ),
    [viewYear, viewMonth, summary.todayKey, summary.dailyCounts]
  );

  const monthStats = useMemo(() => {
    let total = 0;
    let peak = 0;
    let activeDays = 0;
    for (const c of calendarCells) {
      if (c.day !== null && !c.isFuture) {
        total += c.count;
        if (c.count > 0) activeDays += 1;
        if (c.count > peak) peak = c.count;
      }
    }
    return { total, peak, activeDays };
  }, [calendarCells]);

  const isCurrentMonth =
    viewYear === todayYM.year && viewMonth === todayYM.month;
  const canGoPrev = monthDiff(todayYM.year, todayYM.month, viewYear, viewMonth) < 11;
  const canGoNext = !isCurrentMonth;

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goTodayMonth = () => {
    setViewYear(todayYM.year);
    setViewMonth(todayYM.month);
    setSelectedDate(summary.todayKey);
  };

  const focusedDate = hoveredDate || selectedDate || summary.todayKey;
  const focusedCount = (summary.dailyCounts || {})[focusedDate] || 0;
  const focusedRatio =
    monthStats.peak > 0
      ? Math.min(100, Math.round((focusedCount / monthStats.peak) * 100))
      : 0;

  const handleMoodStamp = async (tag: VisitorMoodTag) => {
    if (stampingTag) return;
    setStampingTag(tag);
    try {
      const { sessionId } = getOrCreateAnonVisitorTokens();
      const res = await fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mood", moodTag: tag, sessionId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          summary?: VisitorSummary;
        };
        if (data?.ok && data.summary) {
          setSummary(data.summary);
          setActiveMood(tag);
          try {
            window.sessionStorage.setItem(LOCAL_STAMP_KEY, tag);
          } catch {
            // ignore
          }
          window.dispatchEvent(
            new CustomEvent("yukilog:visitor-mood-stamped", {
              detail: { moodTag: tag },
            })
          );
        }
      }
    } catch {
      // ignore transient network failure
    } finally {
      setStampingTag(null);
    }
  };

  return (
    <div
      data-testid="visitor-telemetry-board"
      className="ice-glass-whisper relative overflow-hidden rounded-3xl p-5 sm:p-6 lg:p-7"
    >
      {/* Subtle crystalline top specular hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-sky-300/60 to-transparent dark:via-cyan-300/35"
      />

      {/* Top Live Ribbon (Zero IP, Zero Device Fingerprinting) */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-sky-900/8 pb-4 dark:border-sky-200/10">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.85)] dark:bg-cyan-300" />
          </span>
          <p className="truncate text-xs font-semibold text-[var(--fg-primary)] sm:text-[13px]">
            {summary.todayVisits > 0 ? (
              <>
                雪境观测站在线 · 今日已有{" "}
                <span className="font-mono font-bold text-sky-700 dark:text-cyan-300">
                  {summary.todayVisits.toLocaleString("zh-CN")}
                </span>{" "}
                位雪客踏雪而来
              </>
            ) : (
              "雪境观测站在线 · 静候今日第一位雪客踏雪而来"
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-emerald-700 dark:border-emerald-300/25 dark:bg-emerald-400/10 dark:text-emerald-200">
            <Radio className="h-3 w-3 animate-pulse text-emerald-500 dark:text-emerald-300" />
            <span>当前在线 {summary.onlineNow}</span>
          </span>
          <span className="hidden items-center gap-1 rounded-full border border-sky-900/10 bg-white/45 px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--fg-muted)] sm:inline-flex dark:border-sky-200/12 dark:bg-slate-900/45">
            <ShieldCheck className="h-3 w-3 text-sky-500/80" />
            <span>零 IP · 仅记人数</span>
          </span>
        </div>
      </div>

      {/* Balanced 12-Column Split: Left Visits/Online Ledger (5) + Right Monthly Visitor Calendar (7) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Zone (5 cols): Core Arrival & Online Metrics + Selected Day Spotlight + Mood Stamp */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          {/* 2x2 Focused Stat Ledger */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "累计到访",
                sub: "TOTAL VISITS",
                value: summary.totalVisits,
                icon: Footprints,
                accent: "text-sky-500/85 dark:text-cyan-300/85",
              },
              {
                label: "今日到访",
                sub: "TODAY",
                value: summary.todayVisits,
                icon: Sparkles,
                accent: "text-indigo-500/85 dark:text-indigo-300/85",
              },
              {
                label: "当前在线",
                sub: "ONLINE 10M",
                value: summary.onlineNow,
                icon: Radio,
                accent: "text-emerald-500/90 dark:text-emerald-300/90",
              },
              {
                label: `${viewMonth}月到访`,
                sub: "MONTH TOTAL",
                value: monthStats.total,
                icon: CalendarDays,
                accent: "text-cyan-500/85 dark:text-sky-300/85",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/55 bg-white/42 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition duration-200 hover:border-sky-300/60 hover:bg-white/60 dark:border-sky-200/12 dark:bg-slate-900/42 dark:shadow-none dark:hover:border-sky-300/25 dark:hover:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-[var(--fg-secondary)]">
                      {item.label}
                    </span>
                    <Icon className={`h-3.5 w-3.5 ${item.accent}`} />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-1">
                    <span className="font-mono text-2xl font-bold tabular-nums tracking-tight text-[var(--fg-primary)]">
                      {item.value.toLocaleString("zh-CN")}
                    </span>
                    <span className="font-mono text-[9px] font-semibold tracking-[0.12em] text-[var(--fg-muted)] opacity-75">
                      {item.sub}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Date Crystal Spotlight */}
          <div
            data-testid="visitor-calendar-spotlight"
            className="rounded-2xl border border-white/52 bg-white/38 p-4 dark:border-sky-200/12 dark:bg-slate-900/38"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold tracking-wider text-[var(--fg-primary)]">
                  {focusedDate}
                </span>
                {focusedDate === summary.todayKey && (
                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-cyan-400/18 dark:text-cyan-200">
                    今日实时
                  </span>
                )}
              </div>
              <span className="font-mono text-sm font-extrabold tabular-nums text-sky-700 dark:text-cyan-300">
                {focusedCount.toLocaleString("zh-CN")} 人到访
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-sky-900/10 dark:bg-sky-200/12">
              <div
                style={{ width: `${focusedCount > 0 ? Math.max(10, focusedRatio) : 0}%` }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-indigo-400 transition-all duration-300"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
              <span>
                {viewMonth}月活跃{" "}
                <strong className="font-mono text-[var(--fg-secondary)]">
                  {monthStats.activeDays}
                </strong>{" "}
                天
              </span>
              <span>
                单日峰值{" "}
                <strong className="font-mono text-[var(--fg-secondary)]">
                  {monthStats.peak}
                </strong>{" "}
                人
              </span>
            </div>
          </div>

          {/* Interactive Curated Winter Mood Stamp (Anonymous Aggregate Counter) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[var(--fg-secondary)]">
                留下你的踏雪印记
              </span>
              <span className="text-[10.5px] text-[var(--fg-muted)]">
                {activeMood ? `已盖章：${activeMood}` : "匿名点亮冬日心情标签"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VISITOR_MOOD_TAGS.map((tag) => {
                const isSelected = activeMood === tag;
                const isBusy = stampingTag === tag;
                const count = summary.moodCounts?.[tag] || 0;
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={Boolean(stampingTag)}
                    onClick={() => void handleMoodStamp(tag)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition duration-200 active:scale-95 ${
                      isSelected
                        ? "border-sky-400/80 bg-sky-500/18 text-sky-800 shadow-[0_4px_14px_-6px_rgba(14,165,233,0.5)] dark:border-cyan-300/50 dark:bg-cyan-400/18 dark:text-cyan-200"
                        : "border-white/60 bg-white/48 text-[var(--fg-secondary)] hover:border-sky-400/65 hover:bg-white/80 hover:text-sky-700 dark:border-sky-200/14 dark:bg-slate-900/45 dark:hover:border-sky-300/35 dark:hover:bg-slate-900/75 dark:hover:text-sky-200"
                    } ${isBusy ? "opacity-70" : ""}`}
                  >
                    {isSelected && (
                      <Check className="h-3 w-3 text-sky-600 dark:text-cyan-300" />
                    )}
                    <span>{tag}</span>
                    {count > 0 && (
                      <span className="font-mono text-[10px] opacity-70">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Zone (7 cols): Crystal Monthly Daily-Visitor Calendar */}
        <div className="flex flex-col lg:col-span-7 lg:border-l lg:border-sky-900/8 lg:pl-8 dark:lg:border-sky-200/10">
          {/* Calendar Header + Month Switcher */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-[var(--fg-primary)]">
              <CalendarDays className="h-3.5 w-3.5 text-sky-500 dark:text-cyan-300" />
              <span>雪境到访日历</span>
              <span className="font-mono text-sky-700 dark:text-cyan-300">
                {viewYear}年{String(viewMonth).padStart(2, "0")}月
              </span>
            </h3>

            <div className="flex items-center gap-1.5">
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={goTodayMonth}
                  className="rounded-lg border border-sky-400/40 bg-sky-500/10 px-2 py-1 text-[10.5px] font-semibold text-sky-700 transition hover:bg-sky-500/18 dark:border-cyan-300/30 dark:text-cyan-200"
                >
                  回到本月
                </button>
              )}
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={goPrevMonth}
                aria-label="上一个月"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/60 bg-white/50 text-[var(--fg-secondary)] transition hover:border-sky-400/70 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-sky-200/15 dark:bg-slate-900/50 dark:hover:text-cyan-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={goNextMonth}
                aria-label="下一个月"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/60 bg-white/50 text-[var(--fg-secondary)] transition hover:border-sky-400/70 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-sky-200/15 dark:bg-slate-900/50 dark:hover:text-cyan-200"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <span
                key={wd}
                className="py-1 font-mono text-[10.5px] font-semibold text-[var(--fg-muted)]"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Monthly Day Cells Grid */}
          <div
            data-testid="visitor-calendar-grid"
            className="grid flex-1 grid-cols-7 gap-1.5"
          >
            {calendarCells.map((cell) => {
              if (cell.day === null || !cell.dateKey) {
                return (
                  <div
                    key={cell.key}
                    aria-hidden="true"
                    className="min-h-[46px] rounded-xl bg-transparent"
                  />
                );
              }

              const ratio =
                monthStats.peak > 0 && cell.count > 0
                  ? cell.count / monthStats.peak
                  : 0;
              const isSelected = focusedDate === cell.dateKey;

              let toneClass =
                "border-white/45 bg-white/32 text-[var(--fg-secondary)] hover:border-sky-300/65 hover:bg-white/58 dark:border-sky-200/10 dark:bg-slate-900/32 dark:hover:border-sky-300/28 dark:hover:bg-slate-900/55";

              if (cell.isFuture) {
                toneClass =
                  "border-transparent bg-white/15 text-[var(--fg-muted)] opacity-35 dark:bg-slate-900/20";
              } else if (cell.count > 0) {
                if (ratio > 0.7) {
                  toneClass =
                    "border-sky-400/75 bg-gradient-to-br from-sky-400/38 via-cyan-300/30 to-indigo-400/28 text-slate-900 shadow-[0_6px_16px_-10px_rgba(14,165,233,0.65)] dark:border-cyan-300/55 dark:from-sky-400/34 dark:via-cyan-400/26 dark:to-indigo-400/32 dark:text-white";
                } else if (ratio > 0.35) {
                  toneClass =
                    "border-sky-400/52 bg-sky-400/22 text-slate-900 dark:border-cyan-300/38 dark:bg-cyan-400/20 dark:text-sky-50";
                } else {
                  toneClass =
                    "border-sky-300/50 bg-sky-300/16 text-slate-900 dark:border-sky-300/26 dark:bg-sky-400/14 dark:text-sky-100";
                }
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={cell.isFuture}
                  onMouseEnter={() => {
                    if (!cell.isFuture && cell.dateKey) setHoveredDate(cell.dateKey);
                  }}
                  onMouseLeave={() => setHoveredDate(null)}
                  onFocus={() => {
                    if (!cell.isFuture && cell.dateKey) setHoveredDate(cell.dateKey);
                  }}
                  onClick={() => {
                    if (!cell.isFuture && cell.dateKey) setSelectedDate(cell.dateKey);
                  }}
                  aria-label={`${cell.dateKey}：${cell.count} 人到访`}
                  className={`relative flex min-h-[46px] flex-col items-center justify-between rounded-xl border px-1 py-1.5 transition duration-200 focus:outline-none ${toneClass} ${
                    cell.isToday
                      ? "ring-2 ring-sky-400/85 ring-offset-1 ring-offset-transparent dark:ring-cyan-300/75"
                      : isSelected
                        ? "ring-1 ring-sky-500/60 dark:ring-cyan-300/55"
                        : ""
                  }`}
                >
                  <span className="flex items-center gap-0.5 font-mono text-[11px] font-bold leading-none">
                    <span>{cell.day}</span>
                    {cell.isToday && (
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-cyan-300" />
                    )}
                  </span>
                  <span
                    className={`font-mono text-[10px] leading-none tabular-nums ${
                      cell.count > 0
                        ? "font-bold text-sky-800 dark:text-cyan-200"
                        : "text-[var(--fg-muted)] opacity-55"
                    }`}
                  >
                    {cell.isFuture ? "" : cell.count > 0 ? `${cell.count}人` : "·"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend & Privacy Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-900/8 pt-3 text-[11px] text-[var(--fg-muted)] dark:border-sky-200/10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1">
                <span>少</span>
                <span className="h-2.5 w-2.5 rounded-[3px] border border-white/60 bg-white/35 dark:border-sky-200/15 dark:bg-slate-800/60" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-300/35" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-400/55" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-gradient-to-br from-sky-400 to-indigo-400" />
                <span>多</span>
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span>不记录 IP 与设备信息，仅统计每日到访与在线人数</span>
            </div>
            <Link
              href="/friends"
              className="font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-cyan-200"
            >
              去冰晶友链墙串门 / 交换友链 →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
