import type { Metadata } from "next";
import { getActivityDateCountsAsync, getAllPostsAsync } from "@/lib/content";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";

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
      <EditorialPageHeader
        chapter="09"
        enTag="TIMELINE ARCHIVE // CHRONOLOGY"
        ghostWord="TIMELINE"
        title="冰晶时光轴"
        accentSuffix="· 归档"
        description="按时间轴回溯 Maki Cat の小破站的每一篇记录与成长足迹，支持关键词、年份与分类快速检索。"
        jpVertical="时光拾遗，岁岁长留。"
        metrics={[
          { value: posts.length, label: "POSTS" },
          { value: activity.total, label: "RECORDS" },
        ]}
      />

      <ActivityHeatmap
        dateCounts={activity.counts}
        totalRecords={activity.total}
      />

      <ArchiveExplorer posts={posts} />
    </div>
  );
}
