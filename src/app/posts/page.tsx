import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import {
  getAllCategoriesAsync,
  getAllPostsAsync,
  getAllTagsAsync,
} from "@/lib/content";
import { PostsExplorer } from "@/components/PostsExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "文章档案馆",
  description: "浏览 Maki Cat の小破站的所有生活随笔、架构设计与二次元专栏文章。",
};

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string }>;
}) {
  const [params, posts, categories, tags] = await Promise.all([
    searchParams,
    getAllPostsAsync(),
    getAllCategoriesAsync(),
    getAllTagsAsync(),
  ]);

  return (
    <div className="space-y-8">
      <div className="ice-glass rounded-[2rem] p-7 sm:p-9">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
          <BookOpen className="h-4 w-4" />
          <span>ARTICLES ARCHIVE</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
          雪境文章馆
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">
          所有文章均由云端后端与 MDX 驱动，支持代码高亮、多封面雪霜轮播、目录导航与全文检索。
        </p>
      </div>

      <PostsExplorer
        posts={posts}
        categories={categories}
        tags={tags}
        initialCategory={params.category || "全部"}
        initialTag={params.tag || ""}
      />
    </div>
  );
}
