"use client";

import { useMemo, useState } from "react";
import { Gamepad2, Headphones, Sparkles, Star, Tv } from "lucide-react";
import type { AcgItem } from "@/lib/content";
import { HolographicCard } from "./HolographicCard";
import { CrystalImage } from "./CrystalImage";

const KIND_TABS = [
  { id: "all", label: "全部收藏", icon: Sparkles },
  { id: "anime", label: "追番动画", icon: Tv },
  { id: "game", label: "游戏手账", icon: Gamepad2 },
  { id: "music", label: "私藏歌单", icon: Headphones },
] as const;

const STATUS_LABEL: Record<AcgItem["status"], string> = {
  watching: "进行中",
  completed: "已完结 / 通关",
  wishlist: "心愿单",
};

export function AcgShowcase({ items }: { items: AcgItem[] }) {
  const [kind, setKind] = useState<(typeof KIND_TABS)[number]["id"]>("all");
  const [status, setStatus] = useState<"all" | AcgItem["status"]>("all");

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (kind !== "all" && item.kind !== kind) return false;
      if (status !== "all" && item.status !== status) return false;
      return true;
    });
  }, [items, kind, status]);

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="ice-glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {KIND_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = kind === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKind(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "ice-btn-primary"
                    : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "watching", "completed"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                status === s
                  ? "bg-sky-500/20 text-sky-700 dark:text-sky-200"
                  : "text-[var(--fg-muted)] hover:bg-white/40 dark:hover:bg-sky-400/10"
              }`}
            >
              {s === "all" ? "全部状态" : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {/* ACG Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item, idx) => (
          <HolographicCard key={item.id} maxTilt={4} className="rounded-3xl">
            <article className="ice-glass-interactive flex h-full flex-col rounded-3xl">
            <div className="relative aspect-[16/10] overflow-hidden">
              <CrystalImage
                src={item.cover}
                alt={item.title}
                thumbWidth={640}
                quality={82}
                priority={idx < 3}
                zoomable
                className="h-full w-full object-cover transition duration-700 hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />

              <span className="absolute left-3.5 top-3.5 rounded-full border border-white/45 bg-sky-500/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                {STATUS_LABEL[item.status]}
              </span>

              <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-white/45 bg-slate-900/65 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300 backdrop-blur-md">
                <Star className="h-3 w-3 fill-amber-300" />
                {item.rating.toFixed(1)}
              </span>

              <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                <h2 className="text-base font-bold leading-snug">
                  {item.title}
                </h2>
                {item.originalTitle && (
                  <p className="truncate text-[11px] text-sky-200/90">
                    {item.originalTitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
                  <span>进度：{item.progress}</span>
                  <span className="font-mono text-sky-600 dark:text-sky-300">
                    {item.progressPercent}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sky-200/55 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-indigo-400"
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>
                <p className="mt-3.5 text-xs leading-relaxed text-[var(--fg-secondary)] sm:text-sm">
                  {item.comment}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 pt-2">
                {item.tags.map((t) => (
                  <span
                    key={t}
                    className="ice-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-200"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
            </article>
          </HolographicCard>
        ))}
      </div>
    </div>
  );
}
