"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar, FolderHeart, Search, Snowflake, Sparkles, X } from "lucide-react";
import type { PostMeta } from "@/lib/content";

export function ArchiveExplorer({ posts }: { posts: PostMeta[] }) {
  const [keyword, setKeyword] = useState("");
  const [selectedYear, setSelectedYear] = useState("全部");
  const [selectedCategory, setSelectedCategory] = useState("全部");

  const years = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      const y = post.date.slice(0, 4) || "2026";
      map.set(y, (map.get(y) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => Number(b.year) - Number(a.year));
  }, [posts]);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      map.set(post.category, (map.get(post.category) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return posts.filter((post) => {
      const year = post.date.slice(0, 4) || "2026";
      if (selectedYear !== "全部" && year !== selectedYear) return false;
      if (selectedCategory !== "全部" && post.category !== selectedCategory) return false;
      if (
        q &&
        !post.title.toLowerCase().includes(q) &&
        !post.summary.toLowerCase().includes(q) &&
        !post.date.toLowerCase().includes(q) &&
        !post.category.toLowerCase().includes(q) &&
        !post.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [posts, keyword, selectedYear, selectedCategory]);

  const grouped = useMemo(() => {
    const acc: Record<string, PostMeta[]> = {};
    for (const post of filteredPosts) {
      const year = post.date.slice(0, 4) || "2026";
      if (!acc[year]) acc[year] = [];
      acc[year].push(post);
    }
    return acc;
  }, [filteredPosts]);

  const visibleYears = useMemo(
    () => Object.keys(grouped).sort((a, b) => Number(b) - Number(a)),
    [grouped]
  );

  const hasFilter =
    Boolean(keyword.trim()) ||
    selectedYear !== "全部" ||
    selectedCategory !== "全部";

  const resetAll = () => {
    setKeyword("");
    setSelectedYear("全部");
    setSelectedCategory("全部");
  };

  return (
    <div className="space-y-6">
      {/* Cute Frosted Search & Filter Bar */}
      <div className="ice-glass relative overflow-hidden rounded-[2rem] p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-500" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索归档标题、摘要、标签或日期（如 2026-12）..."
              aria-label="搜索归档文章"
              className="w-full rounded-2xl border border-sky-300/45 bg-white/60 py-2.5 pl-10 pr-9 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword("")}
                aria-label="清空搜索词"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--fg-muted)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <span className="ice-pill rounded-full px-3 py-1 font-mono text-xs font-semibold text-sky-700 dark:text-sky-200">
              匹配 {filteredPosts.length} / {posts.length} 篇
            </span>
            {hasFilter && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 rounded-full bg-pink-500/12 px-3 py-1 text-xs font-semibold text-pink-600 transition hover:bg-pink-500/20 dark:text-pink-300"
              >
                <X className="h-3.5 w-3.5" />
                重置
              </button>
            )}
          </div>
        </div>

        {/* Year & Category Quick Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sky-300/25 pt-3.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg-muted)]">
            <Calendar className="h-3.5 w-3.5 text-sky-500" />
            年份：
          </span>
          <button
            type="button"
            onClick={() => setSelectedYear("全部")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              selectedYear === "全部"
                ? "ice-btn-primary"
                : "ice-pill text-sky-700 hover:border-sky-400 dark:text-sky-200"
            }`}
          >
            全部
          </button>
          {years.map((y) => (
            <button
              key={y.year}
              type="button"
              onClick={() =>
                setSelectedYear(selectedYear === y.year ? "全部" : y.year)
              }
              className={`rounded-full px-3 py-1 font-mono text-xs font-semibold transition ${
                selectedYear === y.year
                  ? "ice-btn-primary"
                  : "ice-pill text-sky-700 hover:border-sky-400 dark:text-sky-200"
              }`}
            >
              {y.year} ({y.count})
            </button>
          ))}

          <span className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg-muted)]">
            <FolderHeart className="h-3.5 w-3.5 text-pink-400" />
            分类：
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory("全部")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              selectedCategory === "全部"
                ? "bg-gradient-to-r from-sky-500 to-pink-400 text-white shadow-sm"
                : "ice-pill text-sky-700 hover:border-pink-300 dark:text-sky-200"
            }`}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() =>
                setSelectedCategory(
                  selectedCategory === cat.name ? "全部" : cat.name
                )
              }
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedCategory === cat.name
                  ? "bg-gradient-to-r from-sky-500 to-pink-400 text-white shadow-sm"
                  : "ice-pill text-sky-700 hover:border-pink-300 dark:text-sky-200"
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Filtered Timeline */}
      {visibleYears.length === 0 ? (
        <div className="ice-glass rounded-[2rem] py-16 text-center">
          <Sparkles className="mx-auto mb-2 h-6 w-6 text-pink-400" />
          <p className="text-sm font-medium text-[var(--fg-secondary)]">
            ❄️ 没有找到与 “{keyword || selectedCategory}” 相关的时光记录呢 🐾
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="ice-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
          >
            查看全部归档
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleYears.map((year) => (
            <section key={year} className="ice-glass rounded-[2rem] p-6 sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-md shadow-sky-400/30">
                  <Snowflake className="h-4 w-4" />
                </span>
                <h2 className="font-mono text-2xl font-extrabold text-[var(--fg-primary)]">
                  {year}
                </h2>
                <span className="ice-pill rounded-full px-3 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-200">
                  {grouped[year].length} 篇
                </span>
              </div>

              <div className="relative space-y-4 border-l-2 border-sky-400/35 pl-6">
                {grouped[year].map((post) => (
                  <Link
                    key={post.slug}
                    href={`/posts/${post.slug}`}
                    className="group relative block rounded-2xl border border-sky-300/25 bg-white/40 p-4 transition hover:border-sky-400/60 hover:bg-sky-500/10 dark:bg-slate-900/35"
                  >
                    <span className="absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2 border-white bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.8)] dark:border-slate-900" />
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[var(--fg-primary)] transition group-hover:text-sky-600 dark:group-hover:text-sky-300">
                          {post.title}
                        </h3>
                        <span className="rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-200">
                          {post.category}
                        </span>
                      </div>
                      <time className="shrink-0 font-mono text-xs text-[var(--fg-muted)]">
                        {post.date}
                      </time>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                      {post.summary}
                    </p>
                    {post.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {post.tags.slice(0, 4).map((t) => (
                          <span
                            key={t}
                            className="text-[10px] font-medium text-sky-600/85 dark:text-sky-300/85"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
