"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Camera, Film, Sparkles } from "lucide-react";
import { detectMediaKind } from "@/lib/media";
import { CoverCarousel } from "./CoverCarousel";

export interface PolaroidPhoto {
  momentId: string;
  media: string[];
  caption: string;
  mood?: string;
  date: string;
}

const TILTS = ["-rotate-2", "rotate-2", "-rotate-1", "rotate-1"];

function PolaroidMomentCard({
  photo,
  idx,
}: {
  photo: PolaroidPhoto;
  idx: number;
}) {
  const [activeSrc, setActiveSrc] = useState(photo.media[0] || "");
  const kind = detectMediaKind(activeSrc || photo.media[0] || "");

  return (
    <Link
      href={`/moments#moment-${photo.momentId}`}
      className={`group relative block cursor-pointer rounded-2xl border border-white/85 bg-white/80 p-2.5 pb-4 text-left shadow-xl shadow-sky-500/15 backdrop-blur-xl transition-all duration-300 ease-out hover:z-10 hover:rotate-0 hover:-translate-y-2 hover:scale-[1.03] hover:border-sky-300 hover:shadow-sky-400/35 dark:border-sky-300/30 dark:bg-slate-900/75 ${
        TILTS[idx % TILTS.length]
      }`}
    >
      {/* Cute frost tape accent at top center */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-1/2 h-3.5 w-12 -translate-x-1/2 rounded-sm bg-sky-300/55 backdrop-blur-md dark:bg-sky-400/35"
      />

      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sky-100/50 dark:bg-slate-800/55">
        <CoverCarousel
          covers={photo.media}
          alt={photo.caption}
          intervalMs={5000 + idx * 650}
          compact
          thumbWidth={640}
          indicatorPositionClass="bottom-2 right-2"
          imgClassName="transition duration-500 group-hover:scale-105"
          onActiveChange={(src) => setActiveSrc(src)}
        />

        {kind === "video" && (
          <span className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-sky-500/85 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
            <Film className="h-2.5 w-2.5" />
            CLIP
          </span>
        )}
        {kind === "gif" && (
          <span className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-indigo-500/85 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
            <Sparkles className="h-2.5 w-2.5" />
            GIF
          </span>
        )}

        {/* Hover jump hint */}
        <span className="pointer-events-none absolute right-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full border border-white/45 bg-slate-950/50 px-2 py-0.5 text-[9px] font-semibold text-white opacity-0 backdrop-blur-md transition duration-300 group-hover:opacity-100">
          <span>直达碎碎念</span>
          <ArrowUpRight className="h-2.5 w-2.5" />
        </span>
      </div>

      <div className="mt-2.5 px-1">
        <p className="truncate text-xs font-bold text-[var(--fg-primary)] transition group-hover:text-sky-600 dark:group-hover:text-sky-300">
          {photo.caption}
        </p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] text-[var(--fg-muted)]">
            {photo.date}
          </p>
          {photo.mood && (
            <span className="truncate rounded-full bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 dark:text-sky-300">
              {photo.mood}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function PolaroidStrip({
  photos,
  hideHeader = false,
}: {
  photos: PolaroidPhoto[];
  hideHeader?: boolean;
}) {
  if (photos.length === 0) return null;

  return (
    <section className="space-y-4">
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Camera className="h-4 w-4 text-sky-500" />
            <span>冬日拍立得光影墙</span>
          </h2>
          <Link
            href="/moments"
            className="ice-glass-subtle hidden items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-[var(--fg-muted)] transition hover:border-sky-400 hover:text-sky-600 sm:inline-flex dark:hover:text-sky-300"
          >
            <span>✨ 一框一碎碎念 · 多图缓显切换 · 点击直达</span>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {photos.slice(0, 4).map((photo, idx) => (
          <PolaroidMomentCard key={photo.momentId} photo={photo} idx={idx} />
        ))}
      </div>
    </section>
  );
}
