"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CloudRain,
  Disc3,
  Flame,
  Headphones,
  Music2,
  Pause,
  Play,
  Radio,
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
  Wind,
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

type AmbientKey = "snowWind" | "fireplace" | "blueRain";

interface AmbientChannelState {
  enabled: boolean;
  volume: number;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const EQ_PRESETS: { key: AcousticPreset; label: string; desc: string }[] = [
  { key: "crystal", label: "✨ 原声清澈", desc: "平直通透 · 原汁原味" },
  { key: "hall", label: "❄️ 冰雪大厅", desc: "高频清亮 · 空间空气感" },
  { key: "lofi", label: "☕ 深夜留声机", desc: "柔焦暖音 · 护耳助眠" },
];

const AMBIENT_META: {
  key: AmbientKey;
  title: string;
  subtitle: string;
  icon: typeof Wind;
  accent: string;
}[] = [
  {
    key: "snowWind",
    title: "窗外初雪微风",
    subtitle: "轻柔粉噪风声 · 沉浸写代码",
    icon: Wind,
    accent: "from-sky-400 to-cyan-300",
  },
  {
    key: "fireplace",
    title: "冬夜壁炉微火",
    subtitle: "温暖低频木柴 · 治愈暖意",
    icon: Flame,
    accent: "from-amber-400 to-rose-400",
  },
  {
    key: "blueRain",
    title: "蓝调细雨敲窗",
    subtitle: "清脆雨滴白噪 · 专注放空",
    icon: CloudRain,
    accent: "from-indigo-400 to-sky-400",
  },
];

export function MusicZone({
  tracks,
  ostHighlights,
}: {
  tracks: BgmTrackItem[];
  ostHighlights: AcgItem[];
}) {
  const [filter, setFilter] = useState<"all" | "audio" | "synth">("all");
  const [query, setQuery] = useState("");
  const [sleepNow, setSleepNow] = useState(() => Date.now());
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

  // Independent Web Audio Ambient Soundscape Mixer
  const [ambient, setAmbient] = useState<Record<AmbientKey, AmbientChannelState>>({
    snowWind: { enabled: false, volume: 0.45 },
    fireplace: { enabled: false, volume: 0.42 },
    blueRain: { enabled: false, volume: 0.4 },
  });

  const haloCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const peaksRef = useRef<number[]>(Array(36).fill(0.08));

  // Web Audio nodes for Ambient Mixer
  const ambCtxRef = useRef<AudioContext | null>(null);
  const ambNodesRef = useRef<
    Partial<Record<AmbientKey, { gain: GainNode; stop: () => void }>>
  >({});

  // Subscribe to global BgmPlayer state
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

  // Tick sleep countdown display
  useEffect(() => {
    if (!state.sleepEndAt) return;
    setSleepNow(Date.now());
    const id = window.setInterval(() => setSleepNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.sleepEndAt]);

  // Real 60fps Web Audio FFT Canvas Visualizer (Circular Halo + 36-Bar Peak-Hold Spectrum)
  useEffect(() => {
    const haloCanvas = haloCanvasRef.current;
    const specCanvas = specCanvasRef.current;
    if (!haloCanvas || !specCanvas) return;

    const haloCtx = haloCanvas.getContext("2d");
    const specCtx = specCanvas.getContext("2d");
    if (!haloCtx || !specCtx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const haloSize = 310;
    haloCanvas.width = haloSize * dpr;
    haloCanvas.height = haloSize * dpr;
    haloCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const specW = 540;
    const specH = 74;
    specCanvas.width = specW * dpr;
    specCanvas.height = specH * dpr;
    specCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const freqData = new Uint8Array(64);
    const barCount = 36;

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

      const t = now * 0.0038;

      // 1) Draw Circular Audio-Reactive Halo Ring around Vinyl
      haloCtx.clearRect(0, 0, haloSize, haloSize);
      const cx = haloSize / 2;
      const cy = haloSize / 2;
      const baseR = 116;
      const rays = 64;

      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 - Math.PI / 2;
        let amp = 0.06;
        if (state.playing) {
          if (hasEnergy) {
            const bin = Math.min(44, Math.floor((i % (rays / 2)) * 1.1) + 1);
            amp = Math.pow(freqData[bin] / 255, 0.78);
          } else {
            amp =
              0.24 +
              0.22 * Math.sin(t * 1.6 + i * 0.35) +
              0.12 * Math.cos(t * 2.1 - i * 0.22);
          }
        }
        const len = 5 + amp * 26;
        const x1 = cx + Math.cos(angle) * baseR;
        const y1 = cy + Math.sin(angle) * baseR;
        const x2 = cx + Math.cos(angle) * (baseR + len);
        const y2 = cy + Math.sin(angle) * (baseR + len);

        haloCtx.beginPath();
        haloCtx.moveTo(x1, y1);
        haloCtx.lineTo(x2, y2);
        haloCtx.lineWidth = 2.6;
        haloCtx.lineCap = "round";
        const hue = 195 + (i / rays) * 135; // Sky blue -> cyan -> lavender -> sakura pink
        haloCtx.strokeStyle = `hsla(${hue.toFixed(0)}, 92%, 72%, ${(
          0.28 +
          amp * 0.68
        ).toFixed(2)})`;
        haloCtx.stroke();
      }

      // 2) Draw 36-Bar Peak-Hold Crystal Spectrum
      specCtx.clearRect(0, 0, specW, specH);
      const gap = 4;
      const barW = (specW - gap * (barCount - 1)) / barCount;

      for (let i = 0; i < barCount; i++) {
        let norm = 0.07;
        if (state.playing) {
          if (hasEnergy) {
            const bin = Math.min(42, Math.floor((i / barCount) * 34) + 1);
            norm = Math.max(0.08, Math.min(1, Math.pow(freqData[bin] / 255, 0.74) * 1.15));
          } else {
            norm = Math.max(
              0.1,
              Math.min(
                0.92,
                0.38 + 0.32 * Math.sin(t * 1.5 + i * 0.42) + 0.16 * Math.cos(t * 2.2 - i * 0.28)
              )
            );
          }
        }

        // Smooth gravity peak-hold cap
        const prevPeak = peaksRef.current[i] ?? 0.08;
        const nextPeak = norm >= prevPeak ? norm : Math.max(0.08, prevPeak - 0.012);
        peaksRef.current[i] = nextPeak;

        const barH = Math.max(4, norm * (specH - 12));
        const x = i * (barW + gap);
        const y = specH - barH;

        const grad = specCtx.createLinearGradient(0, specH, 0, 0);
        if (i % 4 === 0) {
          grad.addColorStop(0, "rgba(14, 165, 233, 0.9)");
          grad.addColorStop(0.55, "rgba(125, 211, 252, 0.92)");
          grad.addColorStop(1, "rgba(244, 114, 182, 0.95)");
        } else {
          grad.addColorStop(0, "rgba(2, 132, 199, 0.88)");
          grad.addColorStop(0.6, "rgba(34, 211, 238, 0.9)");
          grad.addColorStop(1, "rgba(165, 180, 252, 0.95)");
        }

        specCtx.fillStyle = grad;
        specCtx.beginPath();
        specCtx.roundRect(x, y, barW, barH, 4);
        specCtx.fill();

        // Luminous floating peak cap
        const peakY = specH - Math.max(5, nextPeak * (specH - 12)) - 4;
        specCtx.fillStyle =
          i % 4 === 0 ? "rgba(244, 114, 182, 0.95)" : "rgba(255, 255, 255, 0.92)";
        specCtx.beginPath();
        specCtx.roundRect(x, Math.max(1, peakY), barW, 2.5, 2);
        specCtx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [state.playing]);

  // Synthesize Real Ambient Winter Soundscapes (Zero external MP3 dependency)
  const ensureAmbientCtx = () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ambCtxRef.current) {
      ambCtxRef.current = new AudioCtx();
    }
    if (ambCtxRef.current.state === "suspended") {
      void ambCtxRef.current.resume().catch(() => {});
    }
    return ambCtxRef.current;
  };

  const startAmbientChannel = (key: AmbientKey, vol: number) => {
    const ctx = ensureAmbientCtx();
    if (!ctx) return;

    // Create 3-second seamless noise buffer
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);

    if (key === "snowWind") {
      // Soft pink noise for winter breeze
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45;
      }
    } else if (key === "fireplace") {
      // Warm brown rumble + occasional gentle wooden crackles
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        const crackle = Math.random() > 0.9988 ? (Math.random() * 2 - 1) * 0.65 : 0;
        data[i] = last * 2.2 + crackle;
      }
    } else {
      // Blue-hour soft rain texture
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        const drop = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.55 : 0;
        data[i] = white * 0.28 + drop;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (key === "snowWind") {
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.7;
    } else if (key === "fireplace") {
      filter.type = "lowpass";
      filter.frequency.value = 520;
    } else {
      filter.type = "bandpass";
      filter.frequency.value = 1850;
      filter.Q.value = 0.55;
    }

    const gain = ctx.createGain();
    gain.gain.value = vol * 0.35;

    // Slow gentle LFO breathing for snow wind
    let lfo: OscillatorNode | null = null;
    if (key === "snowWind") {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    ambNodesRef.current[key] = {
      gain,
      stop: () => {
        try {
          src.stop();
          lfo?.stop();
          src.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // ignore already stopped
        }
      },
    };
  };

  const toggleAmbient = (key: AmbientKey) => {
    setAmbient((prev) => {
      const nextEnabled = !prev[key].enabled;
      const vol = prev[key].volume;
      if (nextEnabled) {
        startAmbientChannel(key, vol);
      } else {
        ambNodesRef.current[key]?.stop();
        delete ambNodesRef.current[key];
      }
      return {
        ...prev,
        [key]: { ...prev[key], enabled: nextEnabled },
      };
    });
  };

  const changeAmbientVolume = (key: AmbientKey, vol: number) => {
    setAmbient((prev) => ({
      ...prev,
      [key]: { ...prev[key], volume: vol },
    }));
    const node = ambNodesRef.current[key];
    if (node && ambCtxRef.current) {
      node.gain.gain.setTargetAtTime(vol * 0.35, ambCtxRef.current.currentTime, 0.06);
    }
  };

  useEffect(() => {
    const nodes = ambNodesRef.current;
    return () => {
      (Object.keys(nodes) as AmbientKey[]).forEach((k) => {
        nodes[k]?.stop();
        delete nodes[k];
      });
      if (ambCtxRef.current) {
        void ambCtxRef.current.close().catch(() => {});
      }
    };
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

  const togglePlay = () => window.dispatchEvent(new Event("yukilog:bgm-toggle"));
  const playPrev = () => window.dispatchEvent(new Event("yukilog:bgm-prev"));
  const playNext = () => window.dispatchEvent(new Event("yukilog:bgm-next"));

  const playRandom = () => {
    if (tracks.length <= 1) {
      togglePlay();
      return;
    }
    const candidates = tracks.filter((t) => t.id !== currentTrack?.id);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) selectTrack(pick, true);
  };

  const cycleSleepTimer = () => {
    const remainingMin = state.sleepEndAt
      ? Math.ceil((state.sleepEndAt - Date.now()) / 60000)
      : 0;
    const nextMin =
      remainingMin <= 0 ? 15 : remainingMin <= 15 ? 30 : remainingMin <= 30 ? 60 : null;
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-sleep", { detail: { minutes: nextMin } })
    );
  };

  const sleepRemainSec = state.sleepEndAt
    ? Math.max(0, Math.ceil((state.sleepEndAt - sleepNow) / 1000))
    : 0;

  const audioCount = tracks.filter((t) => Boolean(t.audioUrl?.trim())).length;
  const synthCount = tracks.length - audioCount;
  const activeAmbientCount = Object.values(ambient).filter((c) => c.enabled).length;

  return (
    <div className="space-y-8">
      {/* Hero Audiophile Crystal Vinyl Stage */}
      {currentTrack && (
        <section className="ice-glass-strong relative overflow-hidden rounded-[2rem] border border-white/65 p-6 shadow-[0_24px_70px_-20px_rgba(14,165,233,0.36)] sm:p-9 dark:border-sky-300/25">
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
            {/* Left: Spinning Frosted Vinyl + Real-Time Circular FFT Halo + Animated Tonearm */}
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="relative flex h-[290px] w-[290px] items-center justify-center sm:h-[310px] sm:w-[310px]">
                {/* Live 60fps Audio-Reactive Circular Halo Canvas */}
                <canvas
                  ref={haloCanvasRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />

                {/* Soft Ambient Glow */}
                <div
                  aria-hidden="true"
                  className={`absolute h-52 w-52 rounded-full bg-gradient-to-tr from-sky-400/45 via-cyan-300/35 to-pink-400/45 blur-2xl transition-opacity duration-500 ${
                    state.playing ? "opacity-95" : "opacity-40"
                  }`}
                />

                {/* Spinning Frosted Vinyl Platter */}
                <div
                  className={`relative flex h-52 w-52 items-center justify-center rounded-full border-4 border-white/85 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 p-4 shadow-2xl sm:h-56 sm:w-56 dark:border-sky-300/55 ${
                    state.playing ? "animate-spin-slow" : ""
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-full border border-white/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-5 rounded-full border border-white/10"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-8 rounded-full border border-white/10"
                  />

                  {/* Center Artwork Label */}
                  <div className="relative h-28 w-28 overflow-hidden rounded-full border-[3px] border-white/95 shadow-lg sm:h-32 sm:w-32">
                    <img
                      src={currentTrack.cover}
                      alt={currentTrack.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-gradient-to-br from-sky-400 to-pink-400 shadow" />
                  </div>
                </div>

                {/* Animated Crystal Tonearm Needle */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: state.playing ? "rotate(24deg)" : "rotate(0deg)",
                  }}
                  className="pointer-events-none absolute right-5 top-4 origin-[14px_14px] transition-transform duration-700 ease-out"
                >
                  <div className="h-7 w-7 rounded-full border-2 border-white/90 bg-gradient-to-br from-sky-300 to-indigo-400 shadow-md" />
                  <div className="ml-[12px] -mt-1 h-24 w-1.5 rounded-full bg-gradient-to-b from-white via-sky-200 to-pink-300 shadow" />
                  <div className="ml-[8px] -mt-1 h-3.5 w-3.5 rotate-12 rounded-sm border border-white/80 bg-sky-500 shadow" />
                </div>

                {/* Floating Crystal Status Pill */}
                <span className="ice-pill absolute bottom-1 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold text-sky-700 shadow-md dark:text-sky-200">
                  <Disc3
                    className={`h-3.5 w-3.5 text-sky-500 ${
                      state.playing ? "animate-spin" : ""
                    }`}
                  />
                  <span>{state.playing ? "实时声学渲染中 ✨" : "唱片待命中"}</span>
                </span>
              </div>
            </div>

            {/* Right: Audiophile Console + Real FFT Peak-Hold Spectrum + DSP EQ */}
            <div className="space-y-4 lg:col-span-7">
              {/* Telemetry Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="ice-pill inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-200">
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
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 bg-white/45 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--fg-secondary)] dark:bg-slate-900/45">
                  <Radio className="h-3 w-3 text-cyan-500" />
                  {sampleRateKhz}kHz WebAudio · {currentTrack.bpm || 74} BPM
                </span>
                <span className="rounded-full bg-pink-400/15 px-2.5 py-0.5 text-[10px] font-bold text-pink-600 dark:text-pink-300">
                  切页不断音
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

              {/* Real 60fps 36-Bar Peak-Hold FFT Canvas */}
              <div className="rounded-2xl border border-sky-300/35 bg-white/45 p-2.5 shadow-inner dark:bg-slate-950/45">
                <canvas
                  ref={specCanvasRef}
                  aria-hidden="true"
                  className="h-[68px] w-full"
                />
              </div>

              {/* Real-Time DSP Acoustic EQ Preset Selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--fg-muted)]">
                  <Sliders className="h-3.5 w-3.5 text-sky-500" />
                  声场预设
                </span>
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
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        active
                          ? "bg-gradient-to-r from-sky-500/25 via-cyan-400/25 to-pink-400/25 text-sky-700 ring-1 ring-sky-400/60 dark:text-sky-200"
                          : "border border-sky-300/30 bg-white/40 text-[var(--fg-secondary)] hover:border-sky-400/60 dark:bg-slate-900/40"
                      }`}
                    >
                      {preset.label}
                    </button>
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

              {/* Transport & Sleep Timer Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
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
                    className="ice-btn-primary inline-flex h-11 items-center gap-2 rounded-2xl px-5 text-sm font-extrabold shadow-lg"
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

                  <button
                    type="button"
                    onClick={cycleSleepTimer}
                    title="定时助眠关闭（15 / 30 / 60 分钟循环）"
                    className={`inline-flex h-10 items-center gap-1.5 rounded-2xl border px-3 text-xs font-bold transition ${
                      sleepRemainSec > 0
                        ? "border-pink-400/60 bg-pink-400/18 text-pink-600 dark:text-pink-300"
                        : "border-sky-300/40 bg-white/55 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/50"
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    <span className="font-mono">
                      {sleepRemainSec > 0 ? formatTime(sleepRemainSec) : "助眠定时"}
                    </span>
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
                    className="h-1.5 w-20 cursor-pointer accent-sky-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Signature Rare Feature: Real-Time Web Audio Winter Soundscape Mixer */}
      <section className="ice-glass rounded-[2rem] p-6 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
              <Sparkles className="h-4 w-4 text-sky-500" />
              <span>🎛️ 冬日白噪音氛围混音台（Web Audio 实时合成）</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              可与上方音乐自由叠混，调出专属于你的「飘雪窗边写代码 / 深夜学习」治愈声场 ✨
            </p>
          </div>
          {activeAmbientCount > 0 && (
            <span className="ice-pill rounded-full px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-200">
              已开启 {activeAmbientCount} 路环境音
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {AMBIENT_META.map((item) => {
            const Icon = item.icon;
            const ch = ambient[item.key];
            return (
              <div
                key={item.key}
                className={`rounded-2xl border p-4 transition ${
                  ch.enabled
                    ? "border-sky-400/65 bg-gradient-to-br from-sky-500/14 via-white/55 to-pink-400/12 shadow-md dark:via-slate-900/65"
                    : "border-sky-300/30 bg-white/45 dark:bg-slate-900/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${item.accent} ${
                        ch.enabled ? "opacity-100" : "opacity-65"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[var(--fg-primary)]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleAmbient(item.key)}
                    aria-pressed={ch.enabled}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      ch.enabled
                        ? "ice-btn-primary"
                        : "border border-sky-300/40 bg-white/60 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/60"
                    }`}
                  >
                    {ch.enabled ? "运行中" : "开启"}
                  </button>
                </div>

                <div className="mt-3.5 flex items-center gap-2.5">
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={ch.volume}
                    onChange={(e) =>
                      changeAmbientVolume(item.key, Number(e.target.value))
                    }
                    aria-label={`${item.title} 音量`}
                    className="h-1.5 w-full cursor-pointer accent-sky-500"
                  />
                  <span className="w-8 text-right font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                    {Math.round(ch.volume * 100)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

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
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 font-mono text-xs font-bold text-sky-600 dark:text-sky-300">
                    {isTrackPlaying ? (
                      <Pause className="h-3.5 w-3.5 text-pink-500" />
                    ) : isCurrent ? (
                      <Play className="ml-0.5 h-3.5 text-sky-500" />
                    ) : (
                      String(idx + 1).padStart(2, "0")
                    )}
                  </span>

                  <img
                    src={track.cover}
                    alt={track.title}
                    className={`h-11 w-11 shrink-0 rounded-xl border border-white/70 object-cover shadow-sm ${
                      isTrackPlaying ? "ring-2 ring-sky-400/70" : ""
                    }`}
                  />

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
