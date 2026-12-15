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
import { CrystalSnowDisc } from "./CrystalSnowDisc";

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

  // Live 60fps Compact 24-Bar Dock FFT Spectrum (Idle-Light)
  useEffect(() => {
    const specCanvas = miniSpecCanvasRef.current;
    if (!specCanvas) return;

    const specCtx = specCanvas.getContext("2d");
    if (!specCtx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const specW = 140;
    const specH = 28;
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
      const barCount = 24;
      const gap = 2.5;
      const barW = (specW - gap * (barCount - 1)) / barCount;
      for (let i = 0; i < barCount; i++) {
        let norm = 0.14;
        if (state.playing) {
          if (hasEnergy) {
            const bin = Math.min(40, Math.floor((i / barCount) * 32) + 1);
            norm = Math.max(
              0.14,
              Math.min(1, Math.pow(freqData[bin] / 255, 0.72) * 1.12)
            );
          } else {
            norm = Math.max(
              0.14,
              Math.min(0.95, 0.4 + 0.35 * Math.sin(t * 1.6 + i * 0.5))
            );
          }
        }
        const h = Math.max(3, norm * (specH - 4));
        const x = i * (barW + gap);
        const grad = specCtx.createLinearGradient(0, specH, 0, 0);
        grad.addColorStop(0, "rgba(56, 189, 248, 0.92)");
        grad.addColorStop(1, "rgba(244, 114, 182, 0.95)");
        specCtx.fillStyle = grad;
        specCtx.beginPath();
        specCtx.roundRect(x, specH - h, barW, h, 2);
        specCtx.fill();
      }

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
      {/* Unified Above-The-Fold Crystal Vinyl Music Sanctuary */}
      {currentTrack && (
        <section className="ice-glass-strong relative overflow-hidden rounded-[2.2rem] border border-white/65 shadow-[0_28px_85px_-22px_rgba(14,165,233,0.42)] dark:border-sky-300/25">
          {/* Dynamic Blurred Album Cover Ambient Wash (Visibly atmospheric while preserving crisp readability) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src={currentTrack.cover}
              alt=""
              className="h-full w-full scale-125 object-cover opacity-38 blur-3xl saturate-150 transition-all duration-1000 dark:opacity-42"
            />
            <div className="absolute inset-0 bg-white/44 dark:bg-slate-950/66" />
          </div>

          {/* Pastel Top Hairline */}
          <div
            aria-hidden="true"
            className="relative h-1 w-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400"
          />

          {/* Compact Integrated Editorial Lounge Top Bar */}
          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/20 px-6 py-3.5 sm:px-9">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-cyan-400 to-pink-400 text-white shadow-md shadow-sky-400/35">
                <Headphones className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-base">
                    冬日音乐屋 · 冰晶唱片室
                  </h1>
                  <span className="hidden rounded-full bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 sm:inline dark:text-sky-200">
                    CRYSTAL LOUNGE
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 bg-white/50 px-2.5 py-0.5 font-mono font-bold text-sky-700 dark:bg-slate-900/50 dark:text-sky-200">
                <Radio className="h-3 w-3 text-cyan-500" />
                {sampleRateKhz}kHz · {currentTrack.bpm || 74} BPM
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-pink-400/15 px-2.5 py-0.5 font-bold text-pink-600 dark:text-pink-300">
                <Snowflake className="h-3 w-3" />
                {state.playing ? "播放中 · 切页不断音" : `共 ${tracks.length} 首私藏`}
              </span>
            </div>
          </div>

          {/* Main Dual-Column Crystal Disc + Centered Auto-Scrolling Lyrics Stage */}
          <div className="relative grid grid-cols-1 items-center gap-8 overflow-hidden px-6 py-7 sm:px-10 sm:py-9 lg:grid-cols-12">
            {/* Subtle Ambient Stage Decorations (Cohesive Winter Astrolabe, Frost Corners & Horizon Mist) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {/* 1) Soft Frosted Horizon Aura Along Bottom Edge */}
              <div
                className={`absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-sky-400/24 via-indigo-300/12 to-transparent transition-opacity duration-700 dark:from-sky-400/22 dark:via-violet-400/12 ${
                  state.playing ? "opacity-100" : "opacity-70"
                }`}
              />

              {/* 2) Crisp Collector Frame Corner Brackets */}
              <span className="absolute left-4 top-4 h-6 w-6 rounded-tl-xl border-l-2 border-t-2 border-sky-500/45 dark:border-sky-300/45" />
              <span className="absolute right-4 top-4 h-6 w-6 rounded-tr-xl border-r-2 border-t-2 border-indigo-400/45 dark:border-violet-300/45" />
              <span className="absolute bottom-4 left-4 h-6 w-6 rounded-bl-xl border-b-2 border-l-2 border-indigo-400/40 dark:border-violet-300/40" />
              <span className="absolute bottom-4 right-4 h-6 w-6 rounded-br-xl border-b-2 border-r-2 border-sky-500/45 dark:border-sky-300/45" />

              {/* 3) Clearly Visible Frosted Window-Crystal Snowflake Corner Filigree */}
              <svg
                viewBox="0 0 180 180"
                className="absolute -left-6 -top-6 h-48 w-48 text-sky-600/35 drop-shadow-[0_0_8px_rgba(255,255,255,0.85)] dark:text-sky-200/30"
              >
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`translate(76 76) rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-60"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-11 -26 L0 -37 L11 -26 M-8 -44 L0 -52 L8 -44"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
                <circle
                  cx="76"
                  cy="76"
                  r="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
              </svg>

              <svg
                viewBox="0 0 160 160"
                className="absolute -bottom-8 -right-6 h-48 w-48 text-indigo-500/32 drop-shadow-[0_0_8px_rgba(255,255,255,0.85)] dark:text-sky-200/28"
              >
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`translate(88 88) rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-54"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-9 -24 L0 -34 L9 -24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.05"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
                <circle
                  cx="88"
                  cy="88"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.9"
                  strokeDasharray="3 5"
                />
              </svg>

              {/* 4) Subtle Floating Geometric Ice-Crystal Prisms in Background */}
              <svg
                viewBox="0 0 64 64"
                className="absolute left-[36%] top-6 h-10 w-10 text-sky-500/32 dark:text-sky-300/28"
              >
                <polygon
                  points="32,6 48,26 32,58 16,26"
                  fill="currentColor"
                  fillOpacity="0.22"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
              <svg
                viewBox="0 0 48 48"
                className="absolute bottom-7 left-[34%] h-8 w-8 text-pink-400/38 dark:text-pink-300/30"
              >
                <polygon
                  points="24,4 38,24 24,44 10,24"
                  fill="currentColor"
                  fillOpacity="0.2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>

              {/* 5) Crisp Vertical Crystal Divider Between Disc & Lyrics (Desktop) */}
              <div className="hidden lg:flex lg:flex-col lg:items-center lg:justify-center lg:absolute lg:left-[41.666%] lg:inset-y-10">
                <span className="h-full w-[1px] bg-gradient-to-b from-transparent via-sky-500/45 to-transparent dark:via-sky-300/35" />
                <span className="absolute text-xs text-sky-500/80 dark:text-sky-300/75">
                  ✦
                </span>
              </div>

              {/* 6) Far-Right Editorial Japanese Epigraph */}
              <div className="hidden xl:flex xl:flex-col xl:items-center xl:gap-2 xl:absolute xl:right-5 xl:top-1/2 xl:-translate-y-1/2">
                <span className="h-9 w-[1px] bg-gradient-to-b from-transparent to-sky-500/55" />
                <span
                  style={{ writingMode: "vertical-rl" }}
                  className="text-xs font-medium tracking-[0.3em] text-sky-900/60 dark:text-sky-200/65"
                >
                  雪の夜、音の結晶。
                </span>
                <span className="h-9 w-[1px] bg-gradient-to-t from-transparent to-pink-400/50" />
              </div>
            </div>

            {/* Left: Upright-Cover Crystal-Glass Snowflake Disc + Visible Astrolabe Halo & Rising Notes */}
            <div className="relative flex flex-col items-center justify-center lg:col-span-5">
              {/* Crisp Celestial Astrolabe Ring Anchoring the Crystal Disc */}
              <svg
                aria-hidden="true"
                viewBox="0 0 380 380"
                style={{
                  animationPlayState: state.playing ? "running" : "paused",
                }}
                className={`magic-circle-cw pointer-events-none absolute left-1/2 top-1/2 h-[356px] w-[356px] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 sm:h-[388px] sm:w-[388px] ${
                  state.playing
                    ? "opacity-85 dark:opacity-75"
                    : "opacity-55 dark:opacity-45"
                }`}
              >
                <defs>
                  <linearGradient id="stageAstrolabe" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0284c7" stopOpacity="0.72" />
                    <stop offset="50%" stopColor="#6366f1" stopOpacity="0.62" />
                    <stop offset="100%" stopColor="#ec4899" stopOpacity="0.58" />
                  </linearGradient>
                </defs>
                <circle
                  cx="190"
                  cy="190"
                  r="176"
                  fill="none"
                  stroke="url(#stageAstrolabe)"
                  strokeWidth="1.15"
                  strokeDasharray="5 7"
                />
                <circle
                  cx="190"
                  cy="190"
                  r="164"
                  fill="none"
                  stroke="url(#stageAstrolabe)"
                  strokeWidth="0.9"
                  opacity="0.82"
                />
                {/* 12 Subtle Celestial Degree Ticks (pure integer SVG transforms for 0 hydration drift) */}
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(
                  (deg) => (
                    <line
                      key={deg}
                      x1="190"
                      y1="26"
                      x2="190"
                      y2={deg % 90 === 0 ? "12" : "19"}
                      transform={`rotate(${deg} 190 190)`}
                      stroke="url(#stageAstrolabe)"
                      strokeWidth={deg % 90 === 0 ? "1.6" : "1"}
                      strokeLinecap="round"
                    />
                  )
                )}
              </svg>

              {/* Softly Rising Translucent Musical Notes & Star Dust While Playing */}
              {state.playing && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-visible"
                >
                  <span
                    style={{ "--nx": "-16px", animationDelay: "0s" } as React.CSSProperties}
                    className="music-ambient-note absolute left-[12%] top-[32%] font-serif text-base font-semibold text-sky-600/85 dark:text-sky-300/85"
                  >
                    ♪
                  </span>
                  <span
                    style={{ "--nx": "18px", animationDelay: "1.6s" } as React.CSSProperties}
                    className="music-ambient-note absolute right-[10%] top-[26%] font-serif text-lg font-semibold text-pink-500/80 dark:text-pink-300/85"
                  >
                    ♫
                  </span>
                  <span
                    style={{ "--nx": "10px", animationDelay: "3.1s" } as React.CSSProperties}
                    className="music-ambient-note absolute right-[16%] bottom-[20%] text-sm text-indigo-500/85 dark:text-violet-300/85"
                  >
                    ✦
                  </span>
                </div>
              )}

              <CrystalSnowDisc
                cover={currentTrack.cover}
                title={currentTrack.title}
                playing={state.playing}
                size="lg"
                onToggle={togglePlay}
              />
            </div>

            {/* Right: Track Info + Faded Auto-Scrolling Lyrics */}
            <div className="relative z-10 flex flex-col space-y-4 lg:col-span-7 lg:pl-4 xl:pr-10">
              <div className="space-y-1.5 text-center lg:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                  <span className="rounded-md border border-pink-400/50 bg-pink-500/15 px-2 py-0.5 font-mono text-[10px] font-extrabold text-pink-600 dark:text-pink-300">
                    {state.isRealAudio ? "SQ 无损音频" : "CRYSTAL HI-FI"}
                  </span>
                  <span className="text-xs font-medium text-[var(--fg-secondary)]">
                    歌手：
                    <span className="font-bold text-sky-600 dark:text-sky-300">
                      {currentTrack.artist}
                    </span>
                  </span>
                  <span className="hidden text-xs text-[var(--fg-muted)] sm:inline">
                    · 专辑：Maki Cat 雪境私藏辑
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-3xl">
                  {currentTrack.title}
                </h2>
              </div>

              {/* NetEase-Style Faded Center-Scrolling Lyrics */}
              <div
                ref={lyricsBoxRef}
                style={{
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
                }}
                className="relative h-[232px] overflow-y-auto px-2 py-14 text-center lg:text-left [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="space-y-4">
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
                        className={`block w-full transition-all duration-500 ${
                          active
                            ? "scale-[1.03] text-base font-extrabold text-sky-700 dark:text-sky-200 sm:text-lg"
                            : "text-xs font-medium text-[var(--fg-muted)] opacity-65 hover:opacity-100 sm:text-sm"
                        }`}
                      >
                        <span className={`block ${active ? "ice-text-gradient" : ""}`}>
                          {line.text}
                        </span>
                        {line.sub && (
                          <span className="mt-0.5 block text-[11px] font-normal opacity-75">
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

          {/* Bottom Integrated Frosted Glass Dock Control Bar */}
          <div className="relative border-t border-sky-300/25 bg-white/58 px-5 pb-5 pt-4 backdrop-blur-xl sm:px-9 dark:bg-slate-950/58">
            {/* Custom Gradient Progress Scrubber */}
            <div className="mb-4 flex items-center gap-3">
              <span className="w-10 font-mono text-[11px] font-semibold text-[var(--fg-muted)]">
                {formatTime(effectiveTime)}
              </span>

              <div className="group relative flex h-4 flex-1 items-center">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-900/10 dark:bg-sky-200/15">
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400 transition-[width] duration-150"
                  />
                </div>
                <span
                  aria-hidden="true"
                  style={{ left: `calc(${progressPct}% - 6px)` }}
                  className="pointer-events-none absolute h-3 w-3 rounded-full border-2 border-white bg-sky-400 shadow-md shadow-sky-400/50 transition-transform group-hover:scale-125"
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

              <span className="w-10 text-right font-mono text-[11px] font-semibold text-[var(--fg-muted)]">
                {formatTime(totalSec)}
              </span>
            </div>

            <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
              {/* Left: Mini Cover + Like */}
              <div className="flex items-center gap-3">
                <img
                  src={currentTrack.cover}
                  alt={currentTrack.title}
                  className="h-10 w-10 rounded-xl border border-white/80 object-cover shadow-sm"
                />
                <div className="max-w-[140px] sm:max-w-[175px]">
                  <p className="truncate text-xs font-extrabold text-[var(--fg-primary)]">
                    {currentTrack.title}
                  </p>
                  <p className="truncate text-[10px] text-[var(--fg-muted)]">
                    {currentTrack.artist}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLike(currentTrack.id)}
                  aria-label="红心收藏歌曲"
                  title={isLiked ? "取消红心收藏" : "红心收藏歌曲"}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    isLiked
                      ? "bg-rose-500/15 text-rose-500"
                      : "text-[var(--fg-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                  />
                </button>
              </div>

              {/* Center: Iconic Transport Cluster */}
              <div className="flex items-center gap-2.5 sm:gap-3.5">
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
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-secondary)] transition hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-300"
                >
                  {playMode === "single" ? (
                    <Repeat1 className="h-4 w-4 text-pink-500" />
                  ) : playMode === "shuffle" ? (
                    <Shuffle className="h-4 w-4 text-sky-500" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={playPrev}
                  aria-label="上一首"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-primary)] transition hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-300"
                >
                  <SkipBack className="h-4 w-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={state.playing ? "暂停播放" : "开始播放"}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-cyan-400 to-pink-400 text-white shadow-[0_10px_28px_-6px_rgba(14,165,233,0.68)] transition hover:scale-105 active:scale-95"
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
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-primary)] transition hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-300"
                >
                  <SkipForward className="h-4 w-4 fill-current" />
                </button>
              </div>

              {/* Right: Live Compact FFT Spectrum + Precision 1% Volume Capsule */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <canvas
                  ref={miniSpecCanvasRef}
                  aria-hidden="true"
                  className="hidden h-[26px] w-[124px] xl:block"
                />

                <div
                  onWheel={(e) => {
                    e.preventDefault();
                    const delta = e.deltaY < 0 ? 1 : -1;
                    setExactVolumePercent(volumePercent + delta);
                  }}
                  title="拖动、点击 ± 或滚动滚轮精确调节音量（1% 步进）"
                  className="flex items-center gap-2 rounded-full border border-sky-300/40 bg-white/60 px-3 py-1.5 shadow-sm backdrop-blur-md dark:border-sky-300/25 dark:bg-slate-900/55"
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
                    className="text-sky-600 transition hover:text-sky-500 dark:text-sky-300"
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
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-600 active:scale-90 dark:hover:text-sky-300"
                  >
                    <Minus className="h-3 w-3" />
                  </button>

                  <div className="group/vol relative flex h-4 w-28 items-center sm:w-32">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-900/12 dark:bg-sky-200/15">
                      <div
                        style={{ width: `${volumePercent}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400"
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      style={{ left: `calc(${volumePercent}% - 6px)` }}
                      className="pointer-events-none absolute h-3 w-3 rounded-full border-2 border-white bg-sky-500 shadow-md shadow-sky-400/50 transition-transform group-hover/vol:scale-125"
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
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-600 active:scale-90 dark:hover:text-sky-300"
                  >
                    <Plus className="h-3 w-3" />
                  </button>

                  <span className="w-9 text-right font-mono text-[11px] font-bold tabular-nums text-sky-700 dark:text-sky-200">
                    {volumePercent}%
                  </span>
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
