"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Filter,
  FolderHeart,
  ListTree,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { PostMeta } from "@/lib/content";
import { PostCard } from "./PostCard";
import { BookmarkDrawerButton } from "./BookmarkProvider";

export function PostsExplorer({
  posts,
  categories,
  tags,
  initialCategory = "全部",
  initialTag = "",
}: {
  posts: PostMeta[];
  categories: { name: string; count: number }[];
  tags: { name: string; count: number }[];
  initialCategory?: string;
  initialTag?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedTag, setSelectedTag] = useState(initialTag);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [keyword, setKeyword] = useState("");
  const [tagsExpanded, setTagsExpanded] = useState(Boolean(initialTag));
  const [activeSlug, setActiveSlug] = useState<string>(posts[0]?.slug || "");
  const [highlightSlug, setHighlightSlug] = useState<string | null>(null);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  // Track expanded folders in the directory tree (all open by default)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    categories.forEach((c) => {
      init[c.name] = true;
    });
    return init;
  });

  // Group all posts by category for the directory tree
  const categoryTree = useMemo(() => {
    const map = new Map<string, PostMeta[]>();
    for (const p of posts) {
      const list = map.get(p.category) || [];
      list.push(p);
      map.set(p.category, list);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      items,
    }));
  }, [posts]);

  // Extract distinct YYYY-MM months
  const months = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of posts) {
      const m = p.date.slice(0, 7);
      map.set(m, (map.get(m) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [posts]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedCategory !== "全部" && p.category !== selectedCategory) {
        return false;
      }
      if (selectedTag && !p.tags.includes(selectedTag)) {
        return false;
      }
      if (selectedMonth && !p.date.startsWith(selectedMonth)) {
        return false;
      }
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.summary.toLowerCase().includes(q) &&
        !p.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [posts, selectedCategory, selectedTag, selectedMonth, keyword]);

  // ScrollSpy to highlight whichever post card is currently in view
  useEffect(() => {
    if (filtered.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          const slug = visible[0].target.getAttribute("data-post-slug");
          if (slug) setActiveSlug(slug);
        }
      },
      { rootMargin: "-96px 0px -55% 0px", threshold: 0.1 }
    );

    filtered.forEach((p) => {
      const el = document.getElementById(`post-${p.slug}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [filtered]);

  const scrollToPost = (slug: string) => {
    const isCurrentlyVisible = filtered.some((p) => p.slug === slug);
    const doScroll = () => {
      const el = document.getElementById(`post-${slug}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setActiveSlug(slug);
        setHighlightSlug(slug);
        window.setTimeout(() => {
          setHighlightSlug((prev) => (prev === slug ? null : prev));
        }, 1600);
      }
    };

    if (!isCurrentlyVisible) {
      setSelectedCategory("全部");
      setSelectedTag("");
      setSelectedMonth("");
      setKeyword("");
      window.setTimeout(doScroll, 80);
    } else {
      doScroll();
    }
    setMobileTocOpen(false);
  };

  const toggleGroup = (name: string) => {
    setOpenGroups((prev) => ({ ...prev, [name]: !(prev[name] ?? true) }));
  };

  const hasFilters =
    Boolean(selectedTag) ||
    selectedCategory !== "全部" ||
    Boolean(selectedMonth) ||
    Boolean(keyword);

  const resetFilters = () => {
    setSelectedCategory("全部");
    setSelectedTag("");
    setSelectedMonth("");
    setKeyword("");
  };

  const renderDirectoryContent = () => (
    <div className="space-y-4">
      {/* Category Tree */}
      <div className="ice-glass relative overflow-hidden rounded-[1.85rem] p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        <div className="mb-3 flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--fg-primary)]">
            <ListTree className="h-4 w-4 text-sky-500" />
            <span>🐾 冰晶文章目录</span>
          </div>
          <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
            {posts.length} 篇
          </span>
        </div>

        <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
          {categoryTree.map((group) => {
            const isOpen = openGroups[group.name] ?? true;
            const isCatSelected = selectedCategory === group.name;

            return (
              <div
                key={group.name}
                className="rounded-2xl border border-sky-300/25 bg-white/35 p-2 dark:bg-slate-900/35"
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.name)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left text-xs font-bold text-[var(--fg-primary)] transition hover:bg-sky-500/10"
                  >
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                    )}
                    <FolderHeart className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                    <span className="truncate">{group.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategory(isCatSelected ? "全部" : group.name)
                    }
                    title={`筛选「${group.name}」分类`}
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                      isCatSelected
                        ? "bg-sky-500 text-white"
                        : "bg-sky-500/12 text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                    }`}
                  >
                    {group.items.length}
                  </button>
                </div>

                {isOpen && (
                  <ul className="mt-1.5 space-y-1 border-l border-sky-300/35 pl-2.5">
                    {group.items.map((post, idx) => {
                      const isActive = activeSlug === post.slug;
                      return (
                        <li key={post.slug} className="group/item flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => scrollToPost(post.slug)}
                            className={`flex min-w-0 flex-1 items-start gap-1.5 rounded-xl px-2 py-1.5 text-left text-xs transition ${
                              isActive
                                ? "bg-gradient-to-r from-sky-500/18 via-cyan-400/14 to-pink-400/12 font-semibold text-sky-700 dark:text-sky-200"
                                : "text-[var(--fg-secondary)] hover:bg-sky-500/10 hover:text-[var(--fg-primary)]"
                            }`}
                          >
                            <span className="mt-[1px] shrink-0 font-mono text-[10px] text-sky-500/80">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="line-clamp-2 leading-snug">
                              {post.title}
                            </span>
                          </button>
                          <Link
                            href={`/posts/${post.slug}`}
                            title="直接阅读全文"
                            aria-label={`直接阅读 ${post.title}`}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] opacity-65 transition hover:bg-sky-500/15 hover:text-sky-600 hover:opacity-100 dark:hover:text-sky-300"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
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

      {/* Month Quick Jump Card */}
      {months.length > 0 && (
        <div className="ice-glass rounded-[1.85rem] p-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-[var(--fg-primary)]">
            <Calendar className="h-3.5 w-3.5 text-cyan-500" />
            <span>🗓️ 按月份速览</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {months.map((m) => {
              const active = selectedMonth === m.month;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setSelectedMonth(active ? "" : m.month)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                    active
                      ? "bg-gradient-to-r from-sky-500 to-cyan-400 text-white shadow-sm"
                      : "ice-pill text-sky-700 hover:border-sky-400 dark:text-sky-200"
                  }`}
                >
                  {m.month} · {m.count}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Frosted Filter Bar */}
      <div className="ice-glass space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("全部")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === "全部"
                  ? "ice-btn-primary"
                  : "border border-sky-300/40 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/40"
              }`}
            >
              全部 ({posts.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat.name
                    ? "ice-btn-primary"
                    : "border border-sky-300/40 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/40"
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>

          <div className="flex w-full items-center gap-3 sm:w-auto">
            <div className="relative flex-1 sm:w-60 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-500" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="筛选标题或关键词..."
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 py-2 pl-9 pr-3 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>
            <div className="shrink-0 rounded-2xl border border-sky-300/40 bg-white/55 px-3 py-2 dark:bg-slate-900/45">
              <BookmarkDrawerButton />
            </div>
          </div>
        </div>

        {/* Collapsible Tags Drawer (clean 1-line collapsed by default) */}
        <div className="border-t border-sky-300/25 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTagsExpanded((v) => !v)}
                aria-expanded={tagsExpanded}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/40 bg-white/55 px-3 py-1 text-xs font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-700 dark:bg-slate-900/45 dark:hover:text-sky-200"
              >
                <Filter className="h-3.5 w-3.5 text-sky-500" />
                <span>标签筛选</span>
                <span className="rounded-full bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                  {tags.length}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    tagsExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>

              {selectedTag && (
                <button
                  type="button"
                  onClick={() => setSelectedTag("")}
                  title="点击清除当前标签"
                  className="inline-flex items-center gap-1 rounded-full bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-sky-600"
                >
                  <span># {selectedTag}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!tagsExpanded && tags.length > 0 && (
                <span className="hidden text-[11px] text-[var(--fg-muted)] sm:inline">
                  点击展开 {tags.length} 个主题标签
                </span>
              )}
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline dark:text-sky-300"
                >
                  <X className="h-3.5 w-3.5" />
                  重置筛选
                </button>
              )}
            </div>
          </div>

          {tagsExpanded && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {tags.map((t) => {
                const active = selectedTag === t.name;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setSelectedTag(active ? "" : t.name)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-sky-500 text-white shadow-sm"
                        : "ice-pill text-sky-700 hover:border-sky-400 dark:text-sky-200"
                    }`}
                  >
                    # {t.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Collapsible Directory Toggle */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTocOpen((v) => !v)}
          className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold text-[var(--fg-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-sky-500" />
            <span>🐾 展开冰晶文章目录（共 {posts.length} 篇）</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-sky-500 transition-transform ${
              mobileTocOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {mobileTocOpen && <div className="mt-3">{renderDirectoryContent()}</div>}
      </div>

      {/* Main Content + Right Sticky Directory */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_276px] lg:items-start">
        <div>
          {filtered.length === 0 ? (
            <div className="ice-glass rounded-3xl py-16 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-sky-400" />
              <p className="text-sm text-[var(--fg-muted)]">
                ❄️ 暂无符合条件的博客文章，试试切换其他分类或关键词吧。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {filtered.map((post) => {
                const isHighlighted = highlightSlug === post.slug;
                return (
                  <div
                    key={post.slug}
                    id={`post-${post.slug}`}
                    data-post-slug={post.slug}
                    className={`scroll-mt-24 rounded-3xl transition-all duration-500 ${
                      isHighlighted
                        ? "ring-2 ring-pink-400/80 ring-offset-2 ring-offset-transparent shadow-[0_0_32px_rgba(244,114,182,0.35)]"
                        : ""
                    }`}
                  >
                    <PostCard post={post} />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Right Sticky Directory Sidebar */}
        <aside className="sticky top-24 hidden lg:block">
          {renderDirectoryContent()}
        </aside>
      </div>
    </div>
  );
}
