import type { Metadata } from "next";
import { getAllMomentsAsync } from "@/lib/content";
import {
  filterApprovedCommentsMap,
  readMomentCommentsMapAsync,
} from "@/lib/moment-comments";
import { MomentsFeed } from "@/components/MomentsFeed";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "生活碎碎念",
  description: "记录每一刻的日常碎片、冬日天气、咖啡与灵感瞬间。",
};

export default async function MomentsPage() {
  const [moments, initialComments] = await Promise.all([
    getAllMomentsAsync(),
    readMomentCommentsMapAsync(),
  ]);

  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="03"
        enTag="LIFE MOMENTS // FRAGMENTS"
        ghostWord="MOMENTS"
        title="生活碎碎念"
        accentSuffix="· 瞬间"
        description="比长文章更轻盈的瞬间墙，随时记录散步、热饮、代码与小确幸，欢迎点开评论区贴贴留言。"
        jpVertical="日常碎片，星霜记录。"
        metrics={[
          { value: moments.length, label: "MOMENTS" },
          {
            value: moments.filter((m) => (m.images?.length ?? 0) > 0).length,
            label: "MEDIA",
          },
        ]}
      />

      <MomentsFeed
        moments={moments}
        initialComments={filterApprovedCommentsMap(initialComments)}
      />
    </div>
  );
}
