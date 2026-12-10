"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clapperboard, X } from "lucide-react";

interface SceneSubtitle {
  id: string;
  slate: string;
  jp: string;
  zh: string;
}

const SCENE_SUBTITLES: SceneSubtitle[] = [
  {
    id: "scene-hero",
    slate: "CUT 01 · SNOWFIELD OP",
    jp: "雪の降る、青い時間。",
    zh: "在飘雪的蓝调时光里，收藏每一帧心动的日常。",
  },
  {
    id: "scene-featured",
    slate: "CUT 02 · FEATURED REEL",
    jp: "静かな雪原に、言葉を刻む。",
    zh: "把思考与热爱，写进永不融化的冰晶手札。",
  },
  {
    id: "scene-polaroid",
    slate: "CUT 03 · POLAROID MEMORIES",
    jp: "シャッターを切った、冬の記憶。",
    zh: "按下快门的那个午后，连风都带着微甜的雪气。",
  },
  {
    id: "scene-exhibition",
    slate: "CUT 04 · ACOUSTIC & GALLERY",
    jp: "夜のレコードが、そっと回り出す。",
    zh: "唱针落下，整片雪境都随之泛起蓝调涟漪。",
  },
  {
    id: "scene-journal",
    slate: "CUT 05 · WINTER CHRONICLE",
    jp: "物語は、まだ終わらない。",
    zh: "故事还在继续，下一话也在静静等待开启。",
  },
];

function formatTimecode(scrollRatio: number): string {
  // Map 0..1 page scroll across a 2m24s (144s) 24fps film reel
  const totalFrames = Math.round(scrollRatio * 144 * 24);
  const frames = totalFrames % 24;
  const totalSec = Math.floor(totalFrames / 24);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `00:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
}

export function CinemaScopeTrigger() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const onState = (e: Event) => {
      const next = (e as CustomEvent<{ active?: boolean }>).detail?.active;
      if (typeof next === "boolean") setActive(next);
    };
    window.addEventListener("yukilog:cinema-scope-state", onState);
    return () => window.removeEventListener("yukilog:cinema-scope-state", onState);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("yukilog:toggle-cinema-scope"))}
      aria-pressed={active}
      title="切换 2.39:1 剧场版宽银幕放映模式（附随滚动切换的双语电影台词）"
      className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
        active
          ? "border-slate-900 bg-slate-900 text-sky-200 shadow-md shadow-sky-500/20 dark:border-sky-300 dark:bg-sky-300/20 dark:text-sky-100"
          : "border-slate-900/15 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400/70 hover:bg-white/75 hover:text-sky-700 dark:border-sky-200/20 dark:bg-slate-900/40 dark:hover:text-sky-200"
      }`}
    >
      <Clapperboard className="h-3.5 w-3.5 text-sky-500 dark:text-cyan-300" />
      <span className="font-mono text-[11px] tracking-wider">2.39:1</span>
      <span>{active ? "放映中" : "剧场放映"}</span>
    </button>
  );
}

export function CinemaScopeMode() {
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Listen to toggle event & broadcast state
  useEffect(() => {
    const onToggle = () => setActive((prev) => !prev);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(false);
    };
    window.addEventListener("yukilog:toggle-cinema-scope", onToggle);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("yukilog:toggle-cinema-scope", onToggle);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.cinemaScope = active ? "on" : "off";
    window.dispatchEvent(
      new CustomEvent("yukilog:cinema-scope-state", { detail: { active } })
    );
    return () => {
      document.documentElement.dataset.cinemaScope = "off";
    };
  }, [active]);

  // Track active homepage section for dynamic theatrical subtitles (only while Cinema Scope is ON!)
  useEffect(() => {
    if (!active) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topId = visible[0]?.target.id;
        if (!topId) return;
        const idx = SCENE_SUBTITLES.findIndex((s) => s.id === topId);
        if (idx >= 0) setSceneIndex(idx);
      },
      { rootMargin: "-20% 0px -52% 0px", threshold: 0.05 }
    );

    SCENE_SUBTITLES.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    // Zero-rerender 24fps film timecode synced to scroll depth
    let rafId = 0;
    const syncTimecode = () => {
      rafId = 0;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        maxScroll > 20 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      if (timecodeRef.current) {
        timecodeRef.current.textContent = formatTimecode(ratio);
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncTimecode);
    };

    syncTimecode();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active]);

  const currentScene = SCENE_SUBTITLES[sceneIndex] || SCENE_SUBTITLES[0];

  const overlay = mounted
    ? createPortal(
        <div
          aria-hidden={!active}
          className="pointer-events-none fixed inset-0 z-[95] overflow-hidden"
        >
          {/* Top 2.39:1 Theatrical Letterbox Matte */}
          <div
            className="absolute inset-x-0 top-0 flex h-[50px] items-center justify-between border-b border-sky-300/20 bg-[#050a16] px-4 text-sky-100/90 shadow-lg transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-8"
            style={{
              transform: active ? "translate3d(0, 0, 0)" : "translate3d(0, -105%, 0)",
            }}
          >
            <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.2em] text-sky-300/90">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]" />
              <span>REC · 24FPS</span>
              <span className="hidden text-slate-500 sm:inline">{"//"}</span>
              <span className="hidden text-slate-300/85 sm:inline">
                MAKI CAT FILM
              </span>
            </div>

            <div className="font-mono text-[10px] font-semibold tracking-[0.22em] text-sky-200/85">
              {currentScene.slate}
            </div>

            <button
              type="button"
              onClick={() => setActive(false)}
              aria-label="退出剧场放映模式"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-white/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-sky-100 transition hover:border-sky-300/70 hover:bg-sky-400/20"
            >
              <X className="h-3 w-3" />
              <span>EXIT · ESC</span>
            </button>
          </div>

          {/* Bottom 2.39:1 Theatrical Letterbox Matte + Bilingual Subtitles */}
          <div
            className="absolute inset-x-0 bottom-0 flex h-[76px] items-center justify-between border-t border-sky-300/20 bg-[#050a16] px-4 text-center shadow-[0_-12px_36px_rgba(2,6,23,0.5)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-8"
            style={{
              transform: active ? "translate3d(0, 0, 0)" : "translate3d(0, 105%, 0)",
            }}
          >
            <span className="hidden w-40 text-left font-mono text-[9px] tracking-[0.18em] text-slate-400/80 md:inline">
              50MM F/1.4 · 2.39:1
            </span>

            <div
              key={currentScene.id}
              className="cinema-sub-fade mx-auto flex max-w-2xl flex-col items-center justify-center gap-0.5 px-2"
            >
              <p className="text-[11px] font-medium tracking-[0.26em] text-sky-200/80 sm:text-xs">
                {currentScene.jp}
              </p>
              <p className="text-xs font-semibold tracking-[0.08em] text-white sm:text-sm">
                {currentScene.zh}
              </p>
            </div>

            <span
              ref={timecodeRef}
              className="hidden w-40 text-right font-mono text-[10px] font-semibold tracking-[0.16em] text-sky-300/85 md:inline"
            >
              00:00:00:00
            </span>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      {/* Pure Static 35mm Optical Lens Vignette & Micro Film Grain (Zero JS / Zero Repaints) */}
      <div
        aria-hidden="true"
        className="cinema-optical-vignette pointer-events-none fixed inset-0 z-[5]"
      />
      <div
        aria-hidden="true"
        className="cinema-film-grain pointer-events-none fixed inset-0 z-[6]"
      />
      {overlay}
    </>
  );
}
