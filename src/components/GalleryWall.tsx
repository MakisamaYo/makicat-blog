"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid2X2,
  LayoutGrid,
  MapPin,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type { GalleryPhoto } from "@/lib/content";
import { CrystalLikeButton } from "./CrystalLikeButton";

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|ogv|m4v|mkv)(\?.*)?$/i.test(url);
}

export function GalleryWall({ photos }: { photos: GalleryPhoto[] }) {
  const [selectedAlbum, setSelectedAlbum] = useState("全部");
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"masonry" | "grid">("masonry");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const albums = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of photos) {
      map.set(p.album, (map.get(p.album) ?? 0) + 1);
    }
    return [
      { name: "全部", count: photos.length },
      ...Array.from(map.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [photos]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return photos.filter((p) => {
      if (selectedAlbum !== "全部" && p.album !== selectedAlbum) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.caption.toLowerCase().includes(q) ||
        p.album.toLowerCase().includes(q) ||
        (p.location && p.location.toLowerCase().includes(q)) ||
        (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)))
      );
    });
  }, [photos, selectedAlbum, query]);

  const activePhoto =
    activeIndex !== null && filtered[activeIndex] ? filtered[activeIndex] : null;

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((idx) =>
          idx === null ? null : (idx - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === "ArrowRight") {
        setActiveIndex((idx) =>
          idx === null ? null : (idx + 1) % filtered.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, filtered.length]);

  return (
    <div className="space-y-6">
      {/* Filter, Search & View Mode Toolbar */}
      <div className="ice-glass flex flex-col gap-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Album Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {albums.map((alb) => {
              const active = selectedAlbum === alb.name;
              return (
                <button
                  key={alb.name}
                  type="button"
                  onClick={() => {
                    setSelectedAlbum(alb.name);
                    setActiveIndex(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "ice-btn-primary shadow-md"
                      : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 hover:text-[var(--fg-primary)] dark:bg-slate-900/45"
                  }`}
                >
                  <span>{alb.name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                    }`}
                  >
                    {alb.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Layout Toggle */}
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-56">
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

            <div className="flex items-center rounded-xl border border-sky-300/35 bg-white/45 p-0.5 dark:bg-slate-900/45">
              <button
                type="button"
                onClick={() => setLayout("masonry")}
                title="瀑布流画廊"
                aria-label="瀑布流画廊"
                className={`rounded-lg p-1.5 transition ${
                  layout === "masonry"
                    ? "bg-sky-500/20 text-sky-600 dark:text-sky-300"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLayout("grid")}
                title="规整网格"
                aria-label="规整网格"
                className={`rounded-lg p-1.5 transition ${
                  layout === "grid"
                    ? "bg-sky-500/20 text-sky-600 dark:text-sky-300"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
              </button>
            </div>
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
      ) : (
        <div
          className={
            layout === "masonry"
              ? "columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3"
              : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {filtered.map((photo, idx) => (
            <article
              key={photo.id}
              className="ice-glass-interactive group break-inside-avoid overflow-hidden rounded-[1.85rem] border border-white/60 dark:border-sky-300/20"
            >
              {/* Clickable Media Frame */}
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="relative block w-full overflow-hidden text-left"
              >
                {isVideoUrl(photo.url) ? (
                  <video
                    src={photo.url}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className={`w-full object-cover transition duration-700 group-hover:scale-105 ${
                      layout === "grid" ? "aspect-[4/3]" : "max-h-[420px]"
                    }`}
                  />
                ) : (
                  <img
                    src={photo.url}
                    alt={photo.title}
                    loading="lazy"
                    className={`w-full object-cover transition duration-700 group-hover:scale-105 ${
                      layout === "grid" ? "aspect-[4/3]" : ""
                    }`}
                  />
                )}

                {/* Soft Hover Gradient Overlay */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/15 opacity-75 transition duration-300 group-hover:opacity-95" />

                {/* Top Badges */}
                <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/40 bg-slate-900/45 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                    {photo.album}
                  </span>
                  {photo.featured && (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200/60 bg-amber-400/80 px-2 py-0.5 text-[10px] font-extrabold text-slate-950 shadow-sm backdrop-blur-md">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      精选
                    </span>
                  )}
                </div>

                {/* Bottom Title Overlay */}
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <h3 className="line-clamp-1 text-sm font-extrabold drop-shadow">
                    {photo.title}
                  </h3>
                  {photo.location && (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-sky-100/90 drop-shadow">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{photo.location}</span>
                    </p>
                  )}
                </div>
              </button>

              {/* Card Meta Footer */}
              <div className="space-y-2.5 p-4">
                {photo.caption && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {photo.caption}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[var(--fg-muted)]">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="h-3 w-3 text-sky-500" />
                      {photo.date}
                    </span>
                    {photo.camera && (
                      <span className="inline-flex items-center gap-1">
                        <Camera className="h-3 w-3 text-pink-400" />
                        {photo.camera}
                      </span>
                    )}
                  </div>

                  {photo.tags && photo.tags.length > 0 && (
                    <span className="text-[10px] font-medium text-sky-600 dark:text-sky-300">
                      #{photo.tags[0]}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Fullscreen Immersive Crystal Lightbox */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-xl sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ice-glass-strong relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-white/40 shadow-2xl lg:flex-row"
          >
            {/* Close & Counter Controls */}
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="关闭大图预览"
              className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-slate-900/55 text-white backdrop-blur-md transition hover:bg-slate-900/80"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Media Canvas */}
            <div className="relative flex min-h-[300px] flex-1 items-center justify-center bg-slate-950/55 lg:min-h-[540px]">
              {isVideoUrl(activePhoto.url) ? (
                <video
                  src={activePhoto.url}
                  controls
                  autoPlay
                  className="max-h-[75vh] w-full object-contain"
                />
              ) : (
                <img
                  src={activePhoto.url}
                  alt={activePhoto.title}
                  className="max-h-[75vh] w-full object-contain"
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
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-slate-900/50 text-white backdrop-blur-md transition hover:scale-105 hover:bg-sky-500/70"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex + 1) % filtered.length)
                    }
                    aria-label="下一张"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-slate-900/50 text-white backdrop-blur-md transition hover:scale-105 hover:bg-sky-500/70"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <span className="absolute bottom-3 left-3 rounded-full border border-white/30 bg-slate-900/60 px-3 py-1 font-mono text-xs font-bold text-white backdrop-blur-md">
                {activeIndex + 1} / {filtered.length}
              </span>
            </div>

            {/* Right Story & Metadata Panel */}
            <div className="flex w-full shrink-0 flex-col justify-between gap-5 p-6 lg:w-80">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <span className="ice-pill rounded-full px-3 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-200">
                    {activePhoto.album}
                  </span>
                  {activePhoto.camera && (
                    <span className="rounded-full bg-pink-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-600 dark:text-pink-300">
                      {activePhoto.camera}
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-extrabold text-[var(--fg-primary)]">
                  {activePhoto.title}
                </h3>

                {activePhoto.caption && (
                  <p className="text-sm leading-relaxed text-[var(--fg-secondary)]">
                    {activePhoto.caption}
                  </p>
                )}

                <div className="space-y-2 border-t border-sky-300/25 pt-3 text-xs text-[var(--fg-muted)]">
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

              <div className="flex items-center justify-between gap-2 border-t border-sky-300/25 pt-4">
                <CrystalLikeButton itemKey={`gallery:${activePhoto.id}`} />
                <a
                  href={activePhoto.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-300/45 bg-white/55 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:bg-slate-900/50 dark:text-sky-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  原图
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
