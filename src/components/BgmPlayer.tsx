"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { getOptimizedImageUrl } from "@/lib/media";
import type { BgmTrackItem } from "@/lib/content";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const DEFAULT_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const DEFAULT_CHORDS = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
];

const FFT_BAR_COUNT = 16;
const DOCK_COMPACT_KEY = "yukilog-bgm-dock-compact";

export type AcousticPreset = "crystal" | "hall" | "lofi";

declare global {
  interface Window {
    __yukilogAudio?: {
      getAnalyser: () => AnalyserNode | null;
      getSampleRate: () => number;
    };
  }
}

/**
 * Floating Ice-Crystal BGM Player (Hybrid Engine + Real Web Audio FFT Spectrum)
 * - Plays real MP3 / FLAC / OGG / M4A cloud audio when `track.audioUrl` is set
 * - Seamlessly falls back to built-in Web Audio API crystal music-box synth
 * - Drives 16 pastel ice-to-sakura spectrum bars from live AnalyserNode FFT bins
 */
export function BgmPlayer() {
  const [tracks, setTracks] = useState<BgmTrackItem[]>(
    siteConfig.bgmPlaylist.map((t) => ({
      ...t,
      scale: [...t.scale],
      chords: t.chords.map((c) => [...c]),
    }))
  );
  const [expanded, setExpanded] = useState(false);
  const [compact, setCompact] = useState(false);
  const [showList, setShowList] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.45);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [eqPreset, setEqPreset] = useState<AcousticPreset>("crystal");
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const eqFilterRef = useRef<BiquadFilterNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaSourceConnectedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeOscsRef = useRef<Set<OscillatorNode>>(new Set());
  const stepRef = useRef(0);

  // Direct DOM refs for 60fps zero-rerender FFT spectrum bars (both mini & expanded)
  const expandedBarsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const miniBarsRef = useRef<(HTMLSpanElement | null)[]>([]);

  // Load dynamic playlist from /api/bgm & restore saved compact dock preference
  useEffect(() => {
    try {
      if (window.localStorage.getItem(DOCK_COMPACT_KEY) === "1") {
        setCompact(true);
      }
    } catch {
      // ignore storage errors
    }
    fetch("/api/bgm", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { tracks?: BgmTrackItem[] } | null) => {
        if (d?.tracks && d.tracks.length > 0) {
          setTracks(d.tracks);
        }
      })
      .catch(() => {});
  }, []);

  const toggleCompact = useCallback((next: boolean) => {
    setCompact(next);
    try {
      window.localStorage.setItem(DOCK_COMPACT_KEY, next ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }, []);

  const currentTrack = tracks[trackIndex % Math.max(tracks.length, 1)] || tracks[0];
  const isRealAudio = Boolean(currentTrack?.audioUrl?.trim());

  const ensureAudioGraph = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const eq = ctx.createBiquadFilter();
      eq.type = "peaking";
      eq.frequency.value = 1000;
      eq.Q.value = 1;
      eq.gain.value = 0;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128; // 64 frequency bins for ultra-smooth 16/36-bar FFT visuals
      analyser.smoothingTimeConstant = 0.8;

      master.gain.value = (muted ? 0 : volume) * 0.75;
      master.connect(eq);
      eq.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = master;
      eqFilterRef.current = eq;
      analyserRef.current = analyser;

      window.__yukilogAudio = {
        getAnalyser: () => analyserRef.current,
        getSampleRate: () => audioCtxRef.current?.sampleRate || 48000,
      };
    }

    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }

    return {
      ctx: audioCtxRef.current,
      master: masterGainRef.current!,
      eq: eqFilterRef.current!,
      analyser: analyserRef.current!,
    };
  }, [muted, volume]);

  // Apply real Web Audio BiquadFilter DSP acoustic presets
  useEffect(() => {
    const eq = eqFilterRef.current;
    const ctx = audioCtxRef.current;
    if (!eq || !ctx) return;
    const now = ctx.currentTime;
    if (eqPreset === "lofi") {
      eq.type = "lowpass";
      eq.frequency.setTargetAtTime(2400, now, 0.08);
      eq.Q.setTargetAtTime(1.1, now, 0.08);
    } else if (eqPreset === "hall") {
      eq.type = "highshelf";
      eq.frequency.setTargetAtTime(3200, now, 0.08);
      eq.gain.setTargetAtTime(5.5, now, 0.08);
    } else {
      eq.type = "peaking";
      eq.frequency.setTargetAtTime(1000, now, 0.08);
      eq.gain.setTargetAtTime(0, now, 0.08);
    }
  }, [eqPreset, playing]);

  // Sleep timer countdown watcher
  useEffect(() => {
    if (!sleepEndAt) return;
    const id = window.setInterval(() => {
      if (Date.now() >= sleepEndAt) {
        setPlaying(false);
        setSleepEndAt(null);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepEndAt]);

  const prevTrack = useCallback(() => {
    setCurrentTime(0);
    setDuration(0);
    setTrackIndex((i) => (i - 1 + tracks.length) % Math.max(tracks.length, 1));
  }, [tracks.length]);

  const nextTrack = useCallback(() => {
    setCurrentTime(0);
    setDuration(0);
    setTrackIndex((i) => (i + 1) % Math.max(tracks.length, 1));
  }, [tracks.length]);

  const emitPlaybackState = useCallback(() => {
    const active = tracks[trackIndex % Math.max(tracks.length, 1)] || tracks[0];
    window.dispatchEvent(
      new CustomEvent("yukilog:bgm-state", {
        detail: {
          playing,
          trackId: active?.id || "",
          trackTitle: active?.title || "",
          trackIndex,
          currentTime,
          duration,
          volume,
          muted,
          eqPreset,
          sleepEndAt,
          isRealAudio: Boolean(active?.audioUrl?.trim()),
        },
      })
    );
  }, [tracks, trackIndex, playing, currentTime, duration, volume, muted, eqPreset, sleepEndAt]);

  useEffect(() => {
    emitPlaybackState();
  }, [emitPlaybackState]);

  // Listen to Ctrl+K Command Palette, Navbar & /music Zone sync events
  useEffect(() => {
    const onToggle = () => {
      // Unlock Web Audio synchronously inside the user's click gesture stack
      ensureAudioGraph();
      setPlaying((p) => !p);
    };
    const onNext = () => {
      ensureAudioGraph();
      nextTrack();
      setPlaying(true);
    };
    const onPrev = () => {
      ensureAudioGraph();
      prevTrack();
      setPlaying(true);
    };
    const onSelect = (e: Event) => {
      const detail = (
        e as CustomEvent<{ id?: string; index?: number; autoPlay?: boolean }>
      ).detail;
      if (!detail) return;
      ensureAudioGraph();
      let targetIdx = -1;
      if (detail.id) {
        targetIdx = tracks.findIndex((t) => t.id === detail.id);
      }
      if (targetIdx === -1 && typeof detail.index === "number") {
        targetIdx = Math.max(0, Math.min(tracks.length - 1, detail.index));
      }
      if (targetIdx >= 0) {
        if (targetIdx === trackIndex && detail.autoPlay === undefined) {
          setPlaying((p) => !p);
        } else {
          setCurrentTime(0);
          setDuration(0);
          setTrackIndex(targetIdx);
          setPlaying(detail.autoPlay !== false);
        }
      }
    };
    const onSeek = (e: Event) => {
      const time = (e as CustomEvent<{ time?: number }>).detail?.time;
      if (typeof time === "number" && Number.isFinite(time)) {
        setCurrentTime(time);
        if (audioRef.current) audioRef.current.currentTime = time;
      }
    };
    const onVolume = (e: Event) => {
      const detail = (
        e as CustomEvent<{ volume?: number; muted?: boolean }>
      ).detail;
      if (!detail) return;
      if (typeof detail.volume === "number") {
        const nextVol = Math.round(Math.max(0, Math.min(1, detail.volume)) * 100) / 100;
        setVolume(nextVol);
        if (typeof detail.muted === "boolean") {
          setMuted(detail.muted);
        } else {
          setMuted(nextVol === 0);
        }
        return;
      }
      if (typeof detail.muted === "boolean") {
        setMuted(detail.muted);
        if (!detail.muted) {
          setVolume((v) => (v <= 0 ? 0.45 : v));
        }
      }
    };
    const onEq = (e: Event) => {
      const preset = (e as CustomEvent<{ preset?: AcousticPreset }>).detail?.preset;
      if (preset === "crystal" || preset === "hall" || preset === "lofi") {
        setEqPreset(preset);
      }
    };
    const onSleep = (e: Event) => {
      const minutes = (e as CustomEvent<{ minutes?: number | null }>).detail?.minutes;
      if (!minutes || minutes <= 0) {
        setSleepEndAt(null);
      } else {
        setSleepEndAt(Date.now() + minutes * 60 * 1000);
      }
    };
    const onRequestState = () => emitPlaybackState();
    const onSetPlaying = (e: Event) => {
      const next = (e as CustomEvent<{ playing?: boolean }>).detail?.playing;
      if (typeof next === "boolean") {
        if (next) ensureAudioGraph();
        setPlaying(next);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nextTrack();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevTrack();
      }
    };
    const onReload = () => {
      fetch("/api/bgm", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { tracks?: BgmTrackItem[] } | null) => {
          if (d?.tracks && d.tracks.length > 0) setTracks(d.tracks);
        })
        .catch(() => {});
    };

    window.addEventListener("yukilog:bgm-toggle", onToggle);
    window.addEventListener("yukilog:bgm-set-playing", onSetPlaying);
    window.addEventListener("yukilog:bgm-next", onNext);
    window.addEventListener("yukilog:bgm-prev", onPrev);
    window.addEventListener("yukilog:bgm-select", onSelect);
    window.addEventListener("yukilog:bgm-seek", onSeek);
    window.addEventListener("yukilog:bgm-volume", onVolume);
    window.addEventListener("yukilog:bgm-eq", onEq);
    window.addEventListener("yukilog:bgm-sleep", onSleep);
    window.addEventListener("yukilog:bgm-request-state", onRequestState);
    window.addEventListener("yukilog:bgm-reload", onReload);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("yukilog:bgm-toggle", onToggle);
      window.removeEventListener("yukilog:bgm-set-playing", onSetPlaying);
      window.removeEventListener("yukilog:bgm-next", onNext);
      window.removeEventListener("yukilog:bgm-prev", onPrev);
      window.removeEventListener("yukilog:bgm-select", onSelect);
      window.removeEventListener("yukilog:bgm-seek", onSeek);
      window.removeEventListener("yukilog:bgm-volume", onVolume);
      window.removeEventListener("yukilog:bgm-eq", onEq);
      window.removeEventListener("yukilog:bgm-sleep", onSleep);
      window.removeEventListener("yukilog:bgm-request-state", onRequestState);
      window.removeEventListener("yukilog:bgm-reload", onReload);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [nextTrack, prevTrack, tracks, trackIndex, emitPlaybackState, ensureAudioGraph]);

  // Sync volume across both engines
  useEffect(() => {
    const target = muted ? 0 : volume;
    if (audioRef.current) {
      audioRef.current.volume = target;
    }
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        target * 0.75,
        audioCtxRef.current.currentTime,
        0.08
      );
    }
  }, [volume, muted]);

  const stopSynth = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(0.0001, now, 0.02);
      } catch {
        // ignore
      }
    }
    if (activeOscsRef.current.size > 0) {
      const stopAt = ctx ? ctx.currentTime + 0.05 : 0;
      activeOscsRef.current.forEach((osc) => {
        try {
          osc.stop(stopAt);
        } catch {
          // already stopped
        }
      });
      activeOscsRef.current.clear();
    }
  }, []);

  const playNote = (
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    dur: number,
    type: OscillatorType,
    peakGain: number
  ) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(dest);
    activeOscsRef.current.add(osc);
    osc.onended = () => {
      activeOscsRef.current.delete(osc);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + dur + 0.05);
  };

  // Playback effect for either HTML5 Audio or Web Audio Crystal Synth
  useEffect(() => {
    stopSynth();
    const audioEl = audioRef.current;

    if (!playing || !currentTrack) {
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
      return;
    }

    if (isRealAudio && audioEl) {
      const targetUrl = new URL(currentTrack.audioUrl!, window.location.origin);
      const isSameOrigin = targetUrl.origin === window.location.origin;

      if (audioEl.src !== targetUrl.href) {
        audioEl.src = currentTrack.audioUrl!;
      }

      // Connect same-origin uploaded audio to real FFT AnalyserNode
      if (isSameOrigin && !mediaSourceConnectedRef.current) {
        try {
          const graph = ensureAudioGraph();
          if (graph) {
            const mediaSrc = graph.ctx.createMediaElementSource(audioEl);
            mediaSrc.connect(graph.eq);
            mediaSourceConnectedRef.current = true;
          }
        } catch {
          // Graceful fallback if browser restricts MediaElementSource
        }
      } else if (audioCtxRef.current?.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }

      audioEl.volume = muted ? 0 : volume;
      const startAudio = () => {
        audioEl.play().catch(() => {
          setPlaying(false);
        });
      };
      if (audioCtxRef.current?.state === "suspended") {
        void audioCtxRef.current.resume().then(startAudio).catch(startAudio);
      } else {
        startAudio();
      }
      return;
    }

    // Pause HTML5 audio if switching to synth track
    if (audioEl && !audioEl.paused) {
      audioEl.pause();
    }

    const graph = ensureAudioGraph();
    if (!graph) return;
    const { ctx, master } = graph;

    // Restore master gain cleanly after any prior pause fade-out
    const targetGain = (muted ? 0 : volume) * 0.75;
    try {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(Math.max(0.0001, targetGain), now, 0.03);
    } catch {
      // ignore
    }

    const scale = currentTrack.scale?.length ? currentTrack.scale : DEFAULT_SCALE;
    const chords = currentTrack.chords?.length ? currentTrack.chords : DEFAULT_CHORDS;
    const bpm = currentTrack.bpm || 74;

    stepRef.current = 0;
    const beatMs = Math.round((60 / bpm) * 1000 * 0.5);

    const tick = () => {
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
        return;
      }
      const step = stepRef.current++;
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % chords.length;
        chords[chordIdx].forEach((f) => {
          playNote(ctx, master, f, (beatMs * 8) / 1000, "sine", 0.08);
        });
      }
      if (step % 2 === 0 || step % 5 === 0) {
        const pattern = [0, 2, 4, 5, 4, 2, 3, 6, 4, 1, 2, 5];
        const noteIdx = pattern[step % pattern.length] % scale.length;
        const freq = scale[noteIdx];
        playNote(ctx, master, freq, 1.45, "triangle", 0.16);
        playNote(ctx, master, freq * 2, 0.7, "sine", 0.045);
      }
    };

    tick();
    timerRef.current = setInterval(tick, beatMs);

    return () => stopSynth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, trackIndex, isRealAudio, currentTrack?.audioUrl]);

  // 60fps Real FFT Spectrum Visualizer Loop
  useEffect(() => {
    if (!playing) {
      for (let i = 0; i < FFT_BAR_COUNT; i++) {
        const bar = expandedBarsRef.current[i];
        if (bar) bar.style.transform = "scaleY(0.16)";
      }
      for (let i = 0; i < 4; i++) {
        const mb = miniBarsRef.current[i];
        if (mb) mb.style.transform = "scaleY(0.25)";
      }
      return;
    }

    let rafId = 0;
    const freqData = new Uint8Array(64);

    const drawSpectrum = (now: number) => {
      const analyser = analyserRef.current;
      let hasLiveFftEnergy = false;

      if (analyser) {
        analyser.getByteFrequencyData(freqData);
        for (let k = 0; k < 20; k++) {
          if (freqData[k] > 4) {
            hasLiveFftEnergy = true;
            break;
          }
        }
      }

      const t = now * 0.0055;
      for (let i = 0; i < FFT_BAR_COUNT; i++) {
        let level: number;
        if (hasLiveFftEnergy) {
          // Sample low-to-mid-high musically rich FFT bins (1..22)
          const binIdx = Math.min(freqData.length - 1, Math.floor((i / FFT_BAR_COUNT) * 20) + 1);
          const norm = freqData[binIdx] / 255;
          // Boost soft music-box harmonics slightly for lively visual bounce
          level = Math.max(0.16, Math.min(1, Math.pow(norm, 0.72) * 1.18 + 0.12));
        } else {
          // Gentle fallback wave when external non-CORS audio plays
          const wave = 0.42 + 0.34 * Math.sin(t + i * 0.55) + 0.16 * Math.cos(t * 1.6 - i * 0.3);
          level = Math.max(0.16, Math.min(0.95, wave));
        }

        const bar = expandedBarsRef.current[i];
        if (bar) {
          bar.style.transform = `scaleY(${level.toFixed(3)})`;
        }
      }

      // Sync 4 cute mini pill bars when player is collapsed
      for (let i = 0; i < 4; i++) {
        const mb = miniBarsRef.current[i];
        if (!mb) continue;
        const level = hasLiveFftEnergy
          ? Math.max(0.22, Math.min(1, Math.pow(freqData[i * 3 + 2] / 255, 0.72) * 1.2 + 0.15))
          : 0.45 + 0.35 * Math.sin(t * 1.2 + i * 1.1);
        mb.style.transform = `scaleY(${level.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(drawSpectrum);
    };

    rafId = requestAnimationFrame(drawSpectrum);
    return () => cancelAnimationFrame(rafId);
  }, [playing, expanded]);

  useEffect(() => {
    return () => {
      stopSynth();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  if (!currentTrack) return null;

  const progressPct =
    isRealAudio && duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;
  const trackOrder = `${String((trackIndex % Math.max(tracks.length, 1)) + 1).padStart(2, "0")}/${String(tracks.length).padStart(2, "0")}`;
  const eqLabel =
    eqPreset === "crystal" ? "冰晶" : eqPreset === "hall" ? "雪厅" : "暖音";

  const cycleEqPreset = () => {
    setEqPreset((prev) =>
      prev === "crystal" ? "hall" : prev === "hall" ? "lofi" : "crystal"
    );
  };

  const showAudioNotice = useCallback((msg: string) => {
    setAudioNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setAudioNotice(null);
      noticeTimerRef.current = null;
    }, 4200);
  }, []);

  const handleQuickTogglePlay = () => {
    ensureAudioGraph();
    setAudioNotice(null);
    setPlaying((p) => !p);
  };

  return (
    <div
      data-testid="bgm-floating-dock"
      className="fixed bottom-[86px] right-3 z-40 sm:right-6 lg:bottom-[76px]"
    >
      {audioNotice && (
        <div
          role="status"
          className="mb-2 max-w-[260px] rounded-2xl border border-amber-300/60 bg-white/92 px-3 py-2 text-[11px] font-semibold leading-snug text-amber-800 shadow-lg backdrop-blur-md dark:border-amber-400/35 dark:bg-slate-900/92 dark:text-amber-200"
        >
          {audioNotice}
        </div>
      )}

      {/* Hidden HTML5 Audio Engine for real cloud MP3/FLAC/OGG tracks */}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => {
          setPlaying(false);
          if (currentTrack?.audioUrl?.startsWith("/api/netease/stream")) {
            showAudioNotice(
              `《${currentTrack.title}》受网易云 VIP/版权限制，暂无法直链播放，可在后台补传本地 MP3`
            );
          } else if (currentTrack?.audioUrl) {
            showAudioNotice(`《${currentTrack.title}》音频加载失败，请检查链接`);
          }
        }}
        onEnded={nextTrack}
      />

      {!expanded ? (
        /* ===== COLLAPSED: Switchable Ultra-Compact Mini-CD Puck (68px) or Sleek Capsule ===== */
        <div
          data-testid={compact ? "bgm-mini-puck" : "bgm-capsule-dock"}
          className={`ice-glass-strong group relative overflow-hidden border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            compact ? "rounded-full" : "rounded-2xl"
          } ${
            playing
              ? "border-sky-400/55 shadow-[0_14px_34px_-12px_rgba(14,165,233,0.42)] dark:border-cyan-300/35 dark:shadow-[0_14px_36px_-12px_rgba(56,189,248,0.38)]"
              : "border-white/70 shadow-[0_12px_28px_-14px_rgba(15,23,42,0.22)] hover:border-sky-400/55 dark:border-sky-200/18"
          }`}
        >
          {/* Specular crystal top edge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-cyan-200/45"
          />

          <div
            className={`flex items-center ${
              compact ? "gap-1 p-1.5 pr-1.5" : "gap-2 p-1.5 sm:pr-1.5"
            }`}
          >
            {/* Restore / Expand handle when shortened to ultra-compact mini CD puck */}
            {compact && (
              <button
                type="button"
                onClick={() => toggleCompact(false)}
                aria-label="展开音乐胶囊"
                title={`展开音乐栏 · ${currentTrack.title}`}
                className="flex h-7 w-5 items-center justify-center rounded-full text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-700 active:scale-95 dark:hover:text-cyan-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Tactile Mini Vinyl / CD Disc (Direct Play/Pause Toggle) */}
            <button
              type="button"
              onClick={handleQuickTogglePlay}
              aria-label={playing ? "暂停冬日 BGM" : "播放冬日 BGM"}
              title={
                playing
                  ? `正在播放：${currentTrack.title}（点击暂停）`
                  : `点击播放：${currentTrack.title}（Alt+P）`
              }
              className="group/disc relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full focus:outline-none sm:h-10 sm:w-10"
            >
              {/* Soft playing halo */}
              {playing && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-sky-400/35 via-cyan-300/25 to-indigo-400/35 blur-[5px]"
                />
              )}

              {/* Spinning Cover CD with etched groove ring + holographic glint */}
              <span
                className={`relative block h-full w-full overflow-hidden rounded-full border border-white/80 bg-slate-900 shadow-[0_4px_12px_-3px_rgba(14,165,233,0.45)] ring-1 ring-sky-400/35 dark:border-cyan-200/35 ${
                  playing ? "animate-spin-slow" : ""
                }`}
              >
                <img
                  src={getOptimizedImageUrl(currentTrack.cover, 160, 80)}
                  alt={currentTrack.title}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {/* Subtle iridescent CD sheen */}
                <span
                  aria-hidden="true"
                  style={{
                    background:
                      "conic-gradient(from 35deg, rgba(255,255,255,0.34), transparent 22%, rgba(125,211,252,0.32) 48%, transparent 72%, rgba(244,114,182,0.22) 90%, rgba(255,255,255,0.34))",
                  }}
                  className="pointer-events-none absolute inset-0 mix-blend-screen"
                />
                {/* Etched vinyl groove ring */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[4px] rounded-full border border-white/30"
                />
              </span>

              {/* Center acrylic spindle / hover play-pause overlay */}
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex h-4 w-4 items-center justify-center rounded-full border border-white/85 bg-white/85 text-sky-600 shadow-sm backdrop-blur-sm transition-transform duration-200 group-hover/disc:scale-125 dark:border-cyan-200/50 dark:bg-slate-900/85 dark:text-cyan-300">
                  {playing ? (
                    <Pause className="h-2.5 w-2.5 fill-current" />
                  ) : (
                    <Play className="ml-[1px] h-2.5 w-2.5 fill-current" />
                  )}
                </span>
              </span>
            </button>

            {!compact && (
              <>
                {/* Single-Line Track Info + Live Mini Spectrum (Opens Expanded CD Deck) */}
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  aria-label="展开冰晶随身听音乐舱"
                  className="hidden min-w-0 max-w-[116px] flex-col items-start text-left transition-opacity hover:opacity-90 focus:outline-none sm:flex"
                >
                  <span className="w-full truncate text-[12px] font-bold leading-tight tracking-tight text-[var(--fg-primary)]">
                    {currentTrack.title}
                  </span>
                  <span className="mt-1 flex w-full items-center gap-1.5 text-[10px] font-medium leading-none text-sky-700/90 dark:text-cyan-200/85">
                    {/* 4-Bar Live Mini Spectrum */}
                    <span
                      className="inline-flex h-2.5 shrink-0 items-end gap-[2px]"
                      aria-hidden="true"
                    >
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          ref={(el) => {
                            miniBarsRef.current[i] = el;
                          }}
                          style={{
                            transform: playing
                              ? "scaleY(0.35)"
                              : `scaleY(${[0.32, 0.62, 0.44, 0.28][i]})`,
                          }}
                          className={`h-full w-[2px] origin-bottom rounded-full will-change-transform ${
                            playing
                              ? "bg-gradient-to-t from-sky-500 via-cyan-400 to-indigo-400"
                              : "bg-sky-400/55 dark:bg-cyan-300/45"
                          }`}
                        />
                      ))}
                    </span>
                    <span className="truncate font-mono text-[10px]">
                      {playing
                        ? isRealAudio && duration > 0
                          ? `${formatTime(currentTime)} · ${currentTrack.artist}`
                          : currentTrack.artist
                        : "冬日 BGM"}
                    </span>
                  </span>
                </button>

                {/* Mobile-only compact expand trigger */}
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  aria-label="展开播放器面板"
                  className="flex h-7 w-6 items-center justify-center rounded-lg text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-700 sm:hidden dark:hover:text-cyan-200"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>

                {/* Hairline Divider + Micro Action Buttons (Expand Deck + Shorten to Mini Disc) */}
                <div className="hidden items-center gap-0.5 border-l border-sky-900/10 pl-1 sm:flex dark:border-sky-200/14">
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    aria-label="展开播放器面板"
                    title="展开歌单与声谱面板"
                    className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-700 active:scale-95 dark:hover:text-cyan-200"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompact(true)}
                    aria-label="缩短为迷你唱片"
                    title="缩短隐藏文字，仅保留小唱片"
                    className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-700 active:scale-95 dark:hover:text-cyan-200"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Razor-thin bottom progress rail for real cloud audio */}
          {!compact && playing && isRealAudio && duration > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-sky-900/8 dark:bg-sky-200/10"
            >
              <span
                style={{ width: `${progressPct.toFixed(2)}%` }}
                className="block h-full bg-gradient-to-r from-sky-400 via-cyan-400 to-indigo-400 transition-[width] duration-300"
              />
            </div>
          )}
        </div>
      ) : (
        /* ===== EXPANDED: Translucent Acrylic Portable CD Deck ===== */
        <div
          data-testid="bgm-expanded-deck"
          className="bgm-deck-enter ice-glass-strong relative w-[320px] overflow-hidden rounded-[1.75rem] border border-white/75 p-4 shadow-[0_24px_54px_-18px_rgba(14,165,233,0.42)] sm:w-[356px] dark:border-cyan-200/22 dark:shadow-[0_24px_60px_-16px_rgba(2,8,23,0.85)]"
        >
          {/* Specular top glass highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/95 to-transparent dark:via-cyan-200/50"
          />

          {/* Top Console Ribbon (Strict Single-Line Precision Header) */}
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="relative flex h-2 w-2 shrink-0">
                {playing && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    playing
                      ? "bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.9)] dark:bg-cyan-300"
                      : "bg-slate-400/60 dark:bg-slate-500"
                  }`}
                />
              </span>
              <span className="shrink-0 whitespace-nowrap font-mono text-[10px] font-bold tracking-[0.14em] text-sky-800/90 dark:text-cyan-200/90">
                CD · {trackOrder}
              </span>
              <Link
                href="/music"
                onClick={() => setExpanded(false)}
                className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:border-cyan-300/25 dark:text-cyan-200"
              >
                <span>音乐屋</span>
                <ArrowUpRight className="h-2.5 w-2.5" />
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={cycleEqPreset}
                title={`切换声场预设（当前：${eqLabel}）`}
                aria-label="切换声场预设"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/55 bg-white/45 px-1.5 py-0.5 text-[10px] font-bold text-[var(--fg-secondary)] transition hover:border-sky-400/60 hover:text-sky-700 dark:border-sky-200/15 dark:bg-slate-900/45 dark:hover:text-cyan-200"
              >
                <SlidersHorizontal className="h-2.5 w-2.5 shrink-0 text-sky-500 dark:text-cyan-300" />
                <span>{eqLabel}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event("yukilog:toggle-desktop-lyrics"))
                }
                aria-label="开关全站桌面歌词条"
                title="开关全站桌面歌词条（快捷键 Alt+P 播放/暂停）"
                className="shrink-0 rounded-lg px-1.5 py-0.5 text-[11px] font-bold text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-700 dark:hover:text-cyan-200"
              >
                词
              </button>
              <button
                type="button"
                onClick={() => setShowList((v) => !v)}
                aria-label="展开歌单列表"
                title="歌单列表"
                className={`shrink-0 rounded-lg p-1 transition ${
                  showList
                    ? "bg-sky-500/20 text-sky-700 dark:text-cyan-200"
                    : "text-[var(--fg-muted)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
                }`}
              >
                <ListMusic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="收起播放器"
                className="shrink-0 rounded-lg p-1 text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Acrylic Turntable + Track Info + Live 16-Bar FFT Visualizer */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-white/55 bg-white/38 p-3 dark:border-sky-200/12 dark:bg-slate-900/42">
            {/* Jewel-Case Mini CD Turntable with Animated Tonearm */}
            <div className="relative h-16 w-16 shrink-0 rounded-2xl border border-white/75 bg-gradient-to-br from-sky-100/70 via-white/55 to-indigo-100/55 p-1 shadow-inner dark:border-cyan-200/20 dark:from-slate-800/80 dark:via-slate-900/80 dark:to-indigo-950/70">
              <div
                className={`relative h-full w-full overflow-hidden rounded-full border border-white/80 shadow-md dark:border-cyan-200/30 ${
                  playing ? "animate-spin-slow" : ""
                }`}
              >
                <img
                  src={getOptimizedImageUrl(currentTrack.cover, 320, 80)}
                  alt={currentTrack.title}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  style={{
                    background:
                      "conic-gradient(from 40deg, rgba(255,255,255,0.34), transparent 24%, rgba(125,211,252,0.32) 50%, transparent 74%, rgba(244,114,182,0.22) 92%, rgba(255,255,255,0.34))",
                  }}
                  className="pointer-events-none absolute inset-0 mix-blend-screen"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[5px] rounded-full border border-white/35"
                />
                {/* Center Spindle */}
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-white/95 bg-sky-400/90 shadow-sm dark:bg-cyan-300" />
                </span>
              </div>

              {/* Tiny Acrylic Tonearm pivoting gently onto disc when playing */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-0.5 top-1 h-7 w-[2px] origin-top rounded-full bg-gradient-to-b from-slate-500/80 via-sky-500/80 to-cyan-300 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:from-sky-200/85 dark:to-cyan-300 ${
                  playing ? "rotate-[24deg]" : "rotate-[-4deg]"
                }`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold tracking-tight text-[var(--fg-primary)]">
                {currentTrack.title}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-[var(--fg-secondary)]">
                {currentTrack.artist}
              </p>

              {/* 16-Bar Real Web Audio FFT Crystal Spectrum */}
              <div
                aria-hidden="true"
                className="mt-2.5 flex h-5 items-end gap-[3px]"
              >
                {Array.from({ length: FFT_BAR_COUNT }).map((_, i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      expandedBarsRef.current[i] = el;
                    }}
                    style={{ transform: "scaleY(0.18)" }}
                    className={`h-full flex-1 origin-bottom rounded-full will-change-transform ${
                      playing
                        ? "bg-gradient-to-t from-sky-500 via-cyan-400 to-indigo-400"
                        : "bg-sky-400/35 dark:bg-cyan-300/25"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Seek progress bar for real cloud audio tracks */}
          {isRealAudio && (
            <div className="mt-3 space-y-1">
              <div className="relative flex items-center">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={currentTime}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setCurrentTime(next);
                    if (audioRef.current) audioRef.current.currentTime = next;
                  }}
                  aria-label="播放进度"
                  className="h-1.5 w-full cursor-pointer accent-sky-500"
                />
              </div>
              <div className="flex justify-between font-mono text-[10px] tabular-nums text-[var(--fg-muted)]">
                <span>{formatTime(currentTime)}</span>
                <span>
                  {duration ? formatTime(duration) : currentTrack.duration || "--:--"}
                </span>
              </div>
            </div>
          )}

          {/* Controls & Precision Volume */}
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prevTrack}
                aria-label="上一首"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/50 bg-white/40 text-[var(--fg-secondary)] transition hover:border-sky-400/60 hover:bg-white/75 hover:text-sky-700 active:scale-95 dark:border-sky-200/12 dark:bg-slate-900/45 dark:hover:text-cyan-200"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleQuickTogglePlay}
                aria-label={playing ? "暂停" : "播放"}
                className="ice-btn-primary flex h-9 w-9 items-center justify-center rounded-full shadow-[0_8px_20px_-6px_rgba(14,165,233,0.65)] transition active:scale-95"
              >
                {playing ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                aria-label="下一首"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/50 bg-white/40 text-[var(--fg-secondary)] transition hover:border-sky-400/60 hover:bg-white/75 hover:text-sky-700 active:scale-95 dark:border-sky-200/12 dark:bg-slate-900/45 dark:hover:text-cyan-200"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.01 : -0.01;
                const base = muted ? 0 : volume;
                const next =
                  Math.round(Math.max(0, Math.min(1, base + delta)) * 100) / 100;
                setMuted(next === 0);
                setVolume(next);
              }}
              title="滑动或滚轮精确调节音量（1% 步进）"
              className="flex items-center gap-1.5 rounded-xl border border-white/45 bg-white/35 px-2 py-1 dark:border-sky-200/12 dark:bg-slate-900/40"
            >
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "取消静音" : "静音"}
                className="text-[var(--fg-secondary)] transition hover:text-sky-600 dark:hover:text-cyan-300"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={muted ? 0 : Math.round(volume * 100)}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  setMuted(pct === 0);
                  setVolume(pct / 100);
                }}
                aria-label="音量"
                className="h-1 w-16 cursor-pointer accent-sky-500"
              />
              <span className="w-7 text-right font-mono text-[10px] font-bold tabular-nums text-[var(--fg-muted)]">
                {muted ? 0 : Math.round(volume * 100)}%
              </span>
            </div>
          </div>

          {/* Expandable Playlist Drawer (Clean Numbered Tracklist) */}
          {showList && (
            <div className="mt-3 max-h-40 space-y-1 overflow-y-auto border-t border-sky-900/10 pt-2.5 dark:border-sky-200/14">
              {tracks.map((t, idx) => {
                const active = idx === trackIndex;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      ensureAudioGraph();
                      setTrackIndex(idx);
                      setCurrentTime(0);
                      setPlaying(true);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                      active
                        ? "bg-sky-500/18 font-bold text-sky-800 dark:bg-cyan-400/18 dark:text-cyan-200"
                        : "text-[var(--fg-secondary)] hover:bg-white/55 dark:hover:bg-slate-900/55"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-[10px] opacity-60">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate">{t.title}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] opacity-70">
                      {t.duration || "Synth"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
