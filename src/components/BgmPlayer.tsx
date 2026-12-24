"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Disc3,
  ListMusic,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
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
  const [showList, setShowList] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.45);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [eqPreset, setEqPreset] = useState<AcousticPreset>("crystal");
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null);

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

  // Load dynamic playlist from /api/bgm
  useEffect(() => {
    fetch("/api/bgm", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { tracks?: BgmTrackItem[] } | null) => {
        if (d?.tracks && d.tracks.length > 0) {
          setTracks(d.tracks);
        }
      })
      .catch(() => {});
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

  return (
    <div className="fixed bottom-[86px] right-3 z-40 sm:right-6 lg:bottom-[76px]">
      {/* Hidden HTML5 Audio Engine for real cloud MP3/FLAC/OGG tracks */}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => setPlaying(false)}
        onEnded={nextTrack}
      />

      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="展开冰晶 BGM 播放器"
          className="ice-glass-strong group flex items-center gap-2.5 rounded-full py-2 pl-2.5 pr-4 transition hover:scale-[1.03] hover:border-sky-400/60"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-cyan-400 to-pink-400 text-white shadow-md shadow-sky-400/40">
            <Disc3
              className={`h-5 w-5 ${playing ? "animate-spin-slow" : ""}`}
            />
            {playing && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-pink-300 ring-2 ring-white dark:ring-slate-900" />
            )}
          </span>
          <div className="hidden text-left sm:block">
            <p className="max-w-[130px] truncate text-xs font-semibold text-[var(--fg-primary)]">
              {currentTrack.title}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-sky-600 dark:text-sky-300">
              {playing && (
                <span className="inline-flex h-2.5 items-end gap-[2px]" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      ref={(el) => {
                        miniBarsRef.current[i] = el;
                      }}
                      style={{ transform: "scaleY(0.3)" }}
                      className="h-full w-[2.5px] origin-bottom rounded-full bg-gradient-to-t from-sky-500 to-pink-400 will-change-transform"
                    />
                  ))}
                </span>
              )}
              <span>
                {playing
                  ? isRealAudio
                    ? "🎵 正在播放中"
                    : "❄ 八音盒播放中"
                  : "点击开启冬日 BGM"}
              </span>
            </div>
          </div>
        </button>
      ) : (
        <div className="ice-glass-strong w-[316px] rounded-3xl p-4 sm:w-[348px]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
              <Music2 className="h-3.5 w-3.5 text-pink-400" />
              <span>{isRealAudio ? "云端真歌单" : "雪境八音盒"}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event("yukilog:toggle-desktop-lyrics"))
                }
                aria-label="开关全站桌面歌词条"
                title="开关全站桌面歌词条（快捷键 Alt+P 播放/暂停）"
                className="rounded-lg px-1.5 py-0.5 text-[11px] font-bold text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-300"
              >
                词
              </button>
              <button
                type="button"
                onClick={() => setShowList((v) => !v)}
                aria-label="展开歌单列表"
                title="歌单列表"
                className={`rounded-lg p-1 transition ${
                  showList
                    ? "bg-sky-500/20 text-sky-600 dark:text-sky-300"
                    : "text-[var(--fg-muted)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
                }`}
              >
                <ListMusic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="收起播放器"
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-sky-300/50 shadow-md">
              <img
                src={getOptimizedImageUrl(currentTrack.cover, 320, 80)}
                alt={currentTrack.title}
                decoding="async"
                className={`h-full w-full object-cover ${
                  playing ? "animate-spin-slow rounded-full scale-110" : ""
                }`}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/15">
                <span className="h-3 w-3 rounded-full border-2 border-white bg-sky-400" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                {currentTrack.title}
              </p>
              <p className="mt-0.5 truncate text-xs text-[var(--fg-secondary)]">
                {currentTrack.artist}
              </p>
              <p className="mt-1 text-[10px] font-medium text-sky-600/85 dark:text-sky-300/85">
                {playing ? "❄ 旋律流淌中..." : "点击下方播放按钮开启旋律"}
              </p>
            </div>
          </div>

          {/* Seek progress bar for real cloud audio tracks */}
          {isRealAudio && (
            <div className="mt-3 space-y-1">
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
              <div className="flex justify-between font-mono text-[10px] text-[var(--fg-muted)]">
                <span>{formatTime(currentTime)}</span>
                <span>{duration ? formatTime(duration) : currentTrack.duration || "--:--"}</span>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="mt-3.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prevTrack}
                aria-label="上一首"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--fg-secondary)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "暂停" : "播放"}
                className="ice-btn-primary flex h-9 w-9 items-center justify-center rounded-full"
              >
                {playing ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                aria-label="下一首"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--fg-secondary)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.01 : -0.01;
                const base = muted ? 0 : volume;
                const next = Math.round(Math.max(0, Math.min(1, base + delta)) * 100) / 100;
                setMuted(next === 0);
                setVolume(next);
              }}
              title="滑动或滚轮精确调节音量（1% 步进）"
              className="flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "取消静音" : "静音"}
                className="text-[var(--fg-secondary)] hover:text-sky-500"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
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
                className="h-1.5 w-20 cursor-pointer accent-sky-500"
              />
              <span className="w-8 text-right font-mono text-[10px] font-bold tabular-nums text-[var(--fg-muted)]">
                {muted ? 0 : Math.round(volume * 100)}%
              </span>
            </div>
          </div>

          {/* Expandable Playlist Drawer */}
          {showList && (
            <div className="mt-3 max-h-40 space-y-1 overflow-y-auto border-t border-sky-300/25 pt-2.5">
              {tracks.map((t, idx) => {
                const active = idx === trackIndex;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTrackIndex(idx);
                      setCurrentTime(0);
                      setPlaying(true);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                      active
                        ? "bg-sky-500/20 font-semibold text-sky-700 dark:text-sky-200"
                        : "text-[var(--fg-secondary)] hover:bg-sky-500/10"
                    }`}
                  >
                    <span className="truncate">
                      {t.audioUrl ? "🎵 " : "❄ "}
                      {t.title}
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
