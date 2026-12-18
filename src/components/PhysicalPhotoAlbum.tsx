"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Palette,
  Sparkles,
  Star,
} from "lucide-react";
import type { GalleryPhoto } from "@/lib/content";
import { CrystalImage } from "./CrystalImage";

interface PhysicalPhotoAlbumProps {
  photos: GalleryPhoto[];
  albumTitle: string;
  onInspectPhoto: (index: number) => void;
  lightboxOpen: boolean;
}

type BookPage =
  | { kind: "colophon"; albumTitle: string; total: number; photos: GalleryPhoto[] }
  | { kind: "photo"; photo: GalleryPhoto; photoIndex: number; pageNum: number }
  | { kind: "end"; albumTitle: string; total: number };

interface BookSpread {
  left: BookPage;
  right: BookPage;
}

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|ogv|m4v|mkv)(\?.*)?$/i.test(url);
}

/**
 * Renders a single left or right page inside the open 3D hardcover photo album
 */
function AlbumPageView({
  page,
  side,
  onInspectPhoto,
  onJumpToSpread,
}: {
  page: BookPage;
  side: "left" | "right";
  onInspectPhoto: (idx: number) => void;
  onJumpToSpread: (spreadIdx: number) => void;
}) {
  const spineShadowClass =
    side === "left"
      ? "after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-10 after:bg-gradient-to-l after:from-slate-900/14 after:via-slate-900/4 after:to-transparent dark:after:from-black/45"
      : "after:pointer-events-none after:absolute after:inset-y-0 after:left-0 after:w-10 after:bg-gradient-to-r after:from-slate-900/14 after:via-slate-900/4 after:to-transparent dark:after:from-black/45";

  if (page.kind === "colophon") {
    return (
      <div
        className={`relative flex h-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#fafdff] via-[#f3f9ff] to-[#ebf4ff] p-6 sm:p-8 dark:from-[#0c1a33] dark:via-[#0f2140] dark:to-[#0a162c] ${spineShadowClass}`}
      >
        {/* Subtle decorative archival frame hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-2xl border border-sky-900/10 dark:border-sky-200/12"
        />

        <div className="relative z-10">
          <div className="flex items-center justify-between font-mono text-[10px] font-bold tracking-[0.22em] text-sky-700/80 dark:text-cyan-300/80">
            <span>SNOWFIELD ARCHIVE</span>
            <span>VOL. 01</span>
          </div>

          <div className="mt-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/10 px-3 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-200">
              <BookOpen className="h-3 w-3" />
              精装实体画册
            </span>
            <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-[26px]">
              {page.albumTitle === "全部" ? "雪境视觉珍藏集" : page.albumTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
              共收录 {page.total} 幅画面。点击书页边缘或左右按钮即可像翻阅实体精装画册一样立体翻页，点击任意照片可开启全屏灯箱与五色板吸色。
            </p>
          </div>

          {/* Quick Clickable Chapter Index */}
          <div className="mt-5 border-t border-sky-900/10 pt-4 dark:border-sky-200/12">
            <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[var(--fg-muted)]">
              INDEX // 册内目录
            </p>
            <div className="max-h-[168px] space-y-1 overflow-y-auto pr-1">
              {page.photos.slice(0, 8).map((p, idx) => {
                // Photo 0 is on spread 0 right; photo 1,2 on spread 1; photo 3,4 on spread 2...
                const targetSpread = Math.floor((idx + 1) / 2);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onJumpToSpread(targetSpread)}
                    className="group flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition hover:bg-sky-500/12"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-[10px] text-sky-600/80 dark:text-sky-300/80">
                        P.{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate font-medium text-[var(--fg-primary)] group-hover:text-sky-600 dark:group-hover:text-sky-300">
                        {p.title}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--fg-muted)]">
                      {p.album}
                    </span>
                  </button>
                );
              })}
              {page.photos.length > 8 && (
                <p className="px-2 pt-1 font-mono text-[10px] text-[var(--fg-muted)]">
                  + 其余 {page.photos.length - 8} 幅请翻页浏览...
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-sky-900/10 pt-3 font-mono text-[10px] text-[var(--fg-muted)] dark:border-sky-200/12">
          <span>MAKI CAT EXHIBITION</span>
          <span>COVER // 00</span>
        </div>
      </div>
    );
  }

  if (page.kind === "end") {
    return (
      <div
        className={`relative flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#fafdff] via-[#f2f8ff] to-[#eaf3ff] p-8 text-center dark:from-[#0c1a33] dark:via-[#0f2140] dark:to-[#0a162c] ${spineShadowClass}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-2xl border border-sky-900/10 dark:border-sky-200/12"
        />
        <Sparkles className="h-7 w-7 text-sky-400/80" />
        <p className="mt-3 font-mono text-[10px] font-bold tracking-[0.24em] text-sky-600/80 dark:text-cyan-300/80">
          FIN // 尾页留白
        </p>
        <h4 className="mt-2 text-lg font-bold text-[var(--fg-primary)]">
          《{page.albumTitle === "全部" ? "雪境视觉珍藏集" : page.albumTitle}》完
        </h4>
        <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-[var(--fg-muted)]">
          本册共 {page.total} 张光影标本，更多新的冬日碎片将在后台持续收录。
        </p>
        <button
          type="button"
          onClick={() => onJumpToSpread(0)}
          className="mt-5 rounded-full border border-sky-400/45 bg-sky-500/10 px-4 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-200"
        >
          回到封面首页
        </button>
      </div>
    );
  }

  const { photo, photoIndex, pageNum } = page;

  return (
    <div
      className={`relative flex h-full flex-col justify-between bg-gradient-to-br from-[#fcfdff] via-[#f6faff] to-[#eef6ff] p-5 sm:p-7 dark:from-[#0d1c36] dark:via-[#102242] dark:to-[#0b172e] ${spineShadowClass}`}
    >
      {/* Top Archival Folio Header */}
      <div className="flex items-center justify-between font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--fg-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rotate-45 bg-sky-400" />
          <span>{photo.album}</span>
        </span>
        <span>P.{String(pageNum).padStart(2, "0")}</span>
      </div>

      {/* Tactile Archival Photo Mat with Corner Mounts */}
      <button
        type="button"
        onClick={() => onInspectPhoto(photoIndex)}
        className="group/frame relative my-3 flex-1 overflow-hidden rounded-xl border border-sky-900/12 bg-white p-2 shadow-[0_14px_30px_-14px_rgba(14,74,110,0.28)] transition duration-300 hover:-translate-y-0.5 hover:border-sky-400/60 hover:shadow-[0_18px_36px_-12px_rgba(14,165,233,0.35)] dark:border-sky-200/15 dark:bg-slate-900/80"
      >
        {/* 4 Delicate Physical Photo-Corner Mounts */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 top-1 z-20 h-3 w-3 border-l-2 border-t-2 border-sky-400/75"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1 top-1 z-20 h-3 w-3 border-r-2 border-t-2 border-sky-400/75"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1 z-20 h-3 w-3 border-b-2 border-l-2 border-sky-400/75"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 right-1 z-20 h-3 w-3 border-b-2 border-r-2 border-sky-400/75"
        />

        <div className="relative h-full min-h-[210px] w-full overflow-hidden rounded-lg bg-sky-100/40 sm:min-h-[250px] dark:bg-slate-800/60">
          {isVideoUrl(photo.url) ? (
            <video
              src={photo.url}
              muted
              loop
              playsInline
              autoPlay
              className="h-full w-full object-cover transition duration-500 group-hover/frame:scale-[1.03]"
            />
          ) : (
            <CrystalImage
              src={photo.url}
              alt={photo.title}
              thumbWidth={960}
              quality={84}
              priority
              wrapperClassName="relative h-full w-full overflow-hidden"
              className="h-full w-full object-cover transition duration-500 group-hover/frame:scale-[1.03]"
            />
          )}

          {photo.featured && (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-0.5 rounded-full bg-amber-300/92 px-2 py-0.5 text-[10px] font-bold text-slate-950 shadow-sm">
              <Star className="h-2.5 w-2.5 fill-current" />
              精选
            </span>
          )}

          <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-white/40 bg-slate-950/55 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 backdrop-blur-md transition duration-200 group-hover/frame:opacity-100">
            <Palette className="h-3 w-3 text-sky-300" />
            灯箱取色
          </span>
        </div>
      </button>

      {/* Archival Plate Caption Footer */}
      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="truncate text-sm font-bold text-[var(--fg-primary)] sm:text-base">
            {photo.title}
          </h4>
          <span className="shrink-0 font-mono text-[10px] text-[var(--fg-muted)]">
            {photo.date.replace(/-/g, ".")}
          </span>
        </div>
        {photo.caption && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
            {photo.caption}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5 text-[10px] text-[var(--fg-muted)]">
          {photo.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-sky-500" />
              {photo.location}
            </span>
          )}
          {photo.camera && (
            <span className="inline-flex items-center gap-1">
              <Camera className="h-3 w-3 text-cyan-500" />
              {photo.camera}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * 3D Physical Hardcover Photo Album with Real Center-Spine Page Turning
 * - Desktop: Open double-page hardcover artbook with realistic 3D turning leaf
 *   (`rotateY(0 -> -180deg)` around center spine) + stacked paper thickness edges
 * - Mobile: Crisp single-page 3D flip photo plate
 */
export function PhysicalPhotoAlbum({
  photos,
  albumTitle,
  onInspectPhoto,
  lightboxOpen,
}: PhysicalPhotoAlbumProps) {
  const spreads = useMemo<BookSpread[]>(() => {
    const pages: BookPage[] = [
      { kind: "colophon", albumTitle, total: photos.length, photos },
      ...photos.map((photo, idx) => ({
        kind: "photo" as const,
        photo,
        photoIndex: idx,
        pageNum: idx + 1,
      })),
    ];
    if (pages.length % 2 === 1) {
      pages.push({ kind: "end", albumTitle, total: photos.length });
    }
    const list: BookSpread[] = [];
    for (let i = 0; i < pages.length; i += 2) {
      list.push({ left: pages[i], right: pages[i + 1] });
    }
    return list;
  }, [photos, albumTitle]);

  const [spreadIdx, setSpreadIdx] = useState(0);
  const [mobileIdx, setMobileIdx] = useState(0);
  const [flipState, setFlipState] = useState<{
    dir: "next" | "prev";
    fromIdx: number;
    toIdx: number;
    active: boolean;
  } | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  // Reset to cover spread when switching album category
  useEffect(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setFlipState(null);
    setSpreadIdx(0);
    setMobileIdx(0);
  }, [albumTitle, photos.length]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  const turnToSpread = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(spreads.length - 1, targetIdx));
      if (clamped === spreadIdx || flipState) return;

      const dir = clamped > spreadIdx ? "next" : "prev";
      setFlipState({
        dir,
        fromIdx: spreadIdx,
        toIdx: clamped,
        active: false,
      });

      // Trigger CSS 3D rotation on next animation frame
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setFlipState((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        setSpreadIdx(clamped);
        setFlipState(null);
        flipTimerRef.current = null;
      }, 720);
    },
    [spreadIdx, spreads.length, flipState]
  );

  // Keyboard arrow turning when lightbox is closed
  useEffect(() => {
    if (lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        turnToSpread(spreadIdx + 1);
      } else if (e.key === "ArrowLeft") {
        turnToSpread(spreadIdx - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, spreadIdx, turnToSpread]);

  const safeSpread = spreads[Math.min(spreadIdx, spreads.length - 1)];
  if (!safeSpread) return null;

  // Determine static underlying left/right pages & turning leaf faces during 3D page turn
  const staticLeftPage = flipState
    ? flipState.dir === "next"
      ? spreads[flipState.fromIdx].left
      : spreads[flipState.toIdx].left
    : safeSpread.left;

  const staticRightPage = flipState
    ? flipState.dir === "next"
      ? spreads[flipState.toIdx].right
      : spreads[flipState.fromIdx].right
    : safeSpread.right;

  const leafFrontPage = flipState
    ? flipState.dir === "next"
      ? spreads[flipState.fromIdx].right
      : spreads[flipState.toIdx].right
    : null;

  const leafBackPage = flipState
    ? flipState.dir === "next"
      ? spreads[flipState.toIdx].left
      : spreads[flipState.fromIdx].left
    : null;

  const leafTransform = flipState
    ? flipState.dir === "next"
      ? flipState.active
        ? "rotateY(-180deg)"
        : "rotateY(0deg)"
      : flipState.active
        ? "rotateY(0deg)"
        : "rotateY(-180deg)"
    : "rotateY(0deg)";

  const canPrev = spreadIdx > 0;
  const canNext = spreadIdx < spreads.length - 1;

  return (
    <div className="space-y-5">
      {/* ==================== DESKTOP 3D HARDCOVER OPEN SPREAD ==================== */}
      <div className="hidden md:block">
        <div className="mx-auto max-w-5xl [perspective:2200px]">
          {/* Outer Hardcover Leather/Ice-Porcelain Binding Shell */}
          <div className="relative rounded-[2rem] border border-white/80 bg-gradient-to-b from-sky-100/90 via-white/95 to-sky-200/80 p-3 shadow-[0_32px_70px_-24px_rgba(12,74,110,0.42),0_10px_24px_-10px_rgba(14,165,233,0.22)] dark:border-sky-300/25 dark:from-slate-900 dark:via-slate-950 dark:to-sky-950">
            {/* Stacked Paper Edge Thickness on Left & Right */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 left-1.5 w-2 rounded-l-lg bg-[repeating-linear-gradient(to_right,rgba(148,163,184,0.35)_0px,rgba(255,255,255,0.9)_1px,rgba(148,163,184,0.25)_2px)] dark:bg-[repeating-linear-gradient(to_right,rgba(56,189,248,0.18)_0px,rgba(15,23,42,0.85)_1px,rgba(56,189,248,0.1)_2px)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 right-1.5 w-2 rounded-r-lg bg-[repeating-linear-gradient(to_left,rgba(148,163,184,0.35)_0px,rgba(255,255,255,0.9)_1px,rgba(148,163,184,0.25)_2px)] dark:bg-[repeating-linear-gradient(to_left,rgba(56,189,248,0.18)_0px,rgba(15,23,42,0.85)_1px,rgba(56,189,248,0.1)_2px)]"
            />

            {/* Book Interior Spread Stage */}
            <div className="relative grid h-[480px] grid-cols-2 overflow-visible rounded-[1.4rem] border border-sky-900/12 bg-white shadow-inner lg:h-[510px] dark:border-sky-200/15 dark:bg-slate-950">
              {/* Left Static Page */}
              <div className="relative h-full overflow-hidden rounded-l-[1.35rem]">
                <AlbumPageView
                  page={staticLeftPage}
                  side="left"
                  onInspectPhoto={onInspectPhoto}
                  onJumpToSpread={turnToSpread}
                />
                {/* Clickable Left Page-Turn Corner Zone */}
                {canPrev && !flipState && (
                  <button
                    type="button"
                    onClick={() => turnToSpread(spreadIdx - 1)}
                    aria-label="翻回上一页"
                    title="点击翻回上一页 (←)"
                    className="group/corner absolute bottom-0 left-0 z-20 flex h-16 w-16 items-end justify-start p-3 text-sky-600/70 transition hover:text-sky-600 dark:text-sky-300/70"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-300/45 bg-white/80 shadow-sm backdrop-blur-md transition group-hover/corner:scale-110 group-hover/corner:border-sky-400 dark:bg-slate-900/80">
                      <ChevronLeft className="h-4 w-4" />
                    </span>
                  </button>
                )}
              </div>

              {/* Right Static Page */}
              <div className="relative h-full overflow-hidden rounded-r-[1.35rem]">
                <AlbumPageView
                  page={staticRightPage}
                  side="right"
                  onInspectPhoto={onInspectPhoto}
                  onJumpToSpread={turnToSpread}
                />
                {/* Clickable Right Page-Turn Corner Zone */}
                {canNext && !flipState && (
                  <button
                    type="button"
                    onClick={() => turnToSpread(spreadIdx + 1)}
                    aria-label="翻到下一页"
                    title="点击翻到下一页 (→)"
                    className="group/corner absolute bottom-0 right-0 z-20 flex h-16 w-16 items-end justify-end p-3 text-sky-600/70 transition hover:text-sky-600 dark:text-sky-300/70"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-300/45 bg-white/80 shadow-sm backdrop-blur-md transition group-hover/corner:scale-110 group-hover/corner:border-sky-400 dark:bg-slate-900/80">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </button>
                )}
              </div>

              {/* Center Book Spine Seam Highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[2px] -translate-x-1/2 bg-gradient-to-b from-slate-900/15 via-slate-900/25 to-slate-900/15 dark:from-black/60 dark:via-black/80 dark:to-black/60"
              />

              {/* ==================== 3D TURNING PAGE LEAF ==================== */}
              {flipState && leafFrontPage && leafBackPage && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-1/2 origin-left [transform-style:preserve-3d]"
                  style={{
                    transform: leafTransform,
                    transition:
                      "transform 720ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {/* Front Side of Turning Leaf (Right Page) */}
                  <div className="absolute inset-0 overflow-hidden rounded-r-[1.35rem] shadow-[14px_0_32px_rgba(15,23,42,0.18)] [backface-visibility:hidden]">
                    <AlbumPageView
                      page={leafFrontPage}
                      side="right"
                      onInspectPhoto={onInspectPhoto}
                      onJumpToSpread={turnToSpread}
                    />
                  </div>
                  {/* Back Side of Turning Leaf (Next Left Page) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-l-[1.35rem] shadow-[-14px_0_32px_rgba(15,23,42,0.18)] [backface-visibility:hidden]"
                    style={{ transform: "rotateY(180deg)" }}
                  >
                    <AlbumPageView
                      page={leafBackPage}
                      side="left"
                      onInspectPhoto={onInspectPhoto}
                      onJumpToSpread={turnToSpread}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Album Control Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            disabled={!canPrev || Boolean(flipState)}
            onClick={() => turnToSpread(spreadIdx - 1)}
            className="ice-glass-subtle inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>上一跨页</span>
          </button>

          <div className="flex items-center gap-1.5">
            {spreads.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => turnToSpread(idx)}
                aria-label={`跳至第 ${idx + 1} 跨页`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === spreadIdx
                    ? "w-6 bg-gradient-to-r from-sky-400 to-indigo-400 shadow-sm"
                    : "w-2 bg-sky-400/35 hover:bg-sky-400/75"
                }`}
              />
            ))}
          </div>

          <span className="font-mono text-xs font-semibold text-[var(--fg-muted)]">
            {String(spreadIdx + 1).padStart(2, "0")} /{" "}
            {String(spreads.length).padStart(2, "0")}
          </span>

          <button
            type="button"
            disabled={!canNext || Boolean(flipState)}
            onClick={() => turnToSpread(spreadIdx + 1)}
            className="ice-glass-subtle inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 disabled:opacity-35"
          >
            <span>下一跨页</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ==================== MOBILE SINGLE-PAGE ALBUM CARD ==================== */}
      <div className="md:hidden">
        {photos[mobileIdx] && (
          <div className="overflow-hidden rounded-[1.85rem] border border-white/75 shadow-xl dark:border-sky-300/25">
            <AlbumPageView
              page={{
                kind: "photo",
                photo: photos[mobileIdx],
                photoIndex: mobileIdx,
                pageNum: mobileIdx + 1,
              }}
              side="right"
              onInspectPhoto={onInspectPhoto}
              onJumpToSpread={() => {}}
            />
          </div>
        )}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={mobileIdx === 0}
            onClick={() => setMobileIdx((i) => Math.max(0, i - 1))}
            className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            上一张
          </button>
          <span className="font-mono text-xs font-semibold text-[var(--fg-muted)]">
            P.{String(mobileIdx + 1).padStart(2, "0")} /{" "}
            {String(photos.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            disabled={mobileIdx >= photos.length - 1}
            onClick={() =>
              setMobileIdx((i) => Math.min(photos.length - 1, i + 1))
            }
            className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-35"
          >
            下一张
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
