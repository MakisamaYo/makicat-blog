import type { Metadata } from "next";
import { CalendarClock } from "lucide-react";
import { getActivityDateCountsAsync, getAllPostsAsync } from "@/lib/content";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "时光归档",
  description: "按时间轴回溯 Maki Cat の小破站的每一篇记录与成长足迹。",
};

export default async function ArchivePage() {
  const [posts, activity] = await Promise.all([
    getAllPostsAsync(),
    getActivityDateCountsAsync(),
  ]);

  return (
    <div className="space-y-8">
      <div className="ice-glass rounded-[2rem] p-7 sm:p-9">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
          <CalendarClock className="h-4 w-4" />
          <span>TIMELINE ARCHIVE</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
          冰晶时光轴
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">
          共计收藏 {posts.length} 篇长文，按年份凝结成时间结晶，支持关键词、年份与分类快速检索。
        </p>
      </div>

      <ActivityHeatmap
        dateCounts={activity.counts}
        totalRecords={activity.total}
      />

      <ArchiveExplorer posts={posts} />
    </div>
  );
}
