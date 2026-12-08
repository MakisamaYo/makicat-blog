import type { Metadata } from "next";
import Link from "next/link";
import { Feather, HeartHandshake } from "lucide-react";
import { getAllFriends } from "@/lib/content";
import { FriendsBoard } from "@/components/FriendsBoard";
import { GiscusComments } from "@/components/GiscusComments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "友链与留言板",
  description: "Maki Cat の小破站的冰晶友链墙与独立雪境留言板，欢迎来串门留足迹。",
};

export default function FriendsPage() {
  const friends = getAllFriends();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="ice-glass flex flex-col justify-between gap-4 rounded-[2rem] p-7 sm:flex-row sm:items-center sm:p-9">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
            <HeartHandshake className="h-4 w-4" />
            <span>FRIENDS & GUESTBOOK</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
            冰晶友链墙 & 留言板
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
            海内存知己，雪落共此时。欢迎在这里串门打卡、交换友链或留下一句冬日问候。
          </p>
        </div>

        <Link
          href="/studio?mode=manage"
          className="ice-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold"
        >
          <Feather className="h-4 w-4" />
          <span>管理友链</span>
        </Link>
      </div>

      <FriendsBoard friends={friends} />

      <GiscusComments term="guestbook" />
    </div>
  );
}
