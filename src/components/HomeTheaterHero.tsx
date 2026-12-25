"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  Gamepad2,
  Github,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Maximize2,
  Palette,
  Snowflake,
  Sparkles,
  Tv,
  X,
} from "lucide-react";
import type { BackgroundScene, GameUidEntry } from "@/lib/site-settings";
import {
  DEFAULT_BACKDROP_SETTINGS,
  DEFAULT_GREETING_SETTINGS,
  isLightHexColor,
  normalizeBackdropSettings,
  normalizeGreetingSettings,
  resolveTimeGreeting,
  SITE_SOLID_COLORS,
  type GreetingSettings,
  type PaperPlaneSettings,
  type SiteBackdropSettings,
} from "@/lib/site-customization";
import { useBackground } from "./BackgroundProvider";
import { BilibiliTvIcon } from "./BilibiliTvIcon";
import { HeroKittyTitle } from "./HeroKittyTitle";
import { HeroPaperPlane } from "./HeroPaperPlane";
import { HomeBackdropPrism } from "./HomeBackdropPrism";
import { HomeWallpaperMode } from "./HomeWallpaperMode";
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
  githubUrl: string;
  stats: {
    postCount: number;
    momentCount: number;
    acgCount: number;
    totalWords: number;
  };
  gameUids: GameUidEntry[];
  paperPlane?: PaperPlaneSettings;
  greetings?: GreetingSettings;
  backdrop?: SiteBackdropSettings;
}

const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

interface SceneAtmosphere {
  epCode: string;
  epTag: string;
  jpPoem: string;
  coord: string;
}

const FALLBACK_POEMS = [
  "隔窗听雪，白银静谧。",
  "星尘落夜，湖光摇曳。",
  "初雪午后，窗边灯暖。",
  "落雪时分，蓝调微光。",
];

const SCENE_ATMOSPHERE_MAP: Record<string, Omit<SceneAtmosphere, "epCode">> = {
  "wp-eclipse-horizon": {
    epTag: "ECLIPSE HORIZON // 2K",
    jpPoem: "雪原流萤，日蚀生光。",
    coord: "35°41'N · ECLIPSE HORIZON",
  },
  "wp-sky-archway": {
    epTag: "SKY ARCHWAY // 2K",
    jpPoem: "云廊瞰城，晚风栖翼。",
    coord: "35°41'N · SKY ARCHWAY",
  },
  "wp-sunlit-florist": {
    epTag: "SUNLIT FLORIST // 2K",
    jpPoem: "窗明花暖，拂袖生香。",
    coord: "35°41'N · SUNLIT FLORIST",
  },
  "wp-snow-bunny": {
    epTag: "SNOW BUNNY DAY // 2K",
    jpPoem: "初雪盈袖，白兔踏霜。",
    coord: "43°03'N · SNOW BUNNY",
  },
  "wp-azure-blade": {
    epTag: "AZURE BLADE // 2K",
    jpPoem: "圣堂微光，冰刃星芒。",
    coord: "48°51'N · AZURE SANCTUM",
  },
  "wp-sunset-sanctuary": {
    epTag: "SUNSET SANCTUARY // 2K",
    jpPoem: "暮光垂殿，星辉曳衣。",
    coord: "45°26'N · SUNSET COLONNADE",
  },
  "wp-twilight-train": {
    epTag: "TWILIGHT TRAIN // 2K",
    jpPoem: "电车穿暮，窗影浮光。",
    coord: "35°39'N · TWILIGHT LINE",
  },
  "wp-maple-engawa": {
    epTag: "MAPLE ENGAWA // 2K",
    jpPoem: "红叶临檐，暖茶微甜。",
    coord: "35°01'N · MAPLE VERANDA",
  },
  "wp-dawn-banner": {
    epTag: "DAWN BANNER // 2K",
    jpPoem: "风扬圣旗，残阳镀甲。",
    coord: "48°51'N · CITADEL DUSK",
  },
  "bg-crystal-sanctuary": {
    epTag: "CRYSTAL CONSERVATORY",
    jpPoem: "隔窗听雪，白银静谧。",
    coord: "35°41'N · CRYSTAL SANCTUARY",
  },
  "bg-aurora-lake": {
    epTag: "AURORA TWILIGHT LAKE",
    jpPoem: "星尘落夜，湖光摇曳。",
    coord: "68°26'N · AURORA LAKE",
  },
  "bg-winter-tea": {
    epTag: "FIRST SNOWFALL WINDOW",
    jpPoem: "初雪午后，窗边灯暖。",
    coord: "43°03'N · SNOWFALL WINDOW",
  },
  "bg-ice-water": {
    epTag: "BLUE HOUR // WATERLIGHT",
    jpPoem: "落雪时分，蓝调微光。",
    coord: "35°41'N · BLUE HOUR",
  },
};

function resolveSceneAtmosphere(
  scene: BackgroundScene,
  index: number
): SceneAtmosphere {
  const epCode = `EP.${String(index + 1).padStart(2, "0")}`;
  const preset = SCENE_ATMOSPHERE_MAP[scene.id];
  if (preset) {
    return { epCode, ...preset };
  }
  return {
    epCode,
    epTag: (scene.subtitle || "SNOWFIELD ARCHIVE").toUpperCase(),
    jpPoem: FALLBACK_POEMS[index % FALLBACK_POEMS.length],
    coord: `35°41'N · ${scene.title || "SNOWFIELD"}`,
  };
}

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

interface ClockSnap {
  hour: number;
  timeStr: string;
  dateStr: string;
  dayProgress: number;
}

function computeClock(d: Date): ClockSnap {
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  return {
    hour: h,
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
  githubUrl,
  stats,
  gameUids,
  paperPlane,
  greetings = DEFAULT_GREETING_SETTINGS,
  backdrop = DEFAULT_BACKDROP_SETTINGS,
}: HomeTheaterHeroProps) {
  const { displayIndex, displayScene } = useBackground();
  const sceneMeta = resolveSceneAtmosphere(displayScene, displayIndex);

  const [greetingCfg, setGreetingCfg] = useState<GreetingSettings>(() =>
    normalizeGreetingSettings(greetings)
  );
  const [clock, setClock] = useState<ClockSnap | null>(null);
  const [mounted, setMounted] = useState(false);
  const [wallpaperModeOpen, setWallpaperModeOpen] = useState(false);
  const [modeMenuPhase, setModeMenuPhase] = useState<
    "closed" | "open" | "exiting"
  >("closed");
  const [backdropState, setBackdropState] = useState<SiteBackdropSettings>(() =>
    normalizeBackdropSettings(backdrop)
  );
  const [uidPhase, setUidPhase] = useState<"closed" | "loading" | "open" | "exiting">("closed");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const uidTimerRef = useRef<number | null>(null);
  const modeMenuTimerRef = useRef<number | null>(null);
  const modeMenuWrapRef = useRef<HTMLDivElement | null>(null);
  const topMetaRef = useRef<HTMLDivElement | null>(null);
  const poetryRef = useRef<HTMLDivElement | null>(null);
  const leftWingRef = useRef<HTMLDivElement | null>(null);
  const rightWingRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setGreetingCfg(normalizeGreetingSettings(greetings));
  }, [greetings]);

  useEffect(() => {
    setBackdropState(normalizeBackdropSettings(backdrop));
  }, [backdrop]);

  useEffect(() => {
    const onSettingsUpdated = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          greetings?: GreetingSettings;
          backdrop?: SiteBackdropSettings;
        }>
      ).detail;
      if (detail?.greetings) {
        setGreetingCfg(normalizeGreetingSettings(detail.greetings));
      }
      if (detail?.backdrop) {
        setBackdropState(normalizeBackdropSettings(detail.backdrop));
      }
    };
    window.addEventListener("yukilog:site-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener(
        "yukilog:site-settings-updated",
        onSettingsUpdated
      );
    };
  }, []);

  const closeModeMenu = useCallback((afterClosed?: () => void) => {
    if (modeMenuTimerRef.current !== null) {
      window.clearTimeout(modeMenuTimerRef.current);
      modeMenuTimerRef.current = null;
    }
    setModeMenuPhase((curr) => {
      if (curr === "closed") {
        if (afterClosed) afterClosed();
        return curr;
      }
      modeMenuTimerRef.current = window.setTimeout(() => {
        setModeMenuPhase("closed");
        modeMenuTimerRef.current = null;
        if (afterClosed) afterClosed();
      }, 190);
      return "exiting";
    });
  }, []);

  const toggleModeMenu = useCallback(() => {
    if (modeMenuPhase === "open") {
      closeModeMenu();
    } else {
      if (modeMenuTimerRef.current !== null) {
        window.clearTimeout(modeMenuTimerRef.current);
        modeMenuTimerRef.current = null;
      }
      setModeMenuPhase("open");
    }
  }, [modeMenuPhase, closeModeMenu]);

  const applyQuickBackdrop = useCallback(
    (patch: Partial<SiteBackdropSettings>) => {
      const next = normalizeBackdropSettings({
        ...backdropState,
        ...patch,
      });
      setBackdropState(next);
      document.documentElement.dataset.backdropMode = next.mode;
      document.documentElement.dataset.solidTone = isLightHexColor(
        next.solidColor
      )
        ? "light"
        : "dark";
      document.documentElement.style.setProperty(
        "--site-solid-bg",
        next.solidColor
      );
      window.dispatchEvent(
        new CustomEvent("yukilog:site-settings-updated", {
          detail: { backdrop: next },
        })
      );
    },
    [backdropState]
  );

  // Dismiss 3-category mode menu on outside click or Escape
  useEffect(() => {
    if (modeMenuPhase !== "open") return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        modeMenuWrapRef.current &&
        !modeMenuWrapRef.current.contains(e.target as Node)
      ) {
        closeModeMenu();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModeMenu();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modeMenuPhase, closeModeMenu]);

  const clockMood =
    greetingCfg.enabled && clock !== null
      ? resolveTimeGreeting(clock.hour, greetingCfg)
      : null;

  const handleCloseWallpaperMode = useCallback(() => {
    setWallpaperModeOpen(false);
  }, []);

  const openUidModal = useCallback(() => {
    if (uidTimerRef.current !== null) {
      window.clearTimeout(uidTimerRef.current);
      uidTimerRef.current = null;
    }
    window.dispatchEvent(new Event("yukilog:uid-opened"));
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setUidPhase("open");
      return;
    }
    setUidPhase("loading");
    uidTimerRef.current = window.setTimeout(() => {
      setUidPhase("open");
      uidTimerRef.current = null;
    }, 440);
  }, []);

  const closeUidModal = useCallback(() => {
    if (uidTimerRef.current !== null) {
      window.clearTimeout(uidTimerRef.current);
      uidTimerRef.current = null;
    }
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setUidPhase("closed");
      return;
    }
    setUidPhase((curr) => {
      if (curr === "closed" || curr === "exiting") return curr;
      uidTimerRef.current = window.setTimeout(() => {
        setUidPhase("closed");
        uidTimerRef.current = null;
      }, 280);
      return "exiting";
    });
  }, []);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (uidTimerRef.current !== null) {
        window.clearTimeout(uidTimerRef.current);
      }
      if (modeMenuTimerRef.current !== null) {
        window.clearTimeout(modeMenuTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onOpenWallpaper = () => {
      setWallpaperModeOpen(true);
    };
    window.addEventListener("yukilog:open-wallpaper-mode", onOpenWallpaper);
    return () => {
      window.removeEventListener(
        "yukilog:open-wallpaper-mode",
        onOpenWallpaper
      );
    };
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (prefersReduced || !isFinePointer) return;

    let targetX = 0;
    let targetY = 0;
    let currX = 0;
    let currY = 0;
    let currScroll = window.scrollY;
    let targetScroll = window.scrollY;
    let rafId = 0;

    const applyTransforms = (cx: number, cy: number, sy: number) => {
      const topMeta = topMetaRef.current;
      const poetry = poetryRef.current;
      const leftWing = leftWingRef.current;
      const rightWing = rightWingRef.current;

      if (topMeta) {
        topMeta.style.transform = `translate3d(${(cx * 3.5).toFixed(2)}px, ${(cy * 2.2).toFixed(2)}px, 0)`;
      }
      if (poetry) {
        const scrollLift = -Math.min(sy, 420) * 0.16;
        const opacity = Math.max(0.15, 1 - sy / 560);
        poetry.style.transform = `translate3d(${(cx * -7.5).toFixed(2)}px, ${(cy * -5 + scrollLift).toFixed(2)}px, 0)`;
        poetry.style.opacity = opacity.toFixed(3);
      }
      if (leftWing) {
        leftWing.style.transform = `translate3d(${(cx * 5.0).toFixed(2)}px, ${(cy * 3.0).toFixed(2)}px, 0)`;
      }
      if (rightWing) {
        rightWing.style.transform = `translate3d(${(cx * 7.2).toFixed(2)}px, ${(cy * 4.2).toFixed(2)}px, 0)`;
      }
    };

    const tick = () => {
      rafId = 0;
      if (document.hidden || window.scrollY > window.innerHeight * 1.15) return;

      currX += (targetX - currX) * 0.085;
      currY += (targetY - currY) * 0.085;
      currScroll += (targetScroll - currScroll) * 0.14;

      applyTransforms(currX, currY, currScroll);

      const moving =
        Math.abs(targetX - currX) > 0.0006 ||
        Math.abs(targetY - currY) > 0.0006 ||
        Math.abs(targetScroll - currScroll) > 0.4;

      if (moving) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetX = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, (e.clientY / h - 0.5) * 2));
      schedule();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    const onScroll = () => {
      targetScroll = window.scrollY;
      schedule();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    applyTransforms(0, 0, currScroll);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      [topMetaRef.current, poetryRef.current, leftWingRef.current, rightWingRef.current].forEach(
        (el) => {
          if (el) el.style.transform = "";
        }
      );
      if (poetryRef.current) poetryRef.current.style.opacity = "";
    };
  }, []);

  useEffect(() => {
    const tick = () => setClock(computeClock(new Date()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (uidPhase === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeUidModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [uidPhase, closeUidModal]);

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
        {/* Origami Snow-Letter Paper Plane gliding left → right across the open Hero sky */}
        <HeroPaperPlane initialConfig={paperPlane} />

        {/* 1) Top Row: Crisp Ice-Frosted Mood Pill + Scene-Linked Vertical Anime Poster Poetry */}
        <div className="relative z-30 flex items-start justify-between gap-4">
          <div
            ref={topMetaRef}
            className="flex flex-wrap items-center gap-2.5 will-change-transform"
          >
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/65 bg-white/62 px-3.5 py-1.5 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur-md dark:border-sky-200/22 dark:bg-slate-900/58 dark:text-sky-100">
              <Snowflake className="h-3.5 w-3.5 animate-spin-slow text-sky-500 dark:text-cyan-300" />
              <span>{authorMood}</span>
            </div>
            <span
              key={displayScene.id}
              data-testid="hero-ep-caption"
              className="hero-scene-caption-in hidden rounded-full border border-white/55 bg-white/52 px-2.5 py-1 text-[11px] font-bold tracking-wider text-slate-900 shadow-sm backdrop-blur-md sm:inline dark:border-sky-200/18 dark:bg-slate-950/52 dark:text-sky-100"
            >
              {String(displayIndex + 1).padStart(2, "0")} · {displayScene.title}
            </span>
            <div ref={modeMenuWrapRef} className="relative">
              <button
                type="button"
                data-testid="hero-wallpaper-mode-btn"
                aria-expanded={modeMenuPhase === "open"}
                aria-haspopup="menu"
                onClick={toggleModeMenu}
                title="壁纸模式 · 纯色模式 · 切换壁纸"
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold tracking-wider shadow-sm backdrop-blur-md transition duration-200 hover:-translate-y-0.5 active:scale-95 ${
                  modeMenuPhase === "open"
                    ? "border-sky-400 bg-white/90 text-sky-800 shadow-[0_8px_24px_-8px_rgba(14,165,233,0.45)] dark:border-cyan-300/70 dark:bg-slate-900/90 dark:text-cyan-200"
                    : "border-white/65 bg-white/58 text-slate-900 hover:border-sky-400/80 hover:bg-white/85 dark:border-sky-200/22 dark:bg-slate-900/58 dark:text-sky-100 dark:hover:bg-slate-900/82"
                }`}
              >
                <Maximize2 className="h-3 w-3 text-sky-500 dark:text-cyan-300" />
                <span>
                  {backdropState.mode === "solid" ? "纯色模式" : "壁纸模式"}
                </span>
                <ChevronDown
                  className={`h-3 w-3 opacity-75 transition-transform duration-300 ${
                    modeMenuPhase === "open" ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Animated Crystal Mode Launcher (Wallpaper / Pure Wallpaper / Solid / Switch Wallpaper) */}
              {modeMenuPhase !== "closed" && (
                <div
                  role="menu"
                  aria-label="壁纸与展示模式选择"
                  data-testid="hero-wallpaper-mode-menu"
                  data-phase={modeMenuPhase}
                  className={`ice-glass-strong absolute left-0 top-full z-50 mt-2.5 w-[278px] overflow-hidden rounded-3xl border border-white/75 p-2 shadow-[0_24px_60px_-16px_rgba(14,116,144,0.42)] backdrop-blur-2xl dark:border-sky-300/25 ${
                    modeMenuPhase === "exiting"
                      ? "wallpaper-menu-exit pointer-events-none"
                      : "wallpaper-menu-enter"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
                  />

                  <div className="space-y-1">
                    {/* Category 1: Default 2K Wallpaper Mode (Normal Homepage Look) */}
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="hero-mode-default-wallpaper"
                      style={{ animationDelay: "15ms" }}
                      onClick={() => {
                        if (backdropState.mode !== "wallpaper") {
                          applyQuickBackdrop({ mode: "wallpaper" });
                        }
                        closeModeMenu();
                      }}
                      className={`wallpaper-menu-item-in group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition duration-200 active:scale-[0.98] ${
                        backdropState.mode === "wallpaper"
                          ? "bg-sky-500/12 ring-1 ring-sky-400/35"
                          : "hover:bg-sky-500/10"
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-blue-400/25 text-sky-600 shadow-inner transition-transform duration-300 group-hover:scale-105 dark:text-sky-300">
                        <ImageIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                            壁纸模式
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${
                              backdropState.mode === "wallpaper"
                                ? "bg-sky-500 text-white"
                                : "bg-sky-500/14 text-sky-700 dark:text-sky-200"
                            }`}
                          >
                            {backdropState.mode === "wallpaper"
                              ? "当前默认"
                              : "切回壁纸"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] text-[var(--fg-muted)]">
                          2K 动态雪境壁纸与通透无框首屏主页
                        </p>
                      </div>
                    </button>

                    {/* Category 2: Pure Fullscreen Wallpaper Mode */}
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="hero-mode-wallpaper"
                      style={{ animationDelay: "50ms" }}
                      onClick={() => {
                        if (backdropState.mode === "solid") {
                          applyQuickBackdrop({ mode: "wallpaper" });
                        }
                        closeModeMenu(() => setWallpaperModeOpen(true));
                      }}
                      className="wallpaper-menu-item-in group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition duration-200 hover:bg-cyan-500/12 active:scale-[0.98]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-sky-400/25 text-cyan-600 shadow-inner transition-transform duration-300 group-hover:scale-105 dark:text-cyan-300">
                        <Maximize2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                            纯享壁纸模式
                          </span>
                          <span className="rounded-full bg-cyan-500/14 px-1.5 py-0.5 text-[9.5px] font-bold text-cyan-700 dark:text-cyan-200">
                            全屏纯享
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] text-[var(--fg-muted)]">
                          下拉隐藏主页，居中展示 Maki Cat 与星霜短句
                        </p>
                      </div>
                    </button>

                    {/* Category 3: Solid-Color Mode (Site Backdrop + Body) */}
                    <div
                      style={{ animationDelay: "85ms" }}
                      className={`wallpaper-menu-item-in rounded-2xl transition duration-200 ${
                        backdropState.mode === "solid"
                          ? "bg-indigo-500/10 ring-1 ring-indigo-400/35"
                          : "hover:bg-indigo-500/10"
                      }`}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="hero-mode-solid"
                        onClick={() => {
                          if (backdropState.mode !== "solid") {
                            applyQuickBackdrop({ mode: "solid" });
                          }
                        }}
                        className="group flex w-full items-center gap-3 px-3 py-2.5 text-left active:scale-[0.98]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-400/25 text-indigo-600 shadow-inner transition-transform duration-300 group-hover:scale-105 dark:text-indigo-300">
                          <Palette className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                              纯色模式
                            </span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${
                                backdropState.mode === "solid"
                                  ? "bg-indigo-500 text-white"
                                  : "bg-indigo-500/14 text-indigo-700 dark:text-indigo-200"
                              }`}
                            >
                              {backdropState.mode === "solid"
                                ? "当前启用"
                                : "极简纯色"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[10.5px] text-[var(--fg-muted)]">
                            壁纸与主页主体一键切为极简纯色卡片
                          </p>
                        </div>
                      </button>

                      {backdropState.mode === "solid" && (
                        <div
                          data-testid="hero-mode-solid-swatches"
                          className="space-y-2 border-t border-indigo-400/15 px-3 pb-2.5 pt-2"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            {SITE_SOLID_COLORS.map((preset) => {
                              const selected =
                                backdropState.solidColor.toLowerCase() ===
                                preset.hex.toLowerCase();
                              return (
                                <button
                                  key={preset.hex}
                                  type="button"
                                  title={preset.name}
                                  aria-label={`切换纯色：${preset.name}`}
                                  onClick={() =>
                                    applyQuickBackdrop({
                                      mode: "solid",
                                      solidColor: preset.hex,
                                    })
                                  }
                                  style={{ backgroundColor: preset.hex }}
                                  className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                                    selected
                                      ? "scale-110 border-sky-400 ring-2 ring-sky-400/50"
                                      : "border-slate-400/45"
                                  }`}
                                />
                              );
                            })}

                            {/* Custom Color Swatch Wheel */}
                            <label
                              data-testid="hero-mode-solid-custom-color"
                              title={`自定义纯色（当前 ${backdropState.solidColor.toUpperCase()}）`}
                              onClick={(e) => e.stopPropagation()}
                              className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-slate-400/55 shadow-sm transition-transform hover:scale-110"
                              style={{
                                background:
                                  "conic-gradient(from 0deg, #38bdf8, #818cf8, #f472b6, #fb923c, #4ade80, #38bdf8)",
                              }}
                            >
                              <input
                                type="color"
                                aria-label="自定义纯色颜色"
                                value={backdropState.solidColor}
                                onChange={(e) =>
                                  applyQuickBackdrop({
                                    mode: "solid",
                                    solidColor: e.target.value,
                                  })
                                }
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                              />
                            </label>
                          </div>

                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="flex cursor-pointer items-center justify-between rounded-xl border border-indigo-400/20 bg-white/55 px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400/60 hover:bg-white/80 dark:bg-slate-900/55 dark:hover:bg-slate-900/80"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-3 w-3 rounded-full border border-slate-400/45"
                                style={{
                                  backgroundColor: backdropState.solidColor,
                                }}
                              />
                              <span>自定义颜色</span>
                            </span>
                            <span className="font-mono text-[10px] font-bold uppercase text-sky-600 dark:text-cyan-300">
                              {backdropState.solidColor}
                            </span>
                            <input
                              type="color"
                              aria-label="选择自定义纯色"
                              value={backdropState.solidColor}
                              onChange={(e) =>
                                applyQuickBackdrop({
                                  mode: "solid",
                                  solidColor: e.target.value,
                                })
                              }
                              className="sr-only"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Category 3: Switch Wallpaper (5x2 Crystal Gallery Modal) */}
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="hero-mode-switch-wallpaper"
                      style={{ animationDelay: "110ms" }}
                      onClick={() => {
                        if (backdropState.mode === "solid") {
                          applyQuickBackdrop({ mode: "wallpaper" });
                        }
                        closeModeMenu(() => {
                          window.dispatchEvent(
                            new CustomEvent("yukilog:open-backdrop-deck")
                          );
                        });
                      }}
                      className="wallpaper-menu-item-in group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition duration-200 hover:bg-pink-500/10 active:scale-[0.98]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500/18 to-sky-400/22 text-pink-600 shadow-inner transition-transform duration-300 group-hover:scale-105 dark:text-pink-300">
                        <LayoutGrid className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                            切换壁纸
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                            {String(displayIndex + 1).padStart(2, "0")} ·{" "}
                            {displayScene.title}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] text-[var(--fg-muted)]">
                          打开 5×2 雪境画布挑选 2K 动态壁纸
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div
            ref={poetryRef}
            aria-hidden="true"
            data-testid="hero-poetry-plane"
            className="pointer-events-none absolute right-0 top-0 hidden shrink-0 flex-col items-end gap-3 will-change-transform sm:flex"
          >
            <div
              key={displayScene.id}
              className="hero-scene-caption-in relative flex flex-col items-end gap-1.5"
            >
              <div className="flex items-start gap-2">
                <span
                  data-testid="hero-jp-poem"
                  style={{ writingMode: "vertical-rl" }}
                  className="hero-borderless-copy text-[15px] font-medium tracking-[0.2em] text-white"
                >
                  {sceneMeta.jpPoem}
                </span>
                <span className="mt-1 h-24 w-[1.5px] bg-gradient-to-b from-cyan-300 via-sky-200/80 to-transparent" />
              </div>
              <span
                data-testid="hero-scene-coord"
                className="hero-borderless-copy font-mono text-[9.5px] font-medium tracking-[0.18em] text-sky-50/95"
              >
                {sceneMeta.coord}
              </span>
            </div>
          </div>
        </div>

        {/* 2) Open Center Wallpaper Canvas */}
        <div
          data-testid="hero-wallpaper-spacer"
          className="hero-wallpaper-spacer min-h-[28px] flex-1 sm:min-h-[40px] [@media(min-height:850px)]:min-h-[68px] [@media(min-height:980px)]:min-h-[160px]"
        />

        {/* 3) Unified Lower-Stage Borderless 2-Zone Editorial Composition (Becomes Paired Solid Cards in Solid Mode) */}
        <div className="hero-solid-grid relative z-20 grid grid-cols-1 items-end gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Zone (7 cols): Borderless Title + Tagline + Primary CTAs + Inline Scroll Cue */}
          <div
            ref={leftWingRef}
            data-testid="hero-left-plane"
            className="hero-solid-card relative flex flex-col justify-between will-change-transform lg:col-span-7"
          >
            <HeroKittyTitle
              variant="theater"
              greetingConfig={greetingCfg}
              currentHour={clock ? clock.hour : null}
            />

            <p className="font-wenkai hero-borderless-copy mt-4 max-w-xl text-pretty text-[15.5px] font-normal leading-[1.82] tracking-[0.03em] text-white sm:text-[16.5px]">
              {tagline}。这里收纳着我的日常散步、架构随笔、二次元番剧与冬夜歌单，每一页都覆着一层清透的雪花冰晶记录~
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/posts"
                className="ice-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(14,165,233,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <BookOpen className="h-4 w-4" />
                <span>探索文章和项目</span>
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
                className="group/scroll ml-auto hidden items-center gap-2 rounded-full border border-white/70 bg-white/30 py-1.5 pl-3.5 pr-1.5 text-xs font-bold tracking-[0.12em] text-white shadow-[0_10px_28px_-8px_rgba(14,165,233,0.52)] backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white hover:bg-white/45 active:scale-95 sm:inline-flex dark:border-sky-200/35 dark:bg-slate-900/55 dark:text-sky-100 dark:hover:border-sky-200/65 dark:hover:bg-slate-900/75"
              >
                <span className="hero-borderless-copy">下滑浏览</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-sky-600 shadow-sm transition-transform duration-300 group-hover/scroll:translate-y-0.5 dark:bg-sky-400/25 dark:text-cyan-200">
                  <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                </span>
              </button>
            </div>
          </div>

          {/* Right Zone (5 cols): Borderless Japanese Official-Site Editorial Profile Dossier */}
          <div
            ref={rightWingRef}
            data-testid="hero-right-plane"
            className="hero-solid-card relative flex flex-col justify-between will-change-transform lg:col-span-5"
          >
            {/* Row 1: Micro-Editorial Hairline Header (mirrors left side's SCENE.01) */}
            <div className="mb-3.5 flex items-center gap-2.5">
              <span className="hero-borderless-copy inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-sky-100">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.95)]" />
                <span>PROFILE // 01</span>
              </span>
              <span
                aria-hidden="true"
                className="h-[1px] flex-1 bg-gradient-to-r from-white/55 via-white/25 to-transparent"
              />
              <button
                type="button"
                onClick={openUidModal}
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
                  <h2 className="hero-borderless-copy text-2xl font-black tracking-tight text-white">
                    {authorName}
                  </h2>
                  <span className="hero-borderless-copy font-mono text-xs font-semibold text-cyan-200">
                    {authorHandle}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <a
                    href={bilibiliUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="hero-profile-bilibili"
                    aria-label="访问真纪Makiovo的哔哩哔哩个人空间"
                    title="哔哩哔哩 · 真纪Makiovo 的个人空间"
                    className="group/bili inline-flex items-center gap-1.5 rounded-full border border-[#fb7299]/40 bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#c92a5d] shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#fb7299]/75 hover:bg-white/92 active:scale-[0.97] dark:border-pink-400/35 dark:bg-slate-900/62 dark:text-pink-200 dark:hover:bg-slate-900/85"
                  >
                    <BilibiliTvIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover/bili:scale-110" />
                    <span>Bilibili · 真纪Makiovo</span>
                  </a>

                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="hero-profile-github"
                    aria-label="访问 Maki Cat 的 GitHub 主页"
                    title="GitHub · MakisamaYo"
                    className="group/gh inline-flex items-center gap-1.5 rounded-full border border-slate-400/45 bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-sky-400/75 hover:bg-white/92 hover:text-sky-700 active:scale-[0.97] dark:border-sky-300/30 dark:bg-slate-900/62 dark:text-sky-100 dark:hover:bg-slate-900/85 dark:hover:text-sky-200"
                  >
                    <Github className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover/gh:scale-110" />
                    <span>GitHub · MakisamaYo</span>
                  </a>
                </div>

                <p className="hero-borderless-copy mt-1.5 text-xs font-semibold text-sky-100">
                  {authorRole}
                </p>
                <p className="hero-borderless-copy mt-0.5 flex items-center gap-1 text-xs font-medium text-white/95">
                  <MapPin className="h-3 w-3 shrink-0 text-cyan-200" />
                  <span className="truncate">{authorLocation}</span>
                </p>
              </div>
            </div>

            {/* Row 3: Bio Copy (LXGW WenKai) */}
            <p className="font-wenkai hero-borderless-copy mt-3.5 text-pretty text-[15.5px] font-normal leading-[1.82] tracking-[0.03em] text-white">
              {authorBio}
            </p>

            {/* Row 4: Minimalist Hairline 4-Column Stats Ledger (zero box) */}
            <div className="mt-4 grid grid-cols-4 divide-x divide-white/25 border-y border-white/25 py-3">
              {[
                { label: "文章项目", value: stats.postCount, href: "/posts" },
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
                  <div className="hero-borderless-copy font-mono text-lg font-bold tracking-tight text-white transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-cyan-200">
                    {s.value}
                  </div>
                  <div className="hero-borderless-copy mt-0.5 text-[11px] font-medium text-sky-100/95">
                    {s.label}
                  </div>
                </Link>
              ))}
            </div>

            {/* Row 5: Borderless Live Clock + Compact Prism Utility Footer */}
            <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Compact Live Digital Clock (Luminous High-Contrast Crystal Readout) */}
              <div className="min-w-0 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="hero-clock-luminous font-mono text-[22px] font-bold leading-none tracking-wider tabular-nums">
                    {clock ? clock.timeStr : "--:--:--"}
                  </div>
                  {clockMood && (
                    <span
                      data-testid="hero-clock-mood-badge"
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wider backdrop-blur-md ${
                        clockMood.isLateNight
                          ? "animate-pulse border-violet-200/75 bg-violet-500/35 text-violet-50 shadow-[0_0_16px_rgba(167,139,250,0.55)]"
                          : "border-white/55 bg-white/22 text-white/95"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${clockMood.dotClass}`}
                      />
                      <span>{clockMood.badge}</span>
                    </span>
                  )}
                </div>
                <div className="hero-borderless-copy mt-1.5 flex items-center gap-2 text-[11px] font-medium text-white">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock3 className="h-2.5 w-2.5 text-cyan-200" />
                    <span>{clock ? clock.dateStr : "同步中"}</span>
                  </span>
                  <Link
                    href="/focus"
                    className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold text-cyan-200 transition hover:text-white"
                  >
                    <span>自习室</span>
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  </Link>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/30 shadow-inner">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-sky-300 via-cyan-200 to-pink-300 transition-all duration-700"
                    style={{ width: `${clock ? clock.dayProgress.toFixed(1) : 0}%` }}
                  />
                </div>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-9 w-[1px] shrink-0 bg-white/30 sm:block"
              />

              {/* Compact Crystal Prism Backdrop Switcher */}
              <div className="min-w-0 flex-1 sm:max-w-[225px]">
                <HomeBackdropPrism compact />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fullscreen Homepage Wallpaper Showcase Mode */}
      <HomeWallpaperMode
        open={wallpaperModeOpen}
        backdropConfig={backdropState}
        bilibiliUrl={bilibiliUrl}
        githubUrl={githubUrl}
        onClose={handleCloseWallpaperMode}
      />

      {/* Portaled Frosted Acrylic Game UID Pass Modal (Crystal Scan Loading + Smooth Exit) */}
      {mounted &&
        uidPhase !== "closed" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="游戏 UID 亚克力通行证"
            data-testid="uid-pass-modal"
            data-phase={uidPhase}
            className={`fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/38 p-4 backdrop-blur-sm ${
              uidPhase === "exiting" ? "uid-backdrop-exit" : "uid-backdrop-enter"
            }`}
            onClick={closeUidModal}
          >
            <div
              className={`ice-glass-strong relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/75 p-5 shadow-[0_28px_72px_-20px_rgba(14,116,144,0.5)] sm:p-6 dark:border-sky-300/25 ${
                uidPhase === "exiting" ? "uid-pass-exit" : "uid-pass-enter"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
              />

              {/* One-shot holographic foil sheen once unlocked */}
              {uidPhase === "open" && (
                <div
                  aria-hidden="true"
                  className="uid-foil-sweep pointer-events-none absolute inset-y-0 left-0 z-20 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent dark:via-cyan-200/22"
                />
              )}

              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-sm">
                    <Gamepad2
                      className={`h-4 w-4 ${uidPhase === "loading" ? "animate-pulse" : ""}`}
                    />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-sky-700 dark:text-cyan-300">
                      MAKI PASS // GAME UID
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      {uidPhase === "loading"
                        ? "正在解码亚克力游戏通行证..."
                        : "点击任意卡片一键复制好友位 UID"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeUidModal}
                  aria-label="关闭游戏 UID 通行证"
                  className="rounded-full border border-sky-300/40 bg-white/60 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] active:scale-90 dark:bg-slate-900/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Phase Body: Crystal Aperture Loading Stage -> Staggered UID Cards */}
              {uidPhase === "loading" ? (
                <div
                  data-testid="uid-pass-loading"
                  className="relative my-4 flex h-[156px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-300/35 bg-white/40 px-4 dark:border-sky-200/16 dark:bg-slate-900/45"
                >
                  {/* Sweeping crystal scanline */}
                  <div
                    aria-hidden="true"
                    className="uid-scanline-sweep pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-sky-400/28 to-transparent dark:via-cyan-300/22"
                  />

                  {/* Dual rotating crystal prism aperture */}
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 animate-spin rounded-2xl border border-sky-400/70 shadow-[0_0_16px_rgba(56,189,248,0.45)]"
                      style={{ animationDuration: "1.6s" }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-1.5 animate-spin rounded-xl border border-pink-300/70"
                      style={{
                        animationDuration: "1.2s",
                        animationDirection: "reverse",
                      }}
                    />
                    <Snowflake className="h-5 w-5 animate-spin text-sky-500 dark:text-cyan-300" />
                  </div>

                  <p className="mt-3 font-mono text-[10.5px] font-bold tracking-[0.2em] text-sky-700 dark:text-cyan-200">
                    SYNCING SNOWFIELD PASS
                  </p>

                  <div className="mt-2.5 h-1 w-36 overflow-hidden rounded-full bg-sky-900/12 dark:bg-sky-200/15">
                    <span className="uid-load-bar block h-full w-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400" />
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {gameUids.slice(0, 4).map((entry, idx) => {
                    const isCopied = copiedId === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => void handleCopyUid(entry)}
                        style={
                          uidPhase === "open"
                            ? { animationDelay: `${idx * 55}ms` }
                            : undefined
                        }
                        className={`${uidPhase === "open" ? "uid-tile-reveal" : ""} group/uid flex flex-col justify-between rounded-2xl border px-3 py-2.5 text-left transition duration-200 active:scale-[0.98] ${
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
              )}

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
                  onClick={closeUidModal}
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
