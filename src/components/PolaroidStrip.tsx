"use client";

import { Camera, Film, Sparkles } from "lucide-react";
import { detectMediaKind } from "@/lib/media";
import { useImageZoom } from "./ImageZoomProvider";

export interface PolaroidPhoto {
  src: string;
  caption: string;
  date: string;
}

const TILTS = ["-rotate-2", "rotate-2", "-rotate-1", "rotate-1"];

export function PolaroidStrip({ photos }: { photos: PolaroidPhoto[] }) {
  const { openZoom } = useImageZoom();

  if (photos.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
          <Camera className="h-4 w-4 text-sky-500" />
          <span>冬日拍立得光影墙</span>
        </h2>
        <span className="ice-glass-subtle hidden rounded-full px-3 py-1 text-[11px] text-[var(--fg-muted)] sm:inline-block">
          ✨ 悬停摆正 · 点击放大或影院播放
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {photos.slice(0, 4).map((photo, idx) => {
          const kind = detectMediaKind(photo.src);
          return (
            <button
              key={`${photo.src}-${idx}`}
              type="button"
              onClick={() => openZoom(photo.src, photo.caption)}
              className={`group relative cursor-pointer rounded-2xl border border-white/85 bg-white/80 p-2.5 pb-4 text-left shadow-xl shadow-sky-500/15 backdrop-blur-xl transition-all duration-300 ease-out hover:z-10 hover:rotate-0 hover:-translate-y-2 hover:scale-[1.03] hover:border-sky-300 hover:shadow-sky-400/35 dark:border-sky-300/30 dark:bg-slate-900/75 ${
                TILTS[idx % TILTS.length]
              }`}
            >
              {/* Cute frost tape accent at top center */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-1/2 h-3.5 w-12 -translate-x-1/2 rounded-sm bg-sky-300/55 backdrop-blur-md dark:bg-sky-400/35"
              />

              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-950/15">
                {kind === "video" ? (
                  <video
                    src={photo.src}
                    muted
                    loop
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )}

                {kind === "video" && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-sky-500/85 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
                    <Film className="h-2.5 w-2.5" />
                    CLIP
                  </span>
                )}
                {kind === "gif" && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-indigo-500/85 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
                    <Sparkles className="h-2.5 w-2.5" />
                    GIF
                  </span>
                )}
              </div>

              <div className="mt-2.5 px-1">
                <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                  {photo.caption}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                  {photo.date}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
