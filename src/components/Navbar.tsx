"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Camera,
  ChevronDown,
  Compass,
  Film,
  HeartHandshake,
  Home,
  Menu,
  Moon,
  Music2,
  Pause,
  Play,
  Search,
  Snowflake,
  Sparkles,
  Sun,
  Timer,
  Tv,
  User,
  X,
} from "lucide-react";
import { useYukiTheme } from "./ThemeProvider";
import { SearchModal } from "./SearchModal";

const PRIMARY_ITEMS = [
  { key: "home", href: "/", label: "雪境", code: "01", icon: Home },
  { key: "posts", href: "/posts", label: "文章", code: "02", icon: BookOpen },
  { key: "moments", href: "/moments", label: "碎碎念", code: "03", icon: Sparkles },
  { key: "gallery", href: "/gallery", label: "相册", code: "04", icon: Camera },
  { key: "music", href: "/music", label: "音乐", code: "05", icon: Music2 },
  { key: "acg", href: "/acg", label: "二次元", code: "06", icon: Tv },
] as const;

const EXPLORE_ITEMS = [
  {
    href: "/friends",
    label: "友链站台",
    code: "07",
    desc: "邻居名单 · 定制雪境纪念车票 PNG",
    icon: HeartHandshake,
    accent: "from-sky-400/20 to-cyan-300/20 text-sky-600 dark:text-sky-300",
  },
  {
    href: "/archive",
    label: "时光归档",
    code: "08",
    desc: "全站检索 · 编年时间线足迹",
    icon: CalendarClock,
    accent: "from-indigo-400/20 to-sky-300/20 text-indigo-600 dark:text-indigo-300",
  },
  {
    href: "/focus",
    label: "雪境自习室",
    code: "09",
    desc: "番茄钟专注 · 全屏时钟屏保 · LRC",
    icon: Timer,
    accent: "from-cyan-400/20 to-teal-300/20 text-cyan-600 dark:text-cyan-300",
  },
  {
    href: "/about",
    label: "关于 Maki",
    code: "10",
    desc: "角色档案 · 二次元玩家 UID 名片",
    icon: User,
    accent: "from-pink-400/20 to-sky-300/20 text-pink-600 dark:text-pink-300",
  },
] as const;

const ALL_MOBILE_ITEMS = [
  ...PRIMARY_ITEMS.map((item) => ({
    href: item.href,
    label: item.label,
    code: item.code,
    icon: item.icon,
  })),
  ...EXPLORE_ITEMS.map((item) => ({
    href: item.href,
    label: item.label,
    code: item.code,
    icon: item.icon,
  })),
];

function getRouteTelemetry(pathname: string): { code: string; label: string } {
  if (pathname === "/") return { code: "CH.01", label: "雪境首页" };
  if (pathname.startsWith("/posts")) return { code: "CH.02", label: "雪境文章" };
  if (pathname.startsWith("/moments")) return { code: "CH.03", label: "生活碎片" };
  if (pathname.startsWith("/gallery")) return { code: "CH.04", label: "视觉画廊" };
  if (pathname.startsWith("/music")) return { code: "CH.05", label: "黑胶音屋" };
  if (pathname.startsWith("/acg")) return { code: "CH.06", label: "二次元阁" };
  if (pathname.startsWith("/friends")) return { code: "CH.07", label: "雪境站台" };
  if (pathname.startsWith("/archive")) return { code: "CH.08", label: "时光归档" };
  if (pathname.startsWith("/focus")) return { code: "CH.09", label: "自习工具" };
  if (pathname.startsWith("/about")) return { code: "CH.10", label: "角色档案" };
  if (pathname.startsWith("/admin")) return { code: "SYS", label: "站长后台" };
  return { code: "404", label: "暴风雪区" };
}

function getActiveRailKey(pathname: string): string {
  for (const item of PRIMARY_ITEMS) {
    if (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)) {
      return item.key;
    }
  }
  for (const item of EXPLORE_ITEMS) {
    if (pathname.startsWith(item.href)) {
      return "explore";
    }
  }
  return "";
}

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, snowLevel, cycleSnowLevel } = useYukiTheme();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  // Live BGM Dynamic Island state
  const [bgmState, setBgmState] = useState<{
    playing: boolean;
    trackTitle: string;
  }>({ playing: false, trackTitle: "" });

  const navShellRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const exploreAreaRef = useRef<HTMLDivElement | null>(null);
  const exploreCloseTimerRef = useRef<number | null>(null);

  const activeKey = getActiveRailKey(pathname);
  const telemetry = getRouteTelemetry(pathname);

  // Measure and animate the fluid magnetic liquid-crystal pill
  const syncPill = useCallback(
    (targetKey: string | null) => {
      const key = targetKey ?? activeKey;
      const rail = railRef.current;
      const el = key ? itemRefs.current[key] : null;
      if (!rail || !el) {
        setPillStyle((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
      const railRect = rail.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setPillStyle({
        left: elRect.left - railRect.left,
        width: elRect.width,
        visible: true,
      });
    },
    [activeKey]
  );

  useEffect(() => {
    syncPill(hoveredKey);
  }, [hoveredKey, activeKey, pathname, syncPill]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => syncPill(hoveredKey));
    ro.observe(rail);
    return () => ro.disconnect();
  }, [hoveredKey, syncPill]);

  // Smooth scroll-morphing & 2px luminous crystal progress beam
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 28);
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 20 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      setScrollProgress(ratio);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Sync live BGM state for Dynamic Island waveform
  useEffect(() => {
    const onBgmState = (e: Event) => {
      const detail = (
        e as CustomEvent<{ playing?: boolean; trackTitle?: string }>
      ).detail;
      if (!detail) return;
      setBgmState({
        playing: Boolean(detail.playing),
        trackTitle: detail.trackTitle || "",
      });
    };
    window.addEventListener("yukilog:bgm-state", onBgmState);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onBgmState);
  }, []);

  // Global hotkeys (Ctrl+K / Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setExploreOpen(false);
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setExploreOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close menus on route change or outside click
  useEffect(() => {
    setExploreOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!exploreOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        exploreAreaRef.current &&
        !exploreAreaRef.current.contains(e.target as Node)
      ) {
        setExploreOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [exploreOpen]);

  useEffect(() => {
    return () => {
      if (exploreCloseTimerRef.current) {
        window.clearTimeout(exploreCloseTimerRef.current);
      }
    };
  }, []);

  // Zero-rerender cursor-tracking crystal spotlight
  const handleShellMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = navShellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--nav-mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--nav-my", `${e.clientY - rect.top}px`);
    el.style.setProperty("--nav-spot", "1");
  };

  const handleShellMouseLeave = () => {
    navShellRef.current?.style.setProperty("--nav-spot", "0");
  };

  const openExploreMenu = () => {
    if (exploreCloseTimerRef.current) {
      window.clearTimeout(exploreCloseTimerRef.current);
      exploreCloseTimerRef.current = null;
    }
    setExploreOpen(true);
    setHoveredKey("explore");
  };

  const scheduleCloseExploreMenu = () => {
    if (exploreCloseTimerRef.current) {
      window.clearTimeout(exploreCloseTimerRef.current);
    }
    exploreCloseTimerRef.current = window.setTimeout(() => {
      setExploreOpen(false);
      setHoveredKey((prev) => (prev === "explore" ? null : prev));
    }, 170);
  };

  const snowTooltip =
    snowLevel === "gentle"
      ? "飘雪：轻雪（点击切暴雪）"
      : snowLevel === "blizzard"
        ? "飘雪：初雪纷飞（点击关闭）"
        : "飘雪：已静止（点击开启）";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled ? "pt-2" : "pt-3"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav
            ref={navShellRef}
            onMouseMove={handleShellMouseMove}
            onMouseLeave={handleShellMouseLeave}
            aria-label="主导航栏"
            className={`ice-glass-strong relative flex items-center justify-between rounded-[1.2rem] px-3 transition-all duration-300 sm:px-4 ${
              scrolled
                ? "h-[52px] shadow-[0_14px_42px_-12px_rgba(14,165,233,0.34)] dark:shadow-[0_16px_44px_-12px_rgba(2,132,199,0.42)]"
                : "h-[60px]"
            }`}
          >
            {/* Clipped Crystal Specular Layer + Architectural Viewfinder Ticks + 2px Scroll Progress Beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.2rem]"
            >
              {/* Cursor-following crystal glass sheen */}
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: "var(--nav-spot, 0)",
                  background:
                    "radial-gradient(240px circle at var(--nav-mx, 50%) var(--nav-my, 50%), rgba(56, 189, 248, 0.2), rgba(244, 114, 182, 0.08) 45%, transparent 72%)",
                }}
              />

              {/* Top crystal specular hairline */}
              <div className="absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/85 to-transparent dark:via-sky-200/40" />

              {/* Subtle Concept PV architectural corner ticks */}
              <span className="absolute left-2 top-2 h-1.5 w-1.5 border-l border-t border-sky-500/40 dark:border-sky-300/35" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 border-r border-t border-sky-500/40 dark:border-sky-300/35" />
              <span className="absolute bottom-2 left-2 h-1.5 w-1.5 border-b border-l border-sky-500/30 dark:border-sky-300/25" />
              <span className="absolute bottom-2 right-2 h-1.5 w-1.5 border-b border-r border-sky-500/30 dark:border-sky-300/25" />

              {/* 2px Luminous Ice-Prism Scroll Progress Beam */}
              <div className="absolute inset-x-0 bottom-0 h-[2px] bg-sky-500/8 dark:bg-sky-300/8">
                <div
                  className="relative h-full bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400 transition-[width] duration-150 ease-out"
                  style={{ width: `${(scrollProgress * 100).toFixed(2)}%` }}
                >
                  {scrollProgress > 0.01 && (
                    <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_2px_rgba(56,189,248,0.95)]" />
                  )}
                </div>
              </div>
            </div>

            {/* Left Cluster: Brand Prism + Live Chapter / BGM Dynamic Telemetry */}
            <div className="relative z-10 flex min-w-0 shrink-0 items-center gap-2.5">
              <Link
                href="/"
                className="group flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1 transition"
              >
                <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-cyan-400 to-indigo-500 text-white shadow-md shadow-sky-400/35 transition-transform duration-300 group-hover:scale-105">
                  <span
                    aria-hidden="true"
                    className="absolute inset-[2px] rounded-[9px] border border-white/45"
                  />
                  <Snowflake className="h-4 w-4 transition-transform duration-700 group-hover:rotate-180" />
                </span>
                <div className="flex h-8 flex-col justify-between py-[1px]">
                  <span className="bg-gradient-to-r from-slate-900 via-sky-700 to-indigo-600 bg-clip-text text-[15px] font-extrabold leading-none tracking-tight text-transparent dark:from-white dark:via-sky-200 dark:to-cyan-300">
                    Maki Cat
                  </span>
                  <span
                    className="block w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 bg-clip-text text-[10px] font-semibold leading-none text-transparent dark:from-sky-300 dark:via-cyan-300 dark:to-indigo-300"
                    style={{ textAlign: "justify", textAlignLast: "justify" }}
                  >
                    の 小 破 站
                  </span>
                </div>
              </Link>

              {/* Hairline separator */}
              <span
                aria-hidden="true"
                className="hidden h-5 w-[1px] bg-gradient-to-b from-transparent via-sky-400/40 to-transparent xl:block"
              />

              {/* Live Dynamic Telemetry Pill (Morphs between Route Chapter Stamp & Active BGM Waveform) */}
              {bgmState.playing ? (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
                  title={`正在播放：${bgmState.trackTitle || "冬日 BGM"}（点击暂停）`}
                  aria-label="暂停当前背景音乐"
                  className="group hidden items-center gap-2 rounded-full border border-sky-400/45 bg-gradient-to-r from-sky-500/14 via-cyan-400/12 to-pink-400/14 px-2.5 py-1 text-[11px] font-semibold text-sky-700 shadow-sm transition hover:border-sky-400 dark:text-sky-200 xl:inline-flex"
                >
                  <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                    <span
                      className="nav-eq-bar h-3 w-[2px] rounded-full bg-sky-500 dark:bg-cyan-300"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="nav-eq-bar h-3 w-[2px] rounded-full bg-cyan-400 dark:bg-sky-300"
                      style={{ animationDelay: "180ms" }}
                    />
                    <span
                      className="nav-eq-bar h-3 w-[2px] rounded-full bg-pink-400 dark:bg-pink-300"
                      style={{ animationDelay: "360ms" }}
                    />
                  </span>
                  <span className="max-w-[96px] truncate">
                    {bgmState.trackTitle || "冬日旋律"}
                  </span>
                  <Pause className="h-3 w-3 shrink-0 opacity-65 transition group-hover:opacity-100" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  title="当前场景频道（点击回到顶部）"
                  className="hidden items-center gap-1.5 rounded-full border border-sky-300/35 bg-white/45 px-2.5 py-1 text-[11px] transition hover:border-sky-400/65 hover:bg-white/65 dark:bg-slate-900/40 dark:hover:bg-slate-900/65 xl:inline-flex"
                >
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-65" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-cyan-300" />
                  </span>
                  <span className="font-mono text-[10px] font-bold tracking-wider text-sky-600 dark:text-cyan-300">
                    {telemetry.code}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--fg-secondary)]">
                    {telemetry.label}
                  </span>
                </button>
              )}
            </div>

            {/* Center Cluster: Magnetic Fluid Liquid-Crystal Rail (6 Core Tabs + Explore Bento Trigger) */}
            <div
              ref={railRef}
              onMouseLeave={() => {
                if (!exploreOpen) setHoveredKey(null);
              }}
              className="relative z-10 hidden items-center rounded-2xl border border-white/45 bg-white/30 p-1 shadow-inner shadow-sky-900/5 dark:border-sky-200/12 dark:bg-slate-950/28 lg:flex"
            >
              {/* True Measured Sliding Ice-Crystal Liquid Pill */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-0 top-1 rounded-xl border border-white/80 bg-gradient-to-b from-white/85 via-sky-50/75 to-sky-100/60 shadow-[0_4px_16px_-4px_rgba(14,165,233,0.34),inset_0_1px_0_rgba(255,255,255,0.95)] dark:border-sky-300/35 dark:from-sky-400/25 dark:via-cyan-400/18 dark:to-indigo-500/18 dark:shadow-[0_4px_18px_-4px_rgba(56,189,248,0.38)]"
                style={{
                  transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                  width: `${pillStyle.width}px`,
                  opacity: pillStyle.visible ? 1 : 0,
                  transition:
                    "transform 340ms cubic-bezier(0.22, 1, 0.36, 1), width 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease",
                }}
              />

              {PRIMARY_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeKey === item.key;
                const isHighlighted = (hoveredKey ?? activeKey) === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    ref={(el) => {
                      itemRefs.current[item.key] = el;
                    }}
                    onMouseEnter={() => {
                      setExploreOpen(false);
                      setHoveredKey(item.key);
                    }}
                    className={`relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 xl:px-3 ${
                      isHighlighted
                        ? "text-sky-800 dark:text-sky-100"
                        : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${
                        isHighlighted
                          ? "scale-110 text-sky-500 dark:text-cyan-300"
                          : "opacity-80"
                      }`}
                    />
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-[3px] left-1/2 h-[3px] w-3 -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400"
                      />
                    )}
                  </Link>
                );
              })}

              {/* 7th Magnetic Tab: 「探索 ▾」 Japanese Editorial Bento Directory */}
              <div
                ref={exploreAreaRef}
                className="relative"
                onMouseEnter={openExploreMenu}
                onMouseLeave={scheduleCloseExploreMenu}
              >
                <button
                  type="button"
                  ref={(el) => {
                    itemRefs.current["explore"] = el;
                  }}
                  onClick={() => setExploreOpen((v) => !v)}
                  aria-expanded={exploreOpen}
                  aria-haspopup="menu"
                  className={`relative z-10 flex items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 xl:px-3 ${
                    (hoveredKey ?? activeKey) === "explore" || exploreOpen
                      ? "text-sky-800 dark:text-sky-100"
                      : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                  }`}
                >
                  <Compass
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-500 ${
                      exploreOpen
                        ? "rotate-90 text-sky-500 dark:text-cyan-300"
                        : "opacity-80"
                    }`}
                  />
                  <span>探索</span>
                  <ChevronDown
                    className={`h-3 w-3 shrink-0 transition-transform duration-300 ${
                      exploreOpen ? "rotate-180 text-sky-500" : "opacity-65"
                    }`}
                  />
                  {activeKey === "explore" && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-[3px] left-1/2 h-[3px] w-3 -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400"
                    />
                  )}
                </button>

                {/* Floating Crystal Editorial Bento Popover */}
                {exploreOpen && (
                  <div
                    role="menu"
                    onMouseEnter={openExploreMenu}
                    onMouseLeave={scheduleCloseExploreMenu}
                    className="nav-pop-in ice-glass-strong absolute right-0 top-[calc(100%+12px)] z-50 w-[372px] rounded-3xl border border-white/75 p-3.5 shadow-[0_24px_64px_-14px_rgba(14,165,233,0.42)] dark:border-sky-300/25 dark:shadow-[0_24px_64px_-12px_rgba(2,132,199,0.5)]"
                  >
                    <div className="mb-2.5 flex items-center justify-between px-1">
                      <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-sky-600/85 dark:text-cyan-300/85">
                        SNOWFIELD INDEX // 全站索引
                      </span>
                      <span className="text-[10px] text-[var(--fg-muted)]">
                        07 — 10
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {EXPLORE_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = pathname.startsWith(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setExploreOpen(false)}
                            className={`group flex flex-col gap-1.5 rounded-2xl border p-2.5 transition ${
                              active
                                ? "border-sky-400/55 bg-sky-500/14 shadow-sm"
                                : "border-white/50 bg-white/45 hover:-translate-y-0.5 hover:border-sky-400/45 hover:bg-white/75 dark:border-sky-200/12 dark:bg-slate-900/45 dark:hover:bg-slate-900/75"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent}`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fg-muted)] opacity-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-500 group-hover:opacity-100" />
                            </div>
                            <div>
                              <p className="text-[13px] font-bold text-[var(--fg-primary)]">
                                {item.label}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-[10px] text-[var(--fg-muted)]">
                                {item.desc}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {/* Studio Theatrical Quick Actions */}
                    <div className="mt-2.5 flex items-center gap-2 border-t border-sky-300/25 pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setExploreOpen(false);
                          window.dispatchEvent(new Event("yukilog:replay-entrance"));
                        }}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-300/35 bg-white/50 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 transition hover:border-sky-400 hover:bg-sky-500/12 dark:bg-slate-900/45 dark:text-sky-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                        <span>重播 3D 开场 PV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExploreOpen(false);
                          window.dispatchEvent(new Event("yukilog:open-ed-credits"));
                        }}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-pink-300/35 bg-white/50 px-2.5 py-1.5 text-[11px] font-semibold text-pink-600 transition hover:border-pink-400 hover:bg-pink-500/10 dark:bg-slate-900/45 dark:text-pink-300"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>剧场版 ED 片尾</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Cluster: Tactile Controls */}
            <div className="relative z-10 flex shrink-0 items-center gap-1.5">
              {/* ⌘K Command Portal Button */}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="全局搜索与快捷命令"
                className="group flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-300/40 bg-white/50 px-2.5 py-1.5 text-xs font-medium text-[var(--fg-secondary)] shadow-sm transition hover:border-sky-400/80 hover:bg-white/75 hover:text-[var(--fg-primary)] dark:bg-slate-900/45 dark:hover:bg-slate-900/75"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-sky-500 transition-transform duration-300 group-hover:scale-110" />
                <span className="hidden whitespace-nowrap sm:inline">任意门</span>
                <kbd className="hidden rounded-md bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300 sm:inline">
                  ⌘K
                </kbd>
              </button>

              {/* Compact Quick Audio Toggle (Always reachable even on <xl screens) */}
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
                title={
                  bgmState.playing
                    ? `暂停：${bgmState.trackTitle || "冬日 BGM"}`
                    : "播放冬日 BGM"
                }
                aria-label={bgmState.playing ? "暂停冬日 BGM" : "播放冬日 BGM"}
                className={`relative flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                  bgmState.playing
                    ? "border-sky-400/65 bg-gradient-to-br from-sky-400/20 to-pink-400/20 text-sky-600 shadow-sm dark:text-cyan-200"
                    : "border-sky-300/40 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/40 dark:hover:text-sky-300"
                }`}
              >
                {bgmState.playing ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                )}
              </button>

              {/* 3-State Snowfall Switch */}
              <button
                type="button"
                onClick={cycleSnowLevel}
                title={snowTooltip}
                aria-label={snowTooltip}
                className={`relative flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                  snowLevel === "off"
                    ? "border-transparent bg-white/25 text-[var(--fg-muted)] hover:border-sky-300/35 hover:bg-white/50 dark:bg-slate-900/25"
                    : snowLevel === "blizzard"
                      ? "border-sky-400/70 bg-sky-400/22 text-sky-600 shadow-sm dark:text-sky-200"
                      : "border-sky-300/40 bg-white/45 text-sky-500 hover:border-sky-400 dark:bg-slate-900/40 dark:text-sky-300"
                }`}
              >
                <Snowflake
                  className={`h-4 w-4 ${
                    snowLevel === "blizzard" ? "animate-spin-slow" : ""
                  }`}
                />
                {snowLevel !== "off" && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full ${
                      snowLevel === "blizzard"
                        ? "bg-pink-400 shadow-[0_0_6px_rgba(244,114,182,0.9)]"
                        : "bg-sky-400"
                    }`}
                  />
                )}
              </button>

              {/* Celestial Day / Night Morph Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === "light" ? "切换至极光雪夜" : "切换至冰晶水昼"}
                aria-label="切换昼夜主题"
                className="group relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-sky-300/40 bg-white/45 text-sky-600 transition hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/40 dark:text-amber-300"
              >
                {theme === "light" ? (
                  <Moon className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-12" />
                ) : (
                  <Sun className="h-4 w-4 transition-transform duration-500 group-hover:rotate-90" />
                )}
              </button>

              {/* Mobile Menu Trigger */}
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="展开导航菜单"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/40 bg-white/45 text-[var(--fg-primary)] lg:hidden dark:bg-slate-900/40"
              >
                {mobileOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
            </div>
          </nav>

          {/* Mobile Crystal Bento Drawer */}
          {mobileOpen && (
            <div className="nav-pop-in ice-glass-strong mt-2 rounded-3xl border border-white/65 p-3.5 shadow-xl lg:hidden dark:border-sky-300/20">
              <div className="grid grid-cols-2 gap-2">
                {ALL_MOBILE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "bg-sky-500/18 text-sky-700 dark:text-sky-200"
                          : "bg-white/35 text-[var(--fg-secondary)] hover:bg-white/60 dark:bg-slate-900/35 dark:hover:bg-sky-300/10"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-sky-500 dark:text-cyan-300" />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-mono text-[10px] opacity-45">
                        {item.code}
                      </span>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-2.5 flex gap-2 border-t border-sky-300/25 pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    window.dispatchEvent(new Event("yukilog:replay-entrance"));
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-300/35 bg-white/50 py-2 text-xs font-semibold text-sky-700 dark:bg-slate-900/45 dark:text-sky-200"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>重播开场 PV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    window.dispatchEvent(new Event("yukilog:open-ed-credits"));
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-pink-300/35 bg-white/50 py-2 text-xs font-semibold text-pink-600 dark:bg-slate-900/45 dark:text-pink-300"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>剧场版 ED</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
