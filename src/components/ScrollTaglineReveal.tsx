"use client";

import { useEffect, useRef, useState } from "react";
import { Snowflake } from "lucide-react";

interface CrystalRipple {
  id: number;
  x: number;
  y: number;
}

/**
 * Winter Frost-Melt & 2.5D Floating Ice-Crystal Quote Card
 * - 100% native to Maki Cat's snowy porcelain-ice anime aesthetic (zero sci-fi HUD, zero chuunibyou buttons)
 * - Scrolling into view gently melts a frosted veil across the card while lines emerge in rhythm
 * - Cursor movement shifts 3 translucent 2.5D geometric ice prisms & casts soft icy sunlight caustics
 * - Clicking anywhere sends out a delicate snow-crystal ripple
 */
export function ScrollTaglineReveal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const shardARef = useRef<SVGSVGElement | null>(null);
  const shardBRef = useRef<SVGSVGElement | null>(null);
  const shardCRef = useRef<SVGSVGElement | null>(null);
  const rippleIdRef = useRef(0);

  const [revealed, setRevealed] = useState(false);
  const [ripples, setRipples] = useState<CrystalRipple[]>([]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = x / Math.max(rect.width, 1) - 0.5;
    const ny = y / Math.max(rect.height, 1) - 0.5;

    card.style.setProperty("--mx", `${x.toFixed(1)}px`);
    card.style.setProperty("--my", `${y.toFixed(1)}px`);
    card.style.setProperty("--caustic", "1");

    if (shardARef.current) {
      shardARef.current.style.transform = `translate3d(${(nx * -22).toFixed(1)}px, ${(ny * -14).toFixed(1)}px, 0)`;
    }
    if (shardBRef.current) {
      shardBRef.current.style.transform = `translate3d(${(nx * 26).toFixed(1)}px, ${(ny * 16).toFixed(1)}px, 0)`;
    }
    if (shardCRef.current) {
      shardCRef.current.style.transform = `translate3d(${(nx * -14).toFixed(1)}px, ${(ny * 18).toFixed(1)}px, 0)`;
    }
  };

  const handleMouseLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--caustic", "0");
    if (shardARef.current) shardARef.current.style.transform = "translate3d(0, 0, 0)";
    if (shardBRef.current) shardBRef.current.style.transform = "translate3d(0, 0, 0)";
    if (shardCRef.current) shardCRef.current.style.transform = "translate3d(0, 0, 0)";
  };

  const handleCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = ++rippleIdRef.current;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setRipples((prev) => [...prev.slice(-4), { id, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 820);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="冬日小记"
      className="relative mx-auto flex max-w-4xl flex-col items-center py-6 sm:py-9"
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleCardClick}
        className="ice-glass-strong relative w-full cursor-default overflow-hidden rounded-3xl px-6 py-8 sm:px-11 sm:py-10"
      >
        {/* Top Ice-to-Sakura Delicate Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-sky-400/60 to-transparent dark:via-sky-300/45"
        />

        {/* Cursor-Following Sunlight-Through-Ice Iridescent Caustic Refraction */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: "var(--caustic, 0)",
            background:
              "radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(125, 211, 252, 0.24), rgba(249, 168, 212, 0.12) 45%, transparent 74%)",
          }}
        />

        {/* 2.5D Parallax Floating Translucent Crystal Prisms (Theme-Native Snow Geometry) */}
        <svg
          ref={shardARef}
          aria-hidden="true"
          viewBox="0 0 64 64"
          className="pointer-events-none absolute -right-2 top-3 h-20 w-20 text-sky-400/30 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-sky-300/22"
        >
          <g className="crystal-shard-drift">
            <polygon
              points="32,4 50,24 32,60 14,24"
              fill="currentColor"
              fillOpacity="0.28"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <line x1="32" y1="4" x2="32" y2="60" stroke="currentColor" strokeWidth="0.9" />
            <line x1="14" y1="24" x2="50" y2="24" stroke="currentColor" strokeWidth="0.9" />
          </g>
        </svg>

        <svg
          ref={shardBRef}
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute bottom-3 right-16 h-12 w-12 text-pink-300/45 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-pink-300/25"
        >
          <g className="crystal-shard-drift" style={{ animationDelay: "-2.2s" }}>
            <polygon
              points="24,4 38,24 24,44 10,24"
              fill="currentColor"
              fillOpacity="0.25"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </g>
        </svg>

        <svg
          ref={shardCRef}
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute bottom-4 left-6 h-10 w-10 text-cyan-400/30 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-cyan-300/22"
        >
          <g className="crystal-shard-drift" style={{ animationDelay: "-4.1s" }}>
            <path
              d="M24 4 L27 21 L44 24 L27 27 L24 44 L21 27 L4 24 L21 21 Z"
              fill="currentColor"
              fillOpacity="0.32"
            />
          </g>
        </svg>

        {/* One-Shot Melting Frost Curtain on Scroll Entrance */}
        {revealed && (
          <div
            aria-hidden="true"
            className="frost-veil-melt pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-white/85 via-sky-100/75 to-white/45 dark:from-slate-900/85 dark:via-sky-950/75 dark:to-slate-900/45"
          />
        )}

        {/* Click Snow-Crystal Ripple */}
        {ripples.map((rp) => (
          <span
            key={rp.id}
            aria-hidden="true"
            style={{ left: rp.x, top: rp.y }}
            className="crystal-click-ripple pointer-events-none absolute z-20 h-16 w-16 rounded-full border border-sky-300/80 shadow-[0_0_16px_rgba(125,211,252,0.55)] dark:border-cyan-300/70"
          />
        ))}

        {/* Clean Minimal Snow Emblem + Quote Content */}
        <div className="relative z-10 flex items-start gap-4 sm:gap-5">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-300/40 bg-white/70 text-sky-500 shadow-sm dark:border-sky-300/25 dark:bg-slate-900/60 dark:text-sky-300"
          >
            <Snowflake className="h-4 w-4 animate-spin-slow" />
          </span>

          <div className="max-w-[680px] space-y-2.5">
            <p
              className={`text-pretty text-sm font-medium leading-relaxed text-[var(--fg-secondary)] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-base ${
                revealed
                  ? "translate-y-0 opacity-100"
                  : "translate-y-2 opacity-0"
              }`}
            >
              我真的是无语了，刚刚去超市，他们不让我进，说我很危险。
            </p>

            <p
              style={{ transitionDelay: revealed ? "180ms" : "0ms" }}
              className={`text-pretty text-sm font-medium leading-relaxed text-[var(--fg-secondary)] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-base ${
                revealed
                  ? "translate-y-0 opacity-100"
                  : "translate-y-2 opacity-0"
              }`}
            >
              我说我很健康，没咳嗽没发烧怎么就危✕险了？
            </p>

            <p
              style={{ transitionDelay: revealed ? "360ms" : "0ms" }}
              className={`relative inline-block overflow-hidden rounded-lg pt-1 text-pretty text-base font-semibold leading-snug tracking-tight text-slate-900 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-xl dark:text-white ${
                revealed
                  ? "translate-y-0 opacity-100"
                  : "translate-y-2 opacity-0"
              }`}
            >
              <span>他们说：</span>
              <span className="text-sky-600 dark:text-sky-300">
                你帅气外表，就是一把尖利的刀。
              </span>

              {/* Subtle Single Ice-Prism Sunlight Glint Passing Over the Punchline */}
              {revealed && (
                <span
                  aria-hidden="true"
                  className="icicle-glint-pass pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/85 to-transparent dark:via-sky-200/45"
                />
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
