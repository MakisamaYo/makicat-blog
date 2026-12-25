"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_GREETING_SETTINGS,
  resolveTimeGreeting,
  type GreetingSettings,
} from "@/lib/site-customization";

const REEL_SLIDES = [
  {
    jpSuffix: "の小破站",
    code: "01",
    cipher: "BLUE HOUR // SNOWFIELD ARCHIVE",
  },
  {
    jpSuffix: "の雪境观测所",
    code: "02",
    cipher: "CRYSTAL OPTICS // LIVE TELEMETRY",
  },
  {
    jpSuffix: "の二次元收藏馆",
    code: "03",
    cipher: "ANIME CHRONICLE // CURATED GALLERY",
  },
  {
    jpSuffix: "の冬夜黑胶屋",
    code: "04",
    cipher: "MIDNIGHT VINYL // ACOUSTIC LOUNGE",
  },
];

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·*";

export function HeroKittyTitle({
  variant = "default",
  greetingConfig = DEFAULT_GREETING_SETTINGS,
  currentHour = null,
}: {
  variant?: "default" | "theater";
  greetingConfig?: GreetingSettings;
  currentHour?: number | null;
}) {
  const isTheater = variant === "theater";
  const [reelIndex, setReelIndex] = useState(0);
  const [cipherText, setCipherText] = useState(REEL_SLIDES[0].cipher);
  const wordmarkRef = useRef<HTMLSpanElement | null>(null);
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);

  // Advance the 3D spatial cylinder reel smoothly every 3.6 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      setReelIndex((prev) => (prev + 1) % REEL_SLIDES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  // Anime terminal cipher-scramble decode animation synced to each reel change
  useEffect(() => {
    const target = REEL_SLIDES[reelIndex].cipher;
    let frame = 0;
    const totalFrames = target.length + 10;

    const id = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / totalFrames) * target.length);
      let out = "";
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        if (ch === " " || ch === "/") {
          out += ch;
        } else if (i < revealed) {
          out += ch;
        } else {
          out +=
            SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        }
      }
      setCipherText(out);
      if (frame >= totalFrames) {
        setCipherText(target);
        window.clearInterval(id);
      }
    }, 26);

    return () => window.clearInterval(id);
  }, [reelIndex]);

  // Subtle Kyoto-Animation pool-water optical refraction pulse across "Maki Cat"
  // Optimized: detaches SVG filter during sharp idle phases (0% CPU) and caps pulse updates to ~24fps
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTick = 0;
    let filterActive = false;

    const animateWater = (now: number) => {
      if (now - lastTick >= 42) {
        lastTick = now;
        const wordmark = wordmarkRef.current;
        if (!document.hidden && wordmark && turbRef.current && dispRef.current) {
          const t = now * 0.001;
          const cycle = (t % 6.0) / 6.0;
          const rippleEnv =
            cycle > 0.68 ? Math.sin(((cycle - 0.68) / 0.32) * Math.PI) : 0;

          if (rippleEnv > 0.02) {
            if (!filterActive) {
              wordmark.style.filter = "url(#maki-water-refract)";
              filterActive = true;
            }
            const scale = rippleEnv * 2.8;
            const freqX = 0.012 + Math.sin(t * 1.1) * 0.004;
            const freqY = 0.032 + Math.cos(t * 0.9) * 0.008;
            turbRef.current.setAttribute(
              "baseFrequency",
              `${freqX.toFixed(4)} ${freqY.toFixed(4)}`
            );
            dispRef.current.setAttribute("scale", scale.toFixed(2));
          } else if (filterActive) {
            wordmark.style.filter = "none";
            filterActive = false;
          }
        }
      }
      rafId = window.requestAnimationFrame(animateWater);
    };

    rafId = window.requestAnimationFrame(animateWater);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const activeSlide = REEL_SLIDES[reelIndex];
  const timeMood =
    greetingConfig.enabled && currentHour !== null
      ? resolveTimeGreeting(currentHour, greetingConfig)
      : null;

  return (
    <div className={`relative select-none ${isTheater ? "mt-2" : "mt-5"}`}>
      {/* Hidden SVG Optical Water-Refraction Shader Definition */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id="maki-water-refract"
            x="-8%"
            y="-15%"
            width="116%"
            height="130%"
          >
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.014 0.035"
              numOctaves="1"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Oversized Hollow Wireframe Background Ghost Typography (Anime Movie Poster Layer) */}
      {!isTheater && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-10 -top-6 -z-10 overflow-hidden opacity-[0.14] dark:opacity-[0.11]"
        >
          <div className="hero-ghost-marquee flex whitespace-nowrap font-black uppercase tracking-[0.18em]">
            <span className="hero-ghost-wireframe mr-12 text-[68px] leading-none sm:text-[96px]">
              MAKI CAT // SNOWFIELD ARCHIVE // 2026
            </span>
            <span className="hero-ghost-wireframe mr-12 text-[68px] leading-none sm:text-[96px]">
              MAKI CAT // SNOWFIELD ARCHIVE // 2026
            </span>
          </div>
        </div>
      )}

      {/* Editorial Anime OP Top Micro-Metadata Hairline Bar */}
      <div className={`${isTheater ? "mb-2.5 max-w-md" : "mb-4"} flex items-center gap-3`}>
        <span
          className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] ${
            isTheater
              ? "hero-borderless-copy text-cyan-200"
              : "text-sky-900 dark:text-sky-200"
          }`}
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.95)]" />
          <span>SCENE.{activeSlide.code}</span>
        </span>
        <span
          aria-hidden="true"
          className={`h-[1px] flex-1 ${
            isTheater
              ? "bg-gradient-to-r from-white/60 via-white/25 to-transparent"
              : "bg-gradient-to-r from-sky-400/65 via-slate-400/35 to-transparent dark:from-sky-300/45"
          }`}
        />
        <span
          className={`hidden font-mono text-[10px] font-semibold tracking-[0.16em] sm:inline ${
            isTheater
              ? "hero-borderless-copy text-white/95"
              : "text-slate-800 dark:text-sky-100"
          }`}
        >
          {cipherText}
        </span>
      </div>

      {/* Main Magazine / Anime Movie OP Title Lockup + Vertical Japanese Poetry */}
      <div className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 flex-1">
          {/* Row 1: Dynamic Time-of-Day Atmospheric Greeting Lead-in */}
          <span
            data-testid="hero-time-greeting"
            className={`flex flex-wrap items-center gap-2 text-xs font-semibold sm:text-sm ${
              timeMood ? "tracking-[0.14em]" : "tracking-[0.34em]"
            } ${
              isTheater
                ? "hero-borderless-copy text-white"
                : "text-slate-900 dark:text-sky-100"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-[1px] w-6 ${
                isTheater ? "bg-white/75" : "bg-slate-700/75 dark:bg-sky-300/70"
              }`}
            />
            {timeMood ? (
              <>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${timeMood.dotClass}`}
                />
                <span>{timeMood.greeting}</span>
                <span aria-hidden="true" className="opacity-55">
                  ·
                </span>
                <span className="opacity-92">欢迎来到</span>
              </>
            ) : (
              <span>欢迎来到</span>
            )}
            <span className="font-mono text-[11px] font-bold tracking-normal text-pink-200">
              (=^･ω･^=)
            </span>
          </span>

          {/* Row 2: Sculptural Editorial "Maki Cat" + 3D Spatial Cylinder Reel */}
          <span className={`mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-2.5 ${isTheater ? "max-w-[780px]" : "max-w-[680px]"}`}>
            {/* Crisp High-Contrast Editorial Brand Wordmark with On-Demand Water-Refraction Shader */}
            <span
              ref={wordmarkRef}
              data-hero-wordmark="true"
              className={`font-sans tracking-tight text-slate-900 dark:text-white ${
                isTheater
                  ? "text-4xl font-black leading-[1.06] drop-shadow-[0_4px_24px_rgba(255,255,255,0.88)] sm:text-5xl xl:text-[54px] 2xl:text-[62px] dark:drop-shadow-[0_6px_28px_rgba(2,8,23,0.92)]"
                  : "text-4xl font-bold sm:text-5xl"
              }`}
            >
              Maki{" "}
              <span className="text-sky-600 dark:text-sky-300">Cat</span>
            </span>

            {/* True 3D Cylindrical Spatial Flip Roller (Nested radius aligns with outer card padding) */}
            <span
              data-hero-reel="true"
              className={`relative inline-flex items-center overflow-hidden rounded-2xl border backdrop-blur-md ${
                isTheater
                  ? "h-12 min-w-[180px] border-white/58 bg-white/46 px-4 shadow-[0_12px_32px_-12px_rgba(14,116,198,0.18),inset_0_1px_0_rgba(255,255,255,0.8)] sm:h-14 sm:min-w-[236px] sm:px-5 dark:border-sky-200/20 dark:bg-slate-900/48 dark:shadow-[0_12px_32px_-12px_rgba(2,8,23,0.6),inset_0_1px_0_rgba(186,230,253,0.18)]"
                  : "h-11 min-w-[164px] rounded-xl border-slate-900/12 bg-white/55 px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:h-12 sm:min-w-[216px] sm:px-4 dark:border-sky-200/20 dark:bg-slate-900/55 dark:shadow-[inset_0_1px_0_rgba(186,230,253,0.18)]"
              }`}
              style={{ perspective: "760px" }}
            >
              {REEL_SLIDES.map((slide, idx) => {
                const isCurrent = idx === reelIndex;
                const isPrev =
                  idx === (reelIndex - 1 + REEL_SLIDES.length) % REEL_SLIDES.length;

                return (
                  <span
                    key={slide.code}
                    aria-hidden={!isCurrent}
                    style={{
                      transform: isCurrent
                        ? "rotateX(0deg) translateY(0px) translateZ(0px)"
                        : isPrev
                          ? "rotateX(82deg) translateY(-22px) translateZ(-12px)"
                          : "rotateX(-82deg) translateY(22px) translateZ(-12px)",
                      opacity: isCurrent ? 1 : 0,
                      transformOrigin: "50% 50%",
                    }}
                    className="absolute inset-x-3 whitespace-nowrap text-xl font-semibold tracking-tight text-slate-800 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inset-x-4 sm:text-2xl dark:text-sky-50"
                  >
                    <span className="mr-0.5 font-normal text-sky-500 dark:text-sky-300">
                      の
                    </span>
                    <span>{slide.jpSuffix.slice(1)}</span>
                  </span>
                );
              })}

              {/* Tiny architectural corner accent inside the 3D reel */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-1.5 font-mono text-[8px] font-bold tracking-widest text-slate-400/80 dark:text-sky-300/50"
              >
                {activeSlide.code}
              </span>
            </span>
          </span>

          {/* Minimalist 4-Segment Cinema Reel Progress Hairlines */}
          <span className="mt-3.5 flex items-center gap-2" aria-hidden="true">
            {REEL_SLIDES.map((slide, idx) => {
              const active = idx === reelIndex;
              return (
                <span
                  key={slide.code}
                  className={`h-[2px] rounded-full transition-all duration-500 ${
                    active
                      ? isTheater
                        ? "w-10 bg-white shadow-[0_0_8px_rgba(125,211,252,0.85)]"
                        : "w-10 bg-slate-900 dark:bg-sky-300"
                      : isTheater
                        ? "w-3 bg-white/40"
                        : "w-3 bg-slate-900/18 dark:bg-sky-200/20"
                  }`}
                />
              );
            })}
            <span
              className={`ml-1 font-mono text-[10px] tracking-[0.14em] ${
                isTheater
                  ? "hero-borderless-copy text-white/95"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              {activeSlide.code} / 0{REEL_SLIDES.length}
            </span>
          </span>
        </h1>

        {/* Right Architectural Vertical Japanese Poetry Strip (Kyoto-Animation Poster Soul) */}
        {!isTheater && (
          <div
            aria-hidden="true"
            className="hidden shrink-0 items-center gap-2 border-l border-slate-900/12 pl-3 pt-0.5 sm:flex dark:border-sky-200/20"
          >
            <span
              style={{ writingMode: "vertical-rl" }}
              className="text-[11px] font-medium tracking-[0.28em] text-slate-600/80 dark:text-sky-200/70"
            >
              落雪时分，蓝调微光。
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
