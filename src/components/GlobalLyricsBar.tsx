"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Music2, X } from "lucide-react";
import type { BgmTrackItem } from "@/lib/content";
import { getLyricsForTrack } from "@/lib/lyrics";

interface SyncedPlaybackState {
  playing: boolean;
  trackId: string;
  trackIndex: number;
  currentTime: number;
  duration: number;
  isRealAudio: boolean;
}

const DESKTOP_LYRICS_KEY = "yukilog-desktop-lyrics-enabled";

export function GlobalLyricsBar() {
  const pathname = usePathname();
  const [tracks, setTracks] = useState<BgmTrackItem[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [synthElapsed, setSynthElapsed] = useState(0);
  const [state, setState] = useState<SyncedPlaybackState>({
    playing: false,
    trackId: "",
    trackIndex: 0,
    currentTime: 0,
    duration: 0,
    isRealAudio: false,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DESKTOP_LYRICS_KEY);
      if (saved === "0") setEnabled(false);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const loadTracks = () => {
      fetch("/api/bgm", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { tracks?: BgmTrackItem[] } | null) => {
          if (Array.isArray(d?.tracks)) setTracks(d.tracks);
        })
        .catch(() => {});
    };
    loadTracks();
    window.addEventListener("yukilog:bgm-reload", loadTracks);
    return () => window.removeEventListener("yukilog:bgm-reload", loadTracks);
  }, []);

  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<SyncedPlaybackState>).detail;
      if (detail) setState(detail);
    };
    const onToggle = () => {
      setEnabled((prev) => {
        const next = !prev;
        try {
          localStorage.setItem(DESKTOP_LYRICS_KEY, next ? "1" : "0");
        } catch {
          // ignore
        }
        return next;
      });
    };
    window.addEventListener("yukilog:bgm-state", onState);
    window.addEventListener("yukilog:toggle-desktop-lyrics", onToggle);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => {
      window.removeEventListener("yukilog:bgm-state", onState);
      window.removeEventListener("yukilog:toggle-desktop-lyrics", onToggle);
    };
  }, []);

  const currentTrack = useMemo(() => {
    if (tracks.length === 0) return null;
    return (
      tracks.find((t) => t.id === state.trackId) ||
      tracks[state.trackIndex % tracks.length] ||
      tracks[0]
    );
  }, [tracks, state.trackId, state.trackIndex]);

  useEffect(() => {
    setSynthElapsed(0);
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!state.playing || state.isRealAudio) return;
    const id = window.setInterval(() => {
      setSynthElapsed((prev) => (prev + 0.5 >= 210 ? 0 : prev + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [state.playing, state.isRealAudio]);

  const lyrics = useMemo(
    () =>
      currentTrack ? getLyricsForTrack(currentTrack, state.duration || 210) : [],
    [currentTrack, state.duration]
  );

  const activeLine = useMemo(() => {
    if (lyrics.length === 0) return null;
    const effectiveTime = state.isRealAudio ? state.currentTime : synthElapsed;
    const hasCustomLyrics = Boolean(currentTrack?.lyrics?.trim());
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
    return lyrics[active] || lyrics[0];
  }, [lyrics, state.isRealAudio, state.currentTime, synthElapsed, currentTrack?.lyrics]);

  // Hide on /music (has dedicated full lyric stage), on /admin, when paused, or when toggled off
  if (
    !enabled ||
    !state.playing ||
    !activeLine ||
    pathname === "/music" ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[82px] z-30 flex justify-center px-4 lg:bottom-4"
    >
      <div className="pointer-events-auto group flex max-w-[min(92vw,540px)] items-center gap-3 rounded-full border border-slate-900/12 bg-white/74 px-4 py-2 shadow-xl shadow-sky-900/10 backdrop-blur-xl transition-all duration-300 dark:border-sky-200/20 dark:bg-slate-950/76">
        <Music2 className="h-3.5 w-3.5 shrink-0 animate-pulse text-sky-500 dark:text-sky-300" />
        <div className="min-w-0 text-center">
          <p className="truncate text-xs font-extrabold tracking-wide text-slate-900 sm:text-sm dark:text-sky-50">
            {activeLine.text}
          </p>
          {activeLine.sub && (
            <p className="truncate text-[10px] font-medium text-slate-500 dark:text-sky-200/75">
              {activeLine.sub}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setEnabled(false);
            try {
              localStorage.setItem(DESKTOP_LYRICS_KEY, "0");
            } catch {
              // ignore
            }
          }}
          title="隐藏桌面歌词条（可在右下角播放器重新开启）"
          aria-label="隐藏桌面歌词条"
          className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-900/10 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-sky-100"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
