"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Disc3,
  Headphones,
  Heart,
  ListMusic,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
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
import { getLyricsForTrack } from "@/lib/lyrics";
import { CrystalTurntableDisc } from "./CrystalTurntableDisc";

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

function parseDurationToSec(dur?: string): number {
  if (!dur) return 210;
  const m = dur.match(/(\d+):(\d+)/);
  if (!m) return 210;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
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
  const [filter, setFilter] = useState<"all" | "liked" | "audio" | "synth">(
    "all"
  );
  const [query, setQuery] = useState("");
  const [playMode, setPlayMode] = useState<"list" | "single" | "shuffle">(
    "list"
  );
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [synthElapsed, setSynthElapsed] = useState(0);
  const [sampleRateKhz, setSampleRateKhz] = useState("48.0");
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

  const miniSpecCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lyricItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lyricsBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("yukilog-music-likes");
      if (raw) setLikedIds(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
  }, []);

  const toggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem("yukilog-music-likes", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<SyncedPlaybackState>).detail;
      if (detail) setState(detail);
      const sr = window.__yukilogAudio?.getSampleRate?.();
      if (sr) setSampleRateKhz((sr / 1000).toFixed(1));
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

  const totalSec = useMemo(() => {
    if (state.isRealAudio && state.duration > 0) return state.duration;
    return parseDurationToSec(currentTrack?.duration);
  }, [state.isRealAudio, state.duration, currentTrack?.duration]);

  useEffect(() => {
    setSynthElapsed(0);
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!state.playing || state.isRealAudio) return;
    const id = window.setInterval(() => {
      setSynthElapsed((prev) => (prev + 0.5 >= totalSec ? 0 : prev + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [state.playing, state.isRealAudio, totalSec]);

  const effectiveTime = state.isRealAudio ? state.currentTime : synthElapsed;
  const progressPct = Math.min(100, Math.max(0, (effectiveTime / Math.max(totalSec, 1)) * 100));

  const lyrics = useMemo(
    () => (currentTrack ? getLyricsForTrack(currentTrack, totalSec) : []),
    [currentTrack, totalSec]
  );

  const hasCustomLyrics = Boolean(currentTrack?.lyrics?.trim());

  const activeLyricIdx = useMemo(() => {
    if (lyrics.length === 0) return 0;
    const t =
      hasCustomLyrics || state.isRealAudio
        ? effectiveTime
        : lyrics.length > 1
          ? effectiveTime % Math.max(62, lyrics[lyrics.length - 1].time + 12)
          : effectiveTime;
    let active = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (t >= lyrics[i].time) active = i;
    }
    return active;
  }, [lyrics, effectiveTime, hasCustomLyrics, state.isRealAudio]);

  useEffect(() => {
    const container = lyricsBoxRef.current;
    const el = lyricItemRefs.current[activeLyricIdx];
    if (!container || !el) return;
    const targetScroll =
      el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetScroll),
      behavior: "smooth",
    });
  }, [activeLyricIdx, currentTrack?.id]);

  // Live 60fps Luminous White-Ice Equalizer Bars Beside Square Album Cover (Exact Reference Placement!)
  useEffect(() => {
    const specCanvas = miniSpecCanvasRef.current;
    if (!specCanvas) return;

    const specCtx = specCanvas.getContext("2d");
    if (!specCtx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const specW = 144;
    const specH = 68;
    specCanvas.width = specW * dpr;
    specCanvas.height = specH * dpr;
    specCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const freqData = new Uint8Array(64);

    const drawFrame = (now: number) => {
      const analyser = window.__yukilogAudio?.getAnalyser?.() || null;
      let hasEnergy = false;
      if (analyser && state.playing) {
        analyser.getByteFrequencyData(freqData);
        for (let k = 0; k < 28; k++) {
          if (freqData[k] > 3) {
            hasEnergy = true;
            break;
          }
        }
      }

      const t = now * 0.004;
      specCtx.clearRect(0, 0, specW, specH);
      const barCount = 16;
      const gap = 4.5;
      const barW = (specW - gap * (barCount - 1)) / barCount;
      // Gentle arched envelope so resting equalizer forms a crystal skyline like the reference
      const idleShape = [
        0.16, 0.24, 0.42, 0.28, 0.68, 0.48, 0.88, 0.56, 0.44, 0.78, 0.52,
        0.36, 0.64, 0.4, 0.26, 0.16,
      ];
      for (let i = 0; i < barCount; i++) {
        let norm = idleShape[i % idleShape.length] * 0.46;
        if (state.playing) {
          if (hasEnergy) {
            const bin = Math.min(36, Math.floor((i / barCount) * 30) + 1);
            norm = Math.max(
              0.16,
              Math.min(1, Math.pow(freqData[bin] / 255, 0.72) * 1.12)
            );
          } else {
            norm = Math.max(
              0.16,
              Math.min(
                0.96,
                idleShape[i % idleShape.length] *
                  (0.65 + 0.35 * Math.sin(t * 1.8 + i * 0.65))
              )
            );
          }
        }
        const h = Math.max(5, norm * (specH - 8));
        const x = i * (barW + gap);
        const grad = specCtx.createLinearGradient(0, specH, 0, 0);
        grad.addColorStop(0, "rgba(186, 230, 253, 0.82)");
        grad.addColorStop(0.55, "rgba(224, 242, 254, 0.96)");
        grad.addColorStop(1, "rgba(255, 255, 255, 1)");
        specCtx.fillStyle = grad;
        specCtx.shadowColor = "rgba(186, 230, 253, 0.75)";
        specCtx.shadowBlur = 6;
        specCtx.beginPath();
        specCtx.roundRect(x, specH - h, barW, h, 3);
        specCtx.fill();
      }
      specCtx.shadowBlur = 0;

      if (state.playing) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [state.playing]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      const hasAudio = Boolean(t.audioUrl?.trim());
      if (filter === "liked" && !likedIds.includes(t.id)) return false;
      if (filter === "audio" && !hasAudio) return false;
      if (filter === "synth" && hasAudio) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
      );
    });
  }, [tracks, filter, query, likedIds]);

  const selectTrack = (track: BgmTrackItem, autoPlay?: boolean) => {
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-select", {
        detail: { id: track.id, autoPlay },
      })
    );
  };

  const togglePlay = () => window.dispatchEvent(new Event("yukilog:bgm-toggle"));
  const playPrev = () => window.dispatchEvent(new Event("yukilog:bgm-prev"));

  const playNext = () => {
    if (playMode === "shuffle" && tracks.length > 1) {
      const candidates = tracks.filter((t) => t.id !== currentTrack?.id);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick) {
        selectTrack(pick, true);
        return;
      }
    }
    if (playMode === "single" && currentTrack) {
      setSynthElapsed(0);
      window.dispatchEvent(
        new CustomEvent("yukilog:bgm-seek", { detail: { time: 0 } })
      );
      selectTrack(currentTrack, true);
      return;
    }
    window.dispatchEvent(new Event("yukilog:bgm-next"));
  };

  const handleSeek = (nextSec: number) => {
    if (state.isRealAudio) {
      window.dispatchEvent(
        new CustomEvent("yukilog:bgm-seek", { detail: { time: nextSec } })
      );
    } else {
      setSynthElapsed(nextSec);
    }
  };

  const cyclePlayMode = () => {
    setPlayMode((m) =>
      m === "list" ? "single" : m === "single" ? "shuffle" : "list"
    );
  };

  const volumePercent = state.muted ? 0 : Math.round(state.volume * 100);

  const setExactVolumePercent = (nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextPct)));
    if (clamped === 0) {
      window.dispatchEvent(
        new CustomEvent("yukilog:bgm-volume", {
          detail: { volume: 0, muted: true },
        })
      );
      return;
    }
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-volume", {
        detail: { volume: clamped / 100, muted: false },
      })
    );
  };

  const audioCount = tracks.filter((t) => Boolean(t.audioUrl?.trim())).length;
  const synthCount = tracks.length - audioCount;
  const isLiked = currentTrack ? likedIds.includes(currentTrack.id) : false;

  return (
    <div className="space-y-8">
      {/* Full Reference-Inspired Frosted Crystal Glass Music Console (冬夜冰晶透明玻璃唱机) */}
      {currentTrack && (
        <section className="relative overflow-hidden rounded-[2.2rem] border border-white/55 bg-slate-950/75 shadow-[0_32px_90px_-22px_rgba(14,165,233,0.55),0_0_0_1px_rgba(186,230,253,0.35)] backdrop-blur-2xl">
          {/* Deep Twilight Winter Cathedral & Album-Art Atmospheric Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src={currentTrack.cover}
              alt=""
              className="h-full w-full scale-125 object-cover opacity-48 blur-2xl saturate-125 transition-all duration-1000"
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_44%,rgba(56,189,248,0.28)_0%,rgba(15,23,42,0.72)_58%,rgba(12,18,38,0.88)_100%)]" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-sky-300/20 via-indigo-400/10 to-transparent" />
          </div>

          {/* Flowing Translucent Ice-Crystal Ribbon, Top-Left Ornate Snowflake, Hanging Charm & Bottom-Right Shards */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1120 480"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          >
            <defs>
              <linearGradient id="consoleIceRibbon" x1="0%" y1="0%" x2="100%" y2="25%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
                <stop offset="28%" stopColor="#e0f2fe" stopOpacity="0.68" />
                <stop offset="65%" stopColor="#bae6fd" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
              </linearGradient>
              <linearGradient id="consoleIceShard" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                <stop offset="52%" stopColor="#bae6fd" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.45" />
              </linearGradient>
              <g id="consoleHeroFlake">
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-46"
                      stroke="#ffffff"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-9 -16 L0 -25 L9 -16 M-8 -28 L0 -36 L8 -28 M-5 -38 L0 -44 L5 -38"
                      fill="none"
                      stroke="#e0f2fe"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
                <circle cx="0" cy="0" r="4" fill="#ffffff" />
              </g>
            </defs>

            {/* Sweeping Translucent Glass Ribbon Wrapping Across Top & Left Edge */}
            <path
              d="M -20 110 C 120 14, 340 42, 540 82 C 740 120, 920 18, 1140 94"
              fill="none"
              stroke="url(#consoleIceRibbon)"
              strokeWidth="2.4"
            />
            <path
              d="M -10 132 C 160 54, 320 96, 510 56 C 720 14, 960 66, 1135 128"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.34"
              strokeWidth="1.1"
              strokeDasharray="4 6"
            />

            {/* Hanging Crystal Bead Thread & Snowflake Pendant on Far Left */}
            <line
              x1="40"
              y1="96"
              x2="40"
              y2="246"
              stroke="#e0f2fe"
              strokeOpacity="0.55"
              strokeWidth="1.1"
              strokeDasharray="3 5"
            />
            <use
              href="#consoleHeroFlake"
              transform="translate(40, 276) scale(0.62) rotate(12)"
              opacity="0.72"
            />

            {/* Hero Ornate Snowflake Crowning Top-Left Glass Edge */}
            <use
              href="#consoleHeroFlake"
              transform="translate(88, 66) scale(1.22) rotate(-10)"
              opacity="0.88"
              style={{ filter: "drop-shadow(0 0 12px rgba(186,230,253,0.95))" }}
            />

            {/* Delicate Secondary Snowflakes Floating Around Console */}
            <use
              href="#consoleHeroFlake"
              transform="translate(495, 76) scale(0.45) rotate(18)"
              opacity="0.65"
            />
            <use
              href="#consoleHeroFlake"
              transform="translate(528, 286) scale(0.36) rotate(-14)"
              opacity="0.6"
            />

            {/* Faceted Ice-Crystal Clusters Anchoring Bottom-Left & Bottom-Right Corners */}
            <g opacity="0.85">
              <polygon
                points="14,462 56,418 92,458 46,476"
                fill="url(#consoleIceShard)"
                stroke="#ffffff"
                strokeWidth="1.1"
              />
              <polygon
                points="74,474 114,436 146,472"
                fill="#e0f2fe"
                fillOpacity="0.32"
                stroke="#ffffff"
                strokeOpacity="0.7"
                strokeWidth="0.9"
              />
              <polygon
                points="980,468 1034,404 1086,448 1044,478"
                fill="url(#consoleIceShard)"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              <polygon
                points="1046,476 1094,422 1118,468"
                fill="#bae6fd"
                fillOpacity="0.45"
                stroke="#ffffff"
                strokeWidth="1"
              />
            </g>

            {/* Starlight Specular Flares Along the Crystal Rim */}
            <g transform="translate(808, 42)">
              <path
                d="M0 -18 L2.4 -2.4 L18 0 L2.4 2.4 L0 18 L-2.4 2.4 L-18 0 L-2.4 -2.4 Z"
                fill="#ffffff"
                className="magic-star-breathe"
              />
            </g>
            <g transform="translate(476, 174)">
              <path
                d="M0 -9 L1.5 -1.5 L9 0 L1.5 1.5 L0 9 L-1.5 1.5 L-9 0 L-1.5 -1.5 Z"
                fill="#e0f2fe"
                opacity="0.9"
              />
            </g>
            <g transform="translate(1058, 396)">
              <path
                d="M0 -12 L1.8 -1.8 L12 0 L1.8 1.8 L0 12 L-1.8 1.8 L-12 0 L-1.8 -1.8 Z"
                fill="#ffffff"
                opacity="0.88"
              />
            </g>
          </svg>

          {/* Subtle Top Lounge Status Bar */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 px-6 py-3 sm:px-9">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/40 bg-white/15 text-sky-200 shadow-inner backdrop-blur-md">
                <Headphones className="h-3.5 w-3.5" />
              </span>
              <h1 className="text-sm font-semibold tracking-tight text-white sm:text-base">
                冬日音乐屋 · 冰晶唱机
              </h1>
              <span className="hidden rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-widest text-sky-100 sm:inline">
                SNOWY CRYSTAL DECK
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono font-semibold text-sky-100 backdrop-blur-md">
                <Radio className="h-3 w-3 text-sky-300" />
                {sampleRateKhz}kHz · {currentTrack.bpm || 74} BPM
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/35 bg-sky-400/20 px-2.5 py-0.5 font-semibold text-white backdrop-blur-md">
                <Snowflake className="h-3 w-3 text-sky-200" />
                {state.playing ? "Now Playing · 切页不断音" : `共 ${tracks.length} 首私藏`}
              </span>
            </div>
          </div>

          {/* Inner Translucent Beveled Glass Player Console (Exact Reference Composition!) */}
          <div className="relative z-20 px-5 pb-5 pt-6 sm:px-10 sm:pb-7 sm:pt-7">
            <div className="relative rounded-3xl border border-white/40 bg-white/[0.08] p-5 shadow-[0_20px_54px_-16px_rgba(2,6,23,0.65),inset_0_1px_1px_rgba(255,255,255,0.45)] backdrop-blur-xl sm:p-7">
              <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12">
                {/* LEFT COLUMN (7 cols): Square Album Cover + Luminous White Equalizer + Track Meta + Scrubber + Transport + 1% Volume */}
                <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
                  {/* Top Row: Square Crisp Album Cover + Real-Time White Crystal Equalizer Bars */}
                  <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
                    <div className="group/art relative h-[152px] w-[152px] shrink-0 overflow-hidden rounded-2xl border-2 border-white/75 bg-slate-900/60 shadow-[0_16px_38px_-10px_rgba(125,211,252,0.55)] sm:h-[168px] sm:w-[168px]">
                      <img
                        src={currentTrack.cover}
                        alt={currentTrack.title}
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/art:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.28)_0%,transparent_44%,rgba(125,211,252,0.14)_100%)]"
                      />
                    </div>

                    {/* Right of Square Cover: Live Glowing White/Ice FFT Bars + Quality Tag */}
                    <div className="flex flex-1 flex-col items-center justify-end gap-3 sm:items-start">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-sky-200/45 bg-sky-300/20 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-sky-100">
                          {state.isRealAudio ? "SQ 无损音频" : "CRYSTAL HI-FI"}
                        </span>
                        <span className="text-xs font-medium text-sky-100/80">
                          {currentTrack.artist}
                        </span>
                      </div>

                      <canvas
                        ref={miniSpecCanvasRef}
                        aria-hidden="true"
                        className="h-[68px] w-[144px]"
                      />
                    </div>
                  </div>

                  {/* Track Title & Now Playing Subtitle */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Music2 className="h-4 w-4 shrink-0 text-sky-200" />
                        <h2 className="truncate text-xl font-semibold tracking-tight text-white sm:text-2xl">
                          {currentTrack.title}
                        </h2>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-sky-100/75">
                        {state.playing ? "Now Playing..." : "Paused · 点击碟片或播放键开启冬夜旋律"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleLike(currentTrack.id)}
                      aria-label="红心收藏歌曲"
                      title={isLiked ? "取消红心收藏" : "红心收藏歌曲"}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition duration-300 ${
                        isLiked
                          ? "border-pink-300/70 bg-pink-400/25 text-pink-200 shadow-[0_0_16px_rgba(244,114,182,0.45)]"
                          : "border-white/25 bg-white/10 text-sky-100/80 hover:border-pink-300/60 hover:text-pink-200"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  {/* Luminous Glass Progress Scrubber (Matches Reference Style!) */}
                  <div className="space-y-1.5">
                    <div className="group relative flex h-4 w-full items-center">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                        <div
                          style={{ width: `${progressPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-white via-sky-200 to-cyan-300 shadow-[0_0_12px_rgba(255,255,255,0.85)] transition-[width] duration-150"
                        />
                      </div>
                      <span
                        aria-hidden="true"
                        style={{ left: `calc(${progressPct}% - 7px)` }}
                        className="pointer-events-none absolute h-3.5 w-3.5 rounded-full bg-white shadow-[0_0_14px_rgba(255,255,255,0.95)] transition-transform group-hover:scale-125"
                      />
                      <input
                        type="range"
                        min={0}
                        max={totalSec}
                        step={0.5}
                        value={Math.min(effectiveTime, totalSec)}
                        onChange={(e) => handleSeek(Number(e.target.value))}
                        aria-label="播放进度条"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] font-medium tabular-nums text-sky-100/75">
                      <span>{formatTime(effectiveTime)}</span>
                      <span>{formatTime(totalSec)}</span>
                    </div>
                  </div>

                  {/* Minimal Luminous Transport Row + Precision 1% Volume Capsule */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    {/* Iconic Crystal Transport Buttons */}
                    <div className="flex items-center gap-3 sm:gap-4">
                      <button
                        type="button"
                        onClick={cyclePlayMode}
                        title={
                          playMode === "list"
                            ? "列表循环"
                            : playMode === "single"
                              ? "单曲循环"
                              : "随机播放"
                        }
                        aria-label="切换播放模式"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-sky-100/80 transition hover:bg-white/15 hover:text-white"
                      >
                        {playMode === "single" ? (
                          <Repeat1 className="h-4 w-4 text-sky-200" />
                        ) : playMode === "shuffle" ? (
                          <Shuffle className="h-4 w-4 text-sky-200" />
                        ) : (
                          <Repeat className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={playPrev}
                        aria-label="上一首"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 hover:text-white"
                      >
                        <SkipBack className="h-4 w-4 fill-current" />
                      </button>

                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={state.playing ? "暂停播放" : "开始播放"}
                        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/85 bg-white/18 text-white shadow-[0_0_24px_rgba(186,230,253,0.65)] backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:bg-white/28 active:scale-95"
                      >
                        {state.playing ? (
                          <Pause className="h-5 w-5 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={playNext}
                        aria-label="下一首"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 hover:text-white"
                      >
                        <SkipForward className="h-4 w-4 fill-current" />
                      </button>
                    </div>

                    {/* Precision 1% Crystal Volume Capsule */}
                    <div
                      onWheel={(e) => {
                        e.preventDefault();
                        const delta = e.deltaY < 0 ? 1 : -1;
                        setExactVolumePercent(volumePercent + delta);
                      }}
                      title="拖动、点击 ± 或滚动滚轮精确调节音量（1% 步进）"
                      className="flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 backdrop-blur-md"
                    >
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
                        className="text-sky-100 transition hover:text-white"
                      >
                        {state.muted || volumePercent === 0 ? (
                          <VolumeX className="h-4 w-4" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setExactVolumePercent(volumePercent - 1)}
                        aria-label="音量减 1%"
                        title="音量 -1%"
                        className="flex h-5 w-5 items-center justify-center rounded-full text-sky-100/80 transition hover:bg-white/15 hover:text-white active:scale-90"
                      >
                        <Minus className="h-3 w-3" />
                      </button>

                      <div className="group/vol relative flex h-4 w-24 items-center sm:w-28">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                          <div
                            style={{ width: `${volumePercent}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-sky-200 via-white to-cyan-200"
                          />
                        </div>
                        <span
                          aria-hidden="true"
                          style={{ left: `calc(${volumePercent}% - 6px)` }}
                          className="pointer-events-none absolute h-3 w-3 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)] transition-transform group-hover/vol:scale-125"
                        />
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={volumePercent}
                          onChange={(e) =>
                            setExactVolumePercent(Number(e.target.value))
                          }
                          aria-label="音乐音量百分比"
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setExactVolumePercent(volumePercent + 1)}
                        aria-label="音量加 1%"
                        title="音量 +1%"
                        className="flex h-5 w-5 items-center justify-center rounded-full text-sky-100/80 transition hover:bg-white/15 hover:text-white active:scale-90"
                      >
                        <Plus className="h-3 w-3" />
                      </button>

                      <span className="w-9 text-right font-mono text-[11px] font-semibold tabular-nums text-white">
                        {volumePercent}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN (5 cols): Pure Crystal-Glass Snowflake Turntable CD + Faceted Diamond Tonearm */}
                <div className="flex items-center justify-center lg:col-span-5">
                  <CrystalTurntableDisc
                    playing={state.playing}
                    title={currentTrack.title}
                    onToggle={togglePlay}
                  />
                </div>
              </div>
            </div>

            {/* Integrated Translucent Glass Auto-Scrolling Bilingual Lyrics Strip */}
            <div className="mt-4 rounded-2xl border border-white/20 bg-slate-950/30 px-4 py-2 backdrop-blur-md">
              <div
                ref={lyricsBoxRef}
                style={{
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)",
                }}
                className="relative h-[116px] overflow-y-auto py-8 text-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="space-y-2.5">
                  {lyrics.map((line, idx) => {
                    const active = idx === activeLyricIdx;
                    return (
                      <button
                        key={`${currentTrack.id}-${idx}`}
                        ref={(el) => {
                          lyricItemRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => handleSeek(line.time)}
                        className={`block w-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          active
                            ? "scale-[1.03] text-sm font-semibold text-white drop-shadow-[0_0_12px_rgba(186,230,253,0.85)] sm:text-base"
                            : "text-xs font-normal text-sky-100/50 hover:text-sky-100/85"
                        }`}
                      >
                        <span className="block">{line.text}</span>
                        {line.sub && (
                          <span className="mt-0.5 block text-[11px] opacity-75">
                            {line.sub}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Balanced 12-Col Bento Lounge: Tracklist (Left 7 cols) + Anime OST Vinyl Shelf (Right 5 cols) */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Playable Tracklist */}
        <div className="ice-glass space-y-4 rounded-[2rem] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1.5 text-base font-extrabold text-[var(--fg-primary)]">
                <ListMusic className="h-4 w-4 text-pink-400" />
                精选歌单
              </span>
              {[
                { key: "all" as const, label: "全部", count: tracks.length },
                { key: "liked" as const, label: "红心", count: likedIds.length },
                ...(audioCount > 0
                  ? [{ key: "audio" as const, label: "云端音频", count: audioCount }]
                  : []),
                { key: "synth" as const, label: "八音盒", count: synthCount },
              ].map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      active
                        ? "ice-btn-primary shadow-sm"
                        : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/45"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] ${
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

            <div className="relative w-full sm:w-44">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sky-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜歌名..."
                className="w-full rounded-xl border border-sky-300/40 bg-white/65 py-1.5 pl-8 pr-2.5 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
              />
            </div>
          </div>

          {filteredTracks.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--fg-muted)]">
              这里暂时还没有曲目呢～点点喜欢的红心，或在后台上传标准 MP3/FLAC 扩充歌单 🎵
            </p>
          ) : (
            <div className="space-y-2">
              {filteredTracks.map((track, idx) => {
                const isCurrent = track.id === currentTrack?.id;
                const isTrackPlaying = isCurrent && state.playing;
                const hasAudio = Boolean(track.audioUrl?.trim());
                const trackLiked = likedIds.includes(track.id);

                return (
                  <div
                    key={track.id}
                    onClick={() => selectTrack(track)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        selectTrack(track);
                      }
                    }}
                    className={`group flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
                      isCurrent
                        ? "border-sky-400/65 bg-gradient-to-r from-sky-500/18 via-cyan-400/12 to-pink-400/14 shadow-sm"
                        : "border-transparent bg-white/35 hover:border-sky-300/45 hover:bg-white/60 dark:bg-slate-900/30 dark:hover:bg-slate-900/55"
                    }`}
                  >
                    <span className="flex w-6 shrink-0 items-center justify-center">
                      {isTrackPlaying ? (
                        <Disc3 className="h-4 w-4 animate-spin text-pink-500" />
                      ) : (
                        <span
                          className={`font-mono text-xs font-bold ${
                            isCurrent
                              ? "text-sky-600 dark:text-sky-300"
                              : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      )}
                    </span>

                    <img
                      src={track.cover}
                      alt={track.title}
                      className="h-11 w-11 shrink-0 rounded-xl border border-white/75 object-cover shadow-sm"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-bold ${
                          isCurrent
                            ? "text-sky-700 dark:text-sky-200"
                            : "text-[var(--fg-primary)]"
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--fg-secondary)]">
                        {track.artist}
                      </p>
                    </div>

                    <span className="ice-pill hidden shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-sky-700 sm:inline-flex dark:text-sky-200">
                      <Music2 className="h-2.5 w-2.5" />
                      {hasAudio ? "SQ 无损" : "八音盒"}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(track.id);
                      }}
                      aria-label="红心收藏"
                      className={`shrink-0 transition ${
                        trackLiked
                          ? "text-rose-500"
                          : "text-[var(--fg-muted)] opacity-0 hover:text-rose-400 group-hover:opacity-100"
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${trackLiked ? "fill-current" : ""}`}
                      />
                    </button>

                    <span className="w-10 shrink-0 text-right font-mono text-xs text-[var(--fg-muted)]">
                      {track.duration || "03:30"}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 5 cols: Curated Anime OST Jewel-Case Shelf */}
        <div className="ice-glass space-y-4 rounded-[2rem] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
              <Sparkles className="h-4 w-4 text-pink-400" />
              <span>私藏原声碟架</span>
            </h2>
            <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
              {ostHighlights.length} 张推荐
            </span>
          </div>

          <div className="space-y-3">
            {ostHighlights.map((item) => (
              <div
                key={item.id}
                className="group flex gap-3.5 rounded-2xl border border-sky-300/30 bg-white/45 p-3 transition hover:border-sky-400/60 hover:bg-white/65 dark:bg-slate-900/40 dark:hover:bg-slate-900/60"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/75 shadow-md">
                  <img
                    src={item.cover}
                    alt={item.title}
                    data-zoomable="true"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-extrabold text-[var(--fg-primary)]">
                      {item.title}
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--fg-secondary)]">
                    {item.comment}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-200"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
