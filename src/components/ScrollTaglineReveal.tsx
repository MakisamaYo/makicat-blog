"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Code2, Disc3, Tv } from "lucide-react";

interface TaglineToken {
  text: string;
  accent?: boolean;
}

const TAGLINE_LINES: TaglineToken[][] = [
  [
    { text: "写几行" },
    { text: "顺手的代码", accent: true },
    { text: "，" },
  ],
  [
    { text: "存几首" },
    { text: "单曲循环的歌", accent: true },
    { text: "，" },
  ],
  [
    { text: "把" },
    { text: "喜欢的世界", accent: true },
    { text: "，慢慢留在这里。" },
  ],
];

const TOTAL_TOKENS = TAGLINE_LINES.reduce((acc, line) => acc + line.length, 0);

const QUICK_PILLS = [
  { href: "/posts", label: "代码与手札", icon: Code2 },
  { href: "/music", label: "循环歌单", icon: Disc3 },
  { href: "/acg", label: "私藏番游", icon: Tv },
] as const;

/**
 * Kinetic Scroll-Driven Manifesto Reveal (B11 + Zero-Rerender Cursor Prism Spotlight)
 * - Grounded, authentic copy (no chuunibyou clichés)
 * - Scroll-synced phrase-by-phrase focus pop + luminous prism glint sweep on accent phrases
 * - Interactive cursor-following optical spotlight & subtle 3D depth tilt (direct DOM vars)
 */
export function ScrollTaglineReveal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);

  const [litCount, setLitCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLitCount(TOTAL_TOKENS);
      if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(1)";
      if (pctRef.current) pctRef.current.textContent = "100%";
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;

      const startY = vh * 0.9;
      const endY = vh * 0.3;
      const progress = Math.min(
        1,
        Math.max(0, (startY - rect.top) / Math.max(startY - endY, 1))
      );

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${String(Math.round(progress * 100)).padStart(2, "0")}%`;
      }

      const nextCount = Math.min(
        TOTAL_TOKENS,
        Math.floor(progress * (TOTAL_TOKENS + 0.45))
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

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / Math.max(rect.height, 1) - 0.5) * -4.2).toFixed(2);
    const ry = ((x / Math.max(rect.width, 1) - 0.5) * 4.2).toFixed(2);
    card.style.setProperty("--mx", `${x.toFixed(1)}px`);
    card.style.setProperty("--my", `${y.toFixed(1)}px`);
    card.style.setProperty("--spot", "1");
    card.style.transform = `perspective(960px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  };

  const handleMouseLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--spot", "0");
    card.style.transform = "perspective(960px) rotateX(0deg) rotateY(0deg)";
  };

  let runningIndex = 0;
  const completed = litCount >= TOTAL_TOKENS;

  return (
    <section
      ref={sectionRef}
      aria-label="站点理念宣言"
      className="relative mx-auto flex max-w-4xl flex-col items-center py-6 sm:py-10"
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="ice-glass-strong relative w-full overflow-hidden rounded-3xl px-6 py-10 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:px-12 sm:py-14"
      >
        {/* Interactive Cursor-Tracking Prismatic Glass Spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: "var(--spot, 0)",
            background:
              "radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(56, 189, 248, 0.22), rgba(167, 139, 250, 0.1) 42%, transparent 72%)",
          }}
        />

        {/* Subtle Architectural Wireframe Orbit Rings (Pure CSS slow rotation) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-dashed border-sky-400/25 animate-spin-slow dark:border-sky-300/18"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full border border-sky-400/20 dark:border-sky-300/15"
        />

        {/* Four Architectural Viewfinder Corner Ticks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-4 h-2.5 w-2.5 border-l border-t border-sky-500/45 dark:border-sky-300/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-4 h-2.5 w-2.5 border-r border-t border-sky-500/45 dark:border-sky-300/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 h-2.5 w-2.5 border-b border-l border-sky-500/35 dark:border-sky-300/30"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 right-4 h-2.5 w-2.5 border-b border-r border-sky-500/35 dark:border-sky-300/30"
        />

        {/* Top Scroll-Synced Progress Hairline + Telemetry Row */}
        <div className="relative z-10 mb-7 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.2em] text-sky-700/90 dark:text-sky-300/90">
            <span
              className={`h-1.5 w-1.5 rounded-full transition-all duration-500 ${
                completed
                  ? "bg-sky-500 shadow-[0_0_10px_rgba(56,189,248,0.95)] dark:bg-cyan-300"
                  : "bg-slate-400/60"
              }`}
            />
            <span>MAKI CAT · FIELD NOTE</span>
          </span>

          <div className="hidden h-[1.5px] flex-1 overflow-hidden rounded-full bg-slate-900/10 sm:block dark:bg-sky-200/15">
            <div
              ref={progressBarRef}
              style={{ transform: "scaleX(0)" }}
              className="h-full w-full origin-left bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 will-change-transform"
            />
          </div>

          <span className="font-mono text-xs font-semibold tracking-[0.16em] text-[var(--fg-muted)]">
            REVEAL <span ref={pctRef} className="text-sky-600 dark:text-cyan-300">00%</span>
          </span>
        </div>

        {/* Center Kinetic Phrase-by-Phrase Illuminated Statement */}
        <h2 className="relative z-10 mx-auto max-w-[680px] text-balance text-center text-2xl font-semibold leading-snug tracking-tight sm:text-4xl sm:leading-[1.32]">
          {TAGLINE_LINES.map((line, lineIdx) => (
            <span key={lineIdx} className="block">
              {line.map((token) => {
                const idx = runningIndex++;
                const isLit = idx < litCount;
                return (
                  <span
                    key={idx}
                    className={`relative inline-block transition-[opacity,transform,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isLit
                        ? token.accent
                          ? "manifesto-glint translate-y-0 scale-100 opacity-100"
                          : "translate-y-0 scale-100 text-slate-900 opacity-100 dark:text-white"
                        : "translate-y-2 scale-[0.97] text-slate-900 opacity-20 dark:text-sky-100"
                    }`}
                  >
                    {token.text}
                  </span>
                );
              })}
            </span>
          ))}
        </h2>

        {/* Bottom Interactive Quick Portals (Wake up smoothly once revealed) */}
        <div
          className={`relative z-10 mt-8 flex flex-wrap items-center justify-center gap-2.5 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            completed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-40"
          }`}
        >
          {QUICK_PILLS.map((pill) => {
            const Icon = pill.icon;
            return (
              <Link
                key={pill.href}
                href={pill.href}
                className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/60 px-3.5 py-2 text-xs font-semibold text-slate-700 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sky-400/70 hover:bg-white/90 hover:text-sky-700 active:scale-[0.98] dark:border-sky-200/15 dark:bg-slate-900/55 dark:text-sky-100 dark:hover:border-sky-300/60 dark:hover:text-cyan-200"
              >
                <Icon className="h-3.5 w-3.5 text-sky-500 dark:text-cyan-300" />
                <span>{pill.label}</span>
                <ArrowUpRight className="h-3 w-3 opacity-50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
