"use client";

import { useEffect, useRef, useState } from "react";

interface TaglineToken {
  text: string;
  accent?: boolean;
}

const TAGLINE_LINES: TaglineToken[][] = [
  [
    { text: "在零下两度的" },
    { text: "蓝调雪境里，", accent: true },
  ],
  [
    { text: "把生活碎片、" },
    { text: "优雅代码", accent: true },
    { text: "与" },
    { text: "二次元星光，" },
  ],
  [
    { text: "折进永不融化的" },
    { text: "冰晶毛玻璃手札。", accent: true },
  ],
];

const TOTAL_TOKENS = TAGLINE_LINES.reduce((acc, line) => acc + line.length, 0);

/**
 * Scroll-driven editorial Tagline Reveal Section (B11)
 * - Starts muted (~25% opacity) and illuminates phrase by phrase in reading order
 *   using a single rAF-throttled passive scroll listener on the B7 base curve.
 * - Immediately shows full text under prefers-reduced-motion.
 */
export function ScrollTaglineReveal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [litCount, setLitCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLitCount(TOTAL_TOKENS);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;

      // Start lighting up when section enters lower 88% of viewport, complete near upper 34%
      const startY = vh * 0.88;
      const endY = vh * 0.32;
      const progress = Math.min(
        1,
        Math.max(0, (startY - rect.top) / Math.max(startY - endY, 1))
      );

      const nextCount = Math.min(
        TOTAL_TOKENS,
        Math.floor(progress * (TOTAL_TOKENS + 0.35))
      );
      setLitCount((prev) => (prev === nextCount ? prev : nextCount));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  let runningIndex = 0;
  const completed = litCount >= TOTAL_TOKENS;

  return (
    <section
      ref={sectionRef}
      aria-label="雪境宣言"
      className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-10 text-center sm:px-6 sm:py-16"
    >
      <div className="ice-glass relative w-full rounded-3xl px-6 py-10 sm:px-10 sm:py-12">
        <p className="mb-4 font-mono text-xs font-medium tracking-[0.22em] text-sky-600/85 dark:text-sky-300/85">
          SNOWFIELD MANIFESTO · 00:01:48
        </p>

        <h2 className="mx-auto max-w-[680px] text-balance text-2xl font-semibold leading-snug tracking-tight sm:text-4xl sm:leading-tight">
          {TAGLINE_LINES.map((line, lineIdx) => (
            <span key={lineIdx} className="block">
              {line.map((token) => {
                const idx = runningIndex++;
                const isLit = idx < litCount;
                return (
                  <span
                    key={idx}
                    className={`inline-block transition-[opacity,color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isLit
                        ? token.accent
                          ? "translate-y-0 text-sky-600 opacity-100 dark:text-sky-300"
                          : "translate-y-0 text-slate-900 opacity-100 dark:text-white"
                        : "translate-y-0.5 text-slate-900 opacity-25 dark:text-sky-100"
                    }`}
                  >
                    {token.text}
                  </span>
                );
              })}
            </span>
          ))}
        </h2>

        <p
          className={`mt-6 text-pretty font-mono text-xs tracking-[0.2em] text-[var(--fg-muted)] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            completed ? "opacity-90" : "opacity-35"
          }`}
        >
          雪の降る午後、光と音をひとひらずつ集めて。
        </p>
      </div>
    </section>
  );
}
