import type { Metadata } from "next";
import { getAllFriendsAsync } from "@/lib/content";
import { FriendsBoard } from "@/components/FriendsBoard";
import { GiscusComments } from "@/components/GiscusComments";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";
import { SnowfieldTicketCard } from "@/components/SnowfieldTicketCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "友链与留言板",
  description: "Maki Cat の小破站的冰晶友链墙与独立雪境留言板，欢迎来串门留足迹。",
};

export default async function FriendsPage() {
  const friends = await getAllFriendsAsync();

  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="07"
        enTag="FRIENDS // SNOWFIELD GUESTBOOK"
        ghostWord="FRIENDS"
        title="冰晶友链墙"
        accentSuffix="& 留言板"
        description="海内存知己，雪落共此时。欢迎在这里串门打卡、交换友链，或在下方雪境留言板留下一句冬日问候。"
        jpVertical="雪の約束。"
        metrics={[{ value: friends.length, label: "FRIENDS" }]}
      />

      <FriendsBoard friends={friends} />

      <SnowfieldTicketCard />

      <GiscusComments term="guestbook" />
    </div>
  );
}
