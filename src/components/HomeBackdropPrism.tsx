"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, LayoutGrid, Loader2, Maximize2, Sparkles, X } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/media";
import {
  BACKDROP_THUMB_QUALITY,
  BACKDROP_THUMB_WIDTH,
  isBackdropUrlReady,
  useBackground,
} from "./BackgroundProvider";
import { CrystalImage } from "./CrystalImage";

/**
 * Creative Clock-Side Background Switcher ("Crystal Prism Viewfinder")
 * - Paired right beside HomeClockCard in the Hero column
 * - Uses lockstep displayScene + dual-layer crossfade thumbnail so switching
 *   NEVER flashes blank or stalls behind a loading spinner
 * - Single click on the live mini viewfinder fires an origin-anchored
 *   Crystal Prism Iris-Ripple transition across the entire screen
 */
export function HomeBackdropPrism({
  compact = false,
}: {
  compact?: boolean;
}) {
  const {
    backgrounds,
    displayIndex,
    displayScene,
    isSwitching,
    loadingSceneId,
    cycleNext,
    selectScene,
    preloadScene,
  } = useBackground();

  const [deckPhase, setDeckPhase] = useState<"closed" | "open" | "exiting">("closed");
  const [shutterTick, setShutterTick] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);
  const [mounted, setMounted] = useState(false);

  const openDeck = () => {
    backgrounds.forEach((bg) => preloadScene(bg.url));
    setDeckPhase("open");
  };

  const closeDeck = () => {
    setDeckPhase((curr) => {
      if (curr !== "open") return curr;
      window.setTimeout(() => {
        setDeckPhase("closed");
      }, 210);
      return "exiting";
    });
  };

  // Dual-layer zero-blink thumbnail crossfade state
  const currentThumbUrl = getOptimizedImageUrl(
    displayScene.url,
    BACKDROP_THUMB_WIDTH,
    BACKDROP_THUMB_QUALITY
  );
  const [shownThumbUrl, setShownThumbUrl] = useState(currentThumbUrl);
  const [pendingThumbUrl, setPendingThumbUrl] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!currentThumbUrl || currentThumbUrl === shownThumbUrl) return;
    if (isBackdropUrlReady(currentThumbUrl)) {
      setShownThumbUrl(currentThumbUrl);
      setPendingThumbUrl(null);
      return;
    }
    setPendingThumbUrl(currentThumbUrl);
  }, [currentThumbUrl, shownThumbUrl]);

  useEffect(() => {
    const onOpenDeck = () => {
      backgrounds.forEach((bg) => preloadScene(bg.url));
      setDeckPhase("open");
    };
    window.addEventListener("yukilog:open-backdrop-deck", onOpenDeck);
    return () => {
      window.removeEventListener("yukilog:open-backdrop-deck", onOpenDeck);
    };
  }, [backgrounds, preloadScene]);

  useEffect(() => {
    if (deckPhase !== "open") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDeck();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deckPhase]);

  const nextScene =
    backgrounds.length > 1
      ? backgrounds[(displayIndex + 1) % backgrounds.length]
      : displayScene;

  const handlePrismCycle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setShutterTick((n) => n + 1);
    setSpinDeg((d) => d + 180);
    cycleNext({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  const handlePickScene = (
    idx: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setShutterTick((n) => n + 1);
    setSpinDeg((d) => d + 180);
    selectScene(idx, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    closeDeck();
  };

  const displayIdx = String(displayIndex + 1).padStart(2, "0");
  const displayTotal = String(backgrounds.length).padStart(2, "0");
  const isWaitingNetwork = Boolean(loadingSceneId);

  return (
    <>
      {compact ? (
        <div className="flex items-center gap-3">
          {/* Mini Live Crystal Viewfinder Button */}
          <button
            type="button"
            onClick={handlePrismCycle}
            onMouseEnter={() => {
              if (nextScene?.url) preloadScene(nextScene.url);
            }}
            aria-label={`点击切换下一张背景（当前：${displayScene.title}）`}
            title={`点击切换背景 · 下一张：${nextScene.title}`}
            className="group relative flex h-12 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-white/45 bg-sky-100/40 shadow-sm transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sky-400/85 hover:shadow-[0_6px_18px_-6px_rgba(56,189,248,0.6)] active:scale-[0.96] dark:border-sky-300/25 dark:bg-slate-900/50"
          >
            <img
              src={shownThumbUrl}
              alt={displayScene.title}
              decoding="async"
              fetchPriority="high"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
            />
            {pendingThumbUrl && pendingThumbUrl !== shownThumbUrl && (
              <img
                src={pendingThumbUrl}
                alt=""
                decoding="async"
                onLoad={() => {
                  setShownThumbUrl(pendingThumbUrl);
                  setPendingThumbUrl(null);
                }}
                onError={() => setPendingThumbUrl(null)}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-900/10 to-sky-900/10"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1 top-1 h-2 w-2 rounded-tl-[3px] border-l-[1.5px] border-t-[1.5px] border-white/85"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 right-1 h-2 w-2 rounded-br-[3px] border-b-[1.5px] border-r-[1.5px] border-white/85"
            />
            {shutterTick > 0 && (
              <span
                key={shutterTick}
                aria-hidden="true"
                className="prism-shutter-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
              />
            )}
            <span
              className="pointer-events-none absolute flex h-6 w-6 items-center justify-center rounded-full border border-white/75 bg-white/25 text-white backdrop-blur-sm transition duration-500 group-hover:scale-110"
              style={{ transform: `rotate(${spinDeg}deg)` }}
            >
              {isWaitingNetwork ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Sparkles className={`h-3 w-3 ${isSwitching ? "animate-spin" : ""}`} />
              )}
            </span>
          </button>

          {/* Compact Meta + Scene Deck Button */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="hero-borderless-copy text-[11px] font-bold text-white">
                棱镜换景
              </span>
              <span className="rounded-full border border-white/60 bg-white/65 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-900 backdrop-blur-sm dark:border-sky-300/22 dark:bg-slate-900/55 dark:text-sky-200">
                {displayIdx}/{displayTotal}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="hero-borderless-copy max-w-[92px] truncate text-[11px] font-medium text-sky-50">
                {isWaitingNetwork ? "折射载入中..." : displayScene.title}
              </span>
              <button
                type="button"
                onClick={openDeck}
                onMouseEnter={() => {
                  backgrounds.forEach((bg) => preloadScene(bg.url));
                }}
                title="打开雪境画布挑选主页背景"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/62 bg-white/54 px-2 py-0.5 text-[10px] font-bold text-sky-900 backdrop-blur-md transition duration-300 hover:border-sky-400/80 hover:bg-white/82 active:scale-95 dark:border-sky-200/22 dark:bg-slate-900/52 dark:text-sky-200 dark:hover:bg-slate-900/78"
              >
                <LayoutGrid className="h-2.5 w-2.5" />
                <span>画布</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="ice-glass relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-3 sm:p-3.5">
        {/* Matching Pastel Cyan-to-Sakura Top Hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-300 via-sky-400 to-pink-300"
        />

        {/* Header Row: Prism Indicator + Scene Counter */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--fg-primary)]">
            <Sparkles className="h-3 w-3 text-sky-500" />
            <span>棱镜换景</span>
          </span>
          <span className="rounded-full bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
            {displayIdx}/{displayTotal}
          </span>
        </div>

        {/* Main Interactive Crystal Viewfinder (Click = Instant Iris-Ripple Switch) */}
        <button
          type="button"
          onClick={handlePrismCycle}
          onMouseEnter={() => {
            if (nextScene?.url) preloadScene(nextScene.url);
          }}
          aria-label={`点击切换下一张背景（当前：${displayScene.title}）`}
          title={`点击切换背景 · 下一张：${nextScene.title}`}
          className="group relative mt-2 flex h-20 w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-white/65 bg-sky-100/40 shadow-inner transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sky-400/80 hover:shadow-[0_8px_22px_-8px_rgba(56,189,248,0.55)] active:scale-[0.97] sm:h-[78px] dark:border-sky-300/30 dark:bg-slate-900/50"
        >
          {/* Persistent Base Layer — never unmounts, zero blank flash */}
          <img
            src={shownThumbUrl}
            alt={displayScene.title}
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />

          {/* Incoming Crossfade Layer — swaps in only once decoded */}
          {pendingThumbUrl && pendingThumbUrl !== shownThumbUrl && (
            <img
              src={pendingThumbUrl}
              alt=""
              decoding="async"
              onLoad={() => {
                setShownThumbUrl(pendingThumbUrl);
                setPendingThumbUrl(null);
              }}
              onError={() => setPendingThumbUrl(null)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0"
            />
          )}

          {/* Soft Frost Vignette for Readability */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-900/10 to-sky-900/15 transition-opacity duration-300 group-hover:from-slate-950/75"
          />

          {/* Anime Viewfinder Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 rounded-tl-[4px] border-l-[1.5px] border-t-[1.5px] border-white/85"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-tr-[4px] border-r-[1.5px] border-t-[1.5px] border-white/85"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 rounded-bl-[4px] border-b-[1.5px] border-l-[1.5px] border-white/85"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 rounded-br-[4px] border-b-[1.5px] border-r-[1.5px] border-white/85"
          />

          {/* Tactile Crystal Prism Shutter Sweep Flash */}
          {shutterTick > 0 && (
            <span
              key={shutterTick}
              aria-hidden="true"
              className="prism-shutter-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
            />
          )}

          {/* Center Faceted Crystal Aperture Badge */}
          <span
            className="pointer-events-none absolute flex h-8 w-8 items-center justify-center rounded-full border border-white/75 bg-white/25 text-white shadow-[0_0_18px_rgba(125,211,252,0.75)] backdrop-blur-md transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:bg-sky-400/45"
            style={{ transform: `rotate(${spinDeg}deg)` }}
          >
            {isWaitingNetwork ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg
                viewBox="0 0 24 24"
                className={`h-4 w-4 ${isSwitching ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="12 2 15.8 8.2 22 12 15.8 15.8 12 22 8.2 15.8 2 12 8.2 8.2 12 2" />
                <circle cx="12" cy="12" r="2.2" fill="currentColor" />
              </svg>
            )}
          </span>

          {/* Bottom Scene Caption Inside Lens */}
          <span className="pointer-events-none absolute inset-x-2 bottom-1.5 truncate text-center text-[10px] font-bold tracking-wide text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
            {isWaitingNetwork ? "折射载入中..." : displayScene.title}
          </span>
        </button>

        {/* Footer Controls: Progress Pips + Open Scene Deck Popover */}
        <div className="mt-2 flex items-center justify-between gap-1.5">
          <div
            className="flex items-center gap-1 overflow-hidden"
            aria-label="背景切换进度"
          >
            {backgrounds.slice(0, 5).map((bg, idx) => {
              const isCurrent = idx === displayIndex;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={(e) => handlePickScene(idx, e)}
                  onMouseEnter={() => preloadScene(bg.url)}
                  aria-label={`切换到背景：${bg.title}`}
                  title={bg.title}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isCurrent
                      ? "w-4 bg-gradient-to-r from-sky-400 to-pink-300 shadow-[0_0_8px_rgba(56,189,248,0.7)]"
                      : "w-1.5 bg-sky-400/35 hover:bg-sky-400/75"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={openDeck}
            onMouseEnter={() => {
              backgrounds.forEach((bg) => preloadScene(bg.url));
            }}
            title="打开雪境画布挑选主页背景"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-300/45 bg-white/65 px-2 py-0.5 text-[10px] font-bold text-sky-700 transition duration-300 hover:border-sky-400 hover:bg-sky-500/15 active:scale-95 dark:bg-slate-900/55 dark:text-sky-200"
          >
            <LayoutGrid className="h-2.5 w-2.5" />
            <span>画布</span>
          </button>
        </div>
      </div>
      )}

      {/* Unified Widescreen Crystal Wallpaper Gallery Modal (Clean 5×2 Grid, Smooth Enter & Exit) */}
      {mounted &&
        deckPhase !== "closed" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="雪境背景画布"
            className={`fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/42 p-4 backdrop-blur-sm ${
              deckPhase === "exiting"
                ? "deck-backdrop-exit pointer-events-none"
                : "deck-backdrop-enter"
            }`}
            onClick={closeDeck}
          >
            <div
              data-testid="backdrop-gallery-modal"
              className={`ice-glass-strong relative w-full max-w-[1060px] overflow-hidden rounded-[2rem] border border-white/75 p-5 shadow-[0_28px_72px_-20px_rgba(14,116,144,0.55)] sm:p-6 dark:border-sky-300/25 ${
                deckPhase === "exiting" ? "deck-panel-exit" : "deck-panel-enter"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-300"
              />

              {/* Clean Minimal Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="text-lg font-extrabold tracking-tight text-[var(--fg-primary)]">
                    雪境画布
                  </h3>
                  <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-700 dark:border-cyan-300/25 dark:text-cyan-200">
                    {displayIdx} / {displayTotal}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeDeck}
                  aria-label="关闭画布选择器"
                  className="rounded-full border border-sky-300/40 bg-white/60 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] dark:bg-slate-900/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Unified Symmetrical 5×2 Gallery Grid */}
              <div className="mt-4 grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto pr-0.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-3.5">
                {backgrounds.map((bg, idx) => {
                  const isCurrent = idx === displayIndex;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={(e) => handlePickScene(idx, e)}
                      onMouseEnter={() => preloadScene(bg.url)}
                      className={`group relative overflow-hidden rounded-2xl border text-left transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-[0.98] ${
                        isCurrent
                          ? "border-sky-400 ring-2 ring-sky-400/45 shadow-[0_12px_28px_-10px_rgba(56,189,248,0.68)]"
                          : "border-white/55 hover:border-sky-400/75 dark:border-sky-200/16"
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-sky-100/40 dark:bg-slate-900/50">
                        <CrystalImage
                          src={bg.url}
                          alt={bg.title}
                          thumbWidth={480}
                          quality={86}
                          priority
                          objectPosition={bg.focalPoint || "50% 30%"}
                          wrapperClassName="relative h-full w-full overflow-hidden"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent"
                        />
                        <span className="absolute left-2 top-2 rounded-full bg-slate-950/55 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-100 backdrop-blur-md">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {isCurrent && (
                          <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-sky-500/92 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                            <Check className="h-2.5 w-2.5" />
                            <span>当前</span>
                          </span>
                        )}
                        <div className="absolute inset-x-2.5 bottom-2">
                          <p className="truncate text-xs font-bold tracking-wide text-white drop-shadow sm:text-[13px]">
                            {bg.title}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Clean Footer */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-900/10 pt-3 text-xs text-[var(--fg-muted)] dark:border-sky-200/12">
                <span>点击任意画布切换背景，切景自动轮换 4 种流体转场</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      closeDeck();
                      window.setTimeout(() => {
                        window.dispatchEvent(
                          new CustomEvent("yukilog:open-wallpaper-mode")
                        );
                      }, 160);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/50 bg-white/72 px-3 py-1.5 text-xs font-bold text-sky-800 transition hover:border-sky-400 hover:bg-white dark:border-sky-300/25 dark:bg-slate-900/65 dark:text-sky-200 dark:hover:bg-slate-900/90"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>壁纸模式</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setShutterTick((n) => n + 1);
                      setSpinDeg((d) => d + 180);
                      cycleNext({
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2,
                      });
                      closeDeck();
                    }}
                    className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>切换下一张</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
