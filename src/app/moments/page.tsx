import type { Metadata } from "next";
import Link from "next/link";
import { Feather, Sparkles } from "lucide-react";
import { getAllMoments } from "@/lib/content";
import { readMomentCommentsMapAsync } from "@/lib/moment-comments";
import { MomentsFeed } from "@/components/MomentsFeed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "生活碎碎念",
  description: "记录每一刻的日常碎片、冬日天气、咖啡与灵感瞬间。",
};

export default async function MomentsPage() {
  const moments = getAllMoments();
  const initialComments = await readMomentCommentsMapAsync();

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="ice-glass flex flex-col justify-between gap-4 rounded-[2rem] p-7 sm:flex-row sm:items-center sm:p-9">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
            <Sparkles className="h-4 w-4" />
            <span>LIFE MOMENTS</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
            生活碎碎念
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
            比长文章更轻盈的瞬间墙，随时记录散步、热饮、代码与小确幸。
          </p>
        </div>

        <Link
          href="/studio?mode=moment"
          className="ice-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold"
        >
          <Feather className="h-4 w-4" />
          <span>发一条动态</span>
        </Link>
      </div>

      <MomentsFeed moments={moments} initialComments={initialComments} />
    </div>
  );
}
