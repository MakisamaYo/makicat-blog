"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Gamepad2,
  Headphones,
  Maximize2,
  Star,
  Tv,
} from "lucide-react";
import type { AcgItem } from "@/lib/content";
import { getOptimizedImageUrl } from "@/lib/media";
import { useImageZoom } from "./ImageZoomProvider";
import { CrystalImage } from "./CrystalImage";

interface AcgCollectorShelfProps {
  items: AcgItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

const KIND_META: Record<
  AcgItem["kind"],
  {
    code: string;
    label: string;
    jpLabel: string;
    spineAccent: string;
    obiBg: string;
    icon: typeof Tv;
  }
> = {
  anime: {
    code: "BD-DISC",
    label: "追番蓝光",
    jpLabel: "アニメ",
    spineAccent: "from-sky-400 via-cyan-300 to-sky-500",
    obiBg: "bg-sky-600/90 text-white",
    icon: Tv,
  },
  game: {
    code: "CARTRIDGE",
    label: "游戏档案",
    jpLabel: "ゲーム",
    spineAccent: "from-indigo-400 via-sky-400 to-violet-400",
    obiBg: "bg-indigo-600/90 text-white",
    icon: Gamepad2,
  },
  music: {
    code: "OST · CD",
    label: "冬日原声",
    jpLabel: "音楽盤",
    spineAccent: "from-pink-400 via-sky-300 to-cyan-400",
    obiBg: "bg-rose-500/90 text-white",
    icon: Headphones,
  },
};

const STATUS_META: Record<
  AcgItem["status"],
  { label: string; dotClass: string }
> = {
  watching: {
    label: "进行中",
    dotClass: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]",
  },
  completed: {
    label: "已完结",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]",
  },
  wishlist: {
    label: "心愿单",
    dotClass: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]",
  },
};

function resolveAcgLink(item: AcgItem): {
  href: string;
  label: string;
  external: boolean;
} | null {
  const raw = item.linkUrl?.trim();
  if (raw) {
    const isInternal = raw.startsWith("/");
    const isHttp = /^https?:\/\//i.test(raw);
    if (!isInternal && !isHttp) return null;
    const defaultLabel =
      item.kind === "game"
        ? "游戏官网"
        : item.kind === "music"
          ? "前往聆听"
          : "去追番";
    return {
      href: raw,
      label: item.linkLabel?.trim() || defaultLabel,
      external: isHttp,
    };
  }
  if (item.kind === "music") {
    return {
      href: "/music",
      label: "前往音乐屋",
      external: false,
    };
  }
  return null;
}

export function AcgCollectorShelf({
  items,
  activeId,
  onSelect,
}: AcgCollectorShelfProps) {
  const { openZoom } = useImageZoom();
  const railRef = useRef<HTMLDivElement | null>(null);

  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.id === activeId)
  );
  const activeItem = items[activeIdx] || items[0];

  // Keyboard arrow navigation across the collector shelf
  useEffect(() => {
    if (items.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = (activeIdx - 1 + items.length) % items.length;
        onSelect(items[prev].id);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = (activeIdx + 1) % items.length;
        onSelect(items[next].id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items, activeIdx, onSelect]);

  // Keep active spine softly centered inside horizontal scroll container when collection grows large
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || !activeItem) return;
    const activeNode = rail.querySelector<HTMLElement>(
      `[data-spine-id="${activeItem.id}"]`
    );
    if (activeNode) {
      activeNode.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [activeItem]);

  if (!activeItem) return null;

  const goPrev = () => {
    const prev = (activeIdx - 1 + items.length) % items.length;
    onSelect(items[prev].id);
  };

  const goNext = () => {
    const next = (activeIdx + 1) % items.length;
    onSelect(items[next].id);
  };

  const activeKind = KIND_META[activeItem.kind];
  const activeStatus = STATUS_META[activeItem.status];

  return (
    <section
      aria-label="实体蓝光与卡带收藏书脊架"
      className="ice-glass-editorial relative overflow-hidden rounded-3xl p-5 sm:p-7"
    >
      {/* Subtle Shelf Cabinet Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-indigo-400" />
          <span className="font-mono text-xs font-semibold tracking-[0.2em] text-sky-800/85 dark:text-sky-200/85">
            COLLECTOR SHELF // {String(activeIdx + 1).padStart(2, "0")} OF{" "}
            {String(items.length).padStart(2, "0")}
          </span>
          <span className="hidden text-xs text-[var(--fg-muted)] sm:inline">
            点击任意书脊抽盒展开 · 支持方向键 ← → 切换
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="上一部收藏作品"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-900/12 bg-white/60 text-[var(--fg-secondary)] transition duration-200 hover:border-sky-400 hover:bg-white/90 hover:text-sky-600 active:scale-95 dark:border-sky-200/18 dark:bg-slate-900/55 dark:hover:text-sky-300"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="下一部收藏作品"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-900/12 bg-white/60 text-[var(--fg-secondary)] transition duration-200 hover:border-sky-400 hover:bg-white/90 hover:text-sky-600 active:scale-95 dark:border-sky-200/18 dark:bg-slate-900/55 dark:hover:text-sky-300"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ===================================================================
          DESKTOP: PHYSICAL STANDING SPINE RACK (Accordion Pull-Out Cases)
          =================================================================== */}
      <div className="hidden lg:block">
        <div
          ref={railRef}
          className="flex items-end gap-2.5 overflow-x-auto pb-2 pt-3"
        >
          {items.map((item, idx) => {
            const isOpen = item.id === activeItem.id;
            const kindMeta = KIND_META[item.kind];
            const statusMeta = STATUS_META[item.status];
            const KindIcon = kindMeta.icon;
            const catalogNo = String(idx + 1).padStart(2, "0");

            if (!isOpen) {
              // Standing Closed Blu-ray / Cartridge Spine
              return (
                <button
                  key={item.id}
                  type="button"
                  data-spine-id={item.id}
                  onClick={() => onSelect(item.id)}
                  aria-label={`抽盒查看《${item.title}》`}
                  className="group relative flex h-[400px] w-[68px] shrink-0 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-2xl border border-white/80 bg-white/70 py-3.5 text-center shadow-[0_12px_26px_-14px_rgba(12,74,110,0.28),inset_2px_0_0_rgba(255,255,255,0.85),inset_-2px_0_6px_rgba(14,116,198,0.08)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2.5 hover:border-sky-400/75 hover:bg-white/90 hover:shadow-[0_18px_36px_-12px_rgba(14,165,233,0.35)] active:scale-[0.98] dark:border-sky-200/18 dark:bg-slate-900/65 dark:shadow-[0_12px_28px_-14px_rgba(2,6,23,0.7),inset_1px_0_0_rgba(186,230,253,0.2)] dark:hover:border-sky-300/55 dark:hover:bg-slate-900/85"
                >
                  {/* Soft Cover Color Reflection Bleed inside Spine */}
                  <img
                    src={getOptimizedImageUrl(item.cover, 240, 72)}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.14] transition-opacity duration-300 group-hover:opacity-[0.26] dark:opacity-[0.22] dark:group-hover:opacity-[0.34]"
                  />

                  {/* Subtle Vertical Case Spine Groove */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-1.5 w-px bg-sky-900/10 dark:bg-sky-200/15"
                  />

                  {/* Top Accent Band + Catalog Number */}
                  <div className="relative z-10 flex w-full flex-col items-center gap-1.5 px-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-1 w-8 rounded-full bg-gradient-to-r ${kindMeta.spineAccent}`}
                    />
                    <span className="font-mono text-xs font-semibold tracking-wider text-[var(--fg-muted)]">
                      {catalogNo}
                    </span>
                    <KindIcon className="h-3.5 w-3.5 text-sky-600/80 transition-colors group-hover:text-sky-500 dark:text-sky-300/80" />
                  </div>

                  {/* Center Vertical Japanese/Chinese Spine Title */}
                  <div
                    className="relative z-10 flex max-h-[235px] flex-1 items-center justify-center overflow-hidden py-2"
                    style={{ writingMode: "vertical-rl" }}
                  >
                    <span className="truncate text-sm font-semibold tracking-[0.16em] text-[var(--fg-primary)] transition-colors group-hover:text-sky-700 dark:group-hover:text-sky-200">
                      {item.title}
                    </span>
                  </div>

                  {/* Bottom Rating Stamp + Status Beacon */}
                  <div className="relative z-10 flex flex-col items-center gap-1.5">
                    <span
                      title={statusMeta.label}
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                    />
                    <span className="rounded-md bg-sky-900/6 px-1.5 py-0.5 font-mono text-xs font-semibold text-sky-800 dark:bg-sky-200/10 dark:text-sky-200">
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                </button>
              );
            }

            // Pulled-Out Open Physical Collector's Case (Front Slipcase + Inner Liner Notes)
            return (
              <article
                key={item.id}
                data-spine-id={item.id}
                className="relative flex h-[400px] min-w-[490px] flex-1 overflow-hidden rounded-2xl border border-white/90 bg-white/85 shadow-[0_22px_50px_-18px_rgba(12,74,110,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-sky-200/24 dark:bg-slate-900/78 dark:shadow-[0_24px_56px_-18px_rgba(2,6,23,0.75)]"
              >
                {/* Left Panel: Physical Slipcase Cover + Authentic Japanese Obi Strip */}
                <div className="group/cover relative w-[46%] shrink-0 overflow-hidden bg-sky-100/50 dark:bg-slate-950/60">
                  <CrystalImage
                    src={item.cover}
                    alt={item.title}
                    thumbWidth={840}
                    quality={86}
                    priority
                    zoomable
                    wrapperClassName="relative h-full w-full overflow-hidden"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/cover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/5 to-transparent"
                  />

                  {/* Spine Hinge Crease along Left Edge */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/22 via-white/12 to-transparent"
                  />

                  {/* Top-Right Subtle Zoom Trigger */}
                  <button
                    type="button"
                    onClick={() => openZoom(item.cover, item.title)}
                    aria-label={`放大查看《${item.title}》封面原图`}
                    title="点击放大原图"
                    className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-slate-950/45 text-white opacity-0 backdrop-blur-md transition duration-200 hover:scale-105 hover:border-sky-300 hover:bg-sky-500/80 group-hover/cover:opacity-100 focus-visible:opacity-100"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>

                  {/* Authentic Japanese Collector Obi Strip (腰封) at Lower Band */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 border-t border-white/25 bg-slate-950/58 px-4 py-3 text-white backdrop-blur-md">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-xs text-sky-200">
                        <span>NO.{catalogNo}</span>
                        <span aria-hidden="true" className="opacity-45">
                          /
                        </span>
                        <span>{kindMeta.code}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-white/85">
                        {kindMeta.jpLabel} · {statusMeta.label}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-mono text-sm font-semibold text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-300" />
                      <span>{item.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>

                {/* Right Panel: Inner Booklet Liner Notes */}
                <div className="relative flex min-w-0 flex-1 flex-col justify-between p-6">
                  {/* Subtle Center Case Fold Shadow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-sky-950/[0.06] to-transparent dark:from-black/25"
                  />

                  <div className="min-w-0">
                    {/* Top Index Line */}
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-300">
                        <KindIcon className="h-3.5 w-3.5" />
                        <span>{kindMeta.label}</span>
                      </span>
                      <span className="font-mono text-xs">
                        {item.updatedAt.replace(/-/g, ".")}
                      </span>
                    </div>

                    {/* Title & Original Title */}
                    <h2 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-[var(--fg-primary)]">
                      {item.title}
                    </h2>
                    {item.originalTitle && (
                      <p className="mt-1 truncate text-xs font-medium text-[var(--fg-muted)]">
                        {item.originalTitle}
                      </p>
                    )}

                    {/* Slim Progress Gauge */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[var(--fg-secondary)]">
                          {item.progress}
                        </span>
                        <span className="shrink-0 font-mono font-semibold text-sky-700 dark:text-sky-300">
                          {item.progressPercent}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-900/10 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${kindMeta.spineAccent}`}
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Personal Review Liner Note */}
                    <p className="mt-4 line-clamp-5 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
                      {item.comment}
                    </p>
                  </div>

                  {/* Quiet Footer: Typographic Tags + Contextual Action */}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-sky-900/10 pt-3.5 dark:border-sky-200/12">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                      {item.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="text-xs font-medium text-[var(--fg-muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {(() => {
                        const actionLink = resolveAcgLink(item);
                        if (!actionLink) return null;
                        if (actionLink.external) {
                          return (
                            <a
                              href={actionLink.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold"
                            >
                              <span>{actionLink.label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          );
                        }
                        return (
                          <Link
                            href={actionLink.href}
                            className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold"
                          >
                            <Disc3 className="h-3.5 w-3.5" />
                            <span>{actionLink.label}</span>
                          </Link>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => openZoom(item.cover, item.title)}
                        className="inline-flex items-center gap-1 rounded-full border border-sky-900/12 bg-white/70 px-3 py-1 text-xs font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-700 dark:border-sky-200/18 dark:bg-slate-900/60 dark:hover:text-sky-200"
                      >
                        <Maximize2 className="h-3 w-3" />
                        <span>原图</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Physical Frosted-Glass Shelf Ledge (玻璃层板) */}
        <div aria-hidden="true" className="relative mt-0.5 px-1">
          <div className="h-2.5 rounded-full border border-white/80 bg-gradient-to-b from-white/75 via-sky-100/55 to-sky-200/40 shadow-[0_12px_24px_-8px_rgba(12,74,110,0.28)] dark:border-sky-200/20 dark:from-sky-300/18 dark:via-slate-800/60 dark:to-slate-950/70" />
        </div>
      </div>

      {/* ===================================================================
          MOBILE & TABLET (< lg): MINI SPINE RAIL + PULLED-OUT CASE SPREAD
          =================================================================== */}
      <div className="space-y-4 lg:hidden">
        {/* Compact Horizontal Spine Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((item, idx) => {
            const selected = item.id === activeItem.id;
            const kindMeta = KIND_META[item.kind];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition duration-200 ${
                  selected
                    ? "border-sky-400/80 bg-white/90 shadow-sm dark:border-sky-300/60 dark:bg-slate-900/85"
                    : "border-sky-900/10 bg-white/50 text-[var(--fg-secondary)] hover:bg-white/75 dark:border-sky-200/15 dark:bg-slate-900/45"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-5 w-1 rounded-full bg-gradient-to-b ${kindMeta.spineAccent}`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs text-[var(--fg-muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="max-w-[120px] truncate text-xs font-semibold text-[var(--fg-primary)]">
                      {item.title}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">
                  {item.rating.toFixed(1)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Focused Mobile Case Card */}
        <article className="overflow-hidden rounded-2xl border border-white/85 bg-white/82 shadow-[var(--glass-shadow)] dark:border-sky-200/20 dark:bg-slate-900/75">
          <div className="relative aspect-[16/10] w-full overflow-hidden">
            <CrystalImage
              src={activeItem.cover}
              alt={activeItem.title}
              thumbWidth={720}
              quality={84}
              priority
              zoomable
              wrapperClassName="relative h-full w-full overflow-hidden"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-4 py-3 text-white">
              <div className="min-w-0">
                <span className="font-mono text-xs text-sky-200">
                  NO.{String(activeIdx + 1).padStart(2, "0")} / {activeKind.code}
                </span>
                <h2 className="truncate text-lg font-semibold leading-snug">
                  {activeItem.title}
                </h2>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-950/60 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300 backdrop-blur-md">
                <Star className="h-3 w-3 fill-amber-300" />
                {activeItem.rating.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-secondary)]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${activeStatus.dotClass}`}
                />
                {activeStatus.label} · {activeItem.progress}
              </span>
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                {activeItem.progressPercent}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-900/10 dark:bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${activeKind.spineAccent}`}
                style={{ width: `${activeItem.progressPercent}%` }}
              />
            </div>

            <p className="mt-3.5 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
              {activeItem.comment}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-900/10 pt-3 dark:border-sky-200/12">
              <div className="flex flex-wrap gap-2">
                {activeItem.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-medium text-[var(--fg-muted)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              {(() => {
                const actionLink = resolveAcgLink(activeItem);
                if (!actionLink) return null;
                if (actionLink.external) {
                  return (
                    <a
                      href={actionLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold"
                    >
                      <span>{actionLink.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  );
                }
                return (
                  <Link
                    href={actionLink.href}
                    className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold"
                  >
                    <Disc3 className="h-3.5 w-3.5" />
                    <span>{actionLink.label}</span>
                  </Link>
                );
              })()}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
