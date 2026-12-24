"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock3,
  Compass,
  Footprints,
  MapPin,
  Monitor,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import {
  VISITOR_MOOD_TAGS,
  type VisitorDailyPoint,
  type VisitorMoodTag,
  type VisitorSummary,
} from "@/lib/visitor-types";

function formatRelativeTime(iso: string, nowMs: number): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "刚刚";
  if (nowMs > 0) {
    const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
    if (diffSec < 45) return "刚刚";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  }
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Shanghai",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(ts));
    const mm = parts.find((p) => p.type === "month")?.value ?? "01";
    const dd = parts.find((p) => p.type === "day")?.value ?? "01";
    const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
    const mi = parts.find((p) => p.type === "minute")?.value ?? "00";
    return `${mm}-${dd} ${hh}:${mi}`;
  } catch {
    return iso.slice(5, 16).replace("T", " ");
  }
}

function padVisitorNo(n: number): string {
  return `#${String(Math.max(1, n)).padStart(3, "0")}`;
}

export function HomeVisitorLog({
  initialSummary,
}: {
  initialSummary: VisitorSummary;
}) {
  const [summary, setSummary] = useState<VisitorSummary>(initialSummary);
  const [hoveredDay, setHoveredDay] = useState<VisitorDailyPoint | null>(null);
  const [stampingTag, setStampingTag] = useState<VisitorMoodTag | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  // Listen for live updates emitted by VisitorTracker (and refresh relative clock every 30s)
  useEffect(() => {
    setNowMs(Date.now());
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<VisitorSummary>).detail;
      if (detail && typeof detail.totalVisits === "number") {
        setSummary(detail);
        setNowMs(Date.now());
      }
    };
    window.addEventListener("yukilog:visitors-updated", onUpdated);

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);

    return () => {
      window.removeEventListener("yukilog:visitors-updated", onUpdated);
      window.clearInterval(timer);
    };
  }, []);

  const handleMoodStamp = async (tag: VisitorMoodTag) => {
    if (stampingTag) return;
    setStampingTag(tag);
    try {
      const res = await fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mood", moodTag: tag }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          summary?: VisitorSummary;
        };
        if (data?.ok && data.summary) {
          setSummary(data.summary);
          setNowMs(Date.now());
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

  const dailySeries = summary.dailySeries || [];
  const maxDaily = Math.max(1, ...dailySeries.map((d) => d.count));
  const recentRows = (summary.recent || []).slice(0, 6);
  const current = summary.currentVisitor;
  const activeMood = current?.moodTag;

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

      {/* Top Live Telemetry Ribbon */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-sky-900/8 pb-4 dark:border-sky-200/10">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.85)] dark:bg-cyan-300" />
          </span>
          <p className="truncate text-xs font-semibold text-[var(--fg-primary)] sm:text-[13px]">
            {current ? (
              <>
                欢迎来自{" "}
                <span className="text-sky-700 dark:text-cyan-300">
                  {current.region}
                </span>{" "}
                的第{" "}
                <span className="font-mono font-bold text-sky-700 dark:text-cyan-300">
                  {padVisitorNo(current.visitorNo)}
                </span>{" "}
                位雪客 · {current.os} / {current.browser}
              </>
            ) : (
              "雪境门廊观测站正在记录每一次踏雪来访"
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-sky-700 dark:border-cyan-300/25 dark:bg-cyan-400/10 dark:text-cyan-200">
            <Radio className="h-3 w-3 animate-pulse text-sky-500 dark:text-cyan-300" />
            <span>在线漫游 {summary.onlineNow}</span>
          </span>
          <span className="hidden items-center gap-1 rounded-full border border-sky-900/10 bg-white/45 px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--fg-muted)] sm:inline-flex dark:border-sky-200/12 dark:bg-slate-900/45">
            <ShieldCheck className="h-3 w-3 text-sky-500/80" />
            <span>匿名护隐</span>
          </span>
        </div>
      </div>

      {/* Balanced 12-Column Split: Left Metrics & Trend (5) + Right Recent Arrivals (7) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Zone (5 cols): 4 Metrics + 14-Day Crystal Trend + Interactive Mood Stamp */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          {/* 4-Metric Hairline Ledger */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "累计踏雪",
                sub: "TOTAL VISITS",
                value: summary.totalVisits,
                icon: Footprints,
              },
              {
                label: "独立雪客",
                sub: "UNIQUE",
                value: summary.uniqueVisitors,
                icon: Users,
              },
              {
                label: "今日到访",
                sub: "TODAY",
                value: summary.todayVisits,
                icon: Sparkles,
              },
              {
                label: "当前在线",
                sub: "ACTIVE 10M",
                value: summary.onlineNow,
                icon: Radio,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/55 bg-white/40 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition duration-200 hover:border-sky-300/60 hover:bg-white/58 dark:border-sky-200/12 dark:bg-slate-900/40 dark:shadow-none dark:hover:border-sky-300/25 dark:hover:bg-slate-900/58"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-[var(--fg-secondary)]">
                      {item.label}
                    </span>
                    <Icon className="h-3.5 w-3.5 text-sky-500/85 dark:text-cyan-300/85" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-1">
                    <span className="font-mono text-2xl font-bold tracking-tight text-[var(--fg-primary)]">
                      {item.value.toLocaleString("zh-CN")}
                    </span>
                    <span className="font-mono text-[9px] font-semibold tracking-[0.14em] text-[var(--fg-muted)] opacity-75">
                      {item.sub}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 14-Day Ice-Crystal Pulse Trend */}
          <div className="rounded-2xl border border-white/50 bg-white/35 p-4 dark:border-sky-200/12 dark:bg-slate-900/35">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-[var(--fg-secondary)]">
                14 日踏雪脉冲 · PULSE
              </span>
              <span className="min-h-[18px] font-mono text-[10.5px] font-semibold text-sky-700 dark:text-cyan-300">
                {hoveredDay
                  ? `${hoveredDay.date.slice(5)} · ${hoveredDay.count} 次到访`
                  : "悬停查看每日记录"}
              </span>
            </div>

            <div className="grid h-16 grid-cols-[repeat(14,minmax(0,1fr))] items-end gap-1.5">
              {dailySeries.map((day, idx) => {
                const isToday = idx === dailySeries.length - 1;
                const ratio = day.count > 0 ? Math.max(0.22, day.count / maxDaily) : 0.1;
                const isHovered = hoveredDay?.date === day.date;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(day)}
                    aria-label={`${day.date}: ${day.count} 次到访`}
                    className="group flex h-full w-full items-end focus:outline-none"
                  >
                    <span
                      style={{ height: `${Math.round(ratio * 100)}%` }}
                      className={`block w-full rounded-t-[5px] rounded-b-[2px] transition-all duration-300 ${
                        day.count > 0
                          ? isToday || isHovered
                            ? "bg-gradient-to-t from-sky-500 via-cyan-400 to-indigo-400 shadow-[0_0_12px_rgba(56,189,248,0.65)]"
                            : "bg-gradient-to-t from-sky-400/75 to-cyan-300/80 group-hover:from-sky-500 group-hover:to-indigo-400"
                          : "bg-sky-200/45 group-hover:bg-sky-300/65 dark:bg-slate-800/75 dark:group-hover:bg-slate-700/80"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[9.5px] text-[var(--fg-muted)] opacity-80">
              <span>{dailySeries[0]?.date.slice(5) || ""}</span>
              <span>近两周</span>
              <span>今日</span>
            </div>
          </div>

          {/* Interactive Curated Winter Mood Stamp */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[var(--fg-secondary)]">
                留下你的踏雪印记
              </span>
              <span className="text-[10.5px] text-[var(--fg-muted)]">
                {activeMood ? `已盖章：${activeMood}` : "点击心情标签即时同步右侧日志"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VISITOR_MOOD_TAGS.map((tag) => {
                const isSelected = activeMood === tag;
                const isBusy = stampingTag === tag;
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
                    {isSelected && <Check className="h-3 w-3 text-sky-600 dark:text-cyan-300" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Zone (7 cols): Recent Arrival Editorial Feed */}
        <div className="flex flex-col lg:col-span-7 lg:border-l lg:border-sky-900/8 lg:pl-8 dark:lg:border-sky-200/10">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-[var(--fg-primary)]">
              <Compass className="h-3.5 w-3.5 text-sky-500 dark:text-cyan-300" />
              <span>最近踏雪足迹 · RECENT ARRIVALS</span>
            </h3>
            <span className="shrink-0 whitespace-nowrap font-mono text-[10.5px] text-[var(--fg-muted)]">
              LIVE · 最新 {recentRows.length} 条
            </span>
          </div>

          {recentRows.length > 0 ? (
            <div className="flex-1 divide-y divide-sky-900/8 dark:divide-sky-200/10">
              {recentRows.map((row) => {
                const isSelf = Boolean(current && row.hashPrefix === current.hashPrefix);
                const DeviceIcon = row.deviceType === "mobile" ? Smartphone : Monitor;
                return (
                  <div
                    key={row.id}
                    className="group flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-3 first:pt-1.5 last:pb-1 transition"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex shrink-0 items-center justify-center rounded-xl border px-2 py-1 font-mono text-[10.5px] font-bold tracking-tight ${
                          isSelf
                            ? "border-sky-400/65 bg-sky-500/16 text-sky-800 dark:border-cyan-300/45 dark:bg-cyan-400/18 dark:text-cyan-200"
                            : "border-white/60 bg-white/50 text-sky-800/85 dark:border-sky-200/14 dark:bg-slate-900/50 dark:text-sky-200/90"
                        }`}
                      >
                        {padVisitorNo(row.visitorNo)}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 truncate text-xs font-bold text-[var(--fg-primary)]">
                            <MapPin className="h-3 w-3 shrink-0 text-sky-500/85 dark:text-cyan-300/85" />
                            <span className="truncate">{row.region}</span>
                          </span>
                          {isSelf && (
                            <span className="rounded-full bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-700 dark:bg-cyan-400/15 dark:text-cyan-200">
                              YOU
                            </span>
                          )}
                          {row.moodTag && (
                            <span className="rounded-full border border-pink-400/35 bg-pink-500/10 px-2 py-0.5 text-[10px] font-semibold text-[#c92a5d] dark:border-pink-300/30 dark:bg-pink-400/14 dark:text-pink-200">
                              {row.moodTag}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--fg-muted)]">
                          <Link
                            href={row.path.startsWith("/") ? row.path : "/"}
                            className="font-medium text-sky-700/90 transition hover:text-sky-500 dark:text-sky-300/90 dark:hover:text-cyan-200"
                          >
                            {row.pageLabel}
                          </Link>
                          <span aria-hidden="true" className="opacity-40">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <DeviceIcon className="h-3 w-3 opacity-75" />
                            <span>
                              {row.os} / {row.browser}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] text-[var(--fg-muted)]">
                      <Clock3 className="h-3 w-3 opacity-65" />
                      <span>{formatRelativeTime(row.visitedAt, nowMs)}</span>
                    </span>
                  </div>
                );
              })}
              {recentRows.length <= 2 && (
                <div className="flex items-center justify-between gap-2 py-4 text-[11px] text-[var(--fg-muted)] opacity-75">
                  <span className="inline-flex items-center gap-2">
                    <Footprints className="h-3.5 w-3.5 text-sky-400/80" />
                    <span>新访客到访或切换心情印记后，足迹将自动追加至此处</span>
                  </span>
                  <span className="hidden font-mono text-[10px] tracking-widest sm:inline">
                    AWAITING NEXT FOOTPRINT
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-sky-900/12 py-10 text-center dark:border-sky-200/14">
              <Footprints className="h-6 w-6 text-sky-400/80" />
              <p className="mt-2 text-xs font-medium text-[var(--fg-secondary)]">
                正在同步你的第一串雪境足迹...
              </p>
            </div>
          )}

          {/* Subtle Editorial Footer Note */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-900/8 pt-3 text-[11px] text-[var(--fg-muted)] dark:border-sky-200/10">
            <span>仅记录匿名编号、归属地与设备类型，不保存明文 IP</span>
            <Link
              href="/friends"
              className="font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-cyan-200"
            >
              去雪境留言贴纸墙留句话 →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
