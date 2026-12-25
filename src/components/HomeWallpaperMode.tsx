"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  getWallpaperFontClass,
  isLightHexColor,
  normalizeBackdropSettings,
  SITE_SOLID_COLORS,
  type SiteBackdropSettings,
} from "@/lib/site-customization";
import {
  BACKDROP_THUMB_QUALITY,
  BACKDROP_THUMB_WIDTH,
  useBackground,
} from "./BackgroundProvider";
import { BilibiliTvIcon } from "./BilibiliTvIcon";

const TITLE_PREF_STORAGE_KEY = "yukilog-wallpaper-center-title-v1";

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
  const [backdropCfg, setBackdropCfg] = useState<SiteBackdropSettings>(() =>
    normalizeBackdropSettings(backdropConfig)
  );
  const [showCenterTitle, setShowCenterTitle] = useState(true);
  const [pureHidden, setPureHidden] = useState(false);
  const [pureHintVisible, setPureHintVisible] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hintTimerRef = useRef<number | null>(null);
  const prevOverflowRef = useRef<string>("");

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

  // Sync html data attributes + body scroll lock cleanly
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    prevOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    html.dataset.wallpaperMode = "true";

    return () => {
      delete html.dataset.wallpaperMode;
      delete html.dataset.wallpaperPure;
      document.body.style.overflow = prevOverflowRef.current;
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = null;
      }
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.wallpaperPure = pureHidden
      ? "true"
      : "false";
  }, [open, pureHidden]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Reset transient states when closing
  useEffect(() => {
    if (!open) {
      setPureHidden(false);
      setPureHintVisible(false);
      setPickerOpen(false);
    }
  }, [open]);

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
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  const isSiteSolid = backdropCfg.mode === "solid";

  // Keyboard shortcuts while Wallpaper Mode is open
  useEffect(() => {
    if (!open) return;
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
    open,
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

  if (!mounted || !open) return null;

  const isLightSolid = isSiteSolid && isLightHexColor(backdropCfg.solidColor);
  const displayIdx = String(displayIndex + 1).padStart(2, "0");
  const displayTotal = String(backgrounds.length).padStart(2, "0");
  const titleFontClass = getWallpaperFontClass(backdropCfg.wallpaperTitleFont);

  const captionLabel = isSiteSolid
    ? SITE_SOLID_COLORS.find(
        (c) => c.hex.toLowerCase() === backdropCfg.solidColor.toLowerCase()
      )?.name ?? backdropCfg.solidColor.toUpperCase()
    : displayScene.title;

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
      data-font={backdropCfg.wallpaperTitleFont}
      data-pure={pureHidden ? "true" : "false"}
      onClick={() => {
        if (pureHidden) {
          exitPureHidden();
        } else if (pickerOpen) {
          setPickerOpen(false);
        }
      }}
      className="wallpaper-mode-enter fixed inset-0 z-[95] select-none overflow-hidden"
    >
      {/* Centered Sculptural "Maki Cat" Wordmark + Bilibili & GitHub Small Icon Links */}
      <div
        aria-hidden={!showCenterTitle}
        data-testid="wallpaper-center-title"
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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

        <div
          className={`mt-4 flex items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.34em] transition-colors duration-300 ${
            isLightSolid ? "text-slate-500/90" : "text-white/80"
          }`}
          style={{
            textShadow: isLightSolid
              ? "none"
              : "0 1px 8px rgba(2, 8, 23, 0.55)",
          }}
        >
          <span
            className={`h-[1px] w-7 ${
              isLightSolid ? "bg-slate-400/50" : "bg-white/45"
            }`}
          />
          <span>{captionLabel}</span>
          <span
            className={`h-[1px] w-7 ${
              isLightSolid ? "bg-slate-400/50" : "bg-white/45"
            }`}
          />
        </div>

        {/* Social Small Icon Row: Bilibili + GitHub */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`mt-5 flex items-center gap-3 ${
            showCenterTitle ? "pointer-events-auto" : "pointer-events-none"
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

      {/* Transient Whisper Toast When Entering Pure-Hidden Mode */}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-8 z-[99] flex justify-center px-4 transition-all duration-500 ${
          pureHintVisible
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
      {!pureHidden && !isSiteSolid && pickerOpen && (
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
        className={`fixed inset-x-0 bottom-5 z-[98] flex justify-center px-3 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          pureHidden
            ? "pointer-events-none translate-y-6 opacity-0"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div
          className={`flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border px-2 py-1.5 backdrop-blur-2xl transition-colors duration-300 ${dockShellClass}`}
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
