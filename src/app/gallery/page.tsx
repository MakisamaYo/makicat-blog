import type { Metadata } from "next";
import { Camera } from "lucide-react";
import { getAllGalleryPhotosAsync } from "@/lib/content";
import { GalleryWall } from "@/components/GalleryWall";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "雪境相册",
  description: "Maki Cat の小破站的二次元插画、游戏巡礼与初雪日常视觉收藏馆。",
};

export default async function GalleryPage() {
  const photos = await getAllGalleryPhotosAsync();

  return (
    <div className="space-y-8">
      <div className="ice-glass relative overflow-hidden rounded-[2rem] p-7 sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
          <Camera className="h-4 w-4 text-pink-400" />
          <span>SNOWFIELD GALLERY</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
          雪境相册 · 视觉收藏馆
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">
          收藏喜欢的二次元插画、游戏名场面与初雪日常，共收录 {photos.length} 份光影定格。点击任意画面可开启沉浸式大图灯箱与键盘切图。
        </p>
      </div>

      <GalleryWall photos={photos} />
    </div>
  );
}
