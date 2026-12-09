"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Disc3,
  Headphones,
  Heart,
  ListMusic,
  Music2,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Snowflake,
  Sparkles,
  Star,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AcgItem, BgmTrackItem } from "@/lib/content";
import type { AcousticPreset } from "./BgmPlayer";

interface SyncedPlaybackState {
  playing: boolean;
  trackId: string;
  trackIndex: number;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  eqPreset?: AcousticPreset;
  sleepEndAt?: number | null;
  isRealAudio: boolean;
}

interface LyricLine {
  time: number;
  text: string;
  sub?: string;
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

const EQ_PRESETS: { key: AcousticPreset; label: string; desc: string }[] = [
  { key: "crystal", label: "原声清澈", desc: "平直通透 · 原汁原味" },
  { key: "hall", label: "冰雪大厅", desc: "高频清亮 · 空间空气感" },
  { key: "lofi", label: "黑胶暖音", desc: "柔焦低通 · 深夜护耳" },
];

const BUILTIN_LYRICS: Record<string, LyricLine[]> = {
  "crystal-snowfall": [
    { time: 0, text: "雪之华 · Crystal Music Box", sub: "Maki Ambient Synth · 冬日八音盒" },
    { time: 6, text: "细碎的六角雪花落在窗沿上", sub: "Snowflakes resting softly on the winter sill" },
    { time: 13, text: "零下两度的清冽空气里，八音盒轻轻转动" },
    { time: 20, text: "把代码与未写完的故事折进蓝色星光" },
    { time: 28, text: "远处的街灯折射出一层温柔的毛玻璃光晕" },
    { time: 36, text: "这一刻不需要赶路，只需静静听雪落下 ❄️" },
    { time: 45, text: "每一片结晶都在黑胶唱片里慢慢旋转" },
    { time: 54, text: "愿冬夜的星河与温暖可可，始终陪在你身旁 ✨" },
  ],
  "northern-frieren": [
    { time: 0, text: "北境苍月草 · Frieren Lullaby", sub: "Maki Fantasy Piano · 芙莉莲旅途" },
    { time: 6, text: "去往灵魂长眠之地的漫长北境旅途" },
    { time: 14, text: "漫天蓝色苍月草花瓣在雪原上轻轻起舞" },
    { time: 22, text: "哪怕只是短暂的十年，也足以照亮往后千年" },
    { time: 31, text: "钢琴声如北风拂过古老石碑，温柔而悠长" },
    { time: 40, text: "“要是能早一点去了解人类就好了呢” 💙" },
    { time: 50, text: "愿你在重温的每个冬天，都被温柔以待 ❄️" },
  ],
  "aurora-lullaby": [
    { time: 0, text: "极光夜曲 · Glacier Nocturne", sub: "Snowfield Lo-Fi · 深夜冰川" },
    { time: 6, text: "当整座城市沉入深蓝的极光雪夜" },
    { time: 14, text: "键盘的微光像一颗孤独却温柔的北极星" },
    { time: 22, text: "低沉和弦漫过冰川，把白天的喧嚣轻轻抚平" },
    { time: 31, text: "窗外风声很轻，耳机里的世界很安静" },
    { time: 40, text: "慢慢呼吸，把烦恼交给缓缓流淌的蓝调夜曲 🌙" },
    { time: 50, text: "明天醒来，又会是晴朗透亮的初雪清晨 ✨" },
  ],
  "astral-snow-express": [
    { time: 0, text: "星穹初雪列车 · Starlight Bell", sub: "Astral Crystal Box · 雅利洛-VI" },
    { time: 6, text: "汽笛鸣响，列车穿过雅利洛-VI 的漫天白雪" },
    { time: 14, text: "车厢窗外是流动的银河、碎星与冰晶极光" },
    { time: 22, text: "清脆的星光铃音敲响新一轮的开拓旅程" },
    { time: 31, text: "愿此行，终抵群星 ✨" },
    { time: 40, text: "无论下一站去往哪片星海，旋律始终同行 🚂" },
  ],
  "winter-window": [
    { time: 0, text: "窗边的热可可 · Blue Hour", sub: "KyoAni Café Mood · 午后蓝调" },
    { time: 6, text: "午后四点的光线把云层染成温柔的蔚蓝与樱粉" },
    { time: 14, text: "杯沿升起一缕热可可的甜香，氤氲了玻璃窗" },
    { time: 22, text: "像京都动画镜头里缓慢摇过的那个冬天" },
    { time: 30, text: "轻快的音符跳跃在琴键与暖气片之间" },
    { time: 39, text: "和 Maki Cat 一起摸鱼听歌，就是最好的时光 🐾" },
  ],
};

const LRC_TIMESTAMP_RE = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const LRC_META_LINE_RE = /^\s*\[(?:ti|ar|al|au|by|re|ve|length|tool):[^\]]*\]\s*$/i;

function parseLyricsText(raw: string, totalSec: number): LyricLine[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  // Optional global LRC offset in milliseconds: [offset:+500] or [offset:-300]
  let offsetSec = 0;
  for (const line of lines) {
    const offMatch = line.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]\s*$/i);
    if (offMatch) {
      offsetSec = parseInt(offMatch[1], 10) / 1000;
      break;
    }
  }

  const timedEntries: Array<{ time: number; text: string; order: number }> = [];
  let order = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || LRC_META_LINE_RE.test(trimmed)) continue;
    if (/^\s*\[offset:\s*[+-]?\d+\s*\]\s*$/i.test(trimmed)) continue;

    LRC_TIMESTAMP_RE.lastIndex = 0;
    const times: number[] = [];
    let m: RegExpExecArray | null;
    while ((m = LRC_TIMESTAMP_RE.exec(trimmed)) !== null) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracRaw = m[3] || "0";
      const frac =
        fracRaw.length === 1
          ? parseInt(fracRaw, 10) / 10
          : fracRaw.length === 2
            ? parseInt(fracRaw, 10) / 100
            : parseInt(fracRaw.slice(0, 3), 10) / 1000;
      times.push(Math.max(0, min * 60 + sec + frac + offsetSec));
    }

    if (times.length > 0) {
      const text = trimmed.replace(LRC_TIMESTAMP_RE, "").trim();
      if (!text) continue;
      for (const t of times) {
        timedEntries.push({ time: t, text, order: order++ });
      }
    }
  }

  // Standard time-synced LRC (merge identical timestamps for bilingual translation lines)
  if (timedEntries.length > 0) {
    timedEntries.sort((a, b) => a.time - b.time || a.order - b.order);
    const merged: LyricLine[] = [];
    for (const entry of timedEntries) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(prev.time - entry.time) < 0.06) {
        if (!prev.sub) {
          prev.sub = entry.text;
        } else {
          prev.sub = `${prev.sub} · ${entry.text}`;
        }
      } else {
        merged.push({ time: entry.time, text: entry.text });
      }
    }
    return merged;
  }

  // Plain-text lyrics fallback: evenly distribute across song duration
  const plainLines = lines
    .map((l) => l.trim())
    .filter((l) => l && !LRC_META_LINE_RE.test(l));
  if (plainLines.length === 0) return [];

  const safeDur = Math.max(30, totalSec || 180);
  const startPad = Math.min(4, safeDur * 0.04);
  const usable = Math.max(10, safeDur - startPad - 4);
  const step = usable / Math.max(plainLines.length, 1);

  return plainLines.map((text, idx) => ({
    time: Number((startPad + idx * step).toFixed(2)),
    text,
  }));
}

function getLyricsForTrack(track: BgmTrackItem, totalSec: number): LyricLine[] {
  if (track.lyrics?.trim()) {
    const parsed = parseLyricsText(track.lyrics, totalSec);
    if (parsed.length > 0) return parsed;
  }
  if (BUILTIN_LYRICS[track.id]) return BUILTIN_LYRICS[track.id];
  return [
    { time: 0, text: track.title, sub: `${track.artist} · 云端臻选音频` },
    { time: 8, text: "纯享旋律流淌中，戴上耳机沉浸这一刻 🎧" },
    { time: 18, text: "窗外雪落无声，冰晶黑胶正在缓缓旋转 ❄️" },
    { time: 30, text: "支持声场 EQ 切换与底部助眠定时功能 ✨" },
    { time: 44, text: "可在后台歌单管理上传 .lrc 歌词或粘贴纯文本歌词 💬" },
  ];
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
  const [sleepNow, setSleepNow] = useState(() => Date.now());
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
    eqPreset: "crystal",
    sleepEndAt: null,
    isRealAudio: Boolean(tracks[0]?.audioUrl?.trim()),
  });

  const haloCanvasRef = useRef<HTMLCanvasElement | null>(null);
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

  useEffect(() => {
    if (!state.sleepEndAt) return;
    setSleepNow(Date.now());
    const id = window.setInterval(() => setSleepNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.sleepEndAt]);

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

  // Live 60fps Real Web Audio FFT Radial Aura + 24-Bar Dock Spectrum
  useEffect(() => {
    const haloCanvas = haloCanvasRef.current;
    const specCanvas = miniSpecCanvasRef.current;
    if (!haloCanvas || !specCanvas) return;

    const haloCtx = haloCanvas.getContext("2d");
    const specCtx = specCanvas.getContext("2d");
    if (!haloCtx || !specCtx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const haloSize = 316;
    haloCanvas.width = haloSize * dpr;
    haloCanvas.height = haloSize * dpr;
    haloCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const specW = 148;
    const specH = 30;
    specCanvas.width = specW * dpr;
    specCanvas.height = specH * dpr;
    specCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const freqData = new Uint8Array(64);

    const render = (now: number) => {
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

      // 1) Circular subtle aura ring around black vinyl
      haloCtx.clearRect(0, 0, haloSize, haloSize);
      const cx = haloSize / 2;
      const cy = haloSize / 2;
      const baseR = 122;
      const rays = 64;

      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 - Math.PI / 2;
        let amp = 0.04;
        if (state.playing) {
          if (hasEnergy) {
            const bin = Math.min(44, Math.floor((i % (rays / 2)) * 1.1) + 1);
            amp = Math.pow(freqData[bin] / 255, 0.78);
          } else {
            amp =
              0.22 +
              0.2 * Math.sin(t * 1.5 + i * 0.35) +
              0.1 * Math.cos(t * 2.1 - i * 0.25);
          }
        }
        const len = 4 + amp * 24;
        const x1 = cx + Math.cos(angle) * baseR;
        const y1 = cy + Math.sin(angle) * baseR;
        const x2 = cx + Math.cos(angle) * (baseR + len);
        const y2 = cy + Math.sin(angle) * (baseR + len);

        haloCtx.beginPath();
        haloCtx.moveTo(x1, y1);
        haloCtx.lineTo(x2, y2);
        haloCtx.lineWidth = 2.2;
        haloCtx.lineCap = "round";
        const hue = 195 + (i / rays) * 140;
        haloCtx.strokeStyle = `hsla(${hue.toFixed(0)}, 92%, 74%, ${(
          0.24 +
          amp * 0.66
        ).toFixed(2)})`;
        haloCtx.stroke();
      }

      // 2) Compact 24-bar FFT spectrum in bottom dock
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

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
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

  const cycleSleepTimer = () => {
    const remainingMin = state.sleepEndAt
      ? Math.ceil((state.sleepEndAt - Date.now()) / 60000)
      : 0;
    const nextMin =
      remainingMin <= 0
        ? 15
        : remainingMin <= 15
          ? 30
          : remainingMin <= 30
            ? 60
            : null;
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-sleep", { detail: { minutes: nextMin } })
    );
  };

  const sleepRemainSec = state.sleepEndAt
    ? Math.max(0, Math.ceil((state.sleepEndAt - sleepNow) / 1000))
    : 0;

  const audioCount = tracks.filter((t) => Boolean(t.audioUrl?.trim())).length;
  const synthCount = tracks.length - audioCount;
  const isLiked = currentTrack ? likedIds.includes(currentTrack.id) : false;

  return (
    <div className="space-y-8">
      {/* Unified Above-The-Fold Crystal Vinyl Music Sanctuary */}
      {currentTrack && (
        <section className="ice-glass-strong relative overflow-hidden rounded-[2.2rem] border border-white/65 shadow-[0_28px_85px_-22px_rgba(14,165,233,0.42)] dark:border-sky-300/25">
          {/* Dynamic Blurred Album Cover Ambient Wash */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src={currentTrack.cover}
              alt=""
              className="h-full w-full scale-125 object-cover opacity-22 blur-3xl saturate-150 transition-all duration-1000 dark:opacity-28"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-white/60 via-sky-50/40 to-pink-50/38 dark:from-slate-950/78 dark:via-slate-900/68 dark:to-indigo-950/78" />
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
                    冬日音乐屋 · 雪境黑胶室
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

          {/* Main Dual-Column Vinyl + Centered Auto-Scrolling Lyrics Stage */}
          <div className="relative grid grid-cols-1 items-center gap-8 px-6 py-7 sm:px-10 sm:py-9 lg:grid-cols-12">
            {/* Left: Iconic Obsidian Black Vinyl + Live 60fps FFT Halo + Pivoting Tonearm */}
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="relative flex h-[304px] w-[304px] items-center justify-center sm:h-[316px] sm:w-[316px]">
                <canvas
                  ref={haloCanvasRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />

                {/* Frosted Acrylic Platter Ring */}
                <div className="relative flex h-[238px] w-[238px] items-center justify-center rounded-full border border-white/70 bg-white/30 p-2.5 shadow-[0_24px_58px_-14px_rgba(2,132,199,0.45)] backdrop-blur-md dark:border-sky-300/35 dark:bg-slate-900/40">
                  {/* Glossy Spinning Obsidian Record (Pauses In-Place) */}
                  <div
                    style={{
                      animationPlayState: state.playing ? "running" : "paused",
                    }}
                    className="animate-spin-slow relative flex h-full w-full items-center justify-center rounded-full bg-[radial-gradient(circle_at_center,#1e293b_0%,#090d16_58%,#17253d_72%,#050811_100%)] shadow-inner"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_45deg,transparent_0deg,rgba(255,255,255,0.18)_35deg,transparent_75deg,transparent_180deg,rgba(125,211,252,0.18)_215deg,transparent_260deg)]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-3 rounded-full border border-white/10"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-6 rounded-full border border-white/8"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-9 rounded-full border border-white/8"
                    />

                    {/* Centered Album Artwork */}
                    <div className="relative h-[126px] w-[126px] overflow-hidden rounded-full border-[3px] border-white/95 shadow-xl">
                      <img
                        src={currentTrack.cover}
                        alt={currentTrack.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/95 bg-slate-950/90 shadow" />
                    </div>
                  </div>
                </div>

                {/* Iconic Top-Mounted Pivoting Metallic Crystal Tonearm */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: state.playing ? "rotate(6deg)" : "rotate(-22deg)",
                  }}
                  className="pointer-events-none absolute left-1/2 top-1 z-20 -ml-2 origin-[12px_12px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-slate-100 to-sky-300 shadow-lg">
                    <span className="h-2 w-2 rounded-full bg-slate-500" />
                  </div>
                  <svg
                    width="82"
                    height="112"
                    viewBox="0 0 82 112"
                    fill="none"
                    className="-mt-2 ml-2 drop-shadow-md"
                  >
                    <path
                      d="M4 2 L10 64 L44 96"
                      stroke="url(#tonearmGrad)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect
                      x="38"
                      y="88"
                      width="14"
                      height="18"
                      rx="3"
                      transform="rotate(38 45 97)"
                      fill="#e0f2fe"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                    />
                    <defs>
                      <linearGradient
                        id="tonearmGrad"
                        x1="0"
                        y1="0"
                        x2="50"
                        y2="100"
                      >
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="55%" stopColor="#bae6fd" />
                        <stop offset="100%" stopColor="#f472b6" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>
            </div>

            {/* Right: Track Info + Faded Auto-Scrolling Lyrics */}
            <div className="flex flex-col space-y-4 lg:col-span-7">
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
                        <p className={active ? "ice-text-gradient" : ""}>
                          {line.text}
                        </p>
                        {line.sub && (
                          <p className="mt-0.5 text-[11px] font-normal opacity-75">
                            {line.sub}
                          </p>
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

                <button
                  type="button"
                  onClick={cycleSleepTimer}
                  title="定时助眠关闭（15 / 30 / 60 分钟循环）"
                  className={`inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition ${
                    sleepRemainSec > 0
                      ? "border-pink-400/60 bg-pink-400/18 text-pink-600 dark:text-pink-300"
                      : "border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/45"
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  <span className="font-mono">
                    {sleepRemainSec > 0 ? formatTime(sleepRemainSec) : "定时"}
                  </span>
                </button>
              </div>

              {/* Right: Live Compact FFT Spectrum + DSP EQ + Volume */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <canvas
                  ref={miniSpecCanvasRef}
                  aria-hidden="true"
                  className="hidden h-[28px] w-[124px] xl:block"
                />

                <div className="flex items-center rounded-full border border-sky-300/35 bg-white/50 p-0.5 dark:bg-slate-900/50">
                  <Sliders className="ml-1.5 mr-1 h-3 w-3 text-sky-500" />
                  {EQ_PRESETS.map((preset) => {
                    const active = (state.eqPreset || "crystal") === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        title={preset.desc}
                        onClick={() =>
                          window.dispatchEvent(
                            new CustomEvent("yukilog:bgm-eq", {
                              detail: { preset: preset.key },
                            })
                          )
                        }
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                          active
                            ? "bg-gradient-to-r from-sky-500 to-cyan-400 text-white shadow-sm"
                            : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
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
                    className="h-1.5 w-16 cursor-pointer accent-sky-500"
                  />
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
