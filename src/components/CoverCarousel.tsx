"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface CoverCarouselProps {
  covers: string[];
  alt: string;
  intervalMs?: number;
  imgClassName?: string;
  zoomable?: boolean;
  /** Optional vertical offset class for indicator pills when bottom badges exist */
  indicatorPositionClass?: string;
  onActiveChange?: (src: string, index: number) => void;
}

const REVEAL_MODES = ["bloom", "silk", "mist"] as const;
type RevealMode = (typeof REVEAL_MODES)[number];

/**
 * Signature Multi-Cover Slow-Reveal Carousel
 * - 1 cover: crisp static image (zero timers, zero overlays)
 * - 2+ covers: switches every 5s with a dreamy 1.85s slow frost-bloom / diagonal silk / mist-focus reveal
 */
export function CoverCarousel({
  covers,
  alt,
  intervalMs = 5000,
  imgClassName = "",
  zoomable = false,
  indicatorPositionClass = "bottom-3 right-3.5",
  onActiveChange,
}: CoverCarouselProps) {
  const list = useMemo(() => {
    const cleaned = (covers || []).map((c) => c.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ["/images/cover-winter-desk.svg"];
  }, [covers]);

  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [transitionSeq, setTransitionSeq] = useState(0);
  const [tickReset, setTickReset] = useState(0);
  const indexRef = useRef(0);

  const safeIndex = index % list.length;
  indexRef.current = safeIndex;

  // Reset cleanly if cover array length changes
  useEffect(() => {
    setIndex(0);
    setPrevIndex(null);
    setTransitionSeq(0);
  }, [list.length]);

  useEffect(() => {
    onActiveChange?.(list[safeIndex], safeIndex);
  }, [list, safeIndex, onActiveChange]);

  const goToSlide = (nextIdx: number) => {
    const current = indexRef.current;
    if (nextIdx === current || list.length < 2) return;
    setPrevIndex(current);
    setIndex(nextIdx);
    setTransitionSeq((s) => s + 1);
  };

  // Auto-advance every 5 seconds when 2+ covers exist
  useEffect(() => {
    if (list.length < 2) return;
    const timer = window.setInterval(() => {
      const next = (indexRef.current + 1) % list.length;
      goToSlide(next);
    }, intervalMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.length, intervalMs, tickReset]);

  if (list.length <= 1) {
    return (
      <img
        src={list[0]}
        alt={alt}
        data-zoomable={zoomable ? "true" : undefined}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    );
  }

  const hasTransitioned = transitionSeq > 0 && prevIndex !== null && prevIndex < list.length;
  const revealMode: RevealMode = REVEAL_MODES[(transitionSeq - 1) % REVEAL_MODES.length] || "bloom";
  const revealClass =
    revealMode === "bloom"
      ? "cover-reveal-bloom"
      : revealMode === "silk"
        ? "cover-reveal-silk"
        : "cover-reveal-mist";

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Previous Cover Layer: softly melts into frosted mist underneath */}
      {hasTransitioned && (
        <img
          key={`prev-${prevIndex}-${transitionSeq}`}
          src={list[prevIndex]}
          alt=""
          aria-hidden="true"
          className={`cover-prev-melt pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover will-change-transform ${imgClassName}`}
        />
      )}

      {/* Active Cover Layer: slowly blooms / unveils into crystal clarity over 1.85s */}
      <img
        key={`active-${safeIndex}-${transitionSeq}`}
        src={list[safeIndex]}
        alt={`${alt} (${safeIndex + 1}/${list.length})`}
        data-zoomable={zoomable ? "true" : undefined}
        className={`absolute inset-0 z-[2] h-full w-full object-cover will-change-transform ${imgClassName} ${
          hasTransitioned ? revealClass : ""
        }`}
      />

      {/* Luminous Signature Ice-Pink Reveal Accent (bloom halo or diagonal silk shimmer) */}
      {hasTransitioned && revealMode === "bloom" && (
        <span
          key={`ring-${transitionSeq}`}
          aria-hidden="true"
          className="cover-bloom-ring pointer-events-none absolute left-1/2 top-1/2 z-[3] h-44 w-44 rounded-full border-2 border-cyan-100/80 shadow-[0_0_32px_rgba(125,211,252,0.85),inset_0_0_24px_rgba(249,168,212,0.55)]"
        />
      )}

      {hasTransitioned && (revealMode === "silk" || revealMode === "mist") && (
        <span
          key={`sweep-${transitionSeq}`}
          aria-hidden="true"
          className="cover-prism-sweep pointer-events-none absolute inset-y-0 left-0 z-[3] w-2/5 bg-gradient-to-r from-transparent via-cyan-100/45 to-transparent blur-md"
        />
      )}

      {/* Whisper-Thin 5s Ice-to-Sakura Countdown Progress Thread at Bottom Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[2.5px] bg-white/15"
      >
        <div
          key={`bar-${safeIndex}-${tickReset}`}
          style={{ ["--cover-interval" as string]: `${intervalMs}ms` }}
          className="cover-timer-bar h-full w-full bg-gradient-to-r from-sky-300 via-cyan-200 to-pink-300 shadow-[0_0_10px_rgba(125,211,252,0.8)]"
        />
      </div>

      {/* Cute Frosted Carousel Indicator Dots + Counter */}
      <div
        className={`absolute z-10 flex items-center gap-1.5 rounded-full border border-white/35 bg-slate-950/45 px-2.5 py-1 backdrop-blur-md ${indicatorPositionClass}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="flex items-center gap-1">
          {list.map((_, i) => {
            const active = i === safeIndex;
            return (
              <button
                key={i}
                type="button"
                aria-label={`切换到第 ${i + 1} 张封面`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  goToSlide(i);
                  setTickReset((n) => n + 1);
                }}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  active
                    ? "w-4 bg-gradient-to-r from-sky-300 via-cyan-200 to-pink-300 shadow-[0_0_8px_rgba(125,211,252,0.85)]"
                    : "w-1.5 bg-white/55 hover:bg-white/90"
                }`}
              />
            );
          })}
        </div>
        <span className="ml-0.5 font-mono text-[10px] font-bold text-sky-100/90">
          {safeIndex + 1}/{list.length}
        </span>
      </div>
    </div>
  );
}
