import type { Metadata } from "next";
import { getAllFriendsAsync } from "@/lib/content";
import { FriendsBoard, SiteExchangeCard } from "@/components/FriendsBoard";
import { FriendApplyForm } from "@/components/FriendApplyForm";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "冰晶友链墙",
  description:
    "Maki Cat の小破站的冰晶友链墙与自助友链申请入口，按友链格式提交，站长审核通过即刻上架。",
};

export default async function FriendsPage() {
  const friends = await getAllFriendsAsync();

  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="08"
        enTag="FRIENDS // SNOWFIELD LINKS"
        ghostWord="FRIENDS"
        title="冰晶友链墙"
        accentSuffix="& 友链交换"
        description="海内存知己，雪落共此时。上方展示同频共振的冰晶友链墙，下方支持按友链格式自助提交申请（通过即直接上架），也欢迎复制本站名片互换友链。"
        jpVertical="雪境之约，以友为邻。"
        metrics={[
          { value: friends.length, label: "FRIENDS" },
          { value: "OPEN", label: "APPLY" },
        ]}
      />

      <FriendsBoard friends={friends} />

      <FriendApplyForm />

      <SiteExchangeCard />
    </div>
  );
}
