"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Disc3,
  Headphones,
  Music2,
  Pause,
  Play,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Snowflake,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AcgItem, BgmTrackItem } from "@/lib/content";

interface SyncedPlaybackState {
  playing: boolean;
  trackId: string;
  trackIndex: number;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  isRealAudio: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MusicZone({
  tracks,
  ostHighlights,
}: {
  tracks: BgmTrackItem[];
  ostHighlights: AcgItem[];
}) {
  const [filter, setFilter] = useState<"all" | "audio" | "synth">("all");
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SyncedPlaybackState>({
    playing: false,
    trackId: tracks[0]?.id || "",
    trackIndex: 0,
    currentTime: 0,
    duration: 0,
    volume: 0.45,
    muted: false,
    isRealAudio: Boolean(tracks[0]?.audioUrl?.trim()),
  });

  // Subscribe to global BgmPlayer state so playback never duplicates & stays alive across pages
  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<SyncedPlaybackState>).detail;
      if (detail) setState(detail);
    };
    window.addEventListener("yukilog:bgm-state", onState);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onState);
  }, []);

  const currentTrack = useMemo(() => {
    const byId = tracks.find((t) => t.id === state.trackId);
    if (byId) return byId;
    return tracks[state.trackIndex % Math.max(tracks.length, 1)] || tracks[0];
  }, [tracks, state.trackId, state.trackIndex]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      const hasAudio = Boolean(t.audioUrl?.trim());
      if (filter === "audio" && !hasAudio) return false;
      if (filter === "synth" && hasAudio) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
      );
    });
  }, [tracks, filter, query]);

  const selectTrack = (track: BgmTrackItem, autoPlay?: boolean) => {
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-select", {
        detail: { id: track.id, autoPlay },
      })
    );
  };

  const togglePlay = () => {
    window.dispatchEvent(new Event("yukilog:bgm-toggle"));
  };

  const playPrev = () => {
    window.dispatchEvent(new Event("yukilog:bgm-prev"));
  };

  const playNext = () => {
    window.dispatchEvent(new Event("yukilog:bgm-next"));
  };

  const playRandom = () => {
    if (tracks.length <= 1) {
      togglePlay();
      return;
    }
    const candidates = tracks.filter((t) => t.id !== currentTrack?.id);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) selectTrack(pick, true);
  };

  const audioCount = tracks.filter((t) => Boolean(t.audioUrl?.trim())).length;
  const synthCount = tracks.length - audioCount;

  return (
    <div className="space-y-8">
      {/* Hero Crystal Vinyl Stage */}
      {currentTrack && (
        <section className="ice-glass-strong relative overflow-hidden rounded-[2rem] border border-white/65 p-6 shadow-[0_24px_70px_-20px_rgba(14,165,233,0.36)] sm:p-9 dark:border-sky-300/25">
          {/* Pastel Ribbon */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-pink-400/18 blur-3xl"
          />

          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Spinning Frosted Vinyl Turntable */}
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
                {/* Outer Aurora Glow Halo */}
                <div
                  aria-hidden="true"
                  className={`absolute -inset-3 rounded-full bg-gradient-to-tr from-sky-400/45 via-cyan-300/35 to-pink-400/45 blur-xl transition-opacity duration-500 ${
                    state.playing ? "opacity-95" : "opacity-45"
                  }`}
                />

                {/* Frosted Vinyl Grooves */}
                <div
                  className={`relative flex h-full w-full items-center justify-center rounded-full border-4 border-white/80 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 p-5 shadow-2xl dark:border-sky-300/50 ${
                    state.playing ? "animate-spin-slow" : ""
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2.5 rounded-full border border-white/12"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 rounded-full border border-white/10"
                  />

                  {/* Center Cover Medallion */}
                  <div className="relative h-32 w-32 overflow-hidden rounded-full border-[3px] border-white/90 shadow-lg sm:h-36 sm:w-36">
                    <img
                      src={currentTrack.cover}
                      alt={currentTrack.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-gradient-to-br from-sky-400 to-pink-400 shadow" />
                  </div>
                </div>

                {/* Floating Crystal Status Pill */}
                <span className="ice-pill absolute -bottom-2 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold text-sky-700 shadow-md dark:text-sky-200">
                  <Disc3
                    className={`h-3.5 w-3.5 text-sky-500 ${
                      state.playing ? "animate-spin" : ""
                    }`}
                  />
                  <span>{state.playing ? "正在播放中 ✨" : "点击下方开始聆听"}</span>
                </span>
              </div>
            </div>

            {/* Right Playback Controls & Pastel Visualizer */}
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="ice-pill inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-200">
                  {state.isRealAudio ? (
                    <>
                      <Music2 className="h-3.5 w-3.5 text-pink-400" />
                      <span>云端真实音频</span>
                    </>
                  ) : (
                    <>
                      <Snowflake className="h-3.5 w-3.5 text-sky-500" />
                      <span>冰晶八音盒实时合成</span>
                    </>
                  )}
                </span>
                <span className="rounded-full bg-pink-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-600 dark:text-pink-300">
                  切页不断音 · 全局同步
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-3xl">
                  {currentTrack.title}
                </h2>
                <p className="mt-1 flex items-center gap-2 text-sm font-medium text-sky-600 dark:text-sky-300">
                  <Headphones className="h-4 w-4" />
                  <span>{currentTrack.artist}</span>
                  {currentTrack.duration && (
                    <span className="font-mono text-xs text-[var(--fg-muted)]">
                      · {currentTrack.duration}
                    </span>
                  )}
                </p>
              </div>

              {/* Pastel Animated Crystal Bars */}
              <div
                aria-hidden="true"
                className="flex h-12 items-end gap-1 rounded-2xl border border-sky-300/30 bg-white/45 px-3.5 py-2 dark:bg-slate-950/40"
              >
                {Array.from({ length: 28 }).map((_, i) => {
                  const baseH = 22 + ((i * 37) % 68);
                  return (
                    <span
                      key={i}
                      style={{
                        height: state.playing ? `${baseH}%` : "22%",
                        animationDelay: `${(i % 7) * 90}ms`,
                      }}
                      className={`flex-1 rounded-full transition-all duration-300 ${
                        i % 4 === 0
                          ? "bg-gradient-to-t from-sky-500 via-cyan-300 to-pink-400"
                          : "bg-gradient-to-t from-sky-500 via-cyan-300 to-indigo-300"
                      } ${state.playing ? "animate-pulse opacity-95" : "opacity-35"}`}
                    />
                  );
                })}
              </div>

              {/* Seek Bar for Real Cloud Audio Tracks */}
              {state.isRealAudio && (
                <div className="space-y-1">
                  <input
                    type="range"
                    min={0}
                    max={state.duration || 100}
                    step={0.5}
                    value={state.currentTime}
                    onChange={(e) =>
                      window.dispatchEvent(
                        new CustomEvent("yukilog:bgm-seek", {
                          detail: { time: Number(e.target.value) },
                        })
                      )
                    }
                    aria-label="音频播放进度"
                    className="h-1.5 w-full cursor-pointer accent-sky-500"
                  />
                  <div className="flex justify-between font-mono text-[11px] text-[var(--fg-muted)]">
                    <span>{formatTime(state.currentTime)}</span>
                    <span>
                      {state.duration
                        ? formatTime(state.duration)
                        : currentTrack.duration || "--:--"}
                    </span>
                  </div>
                </div>
              )}

              {/* Control Deck */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={playPrev}
                    aria-label="上一首"
                    className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-300/40 bg-white/55 text-[var(--fg-primary)] transition hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/50"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={state.playing ? "暂停播放" : "开始播放"}
                    className="ice-btn-primary inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-sm font-extrabold shadow-lg"
                  >
                    {state.playing ? (
                      <>
                        <Pause className="h-4 w-4" />
                        <span>暂停</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        <span>立即播放</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={playNext}
                    aria-label="下一首"
                    className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-300/40 bg-white/55 text-[var(--fg-primary)] transition hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/50"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={playRandom}
                    title="随机切一首"
                    aria-label="随机切一首"
                    className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-300/40 bg-white/55 text-pink-500 transition hover:border-pink-400 hover:bg-pink-400/15 dark:bg-slate-900/50 dark:text-pink-300"
                  >
                    <Shuffle className="h-4 w-4" />
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="flex items-center gap-2 rounded-2xl border border-sky-300/35 bg-white/45 px-3 py-2 dark:bg-slate-900/45">
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("yukilog:bgm-volume", {
                          detail: { muted: !state.muted },
                        })
                      )
                    }
                    aria-label={state.muted ? "取消静音" : "静音"}
                    className="text-sky-600 dark:text-sky-300"
                  >
                    {state.muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={state.muted ? 0 : state.volume}
                    onChange={(e) =>
                      window.dispatchEvent(
                        new CustomEvent("yukilog:bgm-volume", {
                          detail: { volume: Number(e.target.value) },
                        })
                      )
                    }
                    aria-label="音乐音量"
                    className="h-1.5 w-24 cursor-pointer accent-sky-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Cloud Tracklist */}
      <section className="ice-glass space-y-5 rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "all" as const, label: "全部歌单", count: tracks.length },
              { key: "audio" as const, label: "云端真音频", count: audioCount },
              { key: "synth" as const, label: "冰晶八音盒", count: synthCount },
            ].map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "ice-btn-primary shadow-md"
                      : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/45"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sky-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜歌名或作曲家..."
              className="w-full rounded-xl border border-sky-300/40 bg-white/65 py-1.5 pl-8 pr-3 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
            />
          </div>
        </div>

        {filteredTracks.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--fg-muted)]">
            这个分类里还没有曲目呢～站长可在后台随时上传 MP3/FLAC/OGG 扩充歌单 🎵
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredTracks.map((track, idx) => {
              const isCurrent = track.id === currentTrack?.id;
              const isTrackPlaying = isCurrent && state.playing;
              const hasAudio = Boolean(track.audioUrl?.trim());

              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => selectTrack(track)}
                  className={`group flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition sm:px-4 ${
                    isCurrent
                      ? "border-sky-400/65 bg-gradient-to-r from-sky-500/18 via-cyan-400/12 to-pink-400/12 shadow-sm"
                      : "border-sky-300/25 bg-white/45 hover:border-sky-400/55 hover:bg-white/65 dark:bg-slate-900/40 dark:hover:bg-slate-900/60"
                  }`}
                >
                  {/* Index or Play State */}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 font-mono text-xs font-bold text-sky-600 dark:text-sky-300">
                    {isTrackPlaying ? (
                      <Pause className="h-3.5 w-3.5 text-pink-500" />
                    ) : isCurrent ? (
                      <Play className="ml-0.5 h-3.5 text-sky-500" />
                    ) : (
                      String(idx + 1).padStart(2, "0")
                    )}
                  </span>

                  {/* Cover Art */}
                  <img
                    src={track.cover}
                    alt={track.title}
                    className={`h-11 w-11 shrink-0 rounded-xl border border-white/70 object-cover shadow-sm ${
                      isTrackPlaying ? "ring-2 ring-sky-400/70" : ""
                    }`}
                  />

                  {/* Title & Artist */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                        {track.title}
                      </p>
                      {isTrackPlaying && (
                        <span className="shrink-0 rounded-full bg-pink-400/20 px-2 py-0.5 text-[10px] font-bold text-pink-600 dark:text-pink-300">
                          播放中
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[var(--fg-secondary)]">
                      {track.artist}
                    </p>
                  </div>

                  {/* Engine Badge & Duration */}
                  <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <span className="ice-pill rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-200">
                      {hasAudio ? "🎵 云端音频" : "❄️ 八音盒"}
                    </span>
                    <span className="w-12 text-right font-mono text-xs text-[var(--fg-muted)]">
                      {track.duration || "Synth"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Anime OST & Soundtracks Shelf */}
      {ostHighlights.length > 0 && (
        <section className="space-y-4">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Sparkles className="h-4 w-4 text-pink-400" />
            <span>💿 私藏二次元原声碟 & 音乐安利</span>
          </h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {ostHighlights.map((item) => (
              <div
                key={item.id}
                className="ice-glass-interactive flex gap-4 rounded-3xl p-4"
              >
                <img
                  src={item.cover}
                  alt={item.title}
                  data-zoomable="true"
                  className="h-24 w-28 shrink-0 rounded-2xl border border-white/70 object-cover shadow-md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[var(--fg-primary)]">
                        {item.title}
                      </h3>
                      {item.originalTitle && (
                        <p className="truncate text-[11px] text-[var(--fg-muted)]">
                          {item.originalTitle}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
                      <Star className="h-3 w-3 fill-current" />
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {item.comment}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="ice-pill rounded-full px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-200"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
