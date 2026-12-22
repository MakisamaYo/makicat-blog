import type { Metadata } from "next";
import { getAllFriendsAsync } from "@/lib/content";
import {
  GUESTBOOK_KEY,
  isCommentApproved,
  readMomentCommentsMapAsync,
} from "@/lib/moment-comments";
import { FriendsBoard } from "@/components/FriendsBoard";
import { SnowfieldGuestbook } from "@/components/SnowfieldGuestbook";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";
import { SnowfieldTicketCard } from "@/components/SnowfieldTicketCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "友链与留言板",
  description: "Maki Cat の小破站的冰晶友链墙与免登录原生雪境留言贴纸墙，欢迎来串门留足迹。",
};

export default async function FriendsPage() {
  const [friends, commentsMap] = await Promise.all([
    getAllFriendsAsync(),
    readMomentCommentsMapAsync(),
  ]);
  const initialNotes = Array.isArray(commentsMap[GUESTBOOK_KEY])
    ? commentsMap[GUESTBOOK_KEY].filter(isCommentApproved)
    : [];

  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="07"
        enTag="FRIENDS // SNOWFIELD GUESTBOOK"
        ghostWord="FRIENDS"
        title="冰晶友链墙"
        accentSuffix="& 留言板"
        description="海内存知己，雪落共此时。欢迎在这里串门打卡、交换友链，或在下方免登录雪境留言贴纸墙留下一句冬日问候。"
        jpVertical="雪の約束。"
        metrics={[
          { value: friends.length, label: "FRIENDS" },
          { value: initialNotes.length, label: "NOTES" },
        ]}
      />

      <FriendsBoard friends={friends} />

      <SnowfieldTicketCard />

      <SnowfieldGuestbook initialNotes={initialNotes} />
    </div>
  );
}
