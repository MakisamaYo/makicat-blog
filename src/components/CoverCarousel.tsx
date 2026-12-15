"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { detectMediaKind } from "@/lib/media";

interface CoverCarouselProps {
  covers: string[];
  alt: string;
  intervalMs?: number;
  imgClassName?: string;
  zoomable?: boolean;
  compact?: boolean;
  /** Optional vertical offset class for indicator pills when bottom badges exist */
  indicatorPositionClass?: string;
  onActiveChange?: (src: string, index: number) => void;
}

const REVEAL_MODES = ["bloom", "silk", "mist"] as const;
type RevealMode = (typeof REVEAL_MODES)[number];

// Shared across instances so once a cover image is decoded into memory,
// looping or revisiting never waits or flashes half-loaded scans again.
const decodedImageCache = new Set<string>();
const inflightPreloads = new Map<string, Promise<void>>();

function preloadAndDecodeImage(src: string): Promise<void> {
  if (!src || decodedImageCache.has(src)) return Promise.resolve();
  if (detectMediaKind(src) === "video") {
    decodedImageCache.add(src);
    return Promise.resolve();
  }
  const existing = inflightPreloads.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    if (typeof window === "undefined") {
      resolve();
      return;
    }
    const img = new window.Image();
    img.decoding = "async";

    let settled = false;
    const finish = (markDecoded: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (markDecoded) decodedImageCache.add(src);
      inflightPreloads.delete(src);
      resolve();
    };

    // Safety cap so a broken external URL never stalls the carousel forever
    const timeoutId = window.setTimeout(() => finish(false), 6500);

    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    }
  });

  inflightPreloads.set(src, promise);
  return promise;
}

/**
 * Signature Multi-Cover Slow-Reveal Carousel (Pre-Decoded & Ready-Gated)
 * - 1 cover: crisp static image (zero timers, zero overlays)
 * - 2+ covers: background-preloads & decodes upcoming images first, and NEVER
 *   starts melting the current cover until the next image is 100% decoded in memory.
 */
export function CoverCarousel({
  covers,
  alt,
  intervalMs = 5000,
  imgClassName = "",
  zoomable = false,
  compact = false,
  indicatorPositionClass = "bottom-3 right-3.5",
  onActiveChange,
}: CoverCarouselProps) {
  const coversKey = (covers || [])
    .map((c) => c.trim())
    .filter(Boolean)
    .join("|");

  const list = useMemo(() => {
    const cleaned = coversKey ? coversKey.split("|") : [];
    return cleaned.length > 0 ? cleaned : ["/images/cover-winter-desk.svg"];
  }, [coversKey]);

  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [transitionSeq, setTransitionSeq] = useState(0);
  const [tickReset, setTickReset] = useState(0);

  const indexRef = useRef(0);
  const reqTokenRef = useRef(0);
  const mountedRef = useRef(true);

  const safeIndex = index % list.length;
  indexRef.current = safeIndex;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Reset cleanly if cover array changes
  useEffect(() => {
    reqTokenRef.current += 1;
    setIndex(0);
    setPrevIndex(null);
    setPendingIndex(null);
    setTransitionSeq(0);
  }, [list]);

  useEffect(() => {
    onActiveChange?.(list[safeIndex], safeIndex);
  }, [list, safeIndex, onActiveChange]);

  // Background pre-decode: prioritize the immediate next slide first, then warm remaining slides
  useEffect(() => {
    if (list.length < 2) return;
    let cancelled = false;

    const nextIdx = (safeIndex + 1) % list.length;
    void preloadAndDecodeImage(list[nextIdx]).then(() => {
      if (cancelled) return;
      for (let offset = 2; offset < list.length; offset++) {
        const src = list[(safeIndex + offset) % list.length];
        void preloadAndDecodeImage(src);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [list, safeIndex]);

  const goToSlide = useCallback(
    async (nextIdx: number) => {
      const current = indexRef.current;
      if (nextIdx === current || list.length < 2) return;

      const targetSrc = list[nextIdx];
      const token = ++reqTokenRef.current;

      // Fast path: already decoded in memory -> switch instantaneously with zero flicker
      if (!decodedImageCache.has(targetSrc)) {
        setPendingIndex(nextIdx);
        await preloadAndDecodeImage(targetSrc);
        if (!mountedRef.current || reqTokenRef.current !== token) return;
        setPendingIndex(null);
      }

      if (!mountedRef.current || reqTokenRef.current !== token) return;
      const latestCurrent = indexRef.current;
      if (nextIdx === latestCurrent) return;

      setPrevIndex(latestCurrent);
      setIndex(nextIdx);
      setTransitionSeq((s) => s + 1);
    },
    [list]
  );

  // Smart timeout chain: each slide gets its full display duration AFTER it finishes loading
  useEffect(() => {
    if (list.length < 2) return;
    const timer = window.setTimeout(() => {
      const next = (indexRef.current + 1) % list.length;
      void goToSlide(next);
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [list.length, safeIndex, intervalMs, tickReset, goToSlide]);

  const renderSlideMedia = (
    src: string,
    slideAlt: string,
    className: string,
    key: string,
    isDecorative = false
  ) => {
    const kind = detectMediaKind(src);
    if (kind === "video") {
      return (
        <video
          key={key}
          src={src}
          muted
          loop
          autoPlay
          playsInline
          preload="metadata"
          aria-hidden={isDecorative || undefined}
          className={className}
        />
      );
    }
    return (
      <img
        key={key}
        src={src}
        alt={isDecorative ? "" : slideAlt}
        loading="eager"
        decoding={decodedImageCache.has(src) ? "sync" : "async"}
        aria-hidden={isDecorative || undefined}
        data-zoomable={!isDecorative && zoomable ? "true" : undefined}
        className={className}
      />
    );
  };

  if (list.length <= 1) {
    return renderSlideMedia(
      list[0],
      alt,
      `h-full w-full object-cover ${imgClassName}`,
      "single"
    );
  }

  const hasTransitioned =
    transitionSeq > 0 && prevIndex !== null && prevIndex < list.length;
  const revealMode: RevealMode =
    REVEAL_MODES[(transitionSeq - 1) % REVEAL_MODES.length] || "bloom";
  const revealClass =
    revealMode === "bloom"
      ? "cover-reveal-bloom"
      : revealMode === "silk"
        ? "cover-reveal-silk"
        : "cover-reveal-mist";

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Previous Cover Layer: softly melts into frosted mist underneath */}
      {hasTransitioned &&
        renderSlideMedia(
          list[prevIndex],
          "",
          `cover-prev-melt pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover will-change-transform ${imgClassName}`,
          `prev-${prevIndex}-${transitionSeq}`,
          true
        )}

      {/* Active Cover Layer: already decoded before mounting -> zero half-loaded white bands */}
      {renderSlideMedia(
        list[safeIndex],
        `${alt} (${safeIndex + 1}/${list.length})`,
        `absolute inset-0 z-[2] h-full w-full object-cover will-change-transform ${imgClassName} ${
          hasTransitioned ? revealClass : ""
        }`,
        `active-${safeIndex}-${transitionSeq}`,
        false
      )}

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
        className={`absolute z-10 flex items-center rounded-full border border-white/35 bg-slate-950/48 backdrop-blur-md ${
          compact ? "gap-1 px-2 py-0.5" : "gap-1.5 px-2.5 py-1"
        } ${indicatorPositionClass}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="flex items-center gap-1">
          {list.map((_, i) => {
            const active = i === safeIndex;
            const loadingTarget = i === pendingIndex;
            return (
              <button
                key={i}
                type="button"
                aria-label={`切换到第 ${i + 1} 张封面`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void goToSlide(i);
                  setTickReset((n) => n + 1);
                }}
                className={`rounded-full transition-all duration-500 ${
                  compact ? "h-1" : "h-1.5"
                } ${
                  active
                    ? compact
                      ? "w-3 bg-gradient-to-r from-sky-300 via-cyan-200 to-pink-300 shadow-[0_0_6px_rgba(125,211,252,0.85)]"
                      : "w-4 bg-gradient-to-r from-sky-300 via-cyan-200 to-pink-300 shadow-[0_0_8px_rgba(125,211,252,0.85)]"
                    : loadingTarget
                      ? compact
                        ? "w-2 animate-pulse bg-sky-300/90"
                        : "w-2.5 animate-pulse bg-sky-300/90"
                      : compact
                        ? "w-1 bg-white/55 hover:bg-white/90"
                        : "w-1.5 bg-white/55 hover:bg-white/90"
                }`}
              />
            );
          })}
        </div>
        <span
          className={`ml-0.5 font-mono font-bold text-sky-100/90 ${
            compact ? "text-[9px]" : "text-[10px]"
          }`}
        >
          {safeIndex + 1}/{list.length}
        </span>
      </div>
    </div>
  );
}
