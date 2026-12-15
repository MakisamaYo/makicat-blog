"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarHeart,
  ChevronDown,
  ChevronRight,
  CloudSnow,
  Film,
  Image as ImageIcon,
  ListTree,
  MapPin,
  MessageCircle,
  Play,
  Search,
  Snowflake,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import type { MomentItem } from "@/lib/content";
import type { MomentComment, MomentCommentsMap } from "@/lib/moment-comments";
import { siteConfig } from "@/lib/site-config";
import { detectMediaKind, getOptimizedImageUrl } from "@/lib/media";
import { CrystalLikeButton } from "./CrystalLikeButton";
import { InteractiveAvatar } from "./InteractiveAvatar";
import { useImageZoom } from "./ImageZoomProvider";
import { MomentComments } from "./MomentComments";

function MomentMediaTile({
  src,
  mood,
  priority = false,
  onOpen,
}: {
  src: string;
  mood: string;
  priority?: boolean;
  onOpen: () => void;
}) {
  const kind = detectMediaKind(src);
  const thumbSrc = kind === "image" ? getOptimizedImageUrl(src, 960, 82) : src;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [thumbSrc]);

  if (kind === "video") {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="播放视频片段"
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-sky-300/45 bg-slate-950/90 text-left shadow-md"
        onMouseEnter={(e) => {
          const vid = e.currentTarget.querySelector("video");
          if (vid) void vid.play().catch(() => {});
        }}
        onMouseLeave={(e) => {
          const vid = e.currentTarget.querySelector("video");
          if (vid) {
            vid.pause();
          }
        }}
      >
        <video
          src={src}
          muted
          loop
          playsInline
          preload="metadata"
          className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
        <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/45 bg-sky-500/80 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white backdrop-blur-md">
          <Film className="h-3 w-3" />
          VIDEO
        </span>
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-slate-900/45 text-white shadow-[0_0_24px_rgba(56,189,248,0.6)] backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:bg-sky-500/80">
            <Play className="ml-0.5 h-5 w-5 fill-white" />
          </span>
        </span>
        <span className="pointer-events-none absolute bottom-2 right-2.5 rounded-full bg-slate-900/60 px-2 py-0.5 text-[10px] text-sky-100 opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
          悬停预览 · 点击影院播放
        </span>
      </button>
    );
  }

  const isGif = kind === "gif";

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={isGif ? `放大查看动态图 ${mood}` : `放大查看配图 ${mood}`}
      className="group relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-2xl border border-white/50 bg-sky-100/55 text-left dark:border-sky-300/20 dark:bg-slate-800/55"
    >
      {/* Frosted Ice Shimmer Skeleton While Loading */}
      {!loaded && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sky-100/80 via-white/85 to-indigo-100/75 dark:from-slate-800/85 dark:via-slate-900/75 dark:to-sky-950/80"
        >
          <Snowflake className="h-5 w-5 animate-spin-slow text-sky-400/70" />
        </span>
      )}
      <img
        ref={imgRef}
        src={thumbSrc}
        alt={isGif ? "动态图配图" : "瞬间配图"}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-105 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
      {isGif && (
        <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/55 bg-gradient-to-r from-sky-500/85 to-indigo-500/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white shadow backdrop-blur-md">
          <Sparkles className="h-2.5 w-2.5" />
          GIF 动态
        </span>
      )}
      <span className="pointer-events-none absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-slate-900/45 text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100">
        <ZoomIn className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

function formatMonthLabel(dateStr: string) {
  const ym = dateStr.slice(0, 7);
  const [y, m] = ym.split("-");
  if (!y || !m) return ym || "近期";
  return `${y}年${Number(m)}月`;
}

function formatShortDay(dateStr: string) {
  const md = dateStr.slice(5, 10);
  return md || dateStr;
}

export function MomentsFeed({
  moments,
  initialComments = {},
}: {
  moments: MomentItem[];
  initialComments?: MomentCommentsMap;
}) {
  const { openZoom } = useImageZoom();

  const [keyword, setKeyword] = useState("");
  const [selectedMood, setSelectedMood] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [mediaOnly, setMediaOnly] = useState(false);
  const [activeId, setActiveId] = useState<string>(moments[0]?.id || "");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});
  const [commentsMap, setCommentsMap] = useState<MomentCommentsMap>(initialComments);
  const [openCommentIds, setOpenCommentIds] = useState<Record<string, boolean>>(() => {
    // Auto-expand cards that already have comments
    const init: Record<string, boolean> = {};
    for (const [mid, list] of Object.entries(initialComments)) {
      if (Array.isArray(list) && list.length > 0) init[mid] = true;
    }
    return init;
  });

  const toggleCommentsDrawer = (id: string) => {
    setOpenCommentIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateCommentsForMoment = (id: string, nextList: MomentComment[]) => {
    setCommentsMap((prev) => ({ ...prev, [id]: nextList }));
  };

  // Extract moods & tags for quick directory filtering
  const moods = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of moments) {
      if (m.mood) map.set(m.mood, (map.get(m.mood) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [moments]);

  const tags = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of moments) {
      for (const t of m.tags || []) {
        map.set(t, (map.get(t) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [moments]);

  const mediaCount = useMemo(
    () => moments.filter((m) => m.images && m.images.length > 0).length,
    [moments]
  );

  // Group all moments by month for the directory timeline tree
  const monthTree = useMemo(() => {
    const map = new Map<string, MomentItem[]>();
    for (const m of moments) {
      const ym = m.date.slice(0, 7) || "近期";
      const list = map.get(ym) || [];
      list.push(m);
      map.set(ym, list);
    }
    return Array.from(map.entries()).map(([ym, items]) => ({
      ym,
      label: formatMonthLabel(ym),
      items,
    }));
  }, [moments]);

  // Filtered moments list
  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return moments.filter((m) => {
      if (mediaOnly && (!m.images || m.images.length === 0)) return false;
      if (selectedMood && m.mood !== selectedMood) return false;
      if (selectedTag && !(m.tags || []).includes(selectedTag)) return false;
      if (
        q &&
        !m.content.toLowerCase().includes(q) &&
        !m.mood.toLowerCase().includes(q) &&
        !(m.location || "").toLowerCase().includes(q) &&
        !(m.tags || []).some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [moments, keyword, selectedMood, selectedTag, mediaOnly]);

  // ScrollSpy to highlight active moment in the directory
  useEffect(() => {
    if (filtered.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          const id = visible[0].target.getAttribute("data-moment-id");
          if (id) setActiveId(id);
        }
      },
      { rootMargin: "-96px 0px -55% 0px", threshold: 0.1 }
    );

    filtered.forEach((m) => {
      const el = document.getElementById(`moment-${m.id}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [filtered]);

  // Smoothly scroll to & highlight targeted moment when arriving from Polaroid wall (/moments#moment-<id>)
  useEffect(() => {
    const focusHashMoment = () => {
      const hash = window.location.hash || "";
      if (!hash.startsWith("#moment-")) return;
      const targetId = decodeURIComponent(hash.slice("#moment-".length));
      if (!targetId) return;
      window.setTimeout(() => {
        const el = document.getElementById(`moment-${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          setActiveId(targetId);
          setHighlightId(targetId);
          window.setTimeout(() => {
            setHighlightId((prev) => (prev === targetId ? null : prev));
          }, 2600);
        }
      }, 120);
    };

    focusHashMoment();
    window.addEventListener("hashchange", focusHashMoment);
    return () => window.removeEventListener("hashchange", focusHashMoment);
  }, []);

  const hasFilters = Boolean(keyword || selectedMood || selectedTag || mediaOnly);

  const resetFilters = () => {
    setKeyword("");
    setSelectedMood("");
    setSelectedTag("");
    setMediaOnly(false);
  };

  const scrollToMoment = (id: string) => {
    const isVisibleNow = filtered.some((m) => m.id === id);
    const doScroll = () => {
      const el = document.getElementById(`moment-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setActiveId(id);
        setHighlightId(id);
        window.setTimeout(() => {
          setHighlightId((prev) => (prev === id ? null : prev));
        }, 1600);
      }
    };

    if (!isVisibleNow) {
      resetFilters();
      window.setTimeout(doScroll, 80);
    } else {
      doScroll();
    }
    setMobileTocOpen(false);
  };

  const toggleMonth = (ym: string) => {
    setOpenMonths((prev) => ({ ...prev, [ym]: !(prev[ym] ?? true) }));
  };

  const renderDirectorySidebar = () => (
    <div className="space-y-3">
      {/* Main Timeline Directory Card */}
      <div className="ice-glass relative overflow-hidden rounded-[1.85rem] p-4">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-sky-300 to-pink-300"
        />

        <div className="mb-3 flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--fg-primary)]">
            <ListTree className="h-4 w-4 text-cyan-500" />
            <span>🌸 碎碎念目录</span>
          </div>
          <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
            {moments.length} 条
          </span>
        </div>

        {/* Mini Search & Media Filter */}
        <div className="mb-3 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sky-500" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜碎碎念关键词..."
              className="w-full rounded-xl border border-sky-300/35 bg-white/55 py-1.5 pl-8 pr-3 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMediaOnly(false)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                !mediaOnly
                  ? "bg-sky-500 text-white shadow-sm"
                  : "ice-pill text-sky-700 hover:border-sky-400 dark:text-sky-200"
              }`}
            >
              全部 ({moments.length})
            </button>
            <button
              type="button"
              onClick={() => setMediaOnly((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                mediaOnly
                  ? "bg-gradient-to-r from-sky-500 to-pink-400 text-white shadow-sm"
                  : "ice-pill text-sky-700 hover:border-pink-300 dark:text-sky-200"
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              含图/视频 ({mediaCount})
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto inline-flex items-center gap-0.5 text-[11px] text-sky-600 hover:underline dark:text-sky-300"
              >
                <X className="h-3 w-3" />
                重置
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Month Timeline Tree */}
        <div className="max-h-[196px] space-y-2 overflow-y-auto pr-1">
          {monthTree.map((group) => {
            const isOpen = openMonths[group.ym] ?? true;
            return (
              <div
                key={group.ym}
                className="rounded-2xl border border-sky-300/25 bg-white/35 p-2 dark:bg-slate-900/35"
              >
                <button
                  type="button"
                  onClick={() => toggleMonth(group.ym)}
                  className="flex w-full items-center justify-between rounded-xl px-1.5 py-1 text-left text-xs font-bold text-[var(--fg-primary)] transition hover:bg-sky-500/10"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-sky-500" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-sky-500" />
                    )}
                    <CalendarHeart className="h-3.5 w-3.5 text-pink-400" />
                    <span>{group.label}</span>
                  </span>
                  <span className="rounded-full bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
                    {group.items.length}
                  </span>
                </button>

                {isOpen && (
                  <ul className="mt-1.5 space-y-1 border-l border-sky-300/35 pl-2.5">
                    {group.items.map((m) => {
                      const isActive = activeId === m.id;
                      const hasMedia = Boolean(m.images && m.images.length > 0);
                      const hasVideo =
                        hasMedia &&
                        m.images!.some((src) => detectMediaKind(src) === "video");
                      return (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => scrollToMoment(m.id)}
                            className={`flex w-full items-start gap-1.5 rounded-xl px-2 py-1.5 text-left text-xs transition ${
                              isActive
                                ? "bg-gradient-to-r from-sky-500/18 via-cyan-400/14 to-pink-400/12 font-semibold text-sky-700 dark:text-sky-200"
                                : "text-[var(--fg-secondary)] hover:bg-sky-500/10 hover:text-[var(--fg-primary)]"
                            }`}
                          >
                            <span className="mt-[1px] shrink-0 font-mono text-[10px] text-sky-500/85">
                              {formatShortDay(m.date)}
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                              {m.content}
                            </span>
                            {hasMedia && (
                              <span
                                className="mt-0.5 shrink-0 text-pink-400"
                                title={hasVideo ? "含视频" : "含配图/GIF"}
                              >
                                {hasVideo ? (
                                  <Film className="h-3 w-3" />
                                ) : (
                                  <ImageIcon className="h-3 w-3" />
                                )}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mood & Tag Filter Card */}
      {(moods.length > 0 || tags.length > 0) && (
        <div className="ice-glass space-y-2.5 rounded-[1.85rem] p-3.5">
          {moods.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-extrabold text-[var(--fg-primary)]">
                🫧 按心情筛选
              </div>
              <div className="flex flex-wrap gap-1.5">
                {moods.map((mood) => {
                  const active = selectedMood === mood.name;
                  return (
                    <button
                      key={mood.name}
                      type="button"
                      onClick={() => setSelectedMood(active ? "" : mood.name)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        active
                          ? "bg-gradient-to-r from-sky-500 to-pink-400 text-white shadow-sm"
                          : "ice-pill text-sky-700 hover:border-pink-300 dark:text-sky-200"
                      }`}
                    >
                      {mood.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tags.length > 0 && (
            <div className="border-t border-sky-300/20 pt-2">
              <div className="mb-1.5 text-xs font-extrabold text-[var(--fg-primary)]">
                🏷️ 热门标签
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tags.slice(0, 8).map((t) => {
                  const active = selectedTag === t.name;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setSelectedTag(active ? "" : t.name)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        active
                          ? "bg-sky-500 text-white shadow-sm"
                          : "ice-pill text-sky-700 hover:border-sky-400 dark:text-sky-200"
                      }`}
                    >
                      #{t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Mobile Collapsible Directory Toggle */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTocOpen((v) => !v)}
          className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold text-[var(--fg-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            <ListTree className="h-4 w-4 text-cyan-500" />
            <span>🌸 展开碎碎念目录与心情筛选（共 {moments.length} 条）</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-sky-500 transition-transform ${
              mobileTocOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {mobileTocOpen && <div className="mt-3">{renderDirectorySidebar()}</div>}
      </div>

      {/* Main Feed + Desktop Right Sticky Directory */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div className="space-y-5">
          {filtered.length === 0 ? (
            <div className="ice-glass rounded-3xl py-16 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-sky-400" />
              <p className="text-sm text-[var(--fg-muted)]">
                ❄️ 没有找到符合条件的碎碎念呢，点右侧「重置」看看全部动态吧～
              </p>
            </div>
          ) : (
            filtered.map((m, momentIdx) => {
              const isHighlighted = highlightId === m.id;
              return (
                <article
                  key={m.id}
                  id={`moment-${m.id}`}
                  data-moment-id={m.id}
                  className={`ice-glass-interactive scroll-mt-24 rounded-3xl p-5 transition-all duration-500 sm:p-6 ${
                    isHighlighted
                      ? "ring-2 ring-pink-400/80 ring-offset-2 ring-offset-transparent shadow-[0_0_32px_rgba(244,114,182,0.35)]"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <InteractiveAvatar size="sm" showTooltip={false} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[var(--fg-primary)]">
                            {siteConfig.author.name}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedMood((prev) =>
                                prev === m.mood ? "" : m.mood
                              )
                            }
                            title="点击按此心情筛选"
                            className="ice-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-sky-700 transition hover:border-pink-300 dark:text-sky-200"
                          >
                            {m.mood}
                          </button>
                        </div>
                        <time className="font-mono text-xs text-[var(--fg-muted)]">
                          {m.date}
                        </time>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--fg-primary)] sm:text-[15px]">
                        {m.content}
                      </p>

                      {m.images && m.images.length > 0 && (
                        <div
                          className={`mt-4 grid gap-3 ${
                            m.images.length === 1
                              ? "max-w-lg grid-cols-1"
                              : "grid-cols-1 sm:grid-cols-2"
                          }`}
                        >
                          {m.images.map((src, idx) => (
                            <MomentMediaTile
                              key={idx}
                              src={src}
                              mood={m.mood}
                              priority={momentIdx < 2}
                              onOpen={() => openZoom(src, `${m.mood} · 瞬间影像`)}
                            />
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sky-300/20 pt-3.5">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)]">
                          {m.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-sky-500" />
                              {m.location}
                            </span>
                          )}
                          {m.weather && (
                            <span className="inline-flex items-center gap-1">
                              <CloudSnow className="h-3.5 w-3.5 text-cyan-500" />
                              {m.weather}
                            </span>
                          )}
                          <div className="flex flex-wrap gap-1.5">
                            {m.tags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  setSelectedTag((prev) =>
                                    prev === tag ? "" : tag
                                  )
                                }
                                className="text-[11px] font-medium text-sky-600 hover:underline dark:text-sky-300"
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCommentsDrawer(m.id)}
                            aria-expanded={Boolean(openCommentIds[m.id])}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              openCommentIds[m.id]
                                ? "border-pink-300/70 bg-gradient-to-r from-sky-500/18 to-pink-400/18 text-sky-700 dark:text-sky-200"
                                : "border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/40 dark:hover:text-sky-300"
                            }`}
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-sky-500" />
                            <span>
                              评论{(commentsMap[m.id]?.length || 0) > 0 ? ` ${commentsMap[m.id].length}` : ""}
                            </span>
                          </button>

                          <CrystalLikeButton
                            itemKey={`moment:${m.id}`}
                            initialCount={m.likes}
                            compact
                          />
                        </div>
                      </div>

                      {openCommentIds[m.id] && (
                        <MomentComments
                          momentId={m.id}
                          comments={commentsMap[m.id] || []}
                          onCommentsChange={(nextList) =>
                            updateCommentsForMoment(m.id, nextList)
                          }
                        />
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Desktop Right Sticky Directory */}
        <aside className="sticky top-24 hidden lg:block">
          {renderDirectorySidebar()}
        </aside>
      </div>
    </div>
  );
}
