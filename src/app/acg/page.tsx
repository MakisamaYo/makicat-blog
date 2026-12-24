import type { Metadata } from "next";
import { getAllAcgItemsAsync } from "@/lib/content";
import { AcgShowcase } from "@/components/AcgShowcase";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "二次元角落",
  description: "我的追番进度、独立游戏手账与冬日原声歌单收藏。",
};

export default async function AcgPage() {
  const items = await getAllAcgItemsAsync();

  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="06"
        enTag="ACG SANCTUARY // CHRONICLE"
        ghostWord="SANCTUARY"
        title="番剧和游戏"
        accentSuffix="· 二次元角落"
        description="收藏那些陪我度过冬夜的动画、游戏与原声旋律。支持按状态与评分筛选，并可直达对应看番或官网入口。"
        jpVertical="番剧与游，热爱长明。"
        metrics={[
          { value: items.length, label: "WORKS" },
          {
            value: items.filter((i) => i.status === "completed").length,
            label: "FINISHED",
          },
        ]}
      />

      <AcgShowcase items={items} />
    </div>
  );
}
