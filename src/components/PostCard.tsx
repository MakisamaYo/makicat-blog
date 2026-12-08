"use client";

import Link from "next/link";
import { useState } from "react";
import { Calendar, Clock, Sparkles, ZoomIn } from "lucide-react";
import type { PostMeta } from "@/lib/content";
import { useImageZoom } from "./ImageZoomProvider";
import { CoverCarousel } from "./CoverCarousel";

export function PostCard({
  post,
  featured = false,
}: {
  post: PostMeta;
  featured?: boolean;
}) {
  const { openZoom } = useImageZoom();
  const coverList =
    post.covers && post.covers.length > 0 ? post.covers : [post.cover];
  const [activeCover, setActiveCover] = useState(coverList[0]);

  return (
    <Link
      href={`/posts/${post.slug}`}
      className={`ice-glass-interactive group flex flex-col rounded-3xl ${
        featured ? "md:grid md:grid-cols-12" : ""
      }`}
    >
      {/* Cover Art (Static if 1 cover, 5s smooth carousel if 2+ covers) */}
      <div
        className={`relative overflow-hidden ${
          featured
            ? "aspect-[16/10] md:col-span-6 md:aspect-auto md:min-h-[290px]"
            : "aspect-[16/9]"
        }`}
      >
        <CoverCarousel
          covers={coverList}
          alt={post.title}
          intervalMs={5000}
          imgClassName="group-hover:scale-105"
          onActiveChange={(src) => setActiveCover(src)}
        />
        <div className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />

        <div className="absolute left-3.5 top-3.5 z-10 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/50 bg-sky-500/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
            {post.category}
          </span>
          {post.featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/45 bg-indigo-500/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              置顶精选
            </span>
          )}
        </div>

        {/* Click-to-zoom button for active cover image */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openZoom(activeCover || post.cover, post.title);
          }}
          aria-label={`放大查看《${post.title}》封面图`}
          title="点击缩放查看大图"
          className="absolute right-3.5 top-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-slate-900/45 text-white opacity-85 shadow-md backdrop-blur-md transition duration-200 hover:scale-110 hover:border-sky-300 hover:bg-sky-500/75 hover:opacity-100"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        {post.mood && (
          <span className="absolute bottom-3 left-3.5 z-10 rounded-full border border-white/30 bg-slate-900/50 px-2.5 py-0.5 text-[11px] text-sky-100 backdrop-blur-md">
            {post.mood}
          </span>
        )}
      </div>

      {/* Card Body */}
      <div
        className={`flex flex-1 flex-col justify-between p-5 sm:p-6 ${
          featured ? "md:col-span-6 md:p-7" : ""
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-sky-500" />
              {post.date}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-cyan-500" />
              约 {post.readingTime} 分钟阅读
            </span>
          </div>

          <h3
            className={`mt-2.5 font-bold tracking-tight text-[var(--fg-primary)] transition group-hover:text-sky-600 dark:group-hover:text-sky-300 ${
              featured ? "text-xl sm:text-2xl" : "line-clamp-2 text-lg"
            }`}
          >
            {post.title}
          </h3>

          <p
            className={`mt-2.5 text-sm leading-relaxed text-[var(--fg-secondary)] ${
              featured ? "line-clamp-3" : "line-clamp-2"
            }`}
          >
            {post.summary}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-2">
          {post.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="ice-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-200"
            >
              # {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
