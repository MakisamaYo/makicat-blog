"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Snowflake } from "lucide-react";
import { detectMediaKind, getOptimizedImageUrl } from "@/lib/media";

interface CoverCarouselProps {
  covers: string[];
  alt: string;
  intervalMs?: number;
  imgClassName?: string;
  zoomable?: boolean;
  compact?: boolean;
  /** Optional width for on-demand /uploads WebP thumbnails (defaults: 640 compact, 1280 regular) */
  thumbWidth?: number;
  /** Optional vertical offset class for indicator pills when bottom badges exist */
  indicatorPositionClass?: string;
  onActiveChange?: (src: string, index: number) => void;
}

const REVEAL_MODES = ["bloom", "silk", "mist"] as const;
type RevealMode = (typeof REVEAL_MODES)[number];

// Shared across instances so once a cover image is decoded into memory,
// looping or revisiting never waits or flashes half-loaded scans again.
const decodedImageCache = new Set<string>();
const inflightPreloads = new Map<string, Promise<boolean>>();

// Concurrency-limited preload queue so 4 Polaroid cards x 4 photos never starve VPS bandwidth
const MAX_CONCURRENT_PRELOADS = 2;
let activePreloads = 0;
const preloadQueue: Array<{
  src: string;
  run: () => void;
}> = [];

function pumpPreloadQueue() {
  while (activePreloads < MAX_CONCURRENT_PRELOADS && preloadQueue.length > 0) {
    const next = preloadQueue.shift();
    if (!next) break;
    activePreloads += 1;
    next.run();
  }
}

function preloadAndDecodeImage(
  src: string,
  highPriority = false
): Promise<boolean> {
  if (!src) return Promise.resolve(false);
  if (decodedImageCache.has(src)) return Promise.resolve(true);
  if (detectMediaKind(src) === "video") {
    decodedImageCache.add(src);
    return Promise.resolve(true);
  }
  const existing = inflightPreloads.get(src);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    const startLoad = () => {
      const img = new window.Image();
      img.decoding = "async";

      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (ok) decodedImageCache.add(src);
        inflightPreloads.delete(src);
        activePreloads = Math.max(0, activePreloads - 1);
        pumpPreloadQueue();
        resolve(ok);
      };

      // Generous cap for slow connections, and NEVER falsely report ok=true on timeout
      const timeoutId = window.setTimeout(() => finish(false), 15000);

      const handleReady = () => {
        if (img.naturalWidth <= 0) {
          finish(false);
          return;
        }
        if (typeof img.decode === "function") {
          img
            .decode()
            .then(() => finish(true))
            .catch(() => finish(img.naturalWidth > 0));
        } else {
          finish(true);
        }
      };

      img.onload = handleReady;
      img.onerror = () => finish(false);
      img.src = src;

      if (img.complete && img.naturalWidth > 0) {
        handleReady();
      }
    };

    const job = { src, run: startLoad };
    if (highPriority) {
      preloadQueue.unshift(job);
    } else {
      preloadQueue.push(job);
    }
    pumpPreloadQueue();
  });

  inflightPreloads.set(src, promise);
  return promise;
}

/**
 * Signature Multi-Cover Slow-Reveal Carousel (WebP Thumbnails + Strict Ready-Gated Queue)
 * - Requests fast on-demand WebP thumbnails for /uploads/* raster images
 * - Strictly refuses to switch to any slide until it is 100% decoded in memory (zero grey boxes!)
 * - Viewport-gated & concurrency-throttled so multiple Polaroid cards never choke bandwidth
 * - SSR-safe ready check (checks img.complete on mount so cached/fast images never stall behind skeleton)
 */
export function CoverCarousel({
  covers,
  alt,
  intervalMs = 5000,
  imgClassName = "",
  zoomable = false,
  compact = false,
  thumbWidth,
  indicatorPositionClass = "bottom-3 right-3.5",
  onActiveChange,
}: CoverCarouselProps) {
  const effectiveThumbWidth = thumbWidth ?? (compact ? 640 : 1280);
  const coversKey = (covers || [])
    .map((c) => c.trim())
    .filter(Boolean)
    .join("|");

  const rawList = useMemo(() => {
    const cleaned = coversKey ? coversKey.split("|") : [];
    return cleaned.length > 0 ? cleaned : ["/images/cover-winter-desk.svg"];
  }, [coversKey]);

  const list = useMemo(
    () =>
      rawList.map((src) =>
        getOptimizedImageUrl(src, effectiveThumbWidth, compact ? 78 : 82)
      ),
    [rawList, effectiveThumbWidth, compact]
  );

  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [transitionSeq, setTransitionSeq] = useState(0);
  const [tickReset, setTickReset] = useState(0);
  const [inViewport, setInViewport] = useState(false);
  const [initialReady, setInitialReady] = useState(() => {
    const first = list[0] || "";
    return detectMediaKind(first) === "video" || decodedImageCache.has(first);
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const activeImgRef = useRef<HTMLImageElement | null>(null);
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

  // Observe proximity to viewport so offscreen cards don't steal bandwidth
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInViewport(true);
        }
      },
      { rootMargin: "320px 0px 320px 0px", threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reset cleanly if cover array changes
  useEffect(() => {
    reqTokenRef.current += 1;
    setIndex(0);
    setPrevIndex(null);
    setPendingIndex(null);
    setTransitionSeq(0);
    const first = list[0] || "";
    setInitialReady(
      detectMediaKind(first) === "video" || decodedImageCache.has(first)
    );
  }, [list]);

  // SSR-safe hydration check: if <img> already finished before React attached onLoad, reveal immediately!
  useEffect(() => {
    const activeSrc = list[safeIndex] || "";
    if (detectMediaKind(activeSrc) === "video") {
      setInitialReady(true);
      return;
    }
    const imgEl = activeImgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      decodedImageCache.add(activeSrc);
      setInitialReady(true);
    }
  }, [list, safeIndex, inViewport]);

  useEffect(() => {
    onActiveChange?.(rawList[safeIndex], safeIndex);
  }, [rawList, safeIndex, onActiveChange]);

  // Background pre-decode ONLY once near viewport and after first slide is visible
  useEffect(() => {
    if (!inViewport) return;
    let cancelled = false;

    const warmSlides = async () => {
      // Ensure current slide is decoded first (works for BOTH 1-image and multi-image cards!)
      const currentOk = await preloadAndDecodeImage(list[safeIndex], true);
      if (cancelled) return;
      if (currentOk) setInitialReady(true);

      if (list.length < 2) return;

      // Prioritize the immediate next slide first, then gently warm remaining slides
      const nextIdx = (safeIndex + 1) % list.length;
      await preloadAndDecodeImage(list[nextIdx], false);
      if (cancelled) return;
      for (let offset = 2; offset < list.length; offset++) {
        if (cancelled) return;
        const src = list[(safeIndex + offset) % list.length];
        await preloadAndDecodeImage(src, false);
      }
    };

    void warmSlides();
    return () => {
      cancelled = true;
    };
  }, [inViewport, list, safeIndex]);

  const goToSlide = useCallback(
    async (nextIdx: number, isManual = false) => {
      const current = indexRef.current;
      if (nextIdx === current || list.length < 2) return;

      const targetSrc = list[nextIdx];
      const token = ++reqTokenRef.current;

      // Strict Ready-Gate: NEVER mount or transition to an unloaded image slide!
      if (
        detectMediaKind(targetSrc) !== "video" &&
        !decodedImageCache.has(targetSrc)
      ) {
        setPendingIndex(nextIdx);
        const ready = await preloadAndDecodeImage(targetSrc, isManual);
        if (!mountedRef.current || reqTokenRef.current !== token) return;
        setPendingIndex(null);
        if (!ready) {
          // Still loading or unreachable: stay safely on current crisp slide (zero grey box!)
          if (!isManual) {
            setTickReset((n) => n + 1);
          }
          return;
        }
      }

      if (!mountedRef.current || reqTokenRef.current !== token) return;
      const latestCurrent = indexRef.current;
      if (nextIdx === latestCurrent) return;

      setPrevIndex(latestCurrent);
      setIndex(nextIdx);
      setTransitionSeq((s) => s + 1);
      setInitialReady(true);
    },
    [list]
  );

  // Smart timeout chain: only auto-advances when near viewport
  useEffect(() => {
    if (!inViewport || list.length < 2) return;
    const timer = window.setTimeout(() => {
      const next = (indexRef.current + 1) % list.length;
      void goToSlide(next, false);
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [inViewport, list.length, safeIndex, intervalMs, tickReset, goToSlide]);

  const renderSlideMedia = (
    src: string,
    slideAlt: string,
    className: string,
    key: string,
    isDecorative = false,
    onLoaded?: () => void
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
          onLoadedData={onLoaded}
          aria-hidden={isDecorative || undefined}
          className={className}
        />
      );
    }
    return (
      <img
        key={key}
        ref={
          !isDecorative
            ? (el) => {
                activeImgRef.current = el;
                if (el && el.complete && el.naturalWidth > 0) {
                  decodedImageCache.add(src);
                  onLoaded?.();
                }
              }
            : undefined
        }
        src={src}
        alt={isDecorative ? "" : slideAlt}
        loading={inViewport ? "eager" : "lazy"}
        decoding={decodedImageCache.has(src) ? "sync" : "async"}
        onLoad={() => {
          decodedImageCache.add(src);
          onLoaded?.();
        }}
        onError={() => onLoaded?.()}
        aria-hidden={isDecorative || undefined}
        data-zoomable={!isDecorative && zoomable ? "true" : undefined}
        data-zoom-src={
          !isDecorative && zoomable ? rawList[safeIndex] || src : undefined
        }
        className={className}
      />
    );
  };

  if (list.length <= 1) {
    return (
      <div ref={rootRef} className="relative h-full w-full overflow-hidden">
        {!initialReady && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center bg-gradient-to-br from-sky-100/80 via-white/85 to-indigo-100/75 dark:from-slate-800/85 dark:via-slate-900/75 dark:to-sky-950/80"
          >
            <Snowflake className="h-5 w-5 animate-spin-slow text-sky-400/70" />
          </div>
        )}
        {renderSlideMedia(
          list[0],
          alt,
          `h-full w-full object-cover transition-opacity duration-500 ${
            initialReady ? "opacity-100" : "opacity-0"
          } ${imgClassName}`,
          "single",
          false,
          () => setInitialReady(true)
        )}
      </div>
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
    <div ref={rootRef} className="relative h-full w-full overflow-hidden">
      {/* Frosted Ice-Crystal Shimmer Skeleton Until First Image Decodes */}
      {!initialReady && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center bg-gradient-to-br from-sky-100/80 via-white/85 to-indigo-100/75 dark:from-slate-800/85 dark:via-slate-900/75 dark:to-sky-950/80"
        >
          <Snowflake className="h-5 w-5 animate-spin-slow text-sky-400/70" />
        </div>
      )}

      {/* Previous Cover Layer: softly melts into frosted mist underneath */}
      {hasTransitioned &&
        renderSlideMedia(
          list[prevIndex],
          "",
          `cover-prev-melt pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover will-change-transform ${imgClassName}`,
          `prev-${prevIndex}-${transitionSeq}`,
          true
        )}

      {/* Active Cover Layer: already decoded before mounting -> zero grey boxes or half-loaded scans */}
      {renderSlideMedia(
        list[safeIndex],
        `${alt} (${safeIndex + 1}/${list.length})`,
        `absolute inset-0 z-[2] h-full w-full object-cover will-change-transform transition-opacity duration-500 ${
          initialReady ? "opacity-100" : "opacity-0"
        } ${imgClassName} ${hasTransitioned ? revealClass : ""}`,
        `active-${safeIndex}-${transitionSeq}`,
        false,
        () => setInitialReady(true)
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

      {/* Whisper-Thin Ice-to-Sakura Countdown Progress Thread at Bottom Edge */}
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
                  void goToSlide(i, true);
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
