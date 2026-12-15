"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCw, ShieldAlert } from "lucide-react";

/**
 * Anime Iaijutsu Slash Cut-In Card (B11 Storytelling Moment)
 * - Features the user's signature deadpan punchline with crisp, restrained editorial sizing
 * - Triggers a diagonal anime katana light-slash + upper/lower split-text shear snap
 *   once scrolled into view, and lets visitors click anywhere on the card to draw the blade again.
 */
export function ScrollTaglineReveal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasAutoPlayedRef = useRef(false);

  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const [slashSeq, setSlashSeq] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const playSequence = useCallback(
    (instantSlashOnly = false) => {
      clearTimers();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setStage(3);
        return;
      }

      if (instantSlashOnly) {
        setStage(3);
        setSlashSeq((n) => n + 1);
        return;
      }

      setStage(1);
      timersRef.current.push(
        window.setTimeout(() => setStage(2), 340),
        window.setTimeout(() => {
          setStage(3);
          setSlashSeq((n) => n + 1);
        }, 720)
      );
    },
    [clearTimers]
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      setStage(3);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAutoPlayedRef.current) {
          hasAutoPlayedRef.current = true;
          playSequence(false);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimers();
    };
  }, [playSequence, clearTimers]);

  const punchline = "你帅气外表，就是一把尖利的刀。";

  return (
    <section
      ref={sectionRef}
      aria-label="超市名场面分镜"
      className="relative mx-auto flex max-w-4xl flex-col items-center py-6 sm:py-10"
    >
      <div
        onClick={() => playSequence(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            playSequence(true);
          }
        }}
        title="点击再斩一刀（重放居合斩击特效）"
        className="ice-glass-strong group relative w-full cursor-pointer overflow-hidden rounded-3xl px-6 py-8 text-left transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sky-400/55 active:scale-[0.995] sm:px-10 sm:py-10"
      >
        {/* Subtle Permanent Etched Diagonal Blade Scar Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-12 top-[66%] h-[1px] -rotate-[7deg] bg-gradient-to-r from-transparent via-sky-500/35 to-transparent dark:via-cyan-300/30"
        />

        {/* Triggered Anime Katana Light-Beam Slash + Impact Flash */}
        {slashSeq > 0 && (
          <div
            key={`slash-${slashSeq}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <div className="katana-flash-veil absolute inset-0 bg-white/75 dark:bg-sky-100/25" />
            <div className="absolute -inset-x-16 top-[64%] -rotate-[7deg]">
              <div className="katana-beam-slash h-[2.5px] w-full bg-gradient-to-r from-transparent via-white to-sky-400 shadow-[0_0_24px_4px_rgba(56,189,248,0.95),0_0_8px_2px_rgba(255,255,255,1)]" />
            </div>
          </div>
        )}

        {/* Top Editorial Incident File Header */}
        <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3 dark:border-sky-200/15">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.16em] text-slate-600 dark:text-sky-200/85">
            <ShieldAlert className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
            <span>INCIDENT LOG // SUPERMARKET</span>
            <span className="hidden rounded-md bg-rose-500/12 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-rose-600 sm:inline dark:text-rose-300">
              HAZARD · TOO HANDSOME
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              playSequence(true);
            }}
            aria-label="重放斩击特效"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/12 bg-white/60 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sky-400 hover:text-sky-600 active:scale-[0.96] dark:border-sky-200/20 dark:bg-slate-900/55 dark:text-sky-200"
          >
            <RotateCw className="h-3 w-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-180" />
            <span>拔刀重放</span>
          </button>
        </div>

        {/* 3-Beat Storyboard Dialogue (Compact, Crisp Sizing) */}
        <div className="relative z-10 max-w-[680px] space-y-3">
          {/* Beat 1: Deadpan Setup */}
          <p
            className={`text-pretty text-base font-medium leading-relaxed text-slate-700 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-lg dark:text-sky-100/85 ${
              stage >= 1
                ? "translate-y-0 opacity-100"
                : "translate-y-3 opacity-20"
            }`}
          >
            我真的是无语了，刚刚去超市，他们不让我进，说我很危险。
          </p>

          {/* Beat 2: Confused Pushback */}
          <p
            className={`text-pretty text-base font-medium leading-relaxed text-slate-700 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-lg dark:text-sky-100/85 ${
              stage >= 2
                ? "translate-y-0 opacity-100"
                : "translate-y-3 opacity-20"
            }`}
          >
            我说我很健康，没咳嗽没发烧怎么就
            <span className="mx-1 inline-flex items-center rounded-md border border-rose-400/35 bg-rose-500/10 px-1.5 py-0.5 text-sm font-semibold text-rose-600 sm:text-base dark:border-rose-400/30 dark:text-rose-300">
              危✕险
            </span>
            了？
          </p>

          {/* Beat 3: Katana-Sliced Punchline with Upper/Lower Split-Text Shear */}
          <div
            className={`pt-1 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              stage >= 3
                ? "translate-y-0 opacity-100"
                : "translate-y-3 opacity-15"
            }`}
          >
            <div className="flex flex-wrap items-baseline gap-x-1 text-lg font-semibold leading-snug tracking-tight sm:text-2xl">
              <span className="text-slate-500 dark:text-sky-300/70">
                他们说：
              </span>

              <span className="relative inline-block select-text">
                {/* Base layout spacer (invisible during slash so dual halves align pixel-exact) */}
                <span
                  className={
                    slashSeq > 0
                      ? "invisible"
                      : "text-slate-900 dark:text-white"
                  }
                >
                  {punchline}
                </span>

                {/* Upper & Lower Sliced Halves that shear apart on slash and snap cleanly back */}
                {slashSeq > 0 && (
                  <span
                    key={`split-${slashSeq}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                  >
                    <span className="slash-top-half absolute inset-0 text-slate-900 dark:text-white">
                      {punchline}
                    </span>
                    <span className="slash-bottom-half absolute inset-0 text-sky-700 dark:text-cyan-300">
                      {punchline}
                    </span>
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Crisp Footer Micro-Caption */}
        <div className="relative z-10 mt-6 flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-[var(--fg-muted)]">
          <span>CUT // IAIJUTSU PUNCHLINE</span>
          <span className="opacity-75">CLICK CARD TO SLASH AGAIN</span>
        </div>
      </div>
    </section>
  );
}
