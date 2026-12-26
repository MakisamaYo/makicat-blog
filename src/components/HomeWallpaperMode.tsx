"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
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
  splitWallpaperTitle,
  type SiteBackdropSettings,
  type WallpaperFontId,
  type WallpaperSubtitleEffect,
} from "@/lib/site-customization";
import {
  BACKDROP_THUMB_QUALITY,
  BACKDROP_THUMB_WIDTH,
  useBackground,
} from "./BackgroundProvider";
import { BilibiliTvIcon } from "./BilibiliTvIcon";

const TITLE_PREF_STORAGE_KEY = "yukilog-wallpaper-center-title-v1";
const ENTER_DURATION_MS = 540;
const EXIT_DURATION_MS = 500;
const SUBTITLE_INTERVAL_MS = 4600;

type WallpaperPhase = "closed" | "entering" | "open" | "exiting";

/**
 * Creative Anime-Theater Kinetic Subtitle Stage
 * - "wave": Staggered per-character optical snow-mist wave + prismatic shimmer beam + crystal timeline
 * - "typewriter": Luminous typing reveal + breathing cyan cursor + silky backspace loop
 * - "flip": 3D perspective cinema reel cylinder roll
 * Clicking the subtitle smoothly skips to the next line.
 */
export function WallpaperRollingSubtitle({
  lines,
  fontId,
  effect = "wave",
  isLightSurface = false,
  compact = false,
  interactive = false,
}: {
  lines: string[];
  fontId: WallpaperFontId;
  effect?: WallpaperSubtitleEffect;
  isLightSurface?: boolean;
  compact?: boolean;
  interactive?: boolean;
}) {
  const effectiveLines = useMemo(() => {
    const cleaned = lines.map((l) => l.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_WALLPAPER_SUBTITLE_LINES;
  }, [lines]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
    setCycleKey((k) => k + 1);
  }, [effectiveLines.length, effect]);

  // Wave & Flip automatic cadence (works for both 1 line shimmer re-trigger & multi-line cycling)
  useEffect(() => {
    if (effect === "typewriter") return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) =>
        effectiveLines.length > 1 ? (prev + 1) % effectiveLines.length : 0
      );
      setCycleKey((k) => k + 1);
    }, SUBTITLE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [effectiveLines.length, effect]);

  // Typewriter kinetic loop (type in -> pause -> smooth delete -> next line)
  useEffect(() => {
    if (effect !== "typewriter") return;
    const text = effectiveLines[activeIdx % effectiveLines.length] || "";
    const chars = Array.from(text);
    let idx = 0;
    let mode: "typing" | "holding" | "deleting" = "typing";
    let holdTicks = 0;
    setTypedCount(0);

    const timer = window.setInterval(() => {
      if (mode === "typing") {
        idx += 1;
        setTypedCount(idx);
        if (idx >= chars.length) {
          mode = "holding";
          holdTicks = 0;
        }
      } else if (mode === "holding") {
        holdTicks += 1;
        if (holdTicks >= 26) {
          mode = "deleting";
        }
      } else {
        idx = Math.max(0, idx - 2);
        setTypedCount(idx);
        if (idx <= 0) {
          mode = "typing";
          setActiveIdx((prev) =>
            effectiveLines.length > 1 ? (prev + 1) % effectiveLines.length : 0
          );
          setCycleKey((k) => k + 1);
        }
      }
    }, 78);

    return () => window.clearInterval(timer);
  }, [effect, activeIdx, effectiveLines]);

  const currentLine = effectiveLines[activeIdx % effectiveLines.length] || "";
  const currentChars = useMemo(() => Array.from(currentLine), [currentLine]);

  const fontClass = getWallpaperFontClass(fontId);
  const textColorClass = isLightSurface ? "text-slate-700" : "text-white/95";
  const ornamentClass = isLightSurface ? "text-sky-500/75" : "text-sky-300/85";
  const lineGradLeft = isLightSurface
    ? "from-transparent via-slate-400/50 to-sky-500/70"
    : "from-transparent via-white/35 to-sky-300/80";
  const lineGradRight = isLightSurface
    ? "from-sky-500/70 via-slate-400/50 to-transparent"
    : "from-sky-300/80 via-white/35 to-transparent";
  const textShadow = isLightSurface
    ? "0 1px 6px rgba(15, 23, 42, 0.08)"
    : "0 2px 14px rgba(2, 8, 23, 0.68), 0 0 22px rgba(125, 211, 252, 0.28)";

  const handleAdvance = () => {
    if (!interactive || effectiveLines.length <= 1) return;
    setActiveIdx((prev) => (prev + 1) % effectiveLines.length);
    setCycleKey((k) => k + 1);
  };

  return (
    <div
      data-testid="wallpaper-rolling-subtitle"
      data-effect={effect}
      onClick={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        handleAdvance();
      }}
      title={
        interactive && effectiveLines.length > 1
          ? "点击切换下一句短句"
          : undefined
      }
      className={`flex flex-col items-center ${
        interactive && effectiveLines.length > 1
          ? "pointer-events-auto cursor-pointer"
          : ""
      } ${
        compact
          ? "mt-2.5 w-full max-w-[300px]"
          : "mt-4 w-full max-w-[min(92vw,720px)]"
      }`}
    >
      {/* Main Kinetic Display Row with Luminous Crystal Diamond Hairlines */}
      <div className="flex w-full items-center justify-center gap-2.5 sm:gap-3.5">
        <span
          aria-hidden="true"
          className="flex shrink-0 items-center gap-1.5"
        >
          <span
            className={`h-[1px] bg-gradient-to-r ${lineGradLeft} ${
              compact ? "w-5" : "w-8 sm:w-14"
            }`}
          />
          <span
            className={`text-[9px] leading-none ${ornamentClass}`}
          >
            ✦
          </span>
        </span>

        {/* Kinetic Aperture */}
        <div
          className={`relative overflow-hidden px-2 ${
            compact ? "min-h-[22px] max-w-[215px]" : "min-h-[30px] max-w-[min(74vw,560px)] sm:min-h-[34px]"
          }`}
          style={effect === "flip" ? { perspective: "680px" } : undefined}
        >
          {effect === "wave" && (
            <div
              key={`${activeIdx}-${cycleKey}`}
              className={`relative inline-flex flex-wrap items-center justify-center leading-relaxed ${fontClass} ${textColorClass} ${
                compact ? "text-[11px]" : "text-xs sm:text-[15.5px]"
              }`}
              style={{ textShadow }}
            >
              {currentChars.map((ch, i) => (
                <span
                  key={i}
                  className="subtitle-char-wave"
                  style={{
                    animationDelay: `${Math.min(i * 28, 720)}ms`,
                  }}
                >
                  {ch === " " ? "\u00A0" : ch}
                </span>
              ))}
              {/* Subtle Prismatic Light Sheen Sweep */}
              <span
                aria-hidden="true"
                className="subtitle-shimmer-beam pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/55 to-transparent mix-blend-overlay"
              />
            </div>
          )}

          {effect === "typewriter" && (
            <div
              className={`inline-flex items-center justify-center leading-relaxed ${fontClass} ${textColorClass} ${
                compact ? "text-[11px]" : "text-xs sm:text-[15.5px]"
              }`}
              style={{ textShadow }}
            >
              <span>{currentChars.slice(0, typedCount).join("")}</span>
              <span
                aria-hidden="true"
                className={`subtitle-cursor-blink ml-1 inline-block rounded-full ${
                  compact ? "h-3 w-[1.5px]" : "h-4 w-[2px]"
                } ${
                  isLightSurface
                    ? "bg-sky-600 shadow-[0_0_8px_rgba(2,132,199,0.55)]"
                    : "bg-sky-300 shadow-[0_0_10px_rgba(125,211,252,0.95)]"
                }`}
              />
            </div>
          )}

          {effect === "flip" && (
            <div
              className={`relative w-full ${
                compact ? "h-5 min-w-[180px]" : "h-7 min-w-[260px] sm:h-8 sm:min-w-[420px]"
              }`}
            >
              {effectiveLines.map((line, idx) => {
                const isCurrent = idx === activeIdx;
                const isPrev =
                  idx ===
                  (activeIdx - 1 + effectiveLines.length) %
                    effectiveLines.length;
                return (
                  <span
                    key={`${idx}-${line.slice(0, 12)}`}
                    aria-hidden={!isCurrent}
                    style={{
                      transform: isCurrent
                        ? "rotateX(0deg) translate3d(0, 0%, 0)"
                        : isPrev
                          ? "rotateX(75deg) translate3d(0, -90%, 0)"
                          : "rotateX(-75deg) translate3d(0, 90%, 0)",
                      opacity: isCurrent ? 1 : 0,
                      textShadow,
                    }}
                    className={`absolute inset-0 flex items-center justify-center truncate px-1 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${fontClass} ${textColorClass} ${
                      compact ? "text-[11px]" : "text-xs sm:text-[15.5px]"
                    }`}
                  >
                    {line}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <span
          aria-hidden="true"
          className="flex shrink-0 items-center gap-1.5"
        >
          <span
            className={`text-[9px] leading-none ${ornamentClass}`}
          >
            ✦
          </span>
          <span
            className={`h-[1px] bg-gradient-to-r ${lineGradRight} ${
              compact ? "w-5" : "w-8 sm:w-14"
            }`}
          />
        </span>
      </div>

      {/* Whisper-Thin Crystal Progress Pips (Shown When 2+ Lines Exist) */}
      {effectiveLines.length > 1 && (
        <div
          aria-hidden="true"
          className={`flex items-center gap-1.5 ${compact ? "mt-2" : "mt-3"}`}
        >
          {effectiveLines.map((_, idx) => {
            const isCurrent = idx === activeIdx;
            return (
              <span
                key={idx}
                className={`relative overflow-hidden rounded-full transition-all duration-400 ${
                  isCurrent
                    ? compact
                      ? "h-[2.5px] w-6"
                      : "h-[3px] w-8"
                    : compact
                      ? "h-[2.5px] w-1.5"
                      : "h-[3px] w-1.5"
                } ${
                  isLightSurface ? "bg-slate-400/30" : "bg-white/25"
                }`}
              >
                {isCurrent && effect !== "typewriter" && (
                  <span
                    key={`${activeIdx}-${cycleKey}`}
                    className={`subtitle-progress-bar absolute inset-0 rounded-full ${
                      isLightSurface
                        ? "bg-gradient-to-r from-sky-500 to-cyan-400"
                        : "bg-gradient-to-r from-sky-300 via-white to-pink-200"
                    }`}
                  />
                )}
                {isCurrent && effect === "typewriter" && (
                  <span
                    className={`absolute inset-0 rounded-full ${
                      isLightSurface ? "bg-sky-500" : "bg-sky-300"
                    }`}
                  />
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const HomeWallpaperMode = memo(function HomeWallpaperMode({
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
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const phaseTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const prevOverflowRef = useRef<string>("");
  const prevPaddingRightRef = useRef<string>("");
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

  const clearTimers = useCallback(() => {
    if (phaseTimerRef.current !== null) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const restoreScrollLock = useCallback(() => {
    document.body.style.overflow = prevOverflowRef.current;
    document.body.style.paddingRight = prevPaddingRightRef.current;
  }, []);

  // Zero-reflow silky 3-phase lifecycle: closed -> entering (pull-down) -> open -> exiting (pull-up) -> closed
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (open) {
      if (phaseRef.current === "open" || phaseRef.current === "entering") return;
      clearTimers();

      // Compensate Windows scrollbar width BEFORE locking overflow so zero 15px layout jump happens!
      const scrollbarW = Math.max(
        0,
        window.innerWidth - document.documentElement.clientWidth
      );
      prevOverflowRef.current = document.body.style.overflow;
      prevPaddingRightRef.current = document.body.style.paddingRight;
      if (scrollbarW > 0) {
        document.body.style.paddingRight = `${scrollbarW}px`;
      }
      document.body.style.overflow = "hidden";

      if (prefersReduced) {
        document.documentElement.dataset.wallpaperMode = "true";
        setPhase("open");
        return;
      }

      // Sync to animation frame for butter-smooth Frame-1 GPU compositing
      rafRef.current = window.requestAnimationFrame(() => {
        document.documentElement.dataset.wallpaperMode = "entering";
        setPhase("entering");
        phaseTimerRef.current = window.setTimeout(() => {
          document.documentElement.dataset.wallpaperMode = "true";
          setPhase("open");
          phaseTimerRef.current = null;
        }, ENTER_DURATION_MS);
      });
    } else if (phaseRef.current !== "closed") {
      clearTimers();
      setPickerOpen(false);
      setDockCollapsed(false);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }

      if (prefersReduced) {
        delete document.documentElement.dataset.wallpaperMode;
        restoreScrollLock();
        setPhase("closed");
        return;
      }

      rafRef.current = window.requestAnimationFrame(() => {
        document.documentElement.dataset.wallpaperMode = "exiting";
        setPhase("exiting");
        phaseTimerRef.current = window.setTimeout(() => {
          delete document.documentElement.dataset.wallpaperMode;
          restoreScrollLock();
          setPhase("closed");
          phaseTimerRef.current = null;
        }, EXIT_DURATION_MS);
      });
    }
  }, [open, clearTimers, restoreScrollLock]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      delete document.documentElement.dataset.wallpaperMode;
      restoreScrollLock();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [clearTimers, restoreScrollLock]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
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
        setPickerOpen(false);
        setDockCollapsed((v) => !v);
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
    isSiteSolid,
    handleExitMode,
    handleCycleNext,
    handleCyclePrev,
    toggleFullscreen,
  ]);

  if (!mounted || phase === "closed") return null;

  const isEntering = phase === "entering";
  const isExiting = phase === "exiting";
  const isLightSolid = isSiteSolid && isLightHexColor(backdropCfg.solidColor);
  const displayIdx = String(displayIndex + 1).padStart(2, "0");
  const displayTotal = String(backgrounds.length).padStart(2, "0");
  const titleFontClass = getWallpaperFontClass(backdropCfg.wallpaperTitleFont);
  const titleParts = splitWallpaperTitle(backdropCfg.wallpaperTitleText);

  const dockShellClass = isLightSolid
    ? "border-slate-900/14 bg-white/90 text-slate-800 shadow-[0_18px_46px_-14px_rgba(15,23,42,0.18)]"
    : "border-white/22 bg-slate-950/76 text-white shadow-[0_22px_56px_-14px_rgba(2,6,23,0.75)]";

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
      data-subtitle-effect={backdropCfg.wallpaperSubtitleEffect}
      onClick={() => {
        if (isExiting) return;
        if (pickerOpen) {
          setPickerOpen(false);
        }
      }}
      className={`fixed inset-0 z-[95] select-none overflow-hidden ${
        isExiting ? "pointer-events-none" : ""
      }`}
    >
      {/* Centered Sculptural "Maki Cat" Wordmark + Creative Kinetic Subtitle + Bilibili & GitHub Small Icons */}
      <div
        aria-hidden={!showCenterTitle}
        data-testid="wallpaper-center-title"
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center ${
          isExiting
            ? "wallpaper-stage-exit"
            : isEntering
              ? "wallpaper-stage-enter"
              : ""
        }`}
      >
        <div
          className={`flex flex-col items-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            showCenterTitle
              ? "scale-100 opacity-100 blur-0"
              : "scale-95 opacity-0 blur-[4px]"
          }`}
        >
          <div
            data-testid="wallpaper-center-wordmark"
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
            <span>{titleParts.primary}</span>
            {titleParts.accent && (
              <span className={isLightSolid ? "text-sky-600" : "text-sky-300"}>
                {titleParts.accent}
              </span>
            )}
          </div>

          {/* Creative Kinetic Custom Subtitle (Admin Editable Content, Font & Animation Style) */}
          <WallpaperRollingSubtitle
            lines={backdropCfg.wallpaperSubtitleLines}
            fontId={backdropCfg.wallpaperSubtitleFont}
            effect={backdropCfg.wallpaperSubtitleEffect}
            isLightSurface={isLightSolid}
            interactive={showCenterTitle && !isExiting}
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

      {/* Floating Compact Wallpaper Thumbnail Picker (When Site Is In Wallpaper Mode) */}
      {!isSiteSolid && !isExiting && !dockCollapsed && pickerOpen && (
        <div
          data-testid="wallpaper-inline-picker"
          onClick={(e) => e.stopPropagation()}
          className="deck-panel-enter fixed inset-x-0 bottom-[84px] z-[98] mx-auto flex max-w-[820px] justify-center px-3 sm:bottom-[82px]"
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

      {/* Sleek Collapsible Floating Bottom Control Dock (Isolated GPU layer — zero backdrop-filter flicker) */}
      <div
        data-testid="wallpaper-control-dock"
        data-collapsed={dockCollapsed ? "true" : "false"}
        onClick={(e) => e.stopPropagation()}
        style={{ isolation: "isolate" }}
        className={`pointer-events-none fixed inset-x-0 bottom-5 z-[98] flex flex-col items-center justify-end px-3 ${
          isExiting
            ? "wallpaper-dock-exit"
            : isEntering
              ? "wallpaper-dock-enter"
              : ""
        }`}
      >
        {/* Full Expanded Control Bar */}
        <div
          className={`flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border px-2 py-1.5 backdrop-blur-md transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${dockShellClass} ${
            dockCollapsed
              ? "pointer-events-none invisible translate-y-5 scale-90 opacity-0"
              : "pointer-events-auto visible translate-y-0 scale-100 opacity-100"
          }`}
        >
          {/* 1) Centered Title Toggle (ON / OFF) */}
          <button
            type="button"
            data-testid="wallpaper-toggle-title"
            aria-pressed={showCenterTitle}
            onClick={() => setShowCenterTitle((v) => !v)}
            title={`开启或关闭屏幕中央「${titleParts.full}」字标与社交图标（快捷键 M）`}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              showCenterTitle
                ? isLightSolid
                  ? "bg-sky-600 text-white shadow-sm"
                  : "bg-sky-400/90 text-slate-950 shadow-sm"
                : idleBtnClass
            }`}
          >
            <Type className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[110px] truncate">{titleParts.full}</span>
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

          {/* 3) Fullscreen / Collapse / Exit */}
          <div className="inline-flex items-center gap-0.5">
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
              data-testid="wallpaper-dock-collapse"
              onClick={() => {
                setPickerOpen(false);
                setDockCollapsed(true);
              }}
              title="收起底部控制栏（快捷键 H）"
              aria-label="收起底部控制栏"
              className={`inline-flex items-center justify-center rounded-full p-1.5 transition ${idleBtnClass}`}
            >
              <ChevronDown className="h-4 w-4" />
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

        {/* Ultra-Minimal Collapsed Pull-Tab Pill (Hugging Bottom Edge) */}
        <button
          type="button"
          data-testid="wallpaper-dock-expand"
          onClick={() => setDockCollapsed(false)}
          title="展开壁纸模式控制栏（快捷键 H）"
          aria-label="展开壁纸模式控制栏"
          className={`absolute bottom-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:opacity-100 active:scale-95 ${dockShellClass} ${
            dockCollapsed
              ? "pointer-events-auto visible translate-y-0 scale-100 opacity-75"
              : "pointer-events-none invisible translate-y-3 scale-90 opacity-0"
          }`}
        >
          <ChevronUp className="h-3.5 w-3.5" />
          <span>展开</span>
        </button>
      </div>
    </div>,
    document.body
  );
});
