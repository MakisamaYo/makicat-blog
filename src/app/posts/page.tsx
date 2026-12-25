import type { Metadata } from "next";
import {
  getAllCategoriesAsync,
  getAllPostsAsync,
  getAllTagsAsync,
} from "@/lib/content";
import { PostsExplorer } from "@/components/PostsExplorer";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "文章和项目",
  description: "浏览 Maki Cat の小破站的所有技术文章、开源项目与生活随笔。",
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
      <EditorialPageHeader
        chapter="02"
        enTag="ARTICLES & PROJECTS // MDX ARCHIVE"
        ghostWord="PROJECTS"
        title="雪境档案馆"
        accentSuffix="· 文章和项目"
        description="收录原创技术文章、开源项目实践与架构笔记，均由云端后端与 MDX 驱动，支持 Shiki 语法高亮、多封面雪霜轮播、目录导航与全文检索。"
        jpVertical="文字凝晶，落雪成章。"
        metrics={[
          { value: posts.length, label: "ITEMS" },
          { value: categories.length, label: "TOPICS" },
        ]}
      />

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
