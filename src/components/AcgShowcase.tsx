"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Gamepad2,
  Headphones,
  LayoutGrid,
  Library,
  Maximize2,
  Sparkles,
  Star,
  Tv,
  X,
} from "lucide-react";
import type { AcgItem } from "@/lib/content";
import { AcgCollectorShelf } from "./AcgCollectorShelf";
import { CrystalImage } from "./CrystalImage";
import { GameResetBanner } from "./GameResetBanner";
import { useImageZoom } from "./ImageZoomProvider";

type ViewMode = "shelf" | "editorial";

const KIND_TABS = [
  { id: "all", label: "全部收藏", icon: Sparkles },
  { id: "anime", label: "追番动画", icon: Tv },
  { id: "game", label: "游戏手账", icon: Gamepad2 },
  { id: "music", label: "私藏歌单", icon: Headphones },
] as const;

const STATUS_LABEL: Record<AcgItem["status"], string> = {
  watching: "进行中",
  completed: "已完结",
  wishlist: "心愿单",
};

const SECTION_META: Record<
  AcgItem["kind"],
  {
    code: string;
    en: string;
    zh: string;
    accent: string;
    barClass: string;
  }
> = {
  anime: {
    code: "PART 01",
    en: "ANIME COLLECTION",
    zh: "追番蓝光馆",
    accent: "text-sky-700 dark:text-sky-300",
    barClass: "from-sky-400 via-cyan-300 to-sky-500",
  },
  game: {
    code: "PART 02",
    en: "GAME ARCHIVE",
    zh: "游戏手账柜",
    accent: "text-indigo-700 dark:text-indigo-300",
    barClass: "from-indigo-400 via-sky-400 to-violet-400",
  },
  music: {
    code: "PART 03",
    en: "WINTER OST",
    zh: "冬夜原声碟",
    accent: "text-rose-600 dark:text-pink-300",
    barClass: "from-pink-400 via-sky-300 to-cyan-400",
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

export function AcgShowcase({ items }: { items: AcgItem[] }) {
  const { openZoom } = useImageZoom();
  const [viewMode, setViewMode] = useState<ViewMode>("shelf");
  const [kind, setKind] = useState<(typeof KIND_TABS)[number]["id"]>("all");
  const [status, setStatus] = useState<"all" | AcgItem["status"]>("all");
  const [activeShelfId, setActiveShelfId] = useState<string>(
    items[0]?.id || ""
  );
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const kindCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: items.length,
      anime: 0,
      game: 0,
      music: 0,
    };
    items.forEach((item) => {
      counts[item.kind] = (counts[item.kind] || 0) + 1;
    });
    return counts;
  }, [items]);

  const hasWishlist = useMemo(
    () => items.some((i) => i.status === "wishlist"),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (kind !== "all" && item.kind !== kind) return false;
      if (status !== "all" && item.status !== status) return false;
      return true;
    });
  }, [items, kind, status]);

  // Keep activeShelfId valid when filter changes
  useEffect(() => {
    if (filtered.length === 0) return;
    if (!filtered.some((i) => i.id === activeShelfId)) {
      setActiveShelfId(filtered[0].id);
    }
  }, [filtered, activeShelfId]);

  const detailIdx = useMemo(() => {
    if (!detailItemId) return -1;
    return filtered.findIndex((i) => i.id === detailItemId);
  }, [detailItemId, filtered]);

  const detailItem = detailIdx >= 0 ? filtered[detailIdx] : null;

  // Escape & arrow keys for Detail Dossier Modal
  useEffect(() => {
    if (!detailItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDetailItemId(null);
      } else if (e.key === "ArrowLeft" && filtered.length > 1) {
        const prev = (detailIdx - 1 + filtered.length) % filtered.length;
        setDetailItemId(filtered[prev].id);
      } else if (e.key === "ArrowRight" && filtered.length > 1) {
        const next = (detailIdx + 1) % filtered.length;
        setDetailItemId(filtered[next].id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailItem, detailIdx, filtered]);

  const groupedEditorial = useMemo(() => {
    if (kind !== "all") {
      return [{ kind, list: filtered }];
    }
    const order: AcgItem["kind"][] = ["anime", "game", "music"];
    return order
      .map((k) => ({ kind: k, list: filtered.filter((i) => i.kind === k) }))
      .filter((g) => g.list.length > 0);
  }, [filtered, kind]);

  const statusOptions: Array<"all" | AcgItem["status"]> = hasWishlist
    ? ["all", "watching", "completed", "wishlist"]
    : ["all", "watching", "completed"];

  const renderEditorialCard = (item: AcgItem, idx: number) => {
    const meta = SECTION_META[item.kind];
    return (
      <article
        key={item.id}
        className="ice-glass-interactive group flex h-full flex-col overflow-hidden rounded-3xl"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-sky-100/50 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => setDetailItemId(item.id)}
            aria-label={`查看《${item.title}》完整收藏档案`}
            className="block h-full w-full cursor-pointer text-left"
          >
            <CrystalImage
              src={item.cover}
              alt={item.title}
              thumbWidth={720}
              quality={84}
              priority={idx < 3}
              wrapperClassName="relative h-full w-full overflow-hidden"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          </button>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent"
          />

          {/* Quiet Top-Left Status Label & Top-Right Rating Stamp */}
          <span className="pointer-events-none absolute left-3.5 top-3.5 rounded-full border border-white/35 bg-slate-950/48 px-2.5 py-0.5 text-xs font-medium text-white/95 backdrop-blur-md">
            {STATUS_LABEL[item.status]}
          </span>

          <span className="pointer-events-none absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-white/35 bg-slate-950/58 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300 backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-300" />
            {item.rating.toFixed(1)}
          </span>

          {/* Bottom Title Band */}
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3 text-white">
            <h3 className="truncate text-base font-semibold leading-snug">
              {item.title}
            </h3>
            {item.originalTitle && (
              <p className="mt-0.5 truncate text-xs text-sky-100/85">
                {item.originalTitle}
              </p>
            )}
          </div>

          {/* Slim Cover-Edge Progress Hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/15"
          >
            <div
              className={`h-full bg-gradient-to-r ${meta.barClass}`}
              style={{ width: `${item.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
              <span className="truncate">{item.progress}</span>
              <span className="shrink-0 font-mono font-semibold text-sky-700 dark:text-sky-300">
                {item.progressPercent}%
              </span>
            </div>
            <p className="mt-3 line-clamp-2 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
              {item.comment}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-sky-900/8 pt-3 dark:border-sky-200/10">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              {item.tags.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="truncate text-xs font-medium text-[var(--fg-muted)]"
                >
                  #{t}
                </span>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {(() => {
                const actionLink = resolveAcgLink(item);
                if (!actionLink) return null;
                if (actionLink.external) {
                  return (
                    <>
                      <a
                        href={actionLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-xs font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300"
                      >
                        <span>{actionLink.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                      <span aria-hidden="true" className="text-xs opacity-30">
                        /
                      </span>
                    </>
                  );
                }
                return (
                  <>
                    <Link
                      href={actionLink.href}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300"
                    >
                      <span>{actionLink.label}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    <span aria-hidden="true" className="text-xs opacity-30">
                      /
                    </span>
                  </>
                );
              })()}
              <button
                type="button"
                onClick={() => {
                  setActiveShelfId(item.id);
                  setViewMode("shelf");
                }}
                title="在实体书脊架中抽盒展开"
                className="text-xs font-medium text-[var(--fg-muted)] transition hover:text-sky-600 dark:hover:text-sky-300"
              >
                抽架
              </button>
              <span aria-hidden="true" className="text-xs opacity-30">
                /
              </span>
              <button
                type="button"
                onClick={() => setDetailItemId(item.id)}
                className="text-xs font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300"
              >
                详情
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Unified Filter & Dual-View Switcher Toolbar */}
      <div className="ice-glass flex flex-col gap-3.5 rounded-3xl p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Category Tabs with Live Counts */}
        <div className="flex flex-wrap items-center gap-2">
          {KIND_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = kind === tab.id;
            const count = kindCounts[tab.id] ?? 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKind(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition duration-200 active:scale-[0.98] ${
                  active
                    ? "ice-btn-primary"
                    : "border border-sky-900/10 bg-white/50 text-[var(--fg-secondary)] hover:border-sky-400/70 hover:bg-white/80 dark:border-sky-200/15 dark:bg-slate-900/45 dark:hover:bg-slate-900/75"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-xs ${
                    active ? "text-white/85" : "text-[var(--fg-muted)]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Status Filter + Shelf / Editorial Dual View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <div className="flex items-center gap-1">
            {statusOptions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  status === s
                    ? "bg-sky-500/18 text-sky-700 dark:text-sky-200"
                    : "text-[var(--fg-muted)] hover:bg-white/50 dark:hover:bg-sky-400/10"
                }`}
              >
                {s === "all" ? "全部状态" : STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          {/* 2-Mode Tactile View Switcher */}
          <div
            role="tablist"
            aria-label="二次元展陈视图切换"
            className="inline-flex items-center rounded-2xl border border-sky-900/10 bg-white/55 p-1 dark:border-sky-200/15 dark:bg-slate-900/55"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "shelf"}
              onClick={() => setViewMode("shelf")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition duration-200 ${
                viewMode === "shelf"
                  ? "ice-btn-primary shadow-sm"
                  : "text-[var(--fg-secondary)] hover:text-sky-700 dark:hover:text-sky-200"
              }`}
            >
              <Library className="h-3.5 w-3.5" />
              <span>实体书脊架</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "editorial"}
              onClick={() => setViewMode("editorial")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition duration-200 ${
                viewMode === "editorial"
                  ? "ice-btn-primary shadow-sm"
                  : "text-[var(--fg-secondary)] hover:text-sky-700 dark:hover:text-sky-200"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>画报展板</span>
            </button>
          </div>
        </div>
      </div>

      {/* Slim Contextual Game Server Reset Telemetry Bar (auto-hides on pure Anime / Music tabs) */}
      {(kind === "all" || kind === "game") && <GameResetBanner />}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="ice-glass-whisper flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <p className="text-base font-semibold text-[var(--fg-primary)]">
            当前筛选条件下还没有收录作品
          </p>
          <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
            切换其他分类或状态，即可浏览雪境收藏柜中的全部作品。
          </p>
          <button
            type="button"
            onClick={() => {
              setKind("all");
              setStatus("all");
            }}
            className="ice-btn-primary mt-4 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            查看全部收藏
          </button>
        </div>
      ) : viewMode === "shelf" ? (
        /* ==================== VIEW 1: PHYSICAL COLLECTOR SPINE SHELF ==================== */
        <AcgCollectorShelf
          items={filtered}
          activeId={activeShelfId}
          onSelect={setActiveShelfId}
        />
      ) : (
        /* ==================== VIEW 2: CATEGORIZED EDITORIAL POSTER WALL ==================== */
        <div className="space-y-10">
          {groupedEditorial.map((group) => {
            const section = SECTION_META[group.kind];
            return (
              <section key={group.kind} className="space-y-4">
                {kind === "all" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <span className="h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-indigo-400" />
                      <span className="font-mono text-xs font-semibold tracking-[0.2em] text-sky-800/85 dark:text-sky-200/85">
                        {section.code} // {section.en}
                      </span>
                      <span className="h-px flex-1 bg-gradient-to-r from-sky-500/30 via-sky-300/15 to-transparent" />
                      <span className="font-mono text-xs text-[var(--fg-muted)]">
                        {String(group.list.length).padStart(2, "0")} WORKS
                      </span>
                    </div>
                    <h2 className="text-xl font-semibold tracking-tight text-[var(--fg-primary)]">
                      {section.zh}
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {group.list.map((item, idx) =>
                    renderEditorialCard(item, idx)
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Clean Collector's Dossier Detail Modal (for Editorial View full liner notes) */}
      {mounted &&
        detailItem &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`《${detailItem.title}》收藏档案`}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
            onClick={() => setDetailItemId(null)}
          >
            <div
              className="ice-glass-strong relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/75 shadow-[0_28px_72px_-20px_rgba(12,74,110,0.48)] dark:border-sky-200/22"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950/40">
                <CrystalImage
                  src={detailItem.cover}
                  alt={detailItem.title}
                  thumbWidth={1280}
                  quality={88}
                  priority
                  wrapperClassName="relative h-full w-full overflow-hidden"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/78 via-slate-950/15 to-transparent"
                />

                <div className="absolute right-4 top-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openZoom(detailItem.cover, detailItem.title)}
                    aria-label="全屏查看大图"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-slate-950/50 text-white backdrop-blur-md transition hover:border-sky-300 hover:bg-sky-500/80"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailItemId(null)}
                    aria-label="关闭档案弹窗"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-slate-950/50 text-white backdrop-blur-md transition hover:border-sky-300 hover:bg-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
                  <div className="min-w-0">
                    <span className="font-mono text-xs text-sky-200">
                      {SECTION_META[detailItem.kind].en} ·{" "}
                      {STATUS_LABEL[detailItem.status]}
                    </span>
                    <h3 className="mt-0.5 text-2xl font-semibold leading-tight">
                      {detailItem.title}
                    </h3>
                    {detailItem.originalTitle && (
                      <p className="mt-0.5 truncate text-xs text-sky-100/85">
                        {detailItem.originalTitle}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/30 bg-slate-950/60 px-3 py-1 font-mono text-base font-semibold text-amber-300 backdrop-blur-md">
                    <Star className="h-4 w-4 fill-amber-300" />
                    {detailItem.rating.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                  <span className="font-medium text-[var(--fg-secondary)]">
                    进度：{detailItem.progress}
                  </span>
                  <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                    {detailItem.progressPercent}% ·{" "}
                    {detailItem.updatedAt.replace(/-/g, ".")}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-900/10 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${SECTION_META[detailItem.kind].barClass}`}
                    style={{ width: `${detailItem.progressPercent}%` }}
                  />
                </div>

                <p className="mt-4 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
                  {detailItem.comment}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-sky-900/10 pt-4 dark:border-sky-200/12">
                  <div className="flex flex-wrap gap-2">
                    {detailItem.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-medium text-[var(--fg-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {(() => {
                      const actionLink = resolveAcgLink(detailItem);
                      if (!actionLink) return null;
                      if (actionLink.external) {
                        return (
                          <a
                            href={actionLink.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                          >
                            <span>{actionLink.label}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        );
                      }
                      return (
                        <Link
                          href={actionLink.href}
                          onClick={() => setDetailItemId(null)}
                          className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                        >
                          <Disc3 className="h-3.5 w-3.5" />
                          <span>{actionLink.label}</span>
                        </Link>
                      );
                    })()}

                    {filtered.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const prev =
                              (detailIdx - 1 + filtered.length) %
                              filtered.length;
                            setDetailItemId(filtered[prev].id);
                          }}
                          aria-label="上一部作品"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-900/12 bg-white/70 text-[var(--fg-secondary)] transition hover:border-sky-400 dark:border-sky-200/18 dark:bg-slate-900/60"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (detailIdx + 1) % filtered.length;
                            setDetailItemId(filtered[next].id);
                          }}
                          aria-label="下一部作品"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-900/12 bg-white/70 text-[var(--fg-secondary)] transition hover:border-sky-400 dark:border-sky-200/18 dark:bg-slate-900/60"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
