import type { Metadata } from "next";
import { Music2 } from "lucide-react";
import { getAllAcgItemsAsync, getAllBgmTracksAsync } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import { MusicZone } from "@/components/MusicZone";
import { GiscusComments } from "@/components/GiscusComments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "冬日音乐屋",
  description:
    "Maki Cat の小破站的沉浸式冬日音乐专区，支持云端真音频与冰晶八音盒实时播放，切页不断音。",
};

export default async function MusicPage() {
  const [fromStore, allAcg] = await Promise.all([
    getAllBgmTracksAsync(),
    getAllAcgItemsAsync(),
  ]);

  const tracks =
    fromStore.length > 0
      ? fromStore
      : siteConfig.bgmPlaylist.map((t) => ({
          ...t,
          scale: [...t.scale],
          chords: t.chords.map((c) => [...c]),
        }));

  const ostHighlights = allAcg.filter(
    (item) =>
      item.kind === "music" ||
      item.tags.some((t) => /配乐|音乐|OST|钢琴/i.test(t))
  );

  return (
    <div className="space-y-8">
      <div className="ice-glass relative overflow-hidden rounded-[2rem] p-7 sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
          <Music2 className="h-4 w-4 text-pink-400" />
          <span>CRYSTAL MUSIC ROOM</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
          冬日音乐屋 · 雪境听歌室
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">
          戴上耳机，在旋转的冰晶黑胶里聆听二次元配乐与冬夜八音盒。这里的播放状态与右下角全局播放器实时同步，切换其他页面也不会中断旋律。
        </p>
      </div>

      <MusicZone tracks={tracks} ostHighlights={ostHighlights} />

      <GiscusComments term="music-room" />
    </div>
  );
}
