import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  FileText,
  Sparkles,
} from "lucide-react";
import {
  getAllPostsAsync,
  getPostBySlugAsync,
} from "@/lib/content";
import { renderMdxContent } from "@/lib/mdx";
import { ReadingProgressBar } from "@/components/ReadingProgressBar";
import { TableOfContents } from "@/components/TableOfContents";
import { CrystalLikeButton } from "@/components/CrystalLikeButton";
import { PostViewBadge } from "@/components/PostViewBadge";
import { FishTreatButton } from "@/components/FishTreatButton";
import { PostBookmarkButton } from "@/components/BookmarkProvider";
import {
  isCommentApproved,
  readMomentCommentsMapAsync,
} from "@/lib/moment-comments";
import { PostCommentsSection } from "@/components/PostCommentsSection";
import { CoverCarousel } from "@/components/CoverCarousel";
import { ArticleReadingShell } from "@/components/ArticleReadingShell";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlugAsync(slug);
  if (!post) return { title: "文章未找到" };
  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      publishedTime: post.date,
      images: [post.cover],
    },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, allPosts, commentsMap] = await Promise.all([
    getPostBySlugAsync(slug),
    getAllPostsAsync(),
    readMomentCommentsMapAsync(),
  ]);
  if (!post) notFound();

  const mdxBody = await renderMdxContent(post.content);
  const idx = allPosts.findIndex((p) => p.slug === post.slug);
  const prevPost = idx < allPosts.length - 1 ? allPosts[idx + 1] : null;
  const nextPost = idx > 0 ? allPosts[idx - 1] : null;
  const threadKey = `post-${post.slug}`.replace(/[^a-zA-Z0-9_-]/g, "");
  const initialComments = Array.isArray(commentsMap[threadKey])
    ? commentsMap[threadKey].filter(isCommentApproved)
    : [];

  return (
    <>
      <ReadingProgressBar />

      <div className="space-y-8">
        <Link
          href="/posts"
          className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/40 bg-white/50 px-3.5 py-1.5 text-xs font-medium text-[var(--fg-secondary)] backdrop-blur-md transition hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/45 dark:hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回文章列表
        </Link>

        <header className="ice-glass overflow-hidden rounded-[2rem]">
          <div className="relative h-56 w-full sm:h-72">
            <CoverCarousel
              covers={post.covers?.length ? post.covers : [post.cover]}
              alt={post.title}
              intervalMs={5000}
              zoomable
              indicatorPositionClass="top-4 right-4"
            />
            <div className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 z-10 text-white sm:bottom-7 sm:left-8 sm:right-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/45 bg-sky-500/75 px-3 py-0.5 text-xs font-semibold backdrop-blur-md">
                  {post.category}
                </span>
                {post.mood && (
                  <span className="rounded-full border border-white/30 bg-slate-900/50 px-3 py-0.5 text-xs backdrop-blur-md">
                    {post.mood}
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-4xl">
                {post.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-[var(--fg-secondary)] sm:px-8">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-sky-500" />
                {post.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-500" />
                预计阅读 {post.readingTime} 分钟
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-indigo-500" />
                约 {post.wordCount} 字
              </span>
              <PostViewBadge slug={post.slug} />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/posts?tag=${encodeURIComponent(tag)}`}
                  className="ice-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-200"
                >
                  # {tag}
                </Link>
              ))}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <ArticleReadingShell
              footer={
                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-sky-300/30 pt-7 sm:flex-row">
                  <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                    <Sparkles className="h-4 w-4 text-sky-500" />
                    <span>如果这篇冬日记录带给你一点共鸣，欢迎留下一片冰晶</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <PostBookmarkButton post={post} />
                    <FishTreatButton slug={post.slug} />
                    <CrystalLikeButton itemKey={`post:${post.slug}`} />
                  </div>
                </div>
              }
            >
              {mdxBody}
            </ArticleReadingShell>

            <nav className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {prevPost ? (
                <Link
                  href={`/posts/${prevPost.slug}`}
                  className="ice-glass-interactive rounded-2xl p-4"
                >
                  <span className="flex items-center gap-1 text-[11px] text-[var(--fg-muted)]">
                    <ArrowLeft className="h-3 w-3" /> 上一篇
                  </span>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-[var(--fg-primary)]">
                    {prevPost.title}
                  </p>
                </Link>
              ) : (
                <div />
              )}

              {nextPost && (
                <Link
                  href={`/posts/${nextPost.slug}`}
                  className="ice-glass-interactive rounded-2xl p-4 text-right"
                >
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)]">
                    下一篇 <ArrowRight className="h-3 w-3" />
                  </span>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-[var(--fg-primary)]">
                    {nextPost.title}
                  </p>
                </Link>
              )}
            </nav>

            <PostCommentsSection
              slug={post.slug}
              postTitle={post.title}
              initialComments={initialComments}
            />
          </div>

          <div className="hidden lg:col-span-3 lg:block">
            <TableOfContents headings={post.headings} />
          </div>
        </div>
      </div>
    </>
  );
}
