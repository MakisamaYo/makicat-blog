"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import { shiftLrcTimestamps } from "@/lib/lyrics";

interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

interface FocusStats {
  date: string;
  sessions: number;
  minutes: number;
}

const PRESETS = [
  { id: "focus25", label: "专注 25m", minutes: 25, mode: "FOCUS" },
  { id: "deep45", label: "深度 45m", minutes: 45, mode: "DEEP FOCUS" },
  { id: "short5", label: "小憩 5m", minutes: 5, mode: "SHORT BREAK" },
  { id: "long15", label: "长休 15m", minutes: 15, mode: "LONG BREAK" },
] as const;

const KAOMOJI_PACK = [
  "(=^･ω･^=)",
  "(ฅ'ω'ฅ)",
  "(ﾐⓛᆽⓛﾐ)",
  "(=^-ω-^=)",
  "✧(=✪ ᆺ ✪=)✧",
  "(ฅ´ω`ฅ)❄️",
  "(｡･ω･｡)ﾉ♡",
  "(*/ω＼*)",
  "ヾ(≧▽≦*)o",
  "(つ✧ω✧)つ",
  "(*≧ω≦*)",
  "(´▽`ʃ♡ƪ)",
  "❄️",
  "✦",
  "✧",
  "🐾",
  "♪",
  "♫",
  "🌸",
  "💎",
];

const TODO_KEY = "yukilog-focus-todos-v1";
const STATS_KEY = "yukilog-focus-stats-v1";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function playCrystalChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.15);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 2200);
  } catch {
    // ignore audio block
  }
}

async function decodeTextFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  try {
    return new TextDecoder("utf-8", { fatal: true })
      .decode(bytes)
      .replace(/^\uFEFF/, "");
  } catch {
    try {
      return new TextDecoder("gb18030").decode(bytes).replace(/^\uFEFF/, "");
    } catch {
      return new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "");
    }
  }
}

export function FocusStudio() {
  // 1) Pomodoro Focus Timer State
  const [presetIdx, setPresetIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(PRESETS[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [autoBgm, setAutoBgm] = useState(true);
  const [stats, setStats] = useState<FocusStats>({
    date: todayIso(),
    sessions: 0,
    minutes: 0,
  });
  const [screensaver, setScreensaver] = useState(false);
  const [nowClock, setNowClock] = useState<Date | null>(null);
  const origTitleRef = useRef<string>("");

  // 2) Daily Todo State
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [todoInput, setTodoInput] = useState("");

  // 3) LRC Timestamp Shifter State
  const [lrcInput, setLrcInput] = useState(
    "[00:00.00] 鸟之诗 - Lia\n[00:14.20] 消える飛行機雲\n[00:14.20] 渐渐消散的飞机云\n[00:19.80] 僕たちは見送った"
  );
  const [lrcOffset, setLrcOffset] = useState(0);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const activePreset = PRESETS[presetIdx];
  const totalSec = activePreset.minutes * 60;
  const pct = Math.min(100, Math.max(0, ((totalSec - remainingSec) / totalSec) * 100));

  // Hydrate todos & daily stats from localStorage
  useEffect(() => {
    origTitleRef.current = document.title;
    try {
      const savedTodos = localStorage.getItem(TODO_KEY);
      if (savedTodos) {
        setTodos(JSON.parse(savedTodos) as TodoItem[]);
      } else {
        setTodos([
          { id: "seed-1", text: "听一首冬日歌单，开启专注模式 🎧", done: false },
          { id: "seed-2", text: "完成今天最重要的一件小事 ✨", done: false },
        ]);
      }
      const savedStats = localStorage.getItem(STATS_KEY);
      if (savedStats) {
        const parsed = JSON.parse(savedStats) as FocusStats;
        if (parsed.date === todayIso()) setStats(parsed);
      }
    } catch {
      // ignore
    }
    return () => {
      if (origTitleRef.current) document.title = origTitleRef.current;
    };
  }, []);

  // Persist todos
  useEffect(() => {
    try {
      localStorage.setItem(TODO_KEY, JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  // Live clock for Fullscreen Screensaver
  useEffect(() => {
    setNowClock(new Date());
    const id = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Esc exits Fullscreen Screensaver
  useEffect(() => {
    if (!screensaver) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setScreensaver(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screensaver]);

  // Pomodoro countdown tick + document.title sync
  useEffect(() => {
    if (!running) {
      if (origTitleRef.current) document.title = origTitleRef.current;
      return;
    }

    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playCrystalChime();
          if (activePreset.minutes >= 25) {
            setStats((s) => {
              const next: FocusStats = {
                date: todayIso(),
                sessions: (s.date === todayIso() ? s.sessions : 0) + 1,
                minutes:
                  (s.date === todayIso() ? s.minutes : 0) + activePreset.minutes,
              };
              try {
                localStorage.setItem(STATS_KEY, JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
            });
          }
          return activePreset.minutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [running, activePreset.minutes]);

  useEffect(() => {
    if (!running) return;
    const m = String(Math.floor(remainingSec / 60)).padStart(2, "0");
    const s = String(remainingSec % 60).padStart(2, "0");
    document.title = `${m}:${s} · ${activePreset.mode} | Maki Cat`;
  }, [running, remainingSec, activePreset.mode]);

  const selectPreset = (idx: number) => {
    setRunning(false);
    setPresetIdx(idx);
    setRemainingSec(PRESETS[idx].minutes * 60);
  };

  const toggleTimer = () => {
    const nextRun = !running;
    setRunning(nextRun);
    if (autoBgm) {
      window.dispatchEvent(
        new CustomEvent("yukilog:bgm-set-playing", {
          detail: { playing: nextRun },
        })
      );
    }
  };

  const resetTimer = () => {
    setRunning(false);
    setRemainingSec(activePreset.minutes * 60);
  };

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const text = todoInput.trim();
    if (!text) return;
    setTodos((prev) => [{ id: `t-${Date.now()}`, text, done: false }, ...prev]);
    setTodoInput("");
  };

  const shiftedLrc = useMemo(
    () => shiftLrcTimestamps(lrcInput, lrcOffset),
    [lrcInput, lrcOffset]
  );

  const flashCopy = (text: string, label: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedMsg(label);
        window.setTimeout(() => setCopiedMsg(null), 1800);
      })
      .catch(() => {});
  };

  const downloadShiftedLrc = () => {
    const blob = new Blob([shiftedLrc], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calibrated-${lrcOffset >= 0 ? "+" : ""}${lrcOffset.toFixed(1)}s.lrc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const minStr = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const secStr = String(remainingSec % 60).padStart(2, "0");
  const dialR = 96;
  const dialCirc = 2 * Math.PI * dialR;
  const dialOffset = dialCirc * (1 - pct / 100);

  const completedTodos = todos.filter((t) => t.done).length;

  return (
    <div className="space-y-8">
      {/* Fullscreen Minimalist Snowfield Desk Clock Screensaver (Portaled to document.body above Navbar) */}
      {screensaver &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex flex-col items-center justify-between bg-[#070d19]/94 p-8 text-white backdrop-blur-2xl sm:p-12">
            <div className="flex w-full max-w-5xl items-center justify-between font-mono text-xs tracking-[0.24em] text-sky-200/75">
              <span>SNOWFIELD DESK CLOCK // FOCUS MODE</span>
              <button
                type="button"
                onClick={() => setScreensaver(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/35 bg-white/10 px-4 py-1.5 text-[11px] font-semibold text-sky-100 transition hover:bg-white/20"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>退出屏保 (Esc)</span>
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <p className="font-mono text-xs tracking-[0.3em] text-sky-300/80">
                {nowClock
                  ? `${nowClock.getFullYear()} . ${String(nowClock.getMonth() + 1).padStart(2, "0")} . ${String(nowClock.getDate()).padStart(2, "0")}`
                  : ""}
              </p>
              <div className="mt-4 font-mono text-7xl font-black tracking-tight text-white drop-shadow-[0_0_32px_rgba(56,189,248,0.45)] sm:text-[9rem]">
                {nowClock
                  ? `${String(nowClock.getHours()).padStart(2, "0")}:${String(nowClock.getMinutes()).padStart(2, "0")}`
                  : "--:--"}
                <span className="ml-3 text-3xl font-light text-sky-300 sm:text-5xl">
                  {nowClock
                    ? String(nowClock.getSeconds()).padStart(2, "0")
                    : "--"}
                </span>
              </div>

              {running && (
                <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-sky-300/35 bg-sky-500/15 px-5 py-2 font-mono text-sm font-bold text-sky-100">
                  <Timer className="h-4 w-4 text-pink-300" />
                  <span>
                    {activePreset.mode} · {minStr}:{secStr}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event("yukilog:bgm-toggle"))
                }
                className="inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-white/10 px-4 py-2 text-xs font-semibold text-sky-100 transition hover:bg-white/20"
              >
                <Music2 className="h-3.5 w-3.5 text-pink-300" />
                <span>播放 / 暂停 BGM</span>
              </button>
              <button
                type="button"
                onClick={toggleTimer}
                className="ice-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold"
              >
                {running ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>{running ? "暂停番茄钟" : "开始番茄钟"}</span>
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Toast Copy Feedback */}
      {copiedMsg && (
        <div className="fixed right-6 top-24 z-50 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-white/90 px-4 py-2 text-xs font-bold text-emerald-700 shadow-lg backdrop-blur-md dark:bg-slate-900/90 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{copiedMsg}</span>
        </div>
      )}

      {/* Row 1: Pomodoro Focus Timer (7 cols) + Daily Todo Checklist (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pomodoro Architectural Dial Card */}
        <section className="ice-glass flex flex-col justify-between rounded-[2rem] p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-sky-500" />
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                番茄专注台 · Pomodoro
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setScreensaver(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/60 px-3 py-1 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 hover:text-sky-600 dark:border-sky-200/20 dark:bg-slate-900/55 dark:hover:text-sky-300"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>全屏时钟屏保</span>
            </button>
          </div>

          {/* Mode Presets */}
          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(idx)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  idx === presetIdx
                    ? "bg-slate-900 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                    : "border border-slate-900/10 bg-white/50 text-[var(--fg-secondary)] hover:border-sky-400 dark:border-sky-200/15 dark:bg-slate-900/45"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Center SVG Architectural Dial */}
          <div className="my-6 flex flex-col items-center justify-center sm:flex-row sm:gap-10">
            <div className="relative flex h-52 w-52 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 220 220">
                <circle
                  cx="110"
                  cy="110"
                  r={dialR}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-slate-900/10 dark:text-sky-200/15"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={dialR}
                  fill="none"
                  stroke="url(#focusDialGrad)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={dialCirc}
                  strokeDashoffset={dialOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
                <defs>
                  <linearGradient id="focusDialGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0284c7" />
                    <stop offset="55%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-sky-600 dark:text-sky-300">
                  {activePreset.mode}
                </span>
                <span className="mt-1 font-mono text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                  {minStr}:{secStr}
                </span>
                <span className="mt-1 font-mono text-[10px] text-[var(--fg-muted)]">
                  {running ? "专注计时中 ●" : "待命 READY"}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col items-center gap-3 sm:mt-0 sm:items-start">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleTimer}
                  className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold"
                >
                  {running ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  <span>{running ? "暂停专注" : "开始专注"}</span>
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="重置计时"
                  title="重置计时"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-900/12 bg-white/60 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-600 dark:border-sky-200/20 dark:bg-slate-900/50"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--fg-secondary)]">
                <input
                  type="checkbox"
                  checked={autoBgm}
                  onChange={(e) => setAutoBgm(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-sky-500"
                />
                <span>开始专注自动联动播放站内 BGM 🎵</span>
              </label>

              <div className="mt-2 grid grid-cols-2 gap-3 text-left">
                <div className="rounded-xl border border-slate-900/10 bg-white/50 px-3.5 py-2 dark:border-sky-200/15 dark:bg-slate-900/45">
                  <div className="font-mono text-[9px] font-bold tracking-[0.16em] text-[var(--fg-muted)]">
                    TODAY SESSIONS
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-black text-slate-900 dark:text-white">
                    {stats.sessions} <span className="text-[11px] font-normal">轮</span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-900/10 bg-white/50 px-3.5 py-2 dark:border-sky-200/15 dark:bg-slate-900/45">
                  <div className="font-mono text-[9px] font-bold tracking-[0.16em] text-[var(--fg-muted)]">
                    FOCUS TIME
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-black text-sky-600 dark:text-sky-300">
                    {stats.minutes} <span className="text-[11px] font-normal">min</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[var(--fg-muted)]">
            💡 提示：全站任意页面支持快捷键 <code className="font-mono">Alt + P</code> 播放/暂停音乐、<code className="font-mono">Alt + ←/→</code> 切歌，听歌时底部自动浮现透明桌面歌词条。
          </p>
        </section>

        {/* Daily Todo Checklist Card */}
        <section className="ice-glass flex flex-col rounded-[2rem] p-6 sm:p-8 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-pink-500" />
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                今日雪境待办
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-300">
              {completedTodos} / {todos.length}
            </span>
          </div>

          <form onSubmit={addTodo} className="mt-4 flex gap-2">
            <input
              value={todoInput}
              onChange={(e) => setTodoInput(e.target.value)}
              placeholder="写下今天要完成的小目标..."
              className="flex-1 rounded-xl border border-sky-300/45 bg-white/70 px-3.5 py-2 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
            />
            <button
              type="submit"
              aria-label="添加待办"
              className="ice-btn-primary inline-flex items-center justify-center rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-0.5 max-h-[300px]">
            {todos.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--fg-muted)]">
                暂无待办，给自己定一个小目标吧 ❄️
              </p>
            ) : (
              todos.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 transition ${
                    item.done
                      ? "border-emerald-300/35 bg-emerald-500/8 opacity-75"
                      : "border-sky-300/25 bg-white/45 dark:bg-slate-900/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setTodos((prev) =>
                        prev.map((t) =>
                          t.id === item.id ? { ...t, done: !t.done } : t
                        )
                      )
                    }
                    aria-label="切换完成状态"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                      item.done
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-sky-400/60 hover:border-sky-500"
                    }`}
                  >
                    {item.done && <Check className="h-3 w-3" />}
                  </button>
                  <span
                    className={`flex-1 text-xs font-medium ${
                      item.done
                        ? "text-[var(--fg-muted)] line-through"
                        : "text-[var(--fg-primary)]"
                    }`}
                  >
                    {item.text}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setTodos((prev) => prev.filter((t) => t.id !== item.id))
                    }
                    aria-label="删除待办"
                    className="rounded-lg p-1 text-[var(--fg-muted)] transition hover:bg-rose-500/12 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {completedTodos > 0 && (
            <div className="mt-3 flex justify-end border-t border-sky-300/20 pt-3">
              <button
                type="button"
                onClick={() =>
                  setTodos((prev) => prev.filter((t) => !t.done))
                }
                className="text-[11px] font-semibold text-rose-500 hover:underline"
              >
                清理已完成 ({completedTodos})
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Row 2: LRC Lyrics Time-Axis Calibrator (7 cols) + ACG Kaomoji Quick Box (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ice-glass rounded-[2rem] p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-sky-500" />
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                LRC 歌词时间轴微调校准器
              </h2>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-300/45 bg-white/60 px-3 py-1 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:bg-slate-900/50 dark:text-sky-200">
              <Upload className="h-3.5 w-3.5" />
              <span>导入 .lrc 文件</span>
              <input
                type="file"
                accept=".lrc,.txt,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void decodeTextFile(file).then((txt) => {
                    setLrcInput(txt);
                    setLrcOffset(0);
                  });
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          <p className="mt-1.5 text-xs text-[var(--fg-muted)]">
            上传歌单歌词觉得偏快或偏慢？在这里一键整体平移时间轴，校准后直接复制或导出新 `.lrc` 文件传回后台即可。
          </p>

          {/* Offset Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() =>
                  setLrcOffset((v) => Number((v + delta).toFixed(2)))
                }
                className="rounded-xl border border-slate-900/12 bg-white/60 px-2.5 py-1 font-mono text-xs font-bold text-[var(--fg-primary)] transition hover:border-sky-400 hover:text-sky-600 dark:border-sky-200/20 dark:bg-slate-900/50"
              >
                {delta > 0 ? `+${delta}s` : `${delta}s`}
              </button>
            ))}
            <span className="ml-auto font-mono text-xs font-extrabold text-sky-600 dark:text-sky-300">
              当前偏移：{lrcOffset >= 0 ? `+${lrcOffset.toFixed(2)}s` : `${lrcOffset.toFixed(2)}s`}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--fg-muted)]">
                RAW LRC // 原始歌词
              </span>
              <textarea
                rows={6}
                value={lrcInput}
                onChange={(e) => setLrcInput(e.target.value)}
                className="w-full rounded-2xl border border-sky-300/35 bg-white/65 p-3 font-mono text-[11px] leading-relaxed text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
              />
            </div>
            <div>
              <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.14em] text-sky-600 dark:text-sky-300">
                CALIBRATED // 校准结果
              </span>
              <textarea
                rows={6}
                readOnly
                value={shiftedLrc}
                className="w-full rounded-2xl border border-sky-300/35 bg-sky-500/5 p-3 font-mono text-[11px] leading-relaxed text-[var(--fg-primary)] focus:outline-none dark:bg-slate-950/55"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setLrcOffset(0)}
              className="rounded-xl border border-sky-300/40 px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)]"
            >
              归零偏移
            </button>
            <button
              type="button"
              onClick={() => flashCopy(shiftedLrc, "已复制校准后的 LRC 歌词 ✨")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/45 bg-white/65 px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:bg-slate-900/55 dark:text-sky-200"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>复制歌词</span>
            </button>
            <button
              type="button"
              onClick={downloadShiftedLrc}
              className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>导出 .lrc</span>
            </button>
          </div>
        </section>

        {/* ACG Kaomoji & Winter Symbol Quick-Copy Box */}
        <section className="ice-glass flex flex-col justify-between rounded-[2rem] p-6 sm:p-8 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-pink-500" />
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                二次元颜文字 & 符号快捷箱
              </h2>
            </div>
            <p className="mt-1.5 text-xs text-[var(--fg-muted)]">
              发碎碎念、写评论或聊天时一键复制萌系猫猫颜文字与冬日符号：
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {KAOMOJI_PACK.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => flashCopy(item, `已复制 ${item}`)}
                  className="rounded-xl border border-sky-300/30 bg-white/55 px-2.5 py-2 font-mono text-xs font-semibold text-[var(--fg-primary)] transition hover:-translate-y-0.5 hover:border-pink-400/60 hover:bg-pink-500/10 hover:text-sky-700 dark:bg-slate-900/45 dark:hover:text-sky-200"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-sky-300/25 bg-white/40 px-4 py-3 text-[11px] leading-relaxed text-[var(--fg-muted)] dark:bg-slate-900/40">
            ✨ 所有专注记录与待办事项均保存在你的浏览器本地，关闭网页重新打开也不会丢失。
          </div>
        </section>
      </div>
    </div>
  );
}
