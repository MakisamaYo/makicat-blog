"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Camera, Disc3, Pause, Play } from "lucide-react";
import type { BgmTrackItem, GalleryPhoto } from "@/lib/content";

interface HomeMediaBentoProps {
  tracks: BgmTrackItem[];
  photos: GalleryPhoto[];
}

export function HomeMediaBento({ tracks, photos }: HomeMediaBentoProps) {
  const [playing, setPlaying] = useState(false);
  const [activeTrackId, setActiveTrackId] = useState(tracks[0]?.id || "");

  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (
        e as CustomEvent<{ playing?: boolean; trackId?: string }>
      ).detail;
      if (!detail) return;
      if (typeof detail.playing === "boolean") setPlaying(detail.playing);
      if (detail.trackId) setActiveTrackId(detail.trackId);
    };
    window.addEventListener("yukilog:bgm-state", onState);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onState);
  }, []);

  const currentTrack =
    tracks.find((t) => t.id === activeTrackId) || tracks[0] || null;
  const featuredPhotos = photos.slice(0, 3);

  if (!currentTrack && featuredPhotos.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Disc3 className="h-4 w-4 text-sky-500" />
            <span>雪境声画展厅</span>
          </h2>
          <span className="hidden font-mono text-[10px] font-semibold tracking-[0.2em] text-[var(--fg-muted)] sm:inline">
            SOUND &amp; GALLERY // SHOWCASE
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/music"
            className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-sky-700 transition hover:border-sky-400 dark:text-sky-200"
          >
            音乐屋 <ArrowRight className="h-3 w-3" />
          </Link>
          <Link
            href="/gallery"
            className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-sky-700 transition hover:border-sky-400 dark:text-sky-200"
          >
            全部相册 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left (5 cols): Live Crystal Vinyl Direct Lounge Card */}
        {currentTrack && (
          <div className="ice-glass relative flex flex-col justify-between overflow-hidden rounded-[2rem] p-6 lg:col-span-5">
            <div className="flex items-center justify-between font-mono text-[10px] font-bold tracking-[0.2em] text-sky-700/85 dark:text-sky-300/85">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    playing
                      ? "animate-pulse bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.9)]"
                      : "bg-sky-500"
                  }`}
                />
                <span>{playing ? "NOW SPINNING" : "CRYSTAL VINYL"}</span>
              </span>
              <span className="text-[var(--fg-muted)]">
                {String(tracks.length).padStart(2, "0")} TRACKS
              </span>
            </div>

            <div className="my-5 flex items-center gap-5">
              {/* Mini Obsidian Black Vinyl Disc (spins smoothly when playing!) */}
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event("yukilog:bgm-toggle"))
                }
                aria-label={playing ? "暂停当前曲目" : "立即播放当前曲目"}
                className="group relative h-24 w-24 shrink-0 cursor-pointer rounded-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-1.5 shadow-xl shadow-slate-950/35 ring-2 ring-white/50 transition hover:scale-105 sm:h-28 sm:w-28 dark:ring-sky-300/30"
              >
                <div
                  style={{
                    animationPlayState: playing ? "running" : "paused",
                  }}
                  className="animate-spin-slow relative flex h-full w-full items-center justify-center rounded-full border border-white/10"
                >
                  <img
                    src={currentTrack.cover}
                    alt={currentTrack.title}
                    className="h-14 w-14 rounded-full border-2 border-white/80 object-cover sm:h-16 sm:w-16"
                  />
                  <span className="absolute h-3 w-3 rounded-full border-2 border-white bg-slate-900" />
                </div>
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/25 opacity-0 transition group-hover:opacity-100">
                  {playing ? (
                    <Pause className="h-6 w-6 text-white" />
                  ) : (
                    <Play className="h-6 w-6 translate-x-0.5 text-white" />
                  )}
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  {currentTrack.title}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-sky-600 dark:text-sky-300">
                  {currentTrack.artist}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new Event("yukilog:bgm-toggle"))
                    }
                    className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
                  >
                    {playing ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>{playing ? "暂停旋律" : "播放黑胶"}</span>
                  </button>
                  <Link
                    href="/music"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-900/12 bg-white/60 px-3 py-1.5 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/50"
                  >
                    <span>歌词 &amp; EQ</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-900/10 pt-3 font-mono text-[10px] text-[var(--fg-muted)] dark:border-sky-200/15">
              <span>LRC BILINGUAL SYNC · DSP EQ</span>
              <span className="text-sky-600 dark:text-sky-300">
                ALT+P 快捷键
              </span>
            </div>
          </div>
        )}

        {/* Right (7 cols): Curated 3-Frame Snowfield Gallery Exhibition Strip */}
        {featuredPhotos.length > 0 && (
          <div className="ice-glass flex flex-col justify-between rounded-[2rem] p-5 sm:p-6 lg:col-span-7">
            <div className="mb-3.5 flex items-center justify-between font-mono text-[10px] font-bold tracking-[0.2em] text-sky-700/85 dark:text-sky-300/85">
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-pink-400" />
                <span>CURATED GALLERY // EXHIBITION</span>
              </span>
              <span className="text-[var(--fg-muted)]">
                {String(photos.length).padStart(2, "0")} FRAMES
              </span>
            </div>

            <div className="grid grid-cols-12 gap-3">
              {/* Primary Showcase Artwork (7 cols) */}
              {featuredPhotos[0] && (
                <Link
                  href="/gallery"
                  className="group relative col-span-12 aspect-[16/10] overflow-hidden rounded-2xl border border-white/60 sm:col-span-7 sm:aspect-auto sm:min-h-[205px] dark:border-sky-200/20"
                >
                  <img
                    src={featuredPhotos[0].url}
                    alt={featuredPhotos[0].title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                    <span className="font-mono text-[9px] font-bold tracking-[0.18em] text-sky-200">
                      {featuredPhotos[0].album}
                    </span>
                    <p className="truncate text-sm font-bold">
                      {featuredPhotos[0].title}
                    </p>
                  </div>
                </Link>
              )}

              {/* Right 2 Stacked Artworks (5 cols) */}
              <div className="col-span-12 grid grid-cols-2 gap-3 sm:col-span-5 sm:grid-cols-1">
                {featuredPhotos.slice(1, 3).map((photo) => (
                  <Link
                    key={photo.id}
                    href="/gallery"
                    className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/60 sm:aspect-auto sm:h-[96px] dark:border-sky-200/20"
                  >
                    <img
                      src={photo.url}
                      alt={photo.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <p className="absolute bottom-2 left-2.5 right-2.5 truncate text-[11px] font-bold text-white">
                      {photo.title}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
