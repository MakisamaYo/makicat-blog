"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Cloud,
  Disc3,
  ExternalLink,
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

function buildNeteaseEmbedUrl(
  id: string,
  type: "song" | "playlist" | "album" = "song"
): { src: string; height: number; webUrl: string; typeLabel: string } {
  const cleanId = id.replace(/[^0-9]/g, "");
  if (type === "playlist") {
    return {
      src: `https://music.163.com/outchain/player?type=0&id=${cleanId}&auto=0&height=280`,
      height: 300,
      webUrl: `https://music.163.com/#/playlist?id=${cleanId}`,
      typeLabel: "官方歌单",
    };
  }
  if (type === "album") {
    return {
      src: `https://music.163.com/outchain/player?type=1&id=${cleanId}&auto=0&height=280`,
      height: 300,
      webUrl: `https://music.163.com/#/album?id=${cleanId}`,
      typeLabel: "官方专辑",
    };
  }
  return {
    src: `https://music.163.com/outchain/player?type=2&id=${cleanId}&auto=0&height=66`,
    height: 86,
    webUrl: `https://music.163.com/#/song?id=${cleanId}`,
    typeLabel: "官方单曲",
  };
}

const EQ_PRESETS: { key: AcousticPreset; label: string; desc: string }[] = [
  { key: "crystal", label: "原声清澈", desc: "平直通透 · 原汁原味" },
  { key: "hall", label: "冰雪大厅", desc: "高频清亮 · 空间空气感" },
  { key: "lofi", label: "黑胶暖音", desc: "柔焦低通 · 深夜护耳" },
];

const BUILTIN_LYRICS: Record<string, LyricLine[]> = {
  "ne-owari-no-sekai": [
    { time: 0, text: "終わりの世界から", sub: "やなぎなぎ × 麻枝准 · 终末行星的情歌" },
    { time: 10, text: "清澈空灵的声线划破终末世界的漫天星尘，每一句都是青春的回响 ✨" },
  ],
  "ne-shionari": [
    { time: 0, text: "潮鳴り · CLANNAD", sub: "折戸伸治 · Key 社催泪神曲" },
    { time: 10, text: "像潮水轻轻拍打冬日海岸，只要前奏响起就会想起小镇的漫天光玉 💙" },
  ],
  "ne-tooi-sora-e": [
    { time: 0, text: "ヨスガノソラ メインテーマ -遠い空へ-", sub: "市川淳 · 遥远的天空" },
    { time: 10, text: "钢琴与大提琴交织出极致温柔的夏日与远空，百听不厌的纯音乐经典 ❄️" },
  ],
  "ne-sabishii-yoru": [
    { time: 0, text: "寂しい夜", sub: "三輪学 · 静谧冬夜旋律" },
    { time: 10, text: "适合深夜独处写代码或看雪时循环的一首温柔小品 🌙" },
  ],
  "ne-dango-daikazoku": [
    { time: 0, text: "だんご大家族 · CLANNAD ED", sub: "麻枝准 / 茶太 · 团子大家族" },
    { time: 10, text: "温柔治愈的八音盒童谣，听完心底立刻变得暖融融的 🍡" },
  ],
  "ne-natsukage": [
    { time: 0, text: "夏影 · AIR OST", sub: "麻枝准 · 永恒的仲夏记忆" },
    { time: 10, text: "几粒干净的钢琴音符，就能把人瞬间带回微风拂过海堤的那个夏天 ✨" },
  ],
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
  "aurora-lullaby": [
    { time: 0, text: "极光夜曲 · Glacier Nocturne", sub: "Snowfield Lo-Fi · 深夜冰川" },
    { time: 6, text: "当整座城市沉入深蓝的极光雪夜" },
    { time: 14, text: "键盘的微光像一颗孤独却温柔的北极星" },
    { time: 22, text: "低沉和弦漫过冰川，把白天的喧嚣轻轻抚平" },
    { time: 31, text: "窗外风声很轻，耳机里的世界很安静" },
    { time: 40, text: "慢慢呼吸，把烦恼交给缓缓流淌的蓝调夜曲 🌙" },
    { time: 50, text: "明天醒来，又会是晴朗透亮的初雪清晨 ✨" },
  ],
  "winter-window": [
    { time: 0, text: "窗边的热可可 · Blue Hour", sub: "KyoAni Café Mood · 午后蓝调" },
    { time: 6, text: "午后四点的光线把云层染成温柔的蔚蓝与樱粉" },
    { time: 14, text: "杯沿升起一缕热可可的甜香，氤氲了玻璃窗" },
    { time: 22, text: "像京都动画镜头里缓慢摇过的那个冬天" },
    { time: 30, text: "轻快的音符跳跃在琴键与暖气片之间" },
    { time: 39, text: "和 Maki Cat 一起摸鱼听歌，就是最好的时光 🐾" },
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
  "astral-snow-express": [
    { time: 0, text: "星穹初雪列车 · Starlight Bell", sub: "Astral Crystal Box · 雅利洛-VI" },
    { time: 6, text: "汽笛鸣响，列车穿过雅利洛-VI 的漫天白雪" },
    { time: 14, text: "车厢窗外是流动的银河、碎星与冰晶极光" },
    { time: 22, text: "清脆的星光铃音敲响新一轮的开拓旅程" },
    { time: 31, text: "愿此行，终抵群星 ✨" },
    { time: 40, text: "无论下一站去往哪片星海，旋律始终同行 🚂" },
  ],
};

function getLyricsForTrack(track: BgmTrackItem): LyricLine[] {
  if (BUILTIN_LYRICS[track.id]) return BUILTIN_LYRICS[track.id];
  return [
    { time: 0, text: track.title, sub: `${track.artist} · 云端臻选音频` },
    { time: 8, text: "纯享旋律流淌中，戴上耳机沉浸这一刻 🎧" },
    { time: 18, text: "窗外雪落无声，冰晶黑胶正在缓缓旋转 ❄️" },
    { time: 30, text: "支持声场 EQ 切换与底部助眠定时功能 ✨" },
    { time: 44, text: "欢迎在下方雪境留言板分享你的听歌心情与点歌推荐 💬" },
  ];
}

export function MusicZone({
  tracks,
  ostHighlights,
}: {
  tracks: BgmTrackItem[];
  ostHighlights: AcgItem[];
}) {
  const [filter, setFilter] = useState<"all" | "netease" | "audio" | "synth">(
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
  // Track selected explicitly inside /music (so NetEase embeds work independently without triggering synth)
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    tracks[0]?.id || ""
  );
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

  // Subscribe to global BgmPlayer state
  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<SyncedPlaybackState>).detail;
      if (detail) {
        setState(detail);
        if (detail.playing && detail.trackId) {
          setSelectedTrackId(detail.trackId);
        }
      }
      const sr = window.__yukilogAudio?.getSampleRate?.();
      if (sr) setSampleRateKhz((sr / 1000).toFixed(1));
    };
    window.addEventListener("yukilog:bgm-state", onState);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onState);
  }, []);

  const currentTrack = useMemo(() => {
    const bySelected = tracks.find((t) => t.id === selectedTrackId);
    if (bySelected) return bySelected;
    const byState = tracks.find((t) => t.id === state.trackId);
    if (byState) return byState;
    return tracks[0];
  }, [tracks, selectedTrackId, state.trackId]);

  const isNeteaseTrack = Boolean(currentTrack?.neteaseId?.trim());
  const neteaseEmbed = useMemo(() => {
    if (!currentTrack?.neteaseId) return null;
    return buildNeteaseEmbedUrl(
      currentTrack.neteaseId,
      currentTrack.neteaseType || "song"
    );
  }, [currentTrack]);

  const isLocalPlaying = !isNeteaseTrack && state.playing;

  const totalSec = useMemo(() => {
    if (state.isRealAudio && state.duration > 0) return state.duration;
    return parseDurationToSec(currentTrack?.duration);
  }, [state.isRealAudio, state.duration, currentTrack?.duration]);

  useEffect(() => {
    setSynthElapsed(0);
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!isLocalPlaying || state.isRealAudio) return;
    const id = window.setInterval(() => {
      setSynthElapsed((prev) => (prev + 0.5 >= totalSec ? 0 : prev + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [isLocalPlaying, state.isRealAudio, totalSec]);

  const effectiveTime = state.isRealAudio ? state.currentTime : synthElapsed;

  useEffect(() => {
    if (!state.sleepEndAt) return;
    setSleepNow(Date.now());
    const id = window.setInterval(() => setSleepNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.sleepEndAt]);

  const lyrics = useMemo(
    () => (currentTrack ? getLyricsForTrack(currentTrack) : []),
    [currentTrack]
  );

  const activeLyricIdx = useMemo(() => {
    if (lyrics.length === 0) return 0;
    const loopT =
      lyrics.length > 1
        ? effectiveTime % Math.max(62, lyrics[lyrics.length - 1].time + 12)
        : effectiveTime;
    let active = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (loopT >= lyrics[i].time) active = i;
    }
    return active;
  }, [lyrics, effectiveTime]);

  useEffect(() => {
    if (isNeteaseTrack) return;
    const container = lyricsBoxRef.current;
    const el = lyricItemRefs.current[activeLyricIdx];
    if (!container || !el) return;
    const targetScroll =
      el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetScroll),
      behavior: "smooth",
    });
  }, [activeLyricIdx, currentTrack?.id, isNeteaseTrack]);

  // Live 60fps Audio-Reactive Circular Halo + Compact 24-Bar Dock FFT Spectrum
  useEffect(() => {
    const haloCanvas = haloCanvasRef.current;
    const specCanvas = miniSpecCanvasRef.current;
    if (!haloCanvas) return;

    const haloCtx = haloCanvas.getContext("2d");
    const specCtx = specCanvas?.getContext("2d") || null;
    if (!haloCtx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const haloSize = 310;
    haloCanvas.width = haloSize * dpr;
    haloCanvas.height = haloSize * dpr;
    haloCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const specW = 148;
    const specH = 30;
    if (specCanvas && specCtx) {
      specCanvas.width = specW * dpr;
      specCanvas.height = specH * dpr;
      specCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    let rafId = 0;
    const freqData = new Uint8Array(64);

    const render = (now: number) => {
      const analyser = window.__yukilogAudio?.getAnalyser?.() || null;
      let hasEnergy = false;
      if (analyser && isLocalPlaying) {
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
      const baseR = 120;
      const rays = 60;

      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 - Math.PI / 2;
        let amp = isNeteaseTrack
          ? 0.14 + 0.08 * Math.sin(t * 0.8 + i * 0.3)
          : 0.04;
        if (isLocalPlaying) {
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
        const len = 4 + amp * 22;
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
          amp * 0.65
        ).toFixed(2)})`;
        haloCtx.stroke();
      }

      // 2) Compact 24-bar FFT spectrum in bottom dock
      if (specCtx) {
        specCtx.clearRect(0, 0, specW, specH);
        const barCount = 24;
        const gap = 2.5;
        const barW = (specW - gap * (barCount - 1)) / barCount;
        for (let i = 0; i < barCount; i++) {
          let norm = 0.14;
          if (isLocalPlaying) {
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
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isLocalPlaying, isNeteaseTrack]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      const hasNetease = Boolean(t.neteaseId?.trim());
      const hasAudio = Boolean(t.audioUrl?.trim());
      if (filter === "netease" && !hasNetease) return false;
      if (filter === "audio" && (!hasAudio || hasNetease)) return false;
      if (filter === "synth" && (hasAudio || hasNetease)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
      );
    });
  }, [tracks, filter, query]);

  const selectTrack = (track: BgmTrackItem, autoPlay?: boolean) => {
    setSelectedTrackId(track.id);
    if (track.neteaseId?.trim()) {
      // Pause global synth engine so NetEase official iframe never overlaps audio
      window.dispatchEvent(
        new CustomEvent("yukilog:bgm-select", {
          detail: { id: track.id, autoPlay: false },
        })
      );
      return;
    }
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-select", {
        detail: { id: track.id, autoPlay },
      })
    );
  };

  const stepTrack = (delta: number) => {
    if (tracks.length === 0) return;
    const curIdx = Math.max(
      0,
      tracks.findIndex((t) => t.id === currentTrack?.id)
    );
    let nextIdx = (curIdx + delta + tracks.length) % tracks.length;
    if (playMode === "shuffle" && tracks.length > 1) {
      const pool = tracks
        .map((_, idx) => idx)
        .filter((idx) => idx !== curIdx);
      nextIdx = pool[Math.floor(Math.random() * pool.length)];
    } else if (playMode === "single" && delta > 0) {
      nextIdx = curIdx;
    }
    const target = tracks[nextIdx];
    if (target) {
      selectTrack(target, !target.neteaseId);
    }
  };

  const togglePlay = () => {
    if (isNeteaseTrack) return;
    window.dispatchEvent(new Event("yukilog:bgm-toggle"));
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

  const neteaseCount = tracks.filter((t) => Boolean(t.neteaseId?.trim())).length;
  const audioCount = tracks.filter(
    (t) => Boolean(t.audioUrl?.trim()) && !t.neteaseId?.trim()
  ).length;
  const synthCount = tracks.length - neteaseCount - audioCount;
  const isLiked = currentTrack ? likedIds.includes(currentTrack.id) : false;

  return (
    <div className="space-y-8">
      {/* NetEase Cloud Music Signature Player Card */}
      {currentTrack && (
        <section className="ice-glass-strong relative overflow-hidden rounded-[2rem] border border-white/65 shadow-[0_28px_80px_-22px_rgba(14,165,233,0.42)] dark:border-sky-300/25">
          {/* Dynamic Blurred Album Cover Ambient Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src={currentTrack.cover}
              alt=""
              className="h-full w-full scale-125 object-cover opacity-20 blur-3xl saturate-150 transition-all duration-1000 dark:opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-white/55 via-sky-50/35 to-pink-50/35 dark:from-slate-950/75 dark:via-slate-900/65 dark:to-indigo-950/75" />
          </div>

          {/* Top Pastel Accent Ribbon */}
          <div
            aria-hidden="true"
            className="relative h-1 w-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400"
          />

          {/* Main Dual-Column Vinyl + Official NetEase Embed / Scrolling Lyrics Stage */}
          <div className="relative grid grid-cols-1 items-center gap-8 px-6 pb-6 pt-7 sm:px-10 sm:pt-9 lg:grid-cols-12">
            {/* Left: Iconic NetEase Black Vinyl Disc + Swinging Tonearm */}
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="relative flex h-[300px] w-[300px] items-center justify-center sm:h-[316px] sm:w-[316px]">
                <canvas
                  ref={haloCanvasRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />

                <div className="relative flex h-[236px] w-[236px] items-center justify-center rounded-full border border-white/65 bg-white/25 p-2.5 shadow-[0_22px_55px_-12px_rgba(2,132,199,0.45)] backdrop-blur-md dark:border-sky-300/35 dark:bg-slate-900/35">
                  <div
                    style={{
                      animationPlayState:
                        isLocalPlaying || isNeteaseTrack ? "running" : "paused",
                    }}
                    className="animate-spin-slow relative flex h-full w-full items-center justify-center rounded-full bg-[radial-gradient(circle_at_center,#1e293b_0%,#090d16_58%,#17253d_72%,#050811_100%)] shadow-inner"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_45deg,transparent_0deg,rgba(255,255,255,0.16)_35deg,transparent_75deg,transparent_180deg,rgba(125,211,252,0.16)_215deg,transparent_260deg)]"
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

                    <div className="relative h-[126px] w-[126px] overflow-hidden rounded-full border-[3px] border-white/90 shadow-xl">
                      <img
                        src={currentTrack.cover}
                        alt={currentTrack.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/95 bg-slate-950/90 shadow" />
                    </div>
                  </div>
                </div>

                {/* Top-Mounted Pivoting Metallic Tonearm */}
                <div
                  aria-hidden="true"
                  style={{
                    transform:
                      isLocalPlaying || isNeteaseTrack
                        ? "rotate(6deg)"
                        : "rotate(-22deg)",
                  }}
                  className="pointer-events-none absolute left-1/2 top-1 z-20 -ml-2 origin-[12px_12px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-slate-200 to-sky-300 shadow-lg">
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

            {/* Right: Song Header + Official NetEase Player OR Auto-Scrolling Lyrics */}
            <div className="flex flex-col space-y-4 lg:col-span-7">
              <div className="space-y-1.5 text-center lg:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                  {isNeteaseTrack && neteaseEmbed ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/50 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-600 dark:text-rose-300">
                      <Cloud className="h-3 w-3" />
                      网易云{neteaseEmbed.typeLabel}外链
                    </span>
                  ) : (
                    <span className="rounded-md border border-pink-400/50 bg-pink-500/15 px-2 py-0.5 font-mono text-[10px] font-extrabold text-pink-600 dark:text-pink-300">
                      {state.isRealAudio ? "SQ 无损" : "SYNTH HI-FI"}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/40 bg-white/45 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:bg-slate-900/45 dark:text-sky-200">
                    <Radio className="h-3 w-3 text-cyan-500" />
                    {isNeteaseTrack
                      ? `ID #${currentTrack.neteaseId}`
                      : `${sampleRateKhz}kHz · ${currentTrack.bpm || 74} BPM`}
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-3xl">
                  {currentTrack.title}
                </h2>
                <p className="text-xs font-medium text-[var(--fg-secondary)] sm:text-sm">
                  歌手：
                  <span className="font-bold text-sky-600 dark:text-sky-300">
                    {currentTrack.artist}
                  </span>
                  <span className="mx-2 opacity-40">|</span>
                  专辑：<span>Maki Cat 雪境私藏辑</span>
                </p>
              </div>

              {isNeteaseTrack && neteaseEmbed ? (
                /* Official NetEase Cloud Music Embedded Player Card */
                <div className="space-y-3.5">
                  {lyrics[1]?.text && (
                    <p className="rounded-2xl border border-sky-300/30 bg-white/45 px-4 py-2.5 text-xs leading-relaxed text-[var(--fg-secondary)] dark:bg-slate-900/45">
                      ✨ {lyrics[1].text}
                    </p>
                  )}

                  <div className="overflow-hidden rounded-2xl border border-sky-300/45 bg-white/80 p-1.5 shadow-lg shadow-sky-400/15 backdrop-blur-md dark:border-sky-300/25 dark:bg-slate-900/75">
                    <iframe
                      key={`${currentTrack.id}-${currentTrack.neteaseId}`}
                      title={`网易云音乐 - ${currentTrack.title}`}
                      src={neteaseEmbed.src}
                      width="100%"
                      height={neteaseEmbed.height}
                      frameBorder="0"
                      allow="autoplay; encrypted-media"
                      className="w-full rounded-xl"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => stepTrack(-1)}
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-300/40 bg-white/55 px-3 py-1.5 text-xs font-bold text-[var(--fg-primary)] transition hover:border-sky-400 dark:bg-slate-900/50"
                      >
                        <SkipBack className="h-3.5 w-3.5" />
                        上一首
                      </button>
                      <button
                        type="button"
                        onClick={() => stepTrack(1)}
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-300/40 bg-white/55 px-3 py-1.5 text-xs font-bold text-[var(--fg-primary)] transition hover:border-sky-400 dark:bg-slate-900/50"
                      >
                        下一首
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLike(currentTrack.id)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          isLiked
                            ? "border-rose-400/60 bg-rose-500/15 text-rose-600 dark:text-rose-300"
                            : "border-sky-300/40 bg-white/55 text-[var(--fg-secondary)] hover:border-rose-300 dark:bg-slate-900/50"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`}
                        />
                        {isLiked ? "已收藏" : "红心"}
                      </button>
                    </div>

                    <a
                      href={neteaseEmbed.webUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
                    >
                      <span>去网易云原曲页收听</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <p className="text-[11px] text-[var(--fg-muted)]">
                    小提示：通过网易云音乐官方外链组件合法播放；如遇版权/VIP 曲目仅支持试听，可点击右侧按钮直达网易云客户端收听完整版。
                  </p>
                </div>
              ) : (
                /* NetEase-Style Faded Center-Scrolling Lyrics Container (Local Audio / Crystal Synth) */
                <div
                  ref={lyricsBoxRef}
                  style={{
                    maskImage:
                      "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
                  }}
                  className="relative h-[220px] overflow-y-auto px-2 py-12 text-center lg:text-left [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                              : "text-xs font-medium text-[var(--fg-muted)] opacity-70 hover:opacity-100 sm:text-sm"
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
              )}
            </div>
          </div>

          {/* Bottom Integrated NetEase-Style Dock Control Bar (for Local Audio & Crystal Synth) */}
          {!isNeteaseTrack && (
            <div className="relative border-t border-sky-300/25 bg-white/55 px-5 pb-5 pt-3.5 backdrop-blur-xl sm:px-8 dark:bg-slate-950/55">
              <div className="mb-3.5 flex items-center gap-3">
                <span className="w-10 font-mono text-[11px] font-semibold text-[var(--fg-muted)]">
                  {formatTime(effectiveTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={totalSec}
                  step={0.5}
                  value={Math.min(effectiveTime, totalSec)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="播放进度条"
                  className="h-1.5 flex-1 cursor-pointer accent-sky-500"
                />
                <span className="w-10 text-right font-mono text-[11px] font-semibold text-[var(--fg-muted)]">
                  {formatTime(totalSec)}
                </span>
              </div>

              <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                <div className="flex items-center gap-3">
                  <img
                    src={currentTrack.cover}
                    alt={currentTrack.title}
                    className="h-10 w-10 rounded-xl border border-white/75 object-cover shadow-sm"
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
                    onClick={() => stepTrack(-1)}
                    aria-label="上一首"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-primary)] transition hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-300"
                  >
                    <SkipBack className="h-4 w-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isLocalPlaying ? "暂停播放" : "开始播放"}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-cyan-400 to-pink-400 text-white shadow-[0_10px_28px_-6px_rgba(14,165,233,0.68)] transition hover:scale-105 active:scale-95"
                  >
                    {isLocalPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => stepTrack(1)}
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

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <canvas
                    ref={miniSpecCanvasRef}
                    aria-hidden="true"
                    className="hidden h-[28px] w-[124px] xl:block"
                  />

                  <div className="flex items-center rounded-full border border-sky-300/35 bg-white/45 p-0.5 dark:bg-slate-900/50">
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
                              ? "bg-sky-500 text-white shadow-sm"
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
          )}
        </section>
      )}

      {/* NetEase-Style Cloud Tracklist Table */}
      <section className="ice-glass space-y-5 rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-base font-extrabold text-[var(--fg-primary)]">
              <ListMusic className="h-4 w-4 text-pink-400" />
              播放列表
            </span>
            {[
              { key: "all" as const, label: "全部", count: tracks.length },
              { key: "netease" as const, label: "网易云官方", count: neteaseCount },
              { key: "audio" as const, label: "云端音频", count: audioCount },
              { key: "synth" as const, label: "冰晶八音盒", count: synthCount },
            ].map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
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
              placeholder="搜歌名或歌手..."
              className="w-full rounded-xl border border-sky-300/40 bg-white/65 py-1.5 pl-8 pr-3 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
            />
          </div>
        </div>

        {/* Table Header */}
        <div className="hidden grid-cols-12 items-center border-b border-sky-300/20 px-4 pb-2 text-[11px] font-bold text-[var(--fg-muted)] sm:grid">
          <span className="col-span-1">#</span>
          <span className="col-span-5">歌曲标题</span>
          <span className="col-span-3">歌手 / 创作者</span>
          <span className="col-span-2">音质来源</span>
          <span className="col-span-1 text-right">时长</span>
        </div>

        {filteredTracks.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--fg-muted)]">
            这个分类里还没有曲目呢～站长可在后台随时粘贴网易云链接或上传标准音频 🎵
          </p>
        ) : (
          <div className="space-y-1.5">
            {filteredTracks.map((track, idx) => {
              const isCurrent = track.id === currentTrack?.id;
              const hasNetease = Boolean(track.neteaseId?.trim());
              const hasAudio = Boolean(track.audioUrl?.trim());
              const isRowSpinning =
                isCurrent && (hasNetease || state.playing);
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
                  className={`group grid cursor-pointer grid-cols-12 items-center gap-2 rounded-2xl border px-3 py-2.5 transition sm:px-4 ${
                    isCurrent
                      ? "border-sky-400/60 bg-gradient-to-r from-sky-500/18 via-cyan-400/12 to-pink-400/12 shadow-sm"
                      : "border-transparent hover:border-sky-300/35 hover:bg-white/55 dark:hover:bg-slate-900/45"
                  }`}
                >
                  <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                    {isRowSpinning ? (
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
                  </div>

                  <div className="col-span-8 flex min-w-0 items-center gap-3 sm:col-span-5">
                    <img
                      src={track.cover}
                      alt={track.title}
                      className="h-10 w-10 shrink-0 rounded-xl border border-white/70 object-cover shadow-sm"
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-bold ${
                          isCurrent
                            ? "text-sky-700 dark:text-sky-200"
                            : "text-[var(--fg-primary)]"
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--fg-muted)] sm:hidden">
                        {track.artist}
                      </p>
                    </div>
                  </div>

                  <div className="col-span-3 hidden truncate text-xs text-[var(--fg-secondary)] sm:block">
                    {track.artist}
                  </div>

                  <div className="col-span-2 hidden items-center gap-1.5 sm:flex">
                    {hasNetease ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/45 bg-rose-500/12 px-2.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                        <Cloud className="h-2.5 w-2.5" />
                        网易云官方
                      </span>
                    ) : (
                      <span className="ice-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-200">
                        <Music2 className="h-2.5 w-2.5" />
                        {hasAudio ? "SQ 云端音频" : "冰晶八音盒"}
                      </span>
                    )}
                  </div>

                  <div className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(track.id);
                      }}
                      aria-label="红心收藏"
                      className={`transition ${
                        trackLiked
                          ? "text-rose-500"
                          : "text-[var(--fg-muted)] opacity-0 hover:text-rose-400 group-hover:opacity-100"
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${trackLiked ? "fill-current" : ""}`}
                      />
                    </button>
                    <span className="font-mono text-xs text-[var(--fg-muted)]">
                      {track.duration || "03:30"}
                    </span>
                  </div>
                </div>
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
