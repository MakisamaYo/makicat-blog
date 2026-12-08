"use client";

import { Film, Maximize2 } from "lucide-react";
import { useImageZoom } from "./ImageZoomProvider";

export function IceVideo({
  src,
  title = "雪境影像片段",
  poster,
  autoPlay = false,
}: {
  src: string;
  title?: string;
  poster?: string;
  autoPlay?: boolean;
}) {
  const { openZoom } = useImageZoom();

  return (
    <figure className="ice-glass-subtle my-6 overflow-hidden rounded-3xl">
      <div className="flex items-center justify-between border-b border-sky-300/25 px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-200">
          <Film className="h-3.5 w-3.5 text-sky-500" />
          {title}
        </span>
        <button
          type="button"
          onClick={() => openZoom(src, title)}
          className="inline-flex items-center gap-1 rounded-full border border-sky-300/40 bg-white/50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 transition hover:bg-sky-500/20 dark:bg-slate-900/45 dark:text-sky-200"
        >
          <Maximize2 className="h-3 w-3" />
          影院放大
        </button>
      </div>
      <video
        src={src}
        poster={poster}
        controls
        playsInline
        muted={autoPlay}
        autoPlay={autoPlay}
        loop={autoPlay}
        preload="metadata"
        className="max-h-[460px] w-full bg-slate-950/90 object-contain"
      />
    </figure>
  );
}
