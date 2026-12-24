import type { Metadata } from "next";
import { getAllGalleryPhotosAsync } from "@/lib/content";
import { GalleryWall } from "@/components/GalleryWall";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "雪境相册",
  description: "Maki Cat の小破站的二次元插画、游戏巡礼与初雪日常视觉收藏馆。",
};

export default async function GalleryPage() {
  const photos = await getAllGalleryPhotosAsync();

  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="04"
        enTag="SNOWFIELD GALLERY // EXHIBITION"
        ghostWord="GALLERY"
        title="雪境相册"
        accentSuffix="· 视觉收藏馆"
        description="收藏喜欢的二次元插画、游戏名场面与初雪日常，支持 3D 实体相册翻阅、分类筛选与高清灯箱。"
        jpVertical="光影标本，静候初雪。"
        metrics={[
          { value: photos.length, label: "FRAMES" },
          {
            value: new Set(photos.map((p) => p.album)).size,
            label: "ALBUMS",
          },
        ]}
      />

      <GalleryWall photos={photos} />
    </div>
  );
}
