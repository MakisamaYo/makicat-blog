import type { Metadata } from "next";
import { getAllAcgItemsAsync, getAllBgmTracksAsync } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import { MusicZone } from "@/components/MusicZone";
import { GiscusComments } from "@/components/GiscusComments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "冬日音乐屋",
  description:
    "Maki Cat の小破站的沉浸式冬日音乐专区，网易云风黑胶唱臂、居中滚动歌词与 60fps 真音频频谱，切页不断音。",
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
      <MusicZone tracks={tracks} ostHighlights={ostHighlights} />

      <GiscusComments term="music-room" />
    </div>
  );
}
