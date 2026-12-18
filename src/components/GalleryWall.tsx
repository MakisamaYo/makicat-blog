"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid2X2,
  LayoutGrid,
  MapPin,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  Play,
  Search,
  Sparkles,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { GalleryPhoto } from "@/lib/content";
import { getOptimizedImageUrl } from "@/lib/media";
import { CrystalLikeButton } from "./CrystalLikeButton";
import { CrystalImage } from "./CrystalImage";
import { PhysicalPhotoAlbum } from "./PhysicalPhotoAlbum";

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|ogv|m4v|mkv)(\?.*)?$/i.test(url);
}

function getFormatBadge(url: string): string {
  const clean = url.split("?")[0];
  const ext = clean.slice(clean.lastIndexOf(".") + 1).toUpperCase();
  return ext && ext.length <= 5 ? ext : "IMG";
}

function formatAspectRatio(w: number, h: number): string {
  if (!w || !h) return "—";
  const r = w / h;
  if (Math.abs(r - 16 / 9) < 0.12) return "16:9";
  if (Math.abs(r - 4 / 3) < 0.1) return "4:3";
  if (Math.abs(r - 3 / 2) < 0.1) return "3:2";
  if (Math.abs(r - 1) < 0.08) return "1:1";
  if (Math.abs(r - 3 / 4) < 0.1) return "3:4";
  if (Math.abs(r - 9 / 16) < 0.12) return "9:16";
  return `${r.toFixed(2)}:1`;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((n) =>
        Math.max(0, Math.min(255, Math.round(n)))
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
      .toUpperCase()
  );
}

/**
 * Sample an image on an offscreen canvas and extract 5 visually distinct dominant HEX colors.
 */
function extractDominantPalette(img: HTMLImageElement): string[] {
  try {
    const canvas = document.createElement("canvas");
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = new Map<
      string,
      { r: number; g: number; b: number; count: number; sat: number }
    >();

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const qr = Math.floor(r / 32);
      const qg = Math.floor(g / 32);
      const qb = Math.floor(b / 32);
      const key = `${qr}-${qg}-${qb}`;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;

      const cur = buckets.get(key);
      if (cur) {
        cur.r += r;
        cur.g += g;
        cur.b += b;
        cur.count += 1;
      } else {
        buckets.set(key, { r, g, b, count: 1, sat });
      }
    }

    const candidates = Array.from(buckets.values())
      .map((b) => ({
        r: b.r / b.count,
        g: b.g / b.count,
        b: b.b / b.count,
        score: b.count * (0.7 + b.sat * 0.9),
      }))
      .sort((a, b) => b.score - a.score);

    const picked: { r: number; g: number; b: number }[] = [];
    for (const c of candidates) {
      const tooClose = picked.some(
        (p) => Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b) < 52
      );
      if (!tooClose) {
        picked.push(c);
        if (picked.length >= 5) break;
      }
    }

    return picked.map((c) => rgbToHex(c.r, c.g, c.b));
  } catch {
    return [];
  }
}

/**
 * Curated 12-column editorial Bento rhythm:
 * Produces crisp, symmetric magazine rows with zero jagged bottom gaps.
 * Pattern cycle (10 items -> fills 12-col rows cleanly):
 *  Row 1-2: [0: 7 cols x 2 rows] + [1: 5 cols x 1 row] / [2: 5 cols x 1 row]
 *  Row 3:   [3: 4 cols] + [4: 4 cols] + [5: 4 cols]
 *  Row 4:   [6: 6 cols] + [7: 6 cols]
 *  Row 5:   [8: 5 cols] + [9: 7 cols]
 */
function getBentoSpanClass(index: number, total: number): string {
  if (total === 1) return "lg:col-span-12 lg:row-span-2";
  if (total === 2) return "lg:col-span-6 lg:row-span-2";
  if (total === 3) {
    if (index === 0) return "lg:col-span-7 lg:row-span-2";
    return "lg:col-span-5 lg:row-span-1";
  }

  const slot = index % 10;
  switch (slot) {
    case 0:
      return "sm:col-span-2 lg:col-span-7 lg:row-span-2";
    case 1:
      return "lg:col-span-5 lg:row-span-1";
    case 2:
      return "lg:col-span-5 lg:row-span-1";
    case 3:
    case 4:
    case 5:
      return "lg:col-span-4 lg:row-span-1";
    case 6:
    case 7:
      return "lg:col-span-6 lg:row-span-1";
    case 8:
      return "lg:col-span-5 lg:row-span-1";
    case 9:
      return "lg:col-span-7 lg:row-span-1";
    default:
      return "lg:col-span-4 lg:row-span-1";
  }
}

export function GalleryWall({ photos }: { photos: GalleryPhoto[] }) {
  const [selectedAlbum, setSelectedAlbum] = useState("全部");
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"book" | "bento" | "cinema">("book");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Lightbox Curatorial States
  const [palette, setPalette] = useState<string[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(
    null
  );
  const [zoomed, setZoomed] = useState(false);
  const [focusDarkroom, setFocusDarkroom] = useState(false);
  const [slideshow, setSlideshow] = useState(false);

  const albums = useMemo(() => {
    const map = new Map<string, { count: number; covers: string[] }>();
    for (const p of photos) {
      const cur = map.get(p.album);
      if (cur) {
        cur.count += 1;
        if (cur.covers.length < 2 && !isVideoUrl(p.url)) cur.covers.push(p.url);
      } else {
        map.set(p.album, {
          count: 1,
          covers: isVideoUrl(p.url) ? [] : [p.url],
        });
      }
    }
    const allCovers = photos
      .filter((p) => !isVideoUrl(p.url))
      .slice(0, 2)
      .map((p) => p.url);
    return [
      { name: "全部", count: photos.length, covers: allCovers },
      ...Array.from(map.entries()).map(([name, info]) => ({
        name,
        count: info.count,
        covers: info.covers,
      })),
    ];
  }, [photos]);

  // Put featured artworks first so the top editorial hero looks extra striking
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return photos
      .filter((p) => {
        if (selectedAlbum !== "全部" && p.album !== selectedAlbum) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.caption.toLowerCase().includes(q) ||
          p.album.toLowerCase().includes(q) ||
          (p.location && p.location.toLowerCase().includes(q)) ||
          (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)))
        );
      })
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [photos, selectedAlbum, query]);

  const activePhoto =
    activeIndex !== null && filtered[activeIndex] ? filtered[activeIndex] : null;

  useEffect(() => {
    setPalette([]);
    setNaturalDims(null);
    setZoomed(false);
  }, [activePhoto?.id]);

  useEffect(() => {
    if (!activePhoto || isVideoUrl(activePhoto.url)) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      setNaturalDims({ w: img.naturalWidth, h: img.naturalHeight });
      const extracted = extractDominantPalette(img);
      if (extracted.length > 0) setPalette(extracted);
    };
    img.src = activePhoto.url;
    return () => {
      cancelled = true;
    };
  }, [activePhoto]);

  useEffect(() => {
    if (!slideshow || activeIndex === null || filtered.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((idx) =>
        idx === null ? null : (idx + 1) % filtered.length
      );
    }, 5000);
    return () => window.clearInterval(id);
  }, [slideshow, activeIndex, filtered.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSlideshow(false);
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((idx) =>
          idx === null ? null : (idx - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === "ArrowRight") {
        setActiveIndex((idx) =>
          idx === null ? null : (idx + 1) % filtered.length
        );
      } else if (e.key === " ") {
        e.preventDefault();
        setSlideshow((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, filtered.length]);

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1600);
  };

  // Grouped sections by category for clear categorized gallery browsing
  const groupedByAlbum = useMemo(() => {
    const groups = new Map<
      string,
      Array<{ photo: GalleryPhoto; globalIdx: number }>
    >();
    filtered.forEach((photo, globalIdx) => {
      const list = groups.get(photo.album) || [];
      list.push({ photo, globalIdx });
      groups.set(photo.album, list);
    });
    return Array.from(groups.entries()).map(([album, items]) => ({
      album,
      items,
    }));
  }, [filtered]);

  return (
    <div className="space-y-7">
      {/* Visual Hardcover Album Category Shelf */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {albums.map((alb) => {
          const active = selectedAlbum === alb.name;
          const cover = alb.covers[0];
          const secondCover = alb.covers[1];
          return (
            <button
              key={alb.name}
              type="button"
              onClick={() => {
                setSelectedAlbum(alb.name);
                setActiveIndex(null);
                setSlideshow(false);
              }}
              className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                active
                  ? "ice-glass-editorial border-sky-400/80 ring-2 ring-sky-400/25 shadow-[0_14px_30px_-14px_rgba(14,165,233,0.45)]"
                  : "ice-glass-whisper border-white/60 hover:-translate-y-0.5 hover:border-sky-300/75 dark:border-sky-200/15"
              }`}
            >
              {/* Stacked Mini Hardcover Album Sleeve */}
              <div className="relative h-12 w-16 shrink-0">
                {secondCover && (
                  <img
                    src={getOptimizedImageUrl(secondCover, 320, 75)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full translate-x-1 -translate-y-0.5 rotate-3 rounded-lg object-cover opacity-70 shadow-sm"
                  />
                )}
                {cover ? (
                  <img
                    src={getOptimizedImageUrl(cover, 320, 80)}
                    alt={alb.name}
                    loading="lazy"
                    decoding="async"
                    className="relative z-10 h-full w-full rounded-lg border border-white/75 object-cover shadow-md transition duration-300 group-hover:scale-105 dark:border-sky-200/25"
                  />
                ) : (
                  <span className="relative z-10 flex h-full w-full items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                    <Camera className="h-5 w-5" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-xs font-bold sm:text-sm ${
                    active
                      ? "text-sky-700 dark:text-sky-200"
                      : "text-[var(--fg-primary)]"
                  }`}
                >
                  {alb.name === "全部" ? "全部珍藏" : alb.name}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                  {String(alb.count).padStart(2, "0")} FRAMES
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Search, Slideshow & 3-Mode Layout Switcher */}
      <div className="ice-glass-whisper flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="relative w-full flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sky-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(null);
            }}
            placeholder="搜标题、地点、标签..."
            className="w-full rounded-xl border border-sky-300/40 bg-white/65 py-1.5 pl-8 pr-3 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filtered.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setActiveIndex(0);
                setSlideshow(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-pink-300/45 bg-pink-400/12 px-3 py-1.5 text-xs font-bold text-pink-600 transition hover:bg-pink-400/20 dark:text-pink-300"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>策展放映</span>
            </button>
          )}

          <div className="flex items-center rounded-xl border border-sky-300/35 bg-white/50 p-0.5 dark:bg-slate-900/50">
            <button
              type="button"
              onClick={() => setLayout("book")}
              title="实体精装 3D 翻页相册"
              aria-label="实体 3D 翻页相册"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                layout === "book"
                  ? "bg-sky-500/20 text-sky-700 dark:text-sky-200"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>实体相册</span>
            </button>
            <button
              type="button"
              onClick={() => setLayout("bento")}
              title="杂志策展 Bento 排版"
              aria-label="杂志策展排版"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                layout === "bento"
                  ? "bg-sky-500/20 text-sky-700 dark:text-sky-200"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>策展墙</span>
            </button>
            <button
              type="button"
              onClick={() => setLayout("cinema")}
              title="按分类整齐陈列画框"
              aria-label="分类画框排版"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                layout === "cinema"
                  ? "bg-sky-500/20 text-sky-700 dark:text-sky-200"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Grid2X2 className="h-3.5 w-3.5" />
              <span>分类画框</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="ice-glass rounded-[2rem] py-16 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-sky-400" />
          <p className="mt-3 text-sm font-semibold text-[var(--fg-primary)]">
            没有找到符合条件的相册珍藏呢 🐾
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            试试切换其他分类或清空搜索关键词吧～
          </p>
        </div>
      ) : layout === "book" ? (
        /* Mode 0 (Flagship): 3D Physical Hardcover Page-Turning Photo Album */
        <PhysicalPhotoAlbum
          photos={filtered}
          albumTitle={selectedAlbum}
          lightboxOpen={activeIndex !== null}
          onInspectPhoto={(idx) => {
            setSlideshow(false);
            setActiveIndex(idx);
          }}
        />
      ) : layout === "bento" ? (
        /* Mode 1: High-Aesthetic 12-Col Editorial Bento Magazine Wall (Full-Bleed, Zero Jagged Gaps) */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[255px]">
          {filtered.map((photo, idx) => {
            const isHero = idx % 10 === 0;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => {
                  setSlideshow(false);
                  setActiveIndex(idx);
                }}
                className={`group relative overflow-hidden rounded-[1.85rem] border border-white/65 bg-slate-900/15 text-left shadow-[0_18px_40px_-18px_rgba(14,165,233,0.35)] transition duration-500 hover:-translate-y-0.5 hover:border-sky-300/90 hover:shadow-[0_24px_54px_-16px_rgba(14,165,233,0.5)] dark:border-sky-300/25 ${getBentoSpanClass(
                  idx,
                  filtered.length
                )} ${isHero ? "min-h-[300px] lg:min-h-0" : "min-h-[240px] lg:min-h-0"}`}
              >
                {isVideoUrl(photo.url) ? (
                  <video
                    src={photo.url}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                  />
                ) : (
                  <CrystalImage
                    src={photo.url}
                    alt={photo.title}
                    thumbWidth={isHero ? 1280 : 640}
                    quality={82}
                    priority={idx < 3}
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                  />
                )}

                {/* Subtle Frosted Glass Specular Glint */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-sky-400/0 via-white/18 to-pink-300/0 opacity-0 transition duration-500 group-hover:opacity-100"
                />
                {/* Editorial Vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/78 via-slate-950/12 to-slate-950/20 transition duration-300 group-hover:from-slate-950/86"
                />

                {/* Top Floating Curatorial Pills */}
                <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-white/40 bg-slate-950/40 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white backdrop-blur-md">
                      {photo.album}
                    </span>
                    <span className="rounded-full border border-white/25 bg-slate-950/35 px-2 py-0.5 font-mono text-[9px] font-bold text-sky-200 backdrop-blur-md">
                      {getFormatBadge(photo.url)}
                    </span>
                  </div>

                  {photo.featured && (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200/70 bg-amber-300/90 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950 shadow-sm backdrop-blur-md">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      精选馆藏
                    </span>
                  )}
                </div>

                {/* Bottom Sleek Floating Glass Caption Bar */}
                <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/25 bg-slate-950/38 px-3.5 py-2.5 text-white backdrop-blur-md transition duration-300 group-hover:border-white/45 group-hover:bg-slate-950/55">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`truncate font-extrabold tracking-tight drop-shadow ${
                          isHero ? "text-base sm:text-lg" : "text-sm"
                        }`}
                      >
                        {photo.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-sky-100/85">
                        {photo.location && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 shrink-0 text-sky-300" />
                            {photo.location}
                          </span>
                        )}
                        <span className="font-mono text-[10px] opacity-80">
                          {photo.date}
                        </span>
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-300/45 bg-sky-400/20 px-2.5 py-1 text-[10px] font-bold text-sky-100 opacity-90 transition group-hover:bg-sky-400/35">
                      <Palette className="h-3 w-3 text-pink-200" />
                      取色检视
                    </span>
                  </div>

                  {isHero && photo.caption && (
                    <p className="mt-1.5 line-clamp-1 text-xs text-sky-100/80">
                      {photo.caption}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* Mode 2: Categorized Museum Framed Cinema Grid (Grouped cleanly by Album Category) */
        <div className="space-y-10">
          {groupedByAlbum.map((group) => (
            <section key={group.album} className="space-y-4">
              {/* Category Chapter Header */}
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2.5">
                  <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
                  <h3 className="text-base font-bold tracking-tight text-[var(--fg-primary)] sm:text-lg">
                    {group.album}
                  </h3>
                  <span className="rounded-full bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
                    {String(group.items.length).padStart(2, "0")} FRAMES
                  </span>
                </div>
                {selectedAlbum === "全部" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAlbum(group.album);
                      setLayout("book");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>翻阅本册</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map(({ photo, globalIdx }) => (
                  <article
                    key={photo.id}
                    className="ice-glass-interactive group flex flex-col overflow-hidden rounded-[1.85rem] border border-white/65 p-2.5 dark:border-sky-300/20"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSlideshow(false);
                        setActiveIndex(globalIdx);
                      }}
                      className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.35rem] bg-slate-900/10 text-left"
                    >
                      {isVideoUrl(photo.url) ? (
                        <video
                          src={photo.url}
                          muted
                          loop
                          playsInline
                          autoPlay
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <CrystalImage
                          src={photo.url}
                          alt={photo.title}
                          thumbWidth={640}
                          quality={82}
                          priority={globalIdx < 3}
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      )}

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent opacity-60 transition group-hover:opacity-90" />

                      <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-2">
                        <span className="rounded-full border border-white/40 bg-slate-950/45 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                          {photo.album}
                        </span>
                        {photo.featured && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            精选
                          </span>
                        )}
                      </div>

                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-white/35 bg-slate-950/50 px-2.5 py-0.5 text-[10px] font-bold text-sky-100 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                        <Palette className="h-3 w-3 text-pink-200" />
                        主色 &amp; 大图
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col justify-between px-2 pb-1.5 pt-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-extrabold text-[var(--fg-primary)]">
                            {photo.title}
                          </h3>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--fg-muted)]">
                            {photo.date}
                          </span>
                        </div>
                        {photo.caption && (
                          <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                            {photo.caption}
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-sky-300/20 pt-2 text-[11px] text-[var(--fg-muted)]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 text-sky-500" />
                          {photo.location || "雪境观测站"}
                        </span>
                        <span className="font-mono text-[10px] text-sky-600 dark:text-sky-300">
                          {getFormatBadge(photo.url)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Museum-Grade Curatorial Lightbox (HEX Palette Extractor + Optical Telemetry + Zoom + Filmstrip) */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => {
            setSlideshow(false);
            setActiveIndex(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/88 p-3 backdrop-blur-2xl sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ice-glass-strong relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-white/35 shadow-2xl"
          >
            {/* Top Cinema Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-300/20 bg-slate-950/45 px-4 py-2.5 text-xs text-white backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-sky-500/25 px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200">
                  {activeIndex + 1} / {filtered.length}
                </span>
                <span className="truncate font-bold">{activePhoto.title}</span>
                {naturalDims && (
                  <span className="hidden rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-sky-200 sm:inline">
                    {naturalDims.w} × {naturalDims.h} px ·{" "}
                    {formatAspectRatio(naturalDims.w, naturalDims.h)} ·{" "}
                    {getFormatBadge(activePhoto.url)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {!isVideoUrl(activePhoto.url) && (
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    title={zoomed ? "还原比例" : "放大 1.75× 检视笔触"}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                      zoomed
                        ? "border-sky-400 bg-sky-500/35 text-white"
                        : "border-white/20 bg-white/10 text-sky-100 hover:bg-white/20"
                    }`}
                  >
                    {zoomed ? (
                      <ZoomOut className="h-3.5 w-3.5" />
                    ) : (
                      <ZoomIn className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {zoomed ? "1×" : "1.75×"}
                    </span>
                  </button>
                )}

                {filtered.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSlideshow((s) => !s)}
                    title="5 秒自动幻灯放映"
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                      slideshow
                        ? "border-pink-400 bg-pink-500/35 text-white"
                        : "border-white/20 bg-white/10 text-sky-100 hover:bg-white/20"
                    }`}
                  >
                    {slideshow ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {slideshow ? "暂停放映" : "幻灯放映"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setFocusDarkroom((f) => !f)}
                  title={focusDarkroom ? "显示策展信息栏" : "暗房纯净观展模式"}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                    focusDarkroom
                      ? "border-cyan-400 bg-cyan-500/35 text-white"
                      : "border-white/20 bg-white/10 text-sky-100 hover:bg-white/20"
                  }`}
                >
                  {focusDarkroom ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">暗房模式</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSlideshow(false);
                    setActiveIndex(null);
                  }}
                  aria-label="关闭大图预览"
                  className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition hover:bg-rose-500/70"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Middle Stage */}
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <div className="relative flex min-h-[280px] flex-1 items-center justify-center overflow-auto bg-slate-950/70 p-2 lg:min-h-[460px]">
                {isVideoUrl(activePhoto.url) ? (
                  <video
                    src={activePhoto.url}
                    controls
                    autoPlay
                    className="max-h-[66vh] w-full object-contain"
                  />
                ) : (
                  <img
                    src={activePhoto.url}
                    alt={activePhoto.title}
                    onClick={() => setZoomed((z) => !z)}
                    style={{
                      transform: zoomed ? "scale(1.75)" : "scale(1)",
                    }}
                    className={`max-h-[66vh] w-auto cursor-zoom-in rounded-xl object-contain transition-transform duration-500 ease-out ${
                      zoomed ? "cursor-zoom-out" : ""
                    }`}
                  />
                )}

                {filtered.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (activeIndex - 1 + filtered.length) % filtered.length
                        )
                      }
                      aria-label="上一张"
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-slate-900/55 text-white backdrop-blur-md transition hover:scale-105 hover:bg-sky-500/75"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((activeIndex + 1) % filtered.length)
                      }
                      aria-label="下一张"
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-slate-900/55 text-white backdrop-blur-md transition hover:scale-105 hover:bg-sky-500/75"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {!focusDarkroom && (
                <div className="flex w-full shrink-0 flex-col justify-between gap-4 overflow-y-auto border-t border-sky-300/20 p-5 lg:w-80 lg:border-l lg:border-t-0">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ice-pill rounded-full px-3 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-200">
                        {activePhoto.album}
                      </span>
                      {activePhoto.camera && (
                        <span className="rounded-full bg-pink-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-600 dark:text-pink-300">
                          {activePhoto.camera}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-extrabold text-[var(--fg-primary)]">
                      {activePhoto.title}
                    </h3>

                    {activePhoto.caption && (
                      <p className="text-xs leading-relaxed text-[var(--fg-secondary)] sm:text-sm">
                        {activePhoto.caption}
                      </p>
                    )}

                    {/* Live Extracted 5-Color Dominant Palette Swatches */}
                    {palette.length > 0 && (
                      <div className="rounded-2xl border border-sky-300/30 bg-white/45 p-3 dark:bg-slate-900/45">
                        <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-[var(--fg-primary)]">
                          <span className="inline-flex items-center gap-1">
                            <Palette className="h-3.5 w-3.5 text-pink-400" />
                            画面主色色卡（点按复制）
                          </span>
                          {copiedHex && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 dark:text-emerald-300">
                              <Check className="h-3 w-3" />
                              已复制 {copiedHex}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {palette.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => void copyHex(hex)}
                              title={`点击复制色值 ${hex}`}
                              className="group flex flex-col items-center gap-1 rounded-xl p-1 transition hover:bg-white/60 dark:hover:bg-slate-800/70"
                            >
                              <span
                                style={{ backgroundColor: hex }}
                                className="h-7 w-full rounded-lg border border-white/80 shadow-sm transition group-hover:scale-105"
                              />
                              <span className="font-mono text-[9px] font-bold text-[var(--fg-muted)]">
                                {hex.slice(1)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-sky-300/25 pt-3 text-xs text-[var(--fg-muted)]">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-sky-500" />
                        <span>记录日期：{activePhoto.date}</span>
                      </p>
                      {activePhoto.location && (
                        <p className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-pink-400" />
                          <span>坐标场景：{activePhoto.location}</span>
                        </p>
                      )}
                      {naturalDims && (
                        <p className="flex items-center gap-2 font-mono text-[11px]">
                          <Camera className="h-3.5 w-3.5 text-indigo-400" />
                          <span>
                            {naturalDims.w}×{naturalDims.h} ·{" "}
                            {formatAspectRatio(naturalDims.w, naturalDims.h)}
                          </span>
                        </p>
                      )}
                    </div>

                    {activePhoto.tags && activePhoto.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activePhoto.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-sky-300/35 bg-white/45 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-slate-900/45 dark:text-sky-200"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-sky-300/25 pt-3.5">
                    <CrystalLikeButton itemKey={`gallery:${activePhoto.id}`} />
                    <a
                      href={activePhoto.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-300/45 bg-white/55 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:bg-slate-900/50 dark:text-sky-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      查看原图
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Scrollable Thumbnail Filmstrip */}
            {filtered.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto border-t border-sky-300/20 bg-slate-950/55 px-4 py-2.5 backdrop-blur-md">
                {filtered.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`切换到 ${item.title}`}
                      className={`relative h-11 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        isActive
                          ? "scale-105 border-sky-400 shadow-md shadow-sky-400/40"
                          : "border-transparent opacity-55 hover:opacity-95"
                      }`}
                    >
                      <img
                        src={getOptimizedImageUrl(item.url, 320, 76)}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
