import type { Metadata } from "next";
import Link from "next/link";
import { Feather, Tv } from "lucide-react";
import { getAllAcgItems } from "@/lib/content";
import { AcgShowcase } from "@/components/AcgShowcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "二次元角落",
  description: "我的追番进度、独立游戏手账与冬日原声歌单收藏。",
};

export default function AcgPage() {
  const items = getAllAcgItems();

  return (
    <div className="space-y-8">
      <div className="ice-glass flex flex-col justify-between gap-4 rounded-[2rem] p-7 sm:flex-row sm:items-center sm:p-9">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <Tv className="h-4 w-4" />
            <span>ACG SANCTUARY</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--fg-primary)]">
            二次元角落 · 番剧与游戏手账
          </h1>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">
            收藏那些陪我度过冬夜的动画、游戏与原声旋律。点击右下角冰晶黑胶还可开启冬日氛围 BGM。
          </p>
        </div>

        <Link
          href="/studio?mode=acg"
          className="ice-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold"
        >
          <Feather className="h-4 w-4" />
          <span>录入 / 管理 ACG</span>
        </Link>
      </div>

      <AcgShowcase items={items} />
    </div>
  );
}
