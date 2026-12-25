"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  LayoutGrid,
  Loader2,
  Pause,
  Play,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/media";
import {
  BACKDROP_THUMB_QUALITY,
  BACKDROP_THUMB_WIDTH,
  isBackdropUrlReady,
  TRANSITION_STYLE_META,
  useBackground,
  type BackdropTransitionMode,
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
    transitionMode,
    lastUsedStyle,
    setTransitionMode,
    autoCycle,
    setAutoCycle,
    isSwitching,
    loadingSceneId,
    cycleNext,
    selectScene,
    preloadScene,
  } = useBackground();

  const [deckOpen, setDeckOpen] = useState(false);
  const [shutterTick, setShutterTick] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);
  const [mounted, setMounted] = useState(false);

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
    if (!deckOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDeckOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deckOpen]);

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
    setDeckOpen(false);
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
              <span className="text-[11px] font-extrabold text-slate-900 drop-shadow-[0_1px_10px_rgba(255,255,255,0.88)] dark:text-white dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)]">
                棱镜换景
              </span>
              <span className="rounded-full border border-white/55 bg-white/48 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-900 backdrop-blur-sm dark:border-sky-300/22 dark:bg-slate-900/50 dark:text-sky-200">
                {displayIdx}/{displayTotal}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="max-w-[92px] truncate text-[11px] font-semibold text-slate-800/90 drop-shadow-[0_1px_10px_rgba(255,255,255,0.88)] dark:text-sky-100/80 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.88)]">
                {isWaitingNetwork ? "折射载入中..." : displayScene.title}
              </span>
              <button
                type="button"
                onClick={() => setDeckOpen(true)}
                onMouseEnter={() => {
                  backgrounds.forEach((bg) => preloadScene(bg.url));
                }}
                title={`当前切景风格：${TRANSITION_STYLE_META[transitionMode].label}（点击打开画布选择背景与特效）`}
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
          title={`点击切换背景 · 特效：${TRANSITION_STYLE_META[transitionMode].label}（当前：${TRANSITION_STYLE_META[lastUsedStyle].label}）· 下一张：${nextScene.title}`}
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
            onClick={() => setDeckOpen(true)}
            onMouseEnter={() => {
              backgrounds.forEach((bg) => preloadScene(bg.url));
            }}
            title={`当前切景风格：${TRANSITION_STYLE_META[transitionMode].label}（点击打开画布选择背景与特效）`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-300/45 bg-white/65 px-2 py-0.5 text-[10px] font-bold text-sky-700 transition duration-300 hover:border-sky-400 hover:bg-sky-500/15 active:scale-95 dark:bg-slate-900/55 dark:text-sky-200"
          >
            <LayoutGrid className="h-2.5 w-2.5" />
            <span>画布</span>
          </button>
        </div>
      </div>
      )}

      {/* Frosted Crystal Scene Deck Modal (Portaled to body so HolographicCard never clips it) */}
      {mounted &&
        deckOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="雪境背景棱镜画布"
            className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/38 p-4 backdrop-blur-sm"
            onClick={() => setDeckOpen(false)}
          >
            <div
              className="ice-glass-strong relative w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/70 p-5 shadow-[0_28px_72px_-20px_rgba(14,116,144,0.55)] sm:p-6 dark:border-sky-300/25"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
              />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-200">
                    <Wand2 className="h-3 w-3 text-sky-500" />
                    <span>CRYSTAL PRISM BACKDROP</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-extrabold text-[var(--fg-primary)]">
                    雪境棱镜 · 挑选主页背景画布
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                    支持 4 种流体切景风格自动轮换或自由指定；两段式秒切加载，高清原图无损升级。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDeckOpen(false)}
                  aria-label="关闭画布选择器"
                  className="rounded-full border border-sky-300/40 bg-white/60 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] dark:bg-slate-900/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Fluid Transition Style Selector + Cinema Auto-Cycle Switch */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300/30 bg-white/45 p-2 dark:border-sky-200/15 dark:bg-slate-900/40">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-1.5 text-[10px] font-bold tracking-wider text-[var(--fg-muted)]">
                    切景风格
                  </span>
                  {(
                    [
                      "auto",
                      "liquid-wave",
                      "frost-prism",
                      "ink-bloom",
                      "aurora-curtain",
                    ] as BackdropTransitionMode[]
                  ).map((mode) => {
                    const meta = TRANSITION_STYLE_META[mode];
                    const active = transitionMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTransitionMode(mode)}
                        title={meta.desc}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                          active
                            ? "ice-btn-primary shadow-sm"
                            : "text-[var(--fg-secondary)] hover:bg-sky-500/12 hover:text-sky-700 dark:hover:text-sky-200"
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setAutoCycle(!autoCycle)}
                  title={
                    autoCycle
                      ? "每 26 秒自动流体切换下一张 2K 画布（点击暂停）"
                      : "已锁定当前画布（点击开启自动流体轮播）"
                  }
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                    autoCycle
                      ? "border-emerald-400/45 bg-emerald-500/12 text-emerald-700 dark:border-emerald-300/35 dark:text-emerald-200"
                      : "border-sky-300/35 bg-white/60 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/60"
                  }`}
                >
                  {autoCycle ? (
                    <Pause className="h-3 w-3" />
                  ) : (
                    <Play className="h-3 w-3" />
                  )}
                  <span>{autoCycle ? "自动轮播 · 开" : "自动轮播 · 关"}</span>
                </button>
              </div>

              <div className="mt-4 grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {backgrounds.map((bg, idx) => {
                  const isCurrent = idx === displayIndex;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={(e) => handlePickScene(idx, e)}
                      onMouseEnter={() => preloadScene(bg.url)}
                      className={`group relative overflow-hidden rounded-2xl border text-left transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                        isCurrent
                          ? "border-sky-400 ring-2 ring-sky-400/40 shadow-[0_12px_28px_-12px_rgba(56,189,248,0.65)]"
                          : "border-sky-300/35 hover:border-sky-400/75"
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-sky-100/40 dark:bg-slate-900/50">
                        <CrystalImage
                          src={bg.url}
                          alt={bg.title}
                          thumbWidth={BACKDROP_THUMB_WIDTH}
                          quality={BACKDROP_THUMB_QUALITY}
                          priority
                          wrapperClassName="relative h-full w-full overflow-hidden"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/72 via-slate-900/15 to-transparent"
                        />
                        <span className="absolute left-2.5 top-2 rounded-full bg-slate-950/55 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-100 backdrop-blur-md">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {isCurrent && (
                          <span className="absolute right-2.5 top-2 inline-flex items-center gap-1 rounded-full bg-sky-500/90 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                            <Check className="h-3 w-3" />
                            当前画布
                          </span>
                        )}
                        <div className="absolute inset-x-3 bottom-2.5">
                          <p className="truncate text-sm font-bold text-white drop-shadow">
                            {bg.title}
                          </p>
                          <p className="truncate font-mono text-[10px] text-sky-100/85">
                            {bg.subtitle}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-300/25 pt-3 text-[11px] text-[var(--fg-muted)]">
                <span>✨ 提示：直接点击时钟旁的棱镜取景窗可一键循环切景</span>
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
                    setDeckOpen(false);
                  }}
                  className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>棱镜切换下一张</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
