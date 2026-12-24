"use client";

import { useEffect, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";

type EyecatchStage = "enter" | "hold" | "exit";

const SESSION_KEY = "yukilog-entrance-seen";

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export function EntranceSplash() {
  const { theme } = useYukiTheme();
  const isDark = theme === "dark";

  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<EyecatchStage>("enter");
  const [runId, setRunId] = useState(0);

  // Auto-play once per browser session on first visit (skip if reduced motion)
  useEffect(() => {
    try {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reduced || sessionStorage.getItem(SESSION_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Replay anytime from Navbar Explore menu or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      setStage("enter");
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  // Lock page scroll only while active
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  // Snappy 3-beat anime eyecatch choreography (~1.82s total)
  useEffect(() => {
    if (!visible) return;
    const timers: number[] = [];

    timers.push(window.setTimeout(() => setStage("hold"), 420));
    timers.push(
      window.setTimeout(() => {
        markSessionSeen();
        setStage("exit");
      }, 1260)
    );
    timers.push(window.setTimeout(() => setVisible(false), 1820));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [visible, runId]);

  const handleSkip = () => {
    markSessionSeen();
    setVisible(false);
  };

  if (!visible) return null;

  const isHold = stage === "hold";
  const isExit = stage === "exit";

  return (
    <div
      key={runId}
      role="status"
      aria-label="Maki Cat 新番漫画分镜过场开场动画"
      className="fixed inset-0 z-[100] select-none overflow-hidden"
    >
      {/* ==================== PANEL 1: FULL-BLEED ANIME KEY VISUAL CEL ==================== */}
      <div
        aria-hidden="true"
        className={`eyecatch-panel-one absolute inset-0 overflow-hidden transition-transform duration-[540ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
          isExit
            ? "-translate-x-[106%] -translate-y-[10%]"
            : "eyecatch-left-in"
        }`}
      >
        <img
          src="/images/avatar-maki.jpg"
          alt=""
          decoding="async"
          fetchPriority="high"
          className={`h-full w-full object-cover object-[35%_22%] transition-transform duration-[1400ms] ease-out sm:w-[68%] ${
            stage === "enter" ? "scale-110" : "scale-100"
          }`}
        />

        {/* Crisp Anime Duotone Tint + Subtle Manga Halftone Dots */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(${
              isDark ? "rgba(186,230,253,0.16)" : "rgba(14,165,233,0.14)"
            } 1.4px, transparent 1.4px), ${
              isDark
                ? "linear-gradient(135deg, rgba(14,165,233,0.34) 0%, rgba(15,23,42,0.28) 58%, rgba(244,114,182,0.28) 100%)"
                : "linear-gradient(135deg, rgba(56,189,248,0.24) 0%, rgba(255,255,255,0.08) 52%, rgba(244,114,182,0.22) 100%)"
            }`,
            backgroundSize: "10px 10px, 100% 100%",
          }}
        />

        {/* Giant Outline Watermark Typography (Anime Key-Visual Poster Style) */}
        <div className="pointer-events-none absolute left-5 top-5 hidden sm:left-8 sm:top-8 sm:block">
          <p
            className="text-5xl font-black italic leading-none tracking-[-0.04em] text-transparent md:text-7xl"
            style={{
              WebkitTextStroke: "2px rgba(255, 255, 255, 0.85)",
              textShadow: "0 4px 20px rgba(14, 165, 233, 0.35)",
            }}
          >
            MAKI
            <br />
            CAT
          </p>
        </div>

        {/* Bottom-left comic reel tag */}
        <div className="absolute bottom-5 left-5 hidden items-center gap-2 sm:flex sm:bottom-8 sm:left-8">
          <span className="-rotate-2 rounded-md border-2 border-slate-900 bg-sky-400 px-2.5 py-0.5 font-mono text-[10px] font-black tracking-[0.18em] text-slate-950 shadow-[3px_3px_0_#0f172a]">
            EYECATCH // A
          </span>
          <span className="rounded-md bg-white/88 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-slate-900 shadow-sm">
            WINTER 2026
          </span>
        </div>

        {/* Diagonal Cel Gloss Whip during hold beat */}
        {(isHold || isExit) && (
          <div
            aria-hidden="true"
            className="eyecatch-gloss-whip pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent"
          />
        )}
      </div>

      {/* ==================== PANEL 2: MANGA HALFTONE TYPOGRAPHY & STICKER CEL ==================== */}
      <div
        className={`eyecatch-panel-two absolute inset-0 overflow-hidden transition-transform duration-[540ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
          isExit
            ? "translate-x-[106%] translate-y-[10%]"
            : "eyecatch-right-in"
        }`}
        style={{
          backgroundImage: isDark
            ? "radial-gradient(rgba(125,211,252,0.18) 1.5px, transparent 1.5px), repeating-linear-gradient(-18deg, rgba(244,114,182,0.06) 0px, rgba(244,114,182,0.06) 2px, transparent 2px, transparent 22px), linear-gradient(155deg, #0b1630 0%, #101f44 52%, #24123b 100%)"
            : "radial-gradient(rgba(14,165,233,0.18) 1.6px, transparent 1.6px), repeating-linear-gradient(-18deg, rgba(56,189,248,0.07) 0px, rgba(56,189,248,0.07) 2px, transparent 2px, transparent 22px), linear-gradient(155deg, #f8fcff 0%, #e6f4ff 55%, #fcebf5 100%)",
          backgroundSize: "14px 14px, 100% 100%, 100% 100%",
        }}
      >
        {/* Top-Right Poster Content (Aligned cleanly inside Panel 2 polygon) */}
        <div className="flex h-full w-full flex-col items-end justify-end px-6 pb-8 pt-[48vh] text-right sm:justify-center sm:px-10 sm:pb-12 sm:pl-[52%] sm:pt-16 lg:px-14">
          {/* Tilted Hot-Pink Episode Sticker */}
          <div className="eyecatch-sticker-pop mb-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-900 bg-gradient-to-r from-pink-400 to-rose-400 px-3 py-1 font-mono text-[11px] font-black tracking-[0.18em] text-white shadow-[4px_4px_0_#0f172a] sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-white" />
            <span>EP.01 // ON AIR</span>
          </div>

          {/* Oversized Stacked Anime Title */}
          <h2 className="text-5xl font-black italic leading-[0.88] tracking-[-0.04em] text-slate-950 sm:text-7xl lg:text-8xl dark:text-white">
            <span
              className="block"
              style={{
                textShadow: isDark
                  ? "5px 5px 0 rgba(56, 189, 248, 0.8)"
                  : "5px 5px 0 #38bdf8",
              }}
            >
              MAKI
            </span>
            <span
              className="block text-sky-500 dark:text-cyan-300"
              style={{
                textShadow: isDark
                  ? "5px 5px 0 rgba(244, 114, 182, 0.85)"
                  : "5px 5px 0 #0f172a",
              }}
            >
              CAT
            </span>
          </h2>

          {/* Inverted Tape Ribbon Subtitle */}
          <div className="mt-4 -rotate-1 inline-flex items-center border-2 border-slate-900 bg-slate-950 px-3.5 py-1.5 text-sm font-extrabold tracking-[0.12em] text-white shadow-[4px_4px_0_#f472b6] sm:text-base dark:border-white dark:bg-white dark:text-slate-950">
            の小破站 · 冬日雪境篇
          </div>

          {/* Die-Cut Chibi Maki Vinyl Sticker + Speech Tag */}
          <div
            className={`relative mt-5 flex items-end justify-end gap-2 sm:mt-7 ${
              isHold || isExit ? "eyecatch-sticker-pop" : "opacity-0"
            }`}
          >
            {/* Comic Speech Bubble */}
            <span className="mb-8 -rotate-3 rounded-2xl rounded-br-sm border-2 border-slate-900 bg-white px-3 py-1.5 text-xs font-black tracking-wide text-slate-950 shadow-[3px_3px_0_#38bdf8] sm:mb-10 sm:text-sm">
              ようこそ雪境へ！
            </span>

            {/* White Die-Cut Vinyl Sticker Chibi Maki */}
            <div className="relative h-28 w-28 shrink-0 rotate-3 sm:h-36 sm:w-36 lg:h-40 lg:w-40">
              <img
                src="/images/maki-dragon-happy.png"
                alt="Maki"
                decoding="async"
                fetchPriority="high"
                className="h-full w-full object-contain"
                style={{
                  filter:
                    "drop-shadow(2px 0 0 #ffffff) drop-shadow(-2px 0 0 #ffffff) drop-shadow(0 2px 0 #ffffff) drop-shadow(0 -2px 0 #ffffff) drop-shadow(5px 6px 0 #0f172a)",
                }}
              />
            </div>
          </div>
        </div>

        {/* Diagonal Cel Gloss Whip during hold beat */}
        {(isHold || isExit) && (
          <div
            aria-hidden="true"
            className="eyecatch-gloss-whip pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
          />
        )}
      </div>

      {/* ==================== ELECTRIC DIAGONAL SEAM SLASH (Desktop sm+) ==================== */}
      {!isExit && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="eyecatch-slash-shoot pointer-events-none absolute inset-0 z-20 hidden h-full w-full sm:block"
        >
          <line
            x1="62"
            y1="0"
            x2="44"
            y2="100"
            stroke="#ffffff"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="62"
            y1="0"
            x2="44"
            y2="100"
            stroke="#38bdf8"
            strokeWidth="5"
            strokeLinecap="square"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="62.4"
            y1="0"
            x2="44.4"
            y2="100"
            stroke="#f472b6"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {/* ==================== MOBILE DIAGONAL SEAM SLASH (<sm) ==================== */}
      {!isExit && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="eyecatch-slash-shoot pointer-events-none absolute inset-0 z-20 h-full w-full sm:hidden"
        >
          <line
            x1="0"
            y1="42"
            x2="100"
            y2="50"
            stroke="#38bdf8"
            strokeWidth="5"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="0"
            y1="42.6"
            x2="100"
            y2="50.6"
            stroke="#f472b6"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {/* ==================== TOP-RIGHT SKIP BUTTON ==================== */}
      {!isExit && (
        <button
          type="button"
          onClick={handleSkip}
          className="absolute right-5 top-5 z-30 rounded-full border-2 border-slate-900 bg-white/92 px-3.5 py-1 text-[11px] font-black tracking-wider text-slate-950 shadow-[3px_3px_0_#38bdf8] transition hover:-translate-y-0.5 active:translate-y-0 sm:right-8 sm:top-7"
        >
          跳过 ›
        </button>
      )}
    </div>
  );
}
