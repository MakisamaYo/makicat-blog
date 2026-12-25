"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Github,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Type,
  X,
} from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/media";
import {
  DEFAULT_BACKDROP_SETTINGS,
  DEFAULT_WALLPAPER_SUBTITLE_LINES,
  getWallpaperFontClass,
  isLightHexColor,
  normalizeBackdropSettings,
  type SiteBackdropSettings,
  type WallpaperFontId,
} from "@/lib/site-customization";
import {
  BACKDROP_THUMB_QUALITY,
  BACKDROP_THUMB_WIDTH,
  useBackground,
} from "./BackgroundProvider";
import { BilibiliTvIcon } from "./BilibiliTvIcon";

const TITLE_PREF_STORAGE_KEY = "yukilog-wallpaper-center-title-v1";
const ENTER_DURATION_MS = 620;
const EXIT_DURATION_MS = 580;

type WallpaperPhase = "closed" | "entering" | "open" | "exiting";

/**
 * Reusable Rolling Custom Subtitle Bar (Shared by Wallpaper Mode & Admin Preview)
 * - 2+ lines: smooth vertical cinema-reel roll every 3.8s
 * - 1 line: silky feathered horizontal marquee scroll
 */
export function WallpaperRollingSubtitle({
  lines,
  fontId,
  isLightSurface = false,
  compact = false,
}: {
  lines: string[];
  fontId: WallpaperFontId;
  isLightSurface?: boolean;
  compact?: boolean;
}) {
  const effectiveLines = useMemo(() => {
    const cleaned = lines.map((l) => l.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_WALLPAPER_SUBTITLE_LINES;
  }, [lines]);

  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [effectiveLines.length]);

  useEffect(() => {
    if (effectiveLines.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % effectiveLines.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [effectiveLines.length]);

  const fontClass = getWallpaperFontClass(fontId);
  const textColorClass = isLightSurface ? "text-slate-600" : "text-white/88";
  const lineColorClass = isLightSurface ? "bg-slate-400/50" : "bg-white/45";
  const textShadow = isLightSurface
    ? "none"
    : "0 1px 10px rgba(2, 8, 23, 0.62)";

  if (effectiveLines.length === 1) {
    const singleText = effectiveLines[0];
    return (
      <div
        data-testid="wallpaper-rolling-subtitle"
        className={`flex items-center justify-center gap-3 ${
          compact ? "mt-2.5 max-w-[260px]" : "mt-4 max-w-[min(86vw,540px)]"
        }`}
      >
        <span className={`h-[1px] shrink-0 ${compact ? "w-4" : "w-7"} ${lineColorClass}`} />
        <div
          className={`wallpaper-subtitle-mask overflow-hidden ${
            compact ? "max-w-[190px]" : "max-w-[min(70vw,420px)]"
          }`}
        >
          <div
            className={`wallpaper-subtitle-marquee whitespace-nowrap ${fontClass} ${textColorClass} ${
              compact ? "text-[11px]" : "text-xs sm:text-sm"
            }`}
            style={{ textShadow }}
          >
            <span className="pr-10">{singleText}</span>
            <span aria-hidden="true" className="pr-10">
              {singleText}
            </span>
          </div>
        </div>
        <span className={`h-[1px] shrink-0 ${compact ? "w-4" : "w-7"} ${lineColorClass}`} />
      </div>
    );
  }

  return (
    <div
      data-testid="wallpaper-rolling-subtitle"
      className={`flex items-center justify-center gap-3 ${
        compact ? "mt-2.5 w-full max-w-[280px]" : "mt-4 w-full max-w-[min(90vw,640px)]"
      }`}
    >
      <span className={`h-[1px] shrink-0 ${compact ? "w-4" : "w-7"} ${lineColorClass}`} />
      <div
        className={`relative flex-1 overflow-hidden ${
          compact ? "h-5" : "h-7 sm:h-8"
        }`}
      >
        {effectiveLines.map((line, idx) => {
          const isCurrent = idx === activeIdx;
          const isPrev =
            idx ===
            (activeIdx - 1 + effectiveLines.length) % effectiveLines.length;
          return (
            <span
              key={`${idx}-${line.slice(0, 12)}`}
              aria-hidden={!isCurrent}
              style={{
                transform: isCurrent
                  ? "translate3d(0, 0%, 0)"
                  : isPrev
                    ? "translate3d(0, -105%, 0)"
                    : "translate3d(0, 105%, 0)",
                opacity: isCurrent ? 1 : 0,
                filter: isCurrent ? "blur(0px)" : "blur(2px)",
                textShadow,
              }}
              className={`absolute inset-0 flex items-center justify-center truncate px-1 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${fontClass} ${textColorClass} ${
                compact ? "text-[11px]" : "text-xs sm:text-[15px]"
              }`}
            >
              {line}
            </span>
          );
        })}
      </div>
      <span className={`h-[1px] shrink-0 ${compact ? "w-4" : "w-7"} ${lineColorClass}`} />
    </div>
  );
}

export function HomeWallpaperMode({
  open,
  onClose,
  backdropConfig = DEFAULT_BACKDROP_SETTINGS,
  bilibiliUrl,
  githubUrl,
}: {
  open: boolean;
  onClose: () => void;
  backdropConfig?: SiteBackdropSettings;
  bilibiliUrl: string;
  githubUrl: string;
}) {
  const {
    backgrounds,
    displayIndex,
    displayScene,
    selectScene,
    cycleNext,
    preloadScene,
  } = useBackground();

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<WallpaperPhase>("closed");
  const [backdropCfg, setBackdropCfg] = useState<SiteBackdropSettings>(() =>
    normalizeBackdropSettings(backdropConfig)
  );
  const [showCenterTitle, setShowCenterTitle] = useState(true);
  const [pureHidden, setPureHidden] = useState(false);
  const [pureHintVisible, setPureHintVisible] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const phaseTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const prevOverflowRef = useRef<string>("");
  const phaseRef = useRef<WallpaperPhase>("closed");

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = window.localStorage.getItem(TITLE_PREF_STORAGE_KEY);
      if (saved === "0") setShowCenterTitle(false);
      else if (saved === "1") setShowCenterTitle(true);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setBackdropCfg(normalizeBackdropSettings(backdropConfig));
  }, [backdropConfig]);

  useEffect(() => {
    const onSettingsUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ backdrop?: SiteBackdropSettings }>)
        .detail;
      if (detail?.backdrop) {
        setBackdropCfg(normalizeBackdropSettings(detail.backdrop));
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

  // Persist centered Maki Cat preference
  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(
        TITLE_PREF_STORAGE_KEY,
        showCenterTitle ? "1" : "0"
      );
    } catch {
      // ignore
    }
  }, [mounted, showCenterTitle]);

  const clearPhaseTimer = useCallback(() => {
    if (phaseTimerRef.current !== null) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  }, []);

  // Drive silky 3-phase lifecycle: closed -> entering (pull-down) -> open -> exiting (pull-up) -> closed
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (open) {
      if (phaseRef.current === "open" || phaseRef.current === "entering") return;
      clearPhaseTimer();
      prevOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      if (prefersReduced) {
        document.documentElement.dataset.wallpaperMode = "true";
        setPhase("open");
        return;
      }

      document.documentElement.dataset.wallpaperMode = "entering";
      setPhase("entering");
      phaseTimerRef.current = window.setTimeout(() => {
        document.documentElement.dataset.wallpaperMode = "true";
        setPhase("open");
        phaseTimerRef.current = null;
      }, ENTER_DURATION_MS);
    } else if (phaseRef.current !== "closed") {
      clearPhaseTimer();
      setPureHidden(false);
      setPureHintVisible(false);
      setPickerOpen(false);
      delete document.documentElement.dataset.wallpaperPure;
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }

      if (prefersReduced) {
        delete document.documentElement.dataset.wallpaperMode;
        document.body.style.overflow = prevOverflowRef.current;
        setPhase("closed");
        return;
      }

      document.documentElement.dataset.wallpaperMode = "exiting";
      setPhase("exiting");
      phaseTimerRef.current = window.setTimeout(() => {
        delete document.documentElement.dataset.wallpaperMode;
        document.body.style.overflow = prevOverflowRef.current;
        setPhase("closed");
        phaseTimerRef.current = null;
      }, EXIT_DURATION_MS);
    }
  }, [open, clearPhaseTimer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearPhaseTimer();
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = null;
      }
      delete document.documentElement.dataset.wallpaperMode;
      delete document.documentElement.dataset.wallpaperPure;
      document.body.style.overflow = prevOverflowRef.current;
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [clearPhaseTimer]);

  useEffect(() => {
    if (phase === "closed" || phase === "exiting") return;
    document.documentElement.dataset.wallpaperPure = pureHidden
      ? "true"
      : "false";
  }, [phase, pureHidden]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const enterPureHidden = useCallback(() => {
    setPickerOpen(false);
    setPureHidden(true);
    setPureHintVisible(true);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => {
      setPureHintVisible(false);
      hintTimerRef.current = null;
    }, 2400);
  }, []);

  const exitPureHidden = useCallback(() => {
    setPureHidden(false);
    setPureHintVisible(false);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

  const handleCyclePrev = useCallback(
    (origin?: { x: number; y: number }) => {
      if (backgrounds.length <= 1) return;
      const prevIdx =
        (displayIndex - 1 + backgrounds.length) % backgrounds.length;
      selectScene(prevIdx, origin);
    },
    [backgrounds.length, displayIndex, selectScene]
  );

  const handleCycleNext = useCallback(
    (origin?: { x: number; y: number }) => {
      if (backgrounds.length <= 1) return;
      cycleNext(origin);
    },
    [backgrounds.length, cycleNext]
  );

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser may deny fullscreen in embedded frames
    }
  }, []);

  const handleExitMode = useCallback(() => {
    if (phaseRef.current === "exiting" || phaseRef.current === "closed") return;
    onClose();
  }, [onClose]);

  const isSiteSolid = backdropCfg.mode === "solid";

  // Keyboard shortcuts while Wallpaper Mode is open
  useEffect(() => {
    if (phase !== "open" && phase !== "entering") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        if (pickerOpen) {
          setPickerOpen(false);
        } else if (pureHidden) {
          exitPureHidden();
        } else {
          handleExitMode();
        }
        return;
      }

      if (e.key === "ArrowRight" && !isSiteSolid) {
        e.preventDefault();
        handleCycleNext({
          x: window.innerWidth * 0.72,
          y: window.innerHeight * 0.5,
        });
      } else if (e.key === "ArrowLeft" && !isSiteSolid) {
        e.preventDefault();
        handleCyclePrev({
          x: window.innerWidth * 0.28,
          y: window.innerHeight * 0.5,
        });
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        setShowCenterTitle((v) => !v);
      } else if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        if (pureHidden) exitPureHidden();
        else enterPureHidden();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        void toggleFullscreen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    phase,
    pickerOpen,
    pureHidden,
    isSiteSolid,
    exitPureHidden,
    enterPureHidden,
    handleExitMode,
    handleCycleNext,
    handleCyclePrev,
    toggleFullscreen,
  ]);

  if (!mounted || phase === "closed") return null;

  const isExiting = phase === "exiting";
  const isLightSolid = isSiteSolid && isLightHexColor(backdropCfg.solidColor);
  const displayIdx = String(displayIndex + 1).padStart(2, "0");
  const displayTotal = String(backgrounds.length).padStart(2, "0");
  const titleFontClass = getWallpaperFontClass(backdropCfg.wallpaperTitleFont);

  const dockShellClass = isLightSolid
    ? "border-slate-900/12 bg-white/84 text-slate-800 shadow-[0_18px_46px_-14px_rgba(15,23,42,0.18)]"
    : "border-white/20 bg-slate-950/64 text-white shadow-[0_22px_56px_-14px_rgba(2,6,23,0.75)]";

  const dividerClass = isLightSolid ? "bg-slate-900/12" : "bg-white/18";

  const idleBtnClass = isLightSolid
    ? "text-slate-700 hover:bg-slate-900/8 hover:text-slate-950"
    : "text-white/82 hover:bg-white/14 hover:text-white";

  const activePillClass = isLightSolid
    ? "bg-slate-900 text-white shadow-sm"
    : "bg-white text-slate-950 shadow-sm";

  const socialIconClass = isLightSolid
    ? "border-slate-900/14 bg-white/82 text-slate-700 shadow-sm hover:border-sky-500/50 hover:bg-white hover:text-slate-950"
    : "border-white/28 bg-slate-950/38 text-white/92 shadow-[0_8px_22px_-8px_rgba(2,6,23,0.65)] hover:border-white/60 hover:bg-slate-950/58 hover:text-white";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="主页壁纸观赏模式"
      data-testid="wallpaper-mode-overlay"
      data-phase={phase}
      data-font={backdropCfg.wallpaperTitleFont}
      data-subtitle-font={backdropCfg.wallpaperSubtitleFont}
      data-pure={pureHidden ? "true" : "false"}
      onClick={() => {
        if (isExiting) return;
        if (pureHidden) {
          exitPureHidden();
        } else if (pickerOpen) {
          setPickerOpen(false);
        }
      }}
      className={`fixed inset-0 z-[95] select-none overflow-hidden ${
        isExiting ? "pointer-events-none" : ""
      }`}
    >
      {/* Centered Sculptural "Maki Cat" Wordmark + Rolling Custom Subtitle + Bilibili & GitHub Small Icons */}
      <div
        aria-hidden={!showCenterTitle}
        data-testid="wallpaper-center-title"
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center ${
          isExiting ? "wallpaper-stage-exit" : "wallpaper-stage-enter"
        }`}
      >
        <div
          className={`flex flex-col items-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showCenterTitle
              ? "scale-100 opacity-100 blur-0"
              : "scale-95 opacity-0 blur-[4px]"
          }`}
        >
          <div
            className={`text-[clamp(3.25rem,9vw,6.75rem)] leading-none transition-colors duration-300 ${titleFontClass} ${
              isLightSolid ? "text-slate-900" : "text-white"
            }`}
            style={{
              textShadow: isLightSolid
                ? "0 8px 30px rgba(15, 23, 42, 0.08)"
                : isSiteSolid
                  ? "0 10px 42px rgba(56, 189, 248, 0.24), 0 2px 10px rgba(2, 6, 23, 0.45)"
                  : "0 8px 36px rgba(2, 8, 23, 0.52), 0 2px 10px rgba(2, 8, 23, 0.62)",
            }}
          >
            <span>Maki </span>
            <span className={isLightSolid ? "text-sky-600" : "text-sky-300"}>
              Cat
            </span>
          </div>

          {/* Rolling Custom Subtitle (Admin Editable Content & Font, No Image Title) */}
          <WallpaperRollingSubtitle
            lines={backdropCfg.wallpaperSubtitleLines}
            fontId={backdropCfg.wallpaperSubtitleFont}
            isLightSurface={isLightSolid}
          />

          {/* Social Small Icon Row: Bilibili + GitHub */}
          <div
            onClick={(e) => e.stopPropagation()}
            className={`mt-5 flex items-center gap-3 ${
              showCenterTitle && !isExiting
                ? "pointer-events-auto"
                : "pointer-events-none"
            }`}
          >
            <a
              href={bilibiliUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="wallpaper-bilibili-link"
              aria-label="访问哔哩哔哩主页"
              title="哔哩哔哩 · 真纪Makiovo"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[#fb7299]/80 hover:text-[#fb7299] active:scale-95 ${socialIconClass}`}
            >
              <BilibiliTvIcon className="h-[18px] w-[18px]" />
            </a>

            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="wallpaper-github-link"
              aria-label="访问 GitHub 主页"
              title="GitHub · MakisamaYo"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-sky-300/85 active:scale-95 ${socialIconClass}`}
            >
              <Github className="h-[18px] w-[18px]" />
            </a>
          </div>
        </div>
      </div>

      {/* Transient Whisper Toast When Entering Pure-Hidden Mode */}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-8 z-[99] flex justify-center px-4 transition-all duration-500 ${
          pureHintVisible && !isExiting
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0"
        }`}
      >
        <div
          className={`rounded-full border px-4 py-1.5 text-xs font-medium tracking-wide backdrop-blur-xl ${
            isLightSolid
              ? "border-slate-900/12 bg-white/85 text-slate-700 shadow-lg"
              : "border-white/20 bg-slate-950/68 text-white/92 shadow-xl"
          }`}
        >
          已进入纯享模式 · 点击屏幕或按 Esc 唤回控制栏
        </div>
      </div>

      {/* Floating Compact Wallpaper Thumbnail Picker (When Site Is In Wallpaper Mode) */}
      {!pureHidden && !isSiteSolid && !isExiting && pickerOpen && (
        <div
          data-testid="wallpaper-inline-picker"
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-x-0 bottom-[84px] z-[98] mx-auto flex max-w-[820px] justify-center px-3 sm:bottom-[82px]"
        >
          <div className="w-full overflow-hidden rounded-3xl border border-white/22 bg-slate-950/76 p-3 text-white shadow-[0_24px_64px_-16px_rgba(2,6,23,0.85)] backdrop-blur-2xl">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] font-bold text-white/80">
              <span>选择雪境壁纸 ({displayIdx}/{displayTotal})</span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="关闭壁纸选择条"
                className="rounded-full p-1 text-white/70 transition hover:bg-white/14 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {backgrounds.map((bg, idx) => {
                const isCurrent = idx === displayIndex;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      selectScene(idx, {
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2,
                      });
                    }}
                    onMouseEnter={() => preloadScene(bg.url)}
                    className={`group relative aspect-[16/10] overflow-hidden rounded-xl border text-left transition ${
                      isCurrent
                        ? "border-sky-300 ring-2 ring-sky-400/50"
                        : "border-white/18 hover:border-white/55"
                    }`}
                  >
                    <img
                      src={getOptimizedImageUrl(
                        bg.url,
                        BACKDROP_THUMB_WIDTH,
                        BACKDROP_THUMB_QUALITY
                      )}
                      alt={bg.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    {isCurrent && (
                      <span className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-400 text-slate-950 shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                    <span className="absolute inset-x-1.5 bottom-1 truncate text-[10px] font-semibold text-white">
                      {bg.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sleek Floating Bottom Control Dock */}
      <div
        data-testid="wallpaper-control-dock"
        onClick={(e) => e.stopPropagation()}
        className={`fixed inset-x-0 bottom-5 z-[98] flex justify-center px-3 ${
          isExiting ? "wallpaper-dock-exit" : "wallpaper-dock-enter"
        }`}
      >
        <div
          className={`flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border px-2 py-1.5 backdrop-blur-2xl transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${dockShellClass} ${
            pureHidden
              ? "pointer-events-none translate-y-6 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
        >
          {/* 1) Centered "Maki Cat" Toggle (ON / OFF) */}
          <button
            type="button"
            data-testid="wallpaper-toggle-title"
            aria-pressed={showCenterTitle}
            onClick={() => setShowCenterTitle((v) => !v)}
            title="开启或关闭屏幕中央 Maki Cat 字标与社交图标（快捷键 M）"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              showCenterTitle
                ? isLightSolid
                  ? "bg-sky-600 text-white shadow-sm"
                  : "bg-sky-400/90 text-slate-950 shadow-sm"
                : idleBtnClass
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            <span>Maki Cat</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                showCenterTitle
                  ? isLightSolid
                    ? "bg-white/22 text-white"
                    : "bg-slate-950/18 text-slate-950"
                  : isLightSolid
                    ? "bg-slate-900/10 text-slate-600"
                    : "bg-white/14 text-white/75"
              }`}
            >
              {showCenterTitle ? "开" : "关"}
            </span>
          </button>

          {/* 2) Wallpaper Switcher (Shown when Site Backdrop is in Wallpaper Mode) */}
          {!isSiteSolid && (
            <>
              <span
                aria-hidden="true"
                className={`h-4 w-[1px] ${dividerClass}`}
              />
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="上一张壁纸"
                  title="上一张壁纸（←）"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    handleCyclePrev({
                      x: rect.left + rect.width / 2,
                      y: rect.top + rect.height / 2,
                    });
                  }}
                  className={`rounded-full p-1.5 transition ${idleBtnClass}`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  data-testid="wallpaper-open-picker"
                  onClick={() => {
                    setPickerOpen((v) => !v);
                    backgrounds.forEach((b) => preloadScene(b.url));
                  }}
                  title="展开全部壁纸列表"
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${
                    pickerOpen ? activePillClass : idleBtnClass
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span className="max-w-[96px] truncate sm:max-w-[120px]">
                    {displayScene.title}
                  </span>
                  <span className="font-mono text-[10px] opacity-70">
                    {displayIdx}/{displayTotal}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="下一张壁纸"
                  title="下一张壁纸（→）"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    handleCycleNext({
                      x: rect.left + rect.width / 2,
                      y: rect.top + rect.height / 2,
                    });
                  }}
                  className={`rounded-full p-1.5 transition ${idleBtnClass}`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          <span aria-hidden="true" className={`h-4 w-[1px] ${dividerClass}`} />

          {/* 3) Pure-Hide / Fullscreen / Exit */}
          <div className="inline-flex items-center gap-0.5">
            <button
              type="button"
              data-testid="wallpaper-pure-btn"
              onClick={enterPureHidden}
              title="一键纯享隐藏所有控件与雪花特效（快捷键 H）"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${idleBtnClass}`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">纯享</span>
            </button>

            <button
              type="button"
              data-testid="wallpaper-fullscreen-btn"
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? "退出全屏（F）" : "浏览器真全屏（F）"}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${idleBtnClass}`}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? "还原" : "全屏"}
              </span>
            </button>

            <button
              type="button"
              data-testid="wallpaper-exit-btn"
              onClick={handleExitMode}
              title="退出壁纸模式返回主页（Esc）"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition ${
                isLightSolid
                  ? "text-rose-600 hover:bg-rose-500/12"
                  : "text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
              }`}
            >
              <X className="h-3.5 w-3.5" />
              <span>退出</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
