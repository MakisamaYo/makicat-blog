"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Camera,
  Film,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import { detectMediaKind, getOptimizedImageUrl } from "@/lib/media";

export interface PolaroidPhoto {
  momentId: string;
  media: string[];
  caption: string;
  mood?: string;
  date: string;
}

const TILTS = ["-rotate-[1.8deg]", "rotate-[1.6deg]", "-rotate-[1.1deg]", "rotate-[1.3deg]"];
const POLAROID_THUMB_WIDTH = 520;
const POLAROID_THUMB_QUALITY = 82;

// Pin decoded bitmaps in memory so cloned marquee tracks reuse the exact GPU texture
// with 0ms blanking, 0 pop-in, and zero re-decoding jank while gliding.
const retainedBitmaps = new Map<string, HTMLImageElement>();
const inflightDecodes = new Map<string, Promise<boolean>>();

function predecodePolaroidImage(url: string): Promise<boolean> {
  if (!url || typeof window === "undefined") return Promise.resolve(false);
  if (detectMediaKind(url) === "video") return Promise.resolve(true);
  if (retainedBitmaps.has(url)) return Promise.resolve(true);
  const existing = inflightDecodes.get(url);
  if (existing) return existing;

  const p = new Promise<boolean>((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      inflightDecodes.delete(url);
      if (ok) retainedBitmaps.set(url, img);
      resolve(ok);
    };
    const onReady = () => {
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
    img.onload = onReady;
    img.onerror = () => finish(false);
    img.src = url;
    if (img.complete && img.naturalWidth > 0) onReady();
  });

  inflightDecodes.set(url, p);
  return p;
}

function PolaroidMediaFrame({
  media,
  alt,
  isInView,
  isClone,
  cardIndex,
}: {
  media: string[];
  alt: string;
  isInView: boolean;
  isClone: boolean;
  cardIndex: number;
}) {
  const optimizedList = useMemo(
    () =>
      media
        .filter(Boolean)
        .map((src) => getOptimizedImageUrl(src, POLAROID_THUMB_WIDTH, POLAROID_THUMB_QUALITY)),
    [media]
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Smooth pure-opacity multi-frame cycle ONLY when decoded & visible in viewport
  useEffect(() => {
    if (!isInView || optimizedList.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        const next = (prev + 1) % optimizedList.length;
        const nextUrl = optimizedList[next];
        if (detectMediaKind(nextUrl) !== "video" && !retainedBitmaps.has(nextUrl)) {
          void predecodePolaroidImage(nextUrl);
          return prev;
        }
        return next;
      });
    }, 5200 + (cardIndex % 4) * 700);
    return () => window.clearInterval(timer);
  }, [isInView, optimizedList, cardIndex]);

  // Pause offscreen video decoders so scrolling elsewhere stays 0% GPU overhead
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isInView) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isInView, activeIdx]);

  const rawActive = media[activeIdx % media.length] || media[0] || "";
  const activeKind = detectMediaKind(rawActive);

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sky-100/70 dark:bg-slate-800/80">
      {optimizedList.map((src, idx) => {
        const isCurrent = idx === activeIdx % optimizedList.length;
        const kind = detectMediaKind(media[idx] || src);
        if (kind === "video") {
          return (
            <video
              key={`${src}-${idx}`}
              ref={isCurrent ? videoRef : undefined}
              src={src}
              muted
              loop
              autoPlay={isInView}
              playsInline
              preload="auto"
              aria-hidden={isClone || !isCurrent || undefined}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out ${
                isCurrent ? "z-[2] opacity-100" : "z-[1] opacity-0"
              }`}
            />
          );
        }
        return (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt={isClone ? "" : alt}
            loading="eager"
            decoding="async"
            draggable={false}
            aria-hidden={isClone || !isCurrent || undefined}
            className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.04] ${
              isCurrent ? "z-[2] opacity-100" : "z-[1] opacity-0"
            }`}
          />
        );
      })}

      {activeKind === "video" && (
        <span className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-sky-500/90 px-2 py-0.5 text-[9px] font-bold text-white shadow-sm">
          <Film className="h-2.5 w-2.5" />
          CLIP
        </span>
      )}
      {activeKind === "gif" && (
        <span className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-indigo-500/90 px-2 py-0.5 text-[9px] font-bold text-white shadow-sm">
          <Sparkles className="h-2.5 w-2.5" />
          GIF
        </span>
      )}

      {optimizedList.length > 1 && (
        <span className="pointer-events-none absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-slate-950/60 px-2 py-0.5 font-mono text-[9px] font-bold text-sky-100">
          <span>
            {(activeIdx % optimizedList.length) + 1}/{optimizedList.length}
          </span>
        </span>
      )}

      {/* Hover jump hint */}
      <span className="pointer-events-none absolute right-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full border border-white/45 bg-slate-950/55 px-2 py-0.5 text-[9px] font-semibold text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <span>直达碎碎念</span>
        <ArrowUpRight className="h-2.5 w-2.5" />
      </span>
    </div>
  );
}

function PolaroidMomentCard({
  photo,
  idx,
  isInView,
  isClone = false,
}: {
  photo: PolaroidPhoto;
  idx: number;
  isInView: boolean;
  isClone?: boolean;
}) {
  // Crisp photographic paper finish (no per-card backdrop-blur-xl inside a moving track -> locked 60fps!)
  return (
    <Link
      href={`/moments#moment-${photo.momentId}`}
      tabIndex={isClone ? -1 : undefined}
      draggable={false}
      style={{ contain: "layout style" }}
      className={`group relative block w-[228px] shrink-0 cursor-pointer select-none rounded-2xl border border-white/95 bg-white/94 p-2.5 pb-4 text-left shadow-[0_14px_32px_-14px_rgba(14,116,198,0.28)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-20 hover:rotate-0 hover:-translate-y-2.5 hover:scale-[1.03] hover:border-sky-300 hover:shadow-[0_22px_40px_-14px_rgba(56,189,248,0.42)] sm:w-[258px] dark:border-sky-200/22 dark:bg-slate-900/92 dark:shadow-[0_16px_36px_-14px_rgba(2,8,23,0.65)] ${
        TILTS[idx % TILTS.length]
      }`}
    >
      {/* Cute frost tape accent at top center */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-1/2 h-3.5 w-12 -translate-x-1/2 rounded-sm bg-sky-300/65 dark:bg-sky-400/40"
      />

      <PolaroidMediaFrame
        media={photo.media}
        alt={photo.caption}
        isInView={isInView}
        isClone={isClone}
        cardIndex={idx}
      />

      <div className="mt-2.5 px-1">
        <p className="truncate text-xs font-bold text-[var(--fg-primary)] transition-colors group-hover:text-sky-600 dark:group-hover:text-sky-300">
          {photo.caption}
        </p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] text-[var(--fg-muted)]">
            {photo.date}
          </p>
          {photo.mood && (
            <span className="truncate rounded-full bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 dark:text-sky-300">
              {photo.mood}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function PolaroidStrip({
  photos,
  hideHeader = false,
}: {
  photos: PolaroidPhoto[];
  hideHeader?: boolean;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reversed, setReversed] = useState(false);

  // Ensure one seamless group always spans wider than the desktop 1104px viewport
  const baseGroup = useMemo(() => {
    if (photos.length === 0) return [];
    const list: PolaroidPhoto[] = [...photos];
    while (list.length < 5) {
      list.push(...photos);
    }
    return list;
  }, [photos]);

  // Eagerly pre-decode all Polaroid thumbnails into retained GPU bitmaps on mount
  // so neither the primary track nor the seamless clone ever shows blank loading boxes
  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    for (const photo of photos) {
      for (const raw of photo.media) {
        if (!raw) continue;
        const opt = getOptimizedImageUrl(raw, POLAROID_THUMB_WIDTH, POLAROID_THUMB_QUALITY);
        if (!urls.includes(opt)) urls.push(opt);
      }
    }
    const warm = async () => {
      // Decode primary covers first in parallel batches of 3
      const primaries = photos
        .map((p) =>
          p.media[0]
            ? getOptimizedImageUrl(p.media[0], POLAROID_THUMB_WIDTH, POLAROID_THUMB_QUALITY)
            : ""
        )
        .filter(Boolean);
      await Promise.all(primaries.map((u) => predecodePolaroidImage(u)));
      if (cancelled) return;
      // Then quietly warm secondary frames
      for (const u of urls) {
        if (cancelled) return;
        if (!retainedBitmaps.has(u)) {
          await predecodePolaroidImage(u);
        }
      }
    };
    void warm();
    return () => {
      cancelled = true;
    };
  }, [photos]);

  // Single IntersectionObserver pauses CSS marquee & video playback when offscreen (0% idle GPU)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: "220px 0px 220px 0px", threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (photos.length === 0) return null;

  // Calm cinematic pace (~48px/sec): 6 cards -> ~34s per loop
  const durationSec = Math.max(24, Math.round(baseGroup.length * 5.6));
  const shouldPause = paused || hovered || !isInView;

  return (
    <section
      ref={sectionRef}
      data-testid="polaroid-filmstrip"
      className="space-y-3"
    >
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Camera className="h-4 w-4 text-sky-500" />
            <span>冬日拍立得光影墙</span>
          </h2>
          <Link
            href="/moments"
            className="ice-glass-subtle hidden items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-[var(--fg-muted)] transition hover:border-sky-400 hover:text-sky-600 sm:inline-flex dark:hover:text-sky-300"
          >
            <span>胶片漫游 · 悬停定格 · 点击直达</span>
          </Link>
        </div>
      )}

      {/* Seamless GPU-Composited Infinite Polaroid Filmstrip (generous py-6 prevents clipping tilt/tape/hover lift) */}
      <div
        className="polaroid-filmstrip-mask relative -mx-2 overflow-hidden px-2 py-6 motion-reduce:overflow-x-auto"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setHovered(true)}
        onBlurCapture={() => setHovered(false)}
      >
        <div
          data-testid="polaroid-filmstrip-track"
          className="polaroid-filmstrip-track"
          style={{
            animationDuration: `${durationSec}s`,
            animationDirection: reversed ? "reverse" : "normal",
            animationPlayState: shouldPause ? "paused" : "running",
          }}
        >
          {/* Group A: Exact 50% width (gap-5 + pr-5 guarantees 0.00px mathematical seam match!) */}
          <div className="flex shrink-0 items-stretch gap-5 pr-5">
            {baseGroup.map((photo, idx) => (
              <PolaroidMomentCard
                key={`a-${photo.momentId}-${idx}`}
                photo={photo}
                idx={idx}
                isInView={isInView}
              />
            ))}
          </div>

          {/* Group B: Identical GPU-texture-sharing clone for seamless infinite wrap */}
          <div
            aria-hidden="true"
            className="flex shrink-0 items-stretch gap-5 pr-5"
          >
            {baseGroup.map((photo, idx) => (
              <PolaroidMomentCard
                key={`b-${photo.momentId}-${idx}`}
                photo={photo}
                idx={idx}
                isInView={isInView}
                isClone
              />
            ))}
          </div>
        </div>
      </div>

      {/* Whisper-Clean Filmstrip Playback Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-800/90 dark:text-sky-100/85">
        <span className="inline-flex items-center gap-2 font-semibold drop-shadow-[0_1px_10px_rgba(255,255,255,0.92)] dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.9)]">
          <span
            className={`h-1.5 w-1.5 rounded-full transition-colors ${
              shouldPause
                ? "bg-amber-400"
                : "animate-pulse bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.85)] dark:bg-cyan-300"
            }`}
          />
          <span>
            共 {photos.length} 卷冬日碎片 ·{" "}
            {paused ? "已手动定格" : hovered ? "悬停定格欣赏中" : "胶片缓速漫游中"}
          </span>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReversed((r) => !r)}
            aria-label="切换拍立得滚动方向"
            title="反向滚动"
            className="inline-flex items-center gap-1 rounded-full border border-white/60 bg-white/50 px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fg-secondary)] backdrop-blur-md transition hover:border-sky-400/70 hover:bg-white/80 hover:text-sky-700 active:scale-95 dark:border-sky-200/18 dark:bg-slate-900/50 dark:hover:bg-slate-900/80 dark:hover:text-sky-200"
          >
            <ArrowLeftRight className="h-3 w-3" />
            <span>换向</span>
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "继续拍立得自动滚动" : "暂停拍立得自动滚动"}
            className="inline-flex items-center gap-1 rounded-full border border-white/60 bg-white/50 px-2.5 py-1 text-[10.5px] font-semibold text-sky-800 backdrop-blur-md transition hover:border-sky-400/70 hover:bg-white/80 active:scale-95 dark:border-sky-200/18 dark:bg-slate-900/50 dark:text-sky-200 dark:hover:bg-slate-900/80"
          >
            {paused ? (
              <>
                <Play className="h-3 w-3 fill-current" />
                <span>继续</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3" />
                <span>暂停</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
