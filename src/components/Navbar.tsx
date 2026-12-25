"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Aperture,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Camera,
  ChevronDown,
  Compass,
  HeartHandshake,
  Home,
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
import { useBackground } from "./BackgroundProvider";
import { SearchModal } from "./SearchModal";
import { siteConfig } from "@/lib/site-config";
import { getOptimizedImageUrl } from "@/lib/media";

const PRIMARY_ITEMS = [
  { key: "home", href: "/", label: "雪境", code: "01", icon: Home },
  { key: "posts", href: "/posts", label: "文章和项目", code: "02", icon: BookOpen },
  { key: "moments", href: "/moments", label: "碎碎念", code: "03", icon: Sparkles },
  { key: "gallery", href: "/gallery", label: "相册", code: "04", icon: Camera },
  { key: "music", href: "/music", label: "音乐", code: "05", icon: Music2 },
  { key: "acg", href: "/acg", label: "番剧和游戏", code: "06", icon: Tv },
  { key: "about", href: "/about", label: "关于我", code: "07", icon: User },
  { key: "friends", href: "/friends", label: "友链", code: "08", icon: HeartHandshake },
] as const;

const EXPLORE_ITEMS = [
  {
    href: "/archive",
    label: "时光归档",
    code: "09",
    desc: "全站检索 · 编年时间线足迹",
    icon: CalendarClock,
    accent: "from-indigo-400/20 to-sky-300/20 text-indigo-600 dark:text-indigo-300",
  },
  {
    href: "/focus",
    label: "雪境自习室",
    code: "10",
    desc: "番茄钟专注 · 全屏时钟屏保 · LRC",
    icon: Timer,
    accent: "from-cyan-400/20 to-teal-300/20 text-cyan-600 dark:text-cyan-300",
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
  if (pathname.startsWith("/posts")) return { code: "CH.02", label: "文章和项目" };
  if (pathname.startsWith("/moments")) return { code: "CH.03", label: "生活碎片" };
  if (pathname.startsWith("/gallery")) return { code: "CH.04", label: "视觉画廊" };
  if (pathname.startsWith("/music")) return { code: "CH.05", label: "黑胶音屋" };
  if (pathname.startsWith("/acg")) return { code: "CH.06", label: "番剧和游戏" };
  if (pathname.startsWith("/about")) return { code: "CH.07", label: "关于我" };
  if (pathname.startsWith("/friends")) return { code: "CH.08", label: "友链留言" };
  if (pathname.startsWith("/archive")) return { code: "CH.09", label: "时光归档" };
  if (pathname.startsWith("/focus")) return { code: "CH.10", label: "自习工具" };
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
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    snowLevel,
    cycleSnowLevel,
    pureMode,
    togglePureMode,
  } = useYukiTheme();
  const { backgrounds, displayIndex, displayScene, isSwitching, cycleNext } =
    useBackground();

  const [prefetchedHrefs, setPrefetchedHrefs] = useState<Record<string, boolean>>({});
  const warmRoute = useCallback(
    (href: string) => {
      if (!href || href === pathname) return;
      setPrefetchedHrefs((prev) => (prev[href] ? prev : { ...prev, [href]: true }));
      router.prefetch(href);
    },
    [pathname, router]
  );

  // Gently pre-warm core top-level routes one-by-one AFTER initial paint settles,
  // so clicking any Navbar tab switches instantly from the client Router Cache.
  useEffect(() => {
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (conn?.saveData || conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") {
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const routesToWarm = PRIMARY_ITEMS.map((item) => item.href).filter(
      (href) => href !== pathname
    );

    const startWarm = () => {
      if (cancelled) return;
      routesToWarm.forEach((href, idx) => {
        const id = window.setTimeout(() => {
          if (cancelled || document.hidden) return;
          setPrefetchedHrefs((prev) =>
            prev[href] ? prev : { ...prev, [href]: true }
          );
        }, idx * 180);
        timers.push(id);
      });
    };

    const kickId = window.setTimeout(() => {
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (typeof win.requestIdleCallback === "function") {
        win.requestIdleCallback(startWarm, { timeout: 1800 });
      } else {
        startWarm();
      }
    }, 1100);
    timers.push(kickId);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [pathname]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [dropletTick, setDropletTick] = useState(0);
  const [pureToast, setPureToast] = useState<string | null>(null);
  const pureToastTimerRef = useRef<number | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressTipRef = useRef<HTMLSpanElement | null>(null);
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
  const navRectRef = useRef<DOMRect | null>(null);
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
  }, [hoveredKey, activeKey, pathname, bgmState.playing, syncPill]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => syncPill(hoveredKey));
    ro.observe(rail);
    return () => ro.disconnect();
  }, [hoveredKey, syncPill]);

  // Smooth scroll-morphing & zero-rerender 2px luminous crystal progress beam
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      const nextScrolled = y > 28;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 20 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (progressTipRef.current) {
        progressTipRef.current.style.opacity = ratio > 0.01 ? "1" : "0";
      }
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
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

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

  // Zero-rerender, zero-reflow cursor-tracking crystal spotlight (caches rect on enter/resize)
  const handleShellMouseEnter = () => {
    const el = navShellRef.current;
    if (el) navRectRef.current = el.getBoundingClientRect();
  };

  const handleShellMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = navShellRef.current;
    if (!el) return;
    const rect = navRectRef.current ?? el.getBoundingClientRect();
    navRectRef.current = rect;
    el.style.setProperty("--nav-mx", `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty("--nav-my", `${(e.clientY - rect.top).toFixed(1)}px`);
    el.style.setProperty("--nav-spot", "1");
  };

  const handleShellMouseLeave = () => {
    navRectRef.current = null;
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

  useEffect(() => {
    const onWave = () => setDropletTick((n) => n + 1);
    window.addEventListener("yukilog:fluid-wave", onWave);
    return () => window.removeEventListener("yukilog:fluid-wave", onWave);
  }, []);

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
            onMouseEnter={handleShellMouseEnter}
            onMouseMove={handleShellMouseMove}
            onMouseLeave={handleShellMouseLeave}
            aria-label="主导航栏"
            className={`ice-glass-strong relative flex items-center justify-between gap-2 rounded-[1.2rem] px-3 transition-all duration-300 sm:px-3.5 ${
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

              {/* 2px Luminous Ice-Prism Scroll Progress Beam (GPU transform, zero React rerenders) */}
              <div className="absolute inset-x-0 bottom-0 h-[2px] bg-sky-500/8 dark:bg-sky-300/8">
                <div
                  ref={progressBarRef}
                  className="relative h-full w-full origin-left bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400 will-change-transform"
                  style={{ transform: "scaleX(0)" }}
                >
                  <span
                    ref={progressTipRef}
                    style={{ opacity: 0 }}
                    className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_2px_rgba(56,189,248,0.95)] transition-opacity duration-200"
                  />
                </div>
              </div>
            </div>

            {/* Left Cluster: Brand Prism + Live Chapter / BGM Dynamic Telemetry */}
            <div className="relative z-10 flex min-w-0 shrink-0 items-center gap-2">
              <Link
                href="/"
                prefetch={prefetchedHrefs["/"] ? true : false}
                onMouseEnter={() => warmRoute("/")}
                onFocus={() => warmRoute("/")}
                className="group flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1 transition"
              >
                <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-sky-100/60 shadow-md shadow-sky-400/35 transition-transform duration-300 group-hover:scale-105 dark:border-sky-300/45 dark:bg-slate-800/70">
                  <img
                    src={getOptimizedImageUrl(siteConfig.author.avatar, 160, 88)}
                    alt={siteConfig.author.name}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </span>
                <div className="flex h-8 flex-col justify-between py-[1px]">
                  <span className="inline-flex items-baseline gap-0.5 bg-gradient-to-r from-slate-900 via-sky-700 to-indigo-600 bg-clip-text text-[15px] font-extrabold leading-none tracking-tight text-transparent dark:from-white dark:via-sky-200 dark:to-cyan-300">
                    <span>Maki Cat</span>
                    {/* Waaark wrk.-inspired bouncing crystal liquid droplets on wave/route transition */}
                    <span
                      key={dropletTick}
                      aria-hidden="true"
                      className="inline-flex items-end gap-[2px] pl-0.5"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full bg-sky-400 ${
                          dropletTick > 0 ? "fluid-brand-drop" : ""
                        }`}
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className={`h-1 w-1 rounded-full bg-cyan-300 ${
                          dropletTick > 0 ? "fluid-brand-drop" : ""
                        }`}
                        style={{ animationDelay: "90ms" }}
                      />
                    </span>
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
                className="hidden h-5 w-[1px] bg-gradient-to-b from-transparent via-sky-400/45 to-transparent xl:block"
              />

              {/* Live Dynamic Telemetry Pill (Appears at >=1280px so every viewport has generous breathing room) */}
              {bgmState.playing ? (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
                  title={`正在播放：${bgmState.trackTitle || "冬日 BGM"}（点击暂停）`}
                  aria-label="暂停当前背景音乐"
                  className="group hidden w-[64px] shrink-0 items-center justify-center gap-1 rounded-xl border border-sky-400/60 bg-gradient-to-r from-sky-500/16 via-cyan-400/14 to-pink-400/16 px-2 py-1 text-[11px] font-semibold text-sky-700 shadow-[0_2px_12px_-3px_rgba(14,165,233,0.32)] transition hover:border-sky-400 dark:border-cyan-300/40 dark:text-sky-100 xl:inline-flex"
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
                  <span className="font-mono text-[10px] font-bold tracking-wider">
                    BGM
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  title={`当前频道：${telemetry.code} ${telemetry.label}（点击回到顶部）`}
                  className="hidden w-[64px] shrink-0 items-center justify-center gap-1 rounded-xl border border-sky-300/45 bg-gradient-to-r from-white/70 via-sky-50/55 to-cyan-50/45 px-2 py-1 text-[11px] shadow-[0_2px_10px_-3px_rgba(14,165,233,0.22)] transition hover:border-sky-400/70 hover:bg-white/80 dark:border-sky-300/25 dark:from-slate-900/60 dark:to-sky-950/50 dark:hover:border-sky-300/45 xl:inline-flex"
                >
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-65" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-cyan-300" />
                  </span>
                  <span className="font-mono text-[10px] font-bold tracking-wider text-sky-700 dark:text-cyan-300">
                    {telemetry.code}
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
                    prefetch={prefetchedHrefs[item.href] ? true : false}
                    ref={(el) => {
                      itemRefs.current[item.key] = el;
                    }}
                    onMouseEnter={() => {
                      setExploreOpen(false);
                      setHoveredKey(item.key);
                      warmRoute(item.href);
                    }}
                    onFocus={() => warmRoute(item.href)}
                    className={`relative z-10 flex items-center gap-1 whitespace-nowrap rounded-xl px-1.5 py-1.5 text-[12px] font-semibold transition-colors duration-200 xl:px-2 xl:text-[12.5px] ${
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
                  className={`relative z-10 flex items-center gap-1 whitespace-nowrap rounded-xl px-1.5 py-1.5 text-[12.5px] font-semibold transition-colors duration-200 xl:px-2 xl:text-[13px] ${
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
                    className="nav-pop-in ice-glass-strong absolute right-0 top-[calc(100%+12px)] z-50 w-[308px] rounded-3xl border border-white/75 p-3 shadow-[0_24px_64px_-14px_rgba(14,165,233,0.42)] dark:border-sky-300/25 dark:shadow-[0_24px_64px_-12px_rgba(2,132,199,0.5)]"
                  >
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-sky-600/85 dark:text-cyan-300/85">
                        SNOWFIELD INDEX // 更多空间
                      </span>
                      <span className="text-[10px] text-[var(--fg-muted)]">
                        09 — 10
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {EXPLORE_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = pathname.startsWith(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            prefetch={prefetchedHrefs[item.href] ? true : false}
                            role="menuitem"
                            onMouseEnter={() => warmRoute(item.href)}
                            onFocus={() => warmRoute(item.href)}
                            onClick={() => setExploreOpen(false)}
                            className={`group flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
                              active
                                ? "border-sky-400/55 bg-sky-500/14 shadow-sm"
                                : "border-white/50 bg-white/45 hover:-translate-y-0.5 hover:border-sky-400/45 hover:bg-white/75 dark:border-sky-200/12 dark:bg-slate-900/45 dark:hover:bg-slate-900/75"
                            }`}
                          >
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent}`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="text-[13px] font-bold text-[var(--fg-primary)]">
                                  {item.label}
                                </p>
                                <span className="font-mono text-[9px] text-[var(--fg-muted)]">
                                  {item.code}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">
                                {item.desc}
                              </p>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)] opacity-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-500 group-hover:opacity-100" />
                          </Link>
                        );
                      })}
                    </div>

                    {/* Studio Theatrical Quick Action */}
                    <div className="mt-2.5 border-t border-sky-300/25 pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setExploreOpen(false);
                          window.dispatchEvent(new Event("yukilog:replay-entrance"));
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-300/35 bg-white/50 px-3 py-2 text-[11px] font-semibold text-sky-700 transition hover:border-sky-400 hover:bg-sky-500/12 dark:bg-slate-900/45 dark:text-sky-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                        <span>重播 3D 开场 PV 动画</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Cluster: Search Portal + Frosted Atmosphere Dock */}
            <div className="relative z-10 flex shrink-0 items-center gap-1.5">
              {/* ⌘K Command Portal Button */}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="全局搜索与快捷命令"
                title="全局搜索（Ctrl / Cmd + K）"
                className="group flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-300/40 bg-white/50 px-2 text-xs font-medium text-[var(--fg-secondary)] shadow-sm transition hover:border-sky-400/80 hover:bg-white/75 hover:text-[var(--fg-primary)] dark:bg-slate-900/45 dark:hover:bg-slate-900/75"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-sky-500 transition-transform duration-300 group-hover:scale-110" />
                <span className="hidden whitespace-nowrap sm:inline lg:hidden">
                  搜索
                </span>
                <kbd className="hidden rounded-md bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300 sm:inline lg:hidden">
                  ⌘K
                </kbd>
              </button>

              {/* Unified Frosted Atmosphere Control Dock */}
              <div className="flex shrink-0 items-center gap-0.5 rounded-2xl border border-white/55 bg-white/35 p-0.5 shadow-inner shadow-sky-900/5 dark:border-sky-200/12 dark:bg-slate-950/30">
                {/* Quick Prism Backdrop Switch */}
                {backgrounds.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      cycleNext({
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2,
                      });
                    }}
                    title={`切换雪境壁纸（当前：${displayScene.title} ${displayIndex + 1}/${backgrounds.length}）`}
                    aria-label={`切换雪境壁纸，当前 ${displayScene.title}`}
                    className="group relative flex h-7 w-7 items-center justify-center rounded-xl text-sky-600 transition hover:bg-white/70 hover:text-pink-500 active:scale-[0.94] dark:text-cyan-300 dark:hover:bg-slate-900/65 dark:hover:text-pink-300"
                  >
                    <Aperture
                      className={`h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90 ${
                        isSwitching ? "animate-spin" : ""
                      }`}
                    />
                  </button>
                )}

                {/* Compact Quick Audio Toggle */}
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
                  title={
                    bgmState.playing
                      ? `暂停：${bgmState.trackTitle || "冬日 BGM"}`
                      : "播放冬日 BGM"
                  }
                  aria-label={bgmState.playing ? "暂停冬日 BGM" : "播放冬日 BGM"}
                  className={`relative flex h-7 w-7 items-center justify-center rounded-xl transition active:scale-[0.94] ${
                    bgmState.playing
                      ? "bg-gradient-to-br from-sky-400/25 to-pink-400/25 text-sky-700 shadow-sm dark:text-cyan-200"
                      : "text-[var(--fg-secondary)] hover:bg-white/70 hover:text-sky-600 dark:hover:bg-slate-900/65 dark:hover:text-sky-300"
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
                  title={
                    pureMode
                      ? "纯净模式已关闭飘雪（点击右侧纯净按钮恢复特效）"
                      : snowTooltip
                  }
                  aria-label={pureMode ? "纯净模式已关闭飘雪" : snowTooltip}
                  className={`relative flex h-7 w-7 items-center justify-center rounded-xl transition active:scale-[0.94] ${
                    pureMode || snowLevel === "off"
                      ? "text-[var(--fg-muted)] opacity-60 hover:bg-white/60 dark:hover:bg-slate-900/55"
                      : snowLevel === "blizzard"
                        ? "bg-sky-400/24 text-sky-600 shadow-sm dark:text-sky-200"
                        : "text-sky-500 hover:bg-white/70 dark:text-sky-300 dark:hover:bg-slate-900/65"
                  }`}
                >
                  <Snowflake
                    className={`h-3.5 w-3.5 ${
                      !pureMode && snowLevel === "blizzard"
                        ? "animate-spin-slow"
                        : ""
                    }`}
                  />
                  {!pureMode && snowLevel !== "off" && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-0.5 right-0.5 h-1.5 w-1.5 rounded-full ${
                        snowLevel === "blizzard"
                          ? "bg-pink-400 shadow-[0_0_6px_rgba(244,114,182,0.9)]"
                          : "bg-sky-400"
                      }`}
                    />
                  )}
                </button>

                {/* All-FX Master Pure Mode Toggle (Magic Circles · Snowfall · Paper Plane · Click FX) */}
                <button
                  type="button"
                  data-testid="navbar-pure-mode-btn"
                  aria-pressed={pureMode}
                  onClick={() => {
                    const nextPure = !pureMode;
                    togglePureMode();
                    setPureToast(
                      nextPure
                        ? "纯净模式已开启 · 已关闭魔法阵、飘雪、纸飞机与点击特效"
                        : "已恢复全站雪境特效"
                    );
                    if (pureToastTimerRef.current !== null) {
                      window.clearTimeout(pureToastTimerRef.current);
                    }
                    pureToastTimerRef.current = window.setTimeout(() => {
                      setPureToast(null);
                      pureToastTimerRef.current = null;
                    }, 2400);
                  }}
                  title={
                    pureMode
                      ? "纯净模式已开启（已关闭魔法阵 · 飘雪 · 纸飞机 · 点击特效，点击恢复）"
                      : "关闭所有特效（魔法阵 · 飘雪 · 纸飞机 · 点击特效），进入纯净模式"
                  }
                  aria-label={
                    pureMode
                      ? "关闭纯净模式，恢复全站特效"
                      : "开启纯净模式，关闭所有特效"
                  }
                  className={`group relative flex h-7 w-7 items-center justify-center rounded-xl transition active:scale-[0.94] ${
                    pureMode
                      ? "bg-emerald-500/18 text-emerald-700 shadow-sm dark:bg-emerald-400/20 dark:text-emerald-300"
                      : "text-sky-600 hover:bg-white/70 hover:text-emerald-600 dark:text-sky-300 dark:hover:bg-slate-900/65 dark:hover:text-emerald-300"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 transition-transform duration-300 group-hover:scale-105" />
                  {pureMode && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute h-[1.75px] w-4 -rotate-45 rounded-full bg-current"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.9)]"
                      />
                    </>
                  )}
                </button>

                {/* Celestial Day / Night Morph Toggle */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={theme === "light" ? "切换至极光雪夜" : "切换至冰晶水昼"}
                  aria-label="切换昼夜主题"
                  className="group relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-xl text-sky-600 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/70 hover:text-indigo-600 active:scale-[0.94] dark:text-amber-300 dark:hover:bg-slate-900/65"
                >
                  {theme === "light" ? (
                    <Moon className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-12" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90" />
                  )}
                </button>
              </div>

              {/* Animated Morphing 2-Line Mobile Menu Toggle (B7) */}
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label={mobileOpen ? "关闭导航菜单" : "展开导航菜单"}
                aria-expanded={mobileOpen}
                className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/40 bg-white/45 text-[var(--fg-primary)] transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] lg:hidden dark:bg-slate-900/40"
              >
                <span className="relative flex h-3.5 w-4 flex-col items-center justify-center">
                  <span
                    className={`absolute h-[1.75px] w-4 rounded-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      mobileOpen ? "translate-y-0 rotate-45" : "-translate-y-[3.5px]"
                    }`}
                  />
                  <span
                    className={`absolute h-[1.75px] w-4 rounded-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      mobileOpen ? "translate-y-0 -rotate-45" : "translate-y-[3.5px]"
                    }`}
                  />
                </span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Full-Height Frosted Glass Mobile Panel with 60ms Staggered Link Entrance (B7) */}
      {mounted &&
        mobileOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="移动端全站导航"
            className="fixed inset-0 z-50 flex flex-col bg-sky-50/92 backdrop-blur-2xl lg:hidden dark:bg-slate-950/94"
          >
            <div className="flex items-center justify-between border-b border-sky-300/25 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-cyan-400 to-indigo-500 text-white shadow-md shadow-sky-400/30">
                  <Snowflake className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--fg-primary)]">
                    Maki Cat の小破站
                  </p>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-sky-600/80 dark:text-cyan-300/80">
                    SNOWFIELD DIRECTORY
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="关闭导航菜单"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/40 bg-white/70 text-[var(--fg-primary)] transition active:scale-[0.96] dark:bg-slate-900/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <div className="grid grid-cols-1 gap-2">
                {ALL_MOBILE_ITEMS.map((item, idx) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const staggerMs = Math.min(idx * 60, 360);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      style={{ animationDelay: `${staggerMs}ms` }}
                      className={`mobile-link-rise flex items-center justify-between rounded-2xl border px-4 py-3 text-base font-medium transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                        active
                          ? "border-sky-400/50 bg-sky-500/16 text-sky-700 dark:text-sky-200"
                          : "border-white/60 bg-white/60 text-[var(--fg-primary)] hover:border-sky-400/40 hover:bg-white/85 dark:border-sky-200/12 dark:bg-slate-900/60"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-sky-500 dark:text-cyan-300" />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-mono text-xs text-[var(--fg-muted)]">
                        {item.code}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            <div className="space-y-2 border-t border-sky-300/25 px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  togglePureMode();
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                  pureMode
                    ? "border-emerald-400/55 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-sky-300/45 bg-white/75 text-[var(--fg-primary)] dark:bg-slate-900/75"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {pureMode
                    ? "纯净模式已开启（点击恢复特效）"
                    : "关闭所有特效 · 进入纯净模式"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  window.dispatchEvent(new Event("yukilog:replay-entrance"));
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/45 bg-white/75 py-2.5 text-sm font-semibold text-sky-700 transition active:scale-[0.98] dark:bg-slate-900/75 dark:text-sky-200"
              >
                <Sparkles className="h-4 w-4 text-cyan-500" />
                <span>重播 3D 开场 PV 动画</span>
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Floating Pure-Mode Status Whisper Below Navbar */}
      {pureToast && (
        <div
          role="status"
          data-testid="navbar-pure-toast"
          className="pointer-events-none fixed inset-x-0 top-[74px] z-50 flex justify-center px-4"
        >
          <div className="deck-panel-enter inline-flex items-center gap-2 rounded-full border border-white/75 bg-white/88 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-[0_12px_32px_-12px_rgba(14,165,233,0.45)] backdrop-blur-xl dark:border-sky-300/25 dark:bg-slate-900/88 dark:text-sky-100">
            <span
              className={`h-2 w-2 rounded-full ${
                pureMode ? "bg-emerald-500" : "bg-sky-400"
              }`}
            />
            <span>{pureToast}</span>
          </div>
        </div>
      )}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
