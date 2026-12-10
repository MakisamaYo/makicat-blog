import type { Metadata } from "next";
import { getAllAcgItemsAsync } from "@/lib/content";
import { AcgShowcase } from "@/components/AcgShowcase";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";
import { GameResetBanner } from "@/components/GameResetBanner";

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
        title="二次元角落"
        accentSuffix="· 番剧与游戏"
        description="收藏那些陪我度过冬夜的动画、游戏与原声旋律。按追番状态与评分整理，记录每一部心动作品。"
        jpVertical="愛する物語。"
        metrics={[
          { value: items.length, label: "WORKS" },
          {
            value: items.filter((i) => i.status === "completed").length,
            label: "FINISHED",
          },
        ]}
      />

      <GameResetBanner />

      <AcgShowcase items={items} />
    </div>
  );
}
