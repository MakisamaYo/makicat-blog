"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bookmark, BookOpen, ZoomIn } from "lucide-react";
import type { PostMeta } from "@/lib/content";
import { useImageZoom } from "./ImageZoomProvider";
import { useBookmarks } from "./BookmarkProvider";
import { CoverCarousel } from "./CoverCarousel";

export function PostCard({
  post,
  featured = false,
}: {
  post: PostMeta;
  featured?: boolean;
}) {
  const { openZoom } = useImageZoom();
  const { isBookmarked, toggleBookmark, openPreview } = useBookmarks();
  const bookmarked = isBookmarked(post.slug);
  const coverList =
    post.covers && post.covers.length > 0 ? post.covers : [post.cover];
  const [activeCover, setActiveCover] = useState(coverList[0]);
  const [shouldPrefetch, setShouldPrefetch] = useState(false);

  return (
    <Link
      href={`/posts/${post.slug}`}
      prefetch={shouldPrefetch ? true : false}
      onMouseEnter={() => setShouldPrefetch(true)}
      onFocus={() => setShouldPrefetch(true)}
      className={`group flex flex-col overflow-hidden rounded-3xl transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        featured
          ? "ice-glass-editorial hover:-translate-y-1 hover:border-sky-300/80 md:grid md:grid-cols-12 dark:hover:border-sky-300/45"
          : "ice-glass-interactive"
      }`}
    >
      {/* Cover Art (Clean Gallery Framing — minimal overlay, zero badge clutter) */}
      <div
        className={`relative overflow-hidden ${
          featured
            ? "aspect-[16/10] md:col-span-7 md:aspect-auto md:min-h-[340px]"
            : "aspect-[16/10]"
        }`}
      >
        <CoverCarousel
          covers={coverList}
          alt={post.title}
          intervalMs={5000}
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          onActiveChange={(src) => setActiveCover(src)}
        />
        <div className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-slate-950/38 via-transparent to-slate-950/12" />

        {/* Single Restrained Category Slate */}
        <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
          <span className="rounded-full border border-white/35 bg-slate-950/48 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/95 backdrop-blur-md">
            {post.category}
          </span>
          {featured && post.featured && (
            <span className="rounded-full border border-sky-200/45 bg-sky-500/72 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.14em] text-white backdrop-blur-md">
              FEATURED
            </span>
          )}
        </div>

        {/* Top-Right Quiet Controls: Silk Bookmark Ribbon + Zoom Lens */}
        <div className="absolute right-4 top-4 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleBookmark(post);
            }}
            aria-label={
              bookmarked
                ? `移出书签：《${post.title}》`
                : `夹入书签：《${post.title}》`
            }
            title={bookmarked ? "已夹入雪境书签夹（点击取消）" : "夹入雪境书签夹"}
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition duration-200 hover:scale-110 ${
              bookmarked
                ? "border-sky-200/80 bg-sky-500/85 text-white opacity-100"
                : "border-white/40 bg-slate-950/40 text-white/90 opacity-0 group-hover:opacity-100 hover:border-sky-300 hover:bg-sky-500/80 focus-visible:opacity-100"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${bookmarked ? "fill-white" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openZoom(activeCover || post.cover, post.title);
            }}
            aria-label={`放大查看《${post.title}》封面图`}
            title="点击缩放查看大图"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-slate-950/40 text-white/90 opacity-0 shadow-md backdrop-blur-md transition duration-200 group-hover:opacity-100 hover:scale-110 hover:border-sky-300 hover:bg-sky-500/80 focus-visible:opacity-100"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Editorial Monograph Typography Body */}
      <div
        className={`relative z-10 flex flex-1 flex-col justify-between ${
          featured ? "p-6 sm:p-8 md:col-span-5 md:p-9" : "p-5 sm:p-6"
        }`}
      >
        <div>
          {/* Clean Mono Issue Metadata */}
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-[var(--fg-muted)]">
            <span>{post.date.replace(/-/g, ".")}</span>
            <span aria-hidden="true" className="opacity-40">
              /
            </span>
            <span>{post.readingTime} MIN READ</span>
            {post.mood && featured && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className="font-sans text-[11px] text-sky-700/85 dark:text-sky-300/85">
                  {post.mood}
                </span>
              </>
            )}
          </div>

          <h3
            className={`mt-3 font-bold tracking-[-0.02em] text-[var(--fg-primary)] transition-colors duration-300 group-hover:text-sky-600 dark:group-hover:text-sky-300 ${
              featured
                ? "text-xl leading-[1.3] sm:text-2xl lg:text-[26px]"
                : "line-clamp-2 text-[17px] leading-[1.4]"
            }`}
          >
            {post.title}
          </h3>

          <p
            className={`mt-3 text-pretty text-sm leading-[1.75] text-[var(--fg-secondary)] ${
              featured ? "line-clamp-4" : "line-clamp-2"
            }`}
          >
            {post.summary}
          </p>
        </div>

        {/* Hairline Footer: Quiet Typographic Tags + Read Cue */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-sky-900/8 pt-3.5 dark:border-sky-200/10">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
            {post.tags.slice(0, featured ? 3 : 2).map((tag) => (
              <span
                key={tag}
                className="truncate text-[11px] font-medium text-[var(--fg-muted)] transition-colors group-hover:text-sky-700 dark:group-hover:text-sky-200"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openPreview(post);
              }}
              aria-label={`速览《${post.title}》目录与摘要`}
              title="实体书感目录速览"
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)] transition hover:bg-sky-500/12 hover:text-sky-700 dark:hover:text-sky-200"
            >
              <BookOpen className="h-3 w-3" />
              <span>速览</span>
            </button>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 transition-transform duration-300 group-hover:translate-x-0.5 dark:text-sky-300">
              <span>{featured ? "阅读全文" : "阅读"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
