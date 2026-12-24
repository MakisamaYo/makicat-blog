"use client";

import { useEffect, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";

type BootStage = "drop" | "snap" | "boot" | "open";

const SESSION_KEY = "yukilog-entrance-seen";

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export function EntranceSplash() {
  const { theme } = useYukiTheme();
  const isDark = theme === "dark";

  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<BootStage>("drop");
  const [bootPip, setBootPip] = useState(0);
  const [runId, setRunId] = useState(0);

  // Auto-play once per browser session on first visit (skip if reduced motion)
  useEffect(() => {
    try {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reduced || sessionStorage.getItem(SESSION_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Replay anytime from Navbar Explore menu or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      setStage("drop");
      setBootPip(0);
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  // Lock page scroll only while splash is active
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  // Crisp 4-stage handheld console boot choreography (~1.88s total)
  useEffect(() => {
    if (!visible) return;
    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        setStage("snap");
      }, 500)
    );

    timers.push(
      window.setTimeout(() => {
        setStage("boot");
        setBootPip(1);
      }, 920)
    );
    timers.push(window.setTimeout(() => setBootPip(2), 1020));
    timers.push(window.setTimeout(() => setBootPip(3), 1120));
    timers.push(window.setTimeout(() => setBootPip(4), 1220));

    timers.push(
      window.setTimeout(() => {
        markSessionSeen();
        setStage("open");
      }, 1360)
    );

    timers.push(
      window.setTimeout(() => {
        setVisible(false);
      }, 1880)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [visible, runId]);

  const handleSkip = () => {
    markSessionSeen();
    setVisible(false);
  };

  if (!visible) return null;

  const isLocked = stage === "snap" || stage === "boot" || stage === "open";
  const isBooting = stage === "boot" || stage === "open";
  const isOpening = stage === "open";

  const statusText =
    stage === "drop"
      ? "INSERTING CARTRIDGE..."
      : stage === "snap"
        ? "CLICK · CARTRIDGE LOCKED"
        : stage === "boot"
          ? "BOOTING MAKI CAT..."
          : "NOW LOADING → READY";

  const lcdPattern = isDark
    ? "radial-gradient(rgba(186, 230, 253, 0.14) 1px, transparent 1px)"
    : "radial-gradient(rgba(14, 116, 198, 0.11) 1px, transparent 1px)";

  return (
    <div
      key={runId}
      role="status"
      aria-label="Maki Cat 冰晶游戏卡带开机动画"
      className="fixed inset-0 z-[100] select-none overflow-hidden"
    >
      {/* ==================== SPLIT-CURTAIN FROSTED BACKDROP ==================== */}
      {/* Left Panel (Ice-Cyan Half) */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1/2 backdrop-blur-[20px] backdrop-saturate-[145%] transition-transform duration-[520ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
          isOpening ? "-translate-x-full" : "translate-x-0"
        }`}
        style={{
          backgroundImage: `${lcdPattern}, ${
            isDark
              ? "linear-gradient(145deg, rgba(6, 18, 42, 0.88) 0%, rgba(12, 34, 68, 0.82) 100%)"
              : "linear-gradient(145deg, rgba(224, 245, 255, 0.86) 0%, rgba(240, 249, 255, 0.8) 100%)"
          }`,
          backgroundSize: "16px 16px, 100% 100%",
        }}
      >
        {/* Left Glowing Cyan Vertical Seam Rail */}
        <span
          className={`absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-sky-300 via-cyan-400 to-sky-500 transition-opacity duration-300 ${
            isLocked
              ? "opacity-100 shadow-[0_0_20px_rgba(56,189,248,0.95)]"
              : "opacity-45"
          }`}
        />
      </div>

      {/* Right Panel (Sakura-Pink Half) */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 right-0 w-1/2 backdrop-blur-[20px] backdrop-saturate-[145%] transition-transform duration-[520ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
          isOpening ? "translate-x-full" : "translate-x-0"
        }`}
        style={{
          backgroundImage: `${lcdPattern}, ${
            isDark
              ? "linear-gradient(215deg, rgba(16, 14, 42, 0.88) 0%, rgba(36, 18, 54, 0.82) 100%)"
              : "linear-gradient(215deg, rgba(252, 232, 244, 0.84) 0%, rgba(240, 249, 255, 0.8) 100%)"
          }`,
          backgroundSize: "16px 16px, 100% 100%",
        }}
      >
        {/* Right Glowing Sakura Vertical Seam Rail */}
        <span
          className={`absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-pink-300 via-rose-400 to-pink-500 transition-opacity duration-300 ${
            isLocked
              ? "opacity-100 shadow-[0_0_20px_rgba(244,114,182,0.95)]"
              : "opacity-45"
          }`}
        />
      </div>

      {/* ==================== TOP BAR (Minimal Console Tag + Skip) ==================== */}
      <div
        className={`relative z-30 flex items-center justify-between px-5 py-5 transition-opacity duration-300 sm:px-8 sm:py-6 ${
          isOpening ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-white/75 bg-white/60 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.2em] text-sky-900 shadow-sm backdrop-blur-md dark:border-sky-300/25 dark:bg-slate-900/60 dark:text-sky-100">
          <span
            className={`h-2 w-2 rounded-full transition-colors duration-300 ${
              isLocked
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]"
                : "bg-amber-400"
            }`}
          />
          <span>NTC-MK26 · GAME CARD</span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="rounded-full border border-white/75 bg-white/65 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-sky-800 shadow-sm backdrop-blur-md transition hover:bg-white active:scale-95 dark:border-sky-200/25 dark:bg-slate-900/60 dark:text-sky-100 dark:hover:bg-slate-800"
        >
          跳过 ›
        </button>
      </div>

      {/* ==================== CENTER CONSOLE SLOT & CARTRIDGE ASSEMBLY ==================== */}
      <div
        className={`pointer-events-none relative z-20 flex h-[calc(100%-96px)] flex-col items-center justify-center px-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpening ? "scale-90 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <div className="relative flex items-center justify-center gap-3 sm:gap-5">
          {/* Expanding Snap Shockwave Ring on Lock-in */}
          {isLocked && (
            <span
              aria-hidden="true"
              className="snap-shock-ring pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 rounded-full border-2 border-cyan-400/80 shadow-[0_0_24px_rgba(56,189,248,0.6),inset_0_0_24px_rgba(244,114,182,0.45)] sm:h-52 sm:w-52"
            />
          )}

          {/* Left Joy-Con Style Lock Rail (Ice-Cyan) */}
          <div
            aria-hidden="true"
            className={`relative h-[232px] w-4 rounded-full border border-white/80 bg-gradient-to-b from-sky-300 via-cyan-400 to-sky-500 shadow-[0_10px_28px_-6px_rgba(14,165,233,0.6)] transition-all duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[268px] sm:w-5 dark:border-sky-100/40 ${
              isLocked
                ? "translate-y-0 scale-y-100 shadow-[0_0_26px_rgba(56,189,248,0.85)]"
                : "-translate-y-7 scale-y-95 opacity-80"
            }`}
          >
            <span className="absolute left-1/2 top-3 h-8 w-1 -translate-x-1/2 rounded-full bg-white/75" />
            <span className="absolute bottom-3 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white/80" />
          </div>

          {/* Machined Recessed Console Slot Bay */}
          <div
            className={`relative flex flex-col items-center rounded-[2rem] border border-white/85 bg-gradient-to-b from-white/72 via-sky-50/65 to-white/58 p-4 shadow-[0_26px_64px_-20px_rgba(12,74,110,0.36),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl sm:p-5 dark:border-sky-200/28 dark:from-slate-900/82 dark:via-slate-950/78 dark:to-slate-900/72 dark:shadow-[0_28px_72px_-18px_rgba(2,8,23,0.8)] ${
              isLocked ? "slot-recoil-anim" : ""
            }`}
          >
            {/* 4 Corner Micro-Rivets */}
            <span className="absolute left-3 top-3 h-1.5 w-1.5 rounded-full bg-sky-900/20 dark:bg-sky-200/25" />
            <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full bg-sky-900/20 dark:bg-sky-200/25" />
            <span className="absolute bottom-3 left-3 h-1.5 w-1.5 rounded-full bg-sky-900/20 dark:bg-sky-200/25" />
            <span className="absolute bottom-3 right-3 h-1.5 w-1.5 rounded-full bg-sky-900/20 dark:bg-sky-200/25" />

            {/* Recessed Dark-Glass Cartridge Well */}
            <div className="relative flex w-[178px] flex-col items-center rounded-[1.35rem] border border-sky-900/15 bg-gradient-to-b from-slate-900/16 via-sky-950/10 to-slate-900/24 px-2.5 pb-2 pt-2.5 shadow-[inset_0_6px_18px_rgba(12,35,64,0.22)] sm:w-[208px] dark:border-sky-300/20 dark:from-slate-950/75 dark:via-slate-900/65 dark:to-slate-950/85">
              {/* Physical Translucent Ice-Crystal Game Cartridge */}
              <div
                className="cart-drop-anim relative w-full overflow-hidden border border-white/85 bg-gradient-to-b from-sky-100/88 via-white/75 to-sky-200/72 p-2 pb-3 shadow-[0_12px_28px_-10px_rgba(14,165,233,0.45),inset_0_1px_1px_rgba(255,255,255,0.95)] backdrop-blur-md dark:border-sky-200/45 dark:from-sky-900/65 dark:via-slate-900/62 dark:to-indigo-950/75"
                style={{
                  borderRadius: "14px 14px 10px 10px",
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)",
                }}
              >
                {/* 4 Molded Top Grip Ridges */}
                <div className="mb-1.5 flex items-center justify-center gap-1.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className="h-1 w-5 rounded-full bg-sky-900/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:bg-sky-200/25"
                    />
                  ))}
                </div>

                {/* Anime Game Cover Sticker Label */}
                <div className="relative overflow-hidden rounded-xl border border-white/85 bg-white/80 shadow-inner dark:border-sky-200/30 dark:bg-slate-900/85">
                  <div className="relative aspect-[4/3.6] w-full overflow-hidden">
                    <img
                      src="/images/avatar-maki.jpg"
                      alt="Maki Cat"
                      decoding="async"
                      fetchPriority="high"
                      className="h-full w-full object-cover object-top"
                    />
                    {/* Soft Anime Title Scrim at Bottom of Sticker */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/82 via-slate-950/42 to-transparent px-2.5 pb-2 pt-7 text-left text-white">
                      <p className="font-mono text-[8px] font-bold tracking-[0.18em] text-cyan-200">
                        WINTER ED. · VOL.01
                      </p>
                      <p className="text-sm font-black leading-tight tracking-tight">
                        Maki Cat
                        <span className="ml-1 text-[10px] font-semibold text-pink-200">
                          の小破站
                        </span>
                      </p>
                    </div>

                    {/* Diagonal Holographic Gloss Sweep (fires right after lock-in!) */}
                    {isBooting && (
                      <div
                        aria-hidden="true"
                        className="cart-holo-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
                      />
                    )}
                  </div>
                </div>

                {/* Cartridge Footer Row: Molded Arrow + Code */}
                <div className="mt-2 flex items-center justify-between px-1 font-mono text-[8px] font-bold tracking-[0.16em] text-sky-900/55 dark:text-sky-200/60">
                  <span>NTC-MK26</span>
                  <span>▼</span>
                </div>
              </div>

              {/* Subtle Gold PCB Contact Pins Peeking Inside Slot Bottom */}
              <div
                aria-hidden="true"
                className="mt-1.5 flex w-[82%] items-center justify-between gap-1 px-1"
              >
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 flex-1 rounded-[1px] transition-colors duration-200 ${
                      isLocked
                        ? "bg-gradient-to-b from-amber-200 to-amber-500 shadow-[0_0_5px_rgba(251,191,36,0.7)]"
                        : "bg-amber-400/55"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Bottom Console Slot Status Bar: LED + 4 Boot Pips */}
            <div className="mt-3.5 flex w-full items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full transition-all duration-200 ${
                    isLocked
                      ? "bg-cyan-400 shadow-[0_0_10px_rgba(56,189,248,0.95)]"
                      : "bg-amber-400/80"
                  }`}
                />
                <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-sky-900/75 dark:text-sky-100/80">
                  {isLocked ? "LOCKED" : "SLOT 01"}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map((pip) => (
                  <span
                    key={pip}
                    className={`h-1.5 w-3.5 rounded-[2px] transition-all duration-150 ${
                      bootPip >= pip
                        ? pip === 4
                          ? "bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.9)]"
                          : "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                        : "bg-sky-900/15 dark:bg-sky-200/15"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Joy-Con Style Lock Rail (Sakura-Pink) */}
          <div
            aria-hidden="true"
            className={`relative h-[232px] w-4 rounded-full border border-white/80 bg-gradient-to-b from-pink-300 via-rose-400 to-pink-500 shadow-[0_10px_28px_-6px_rgba(244,114,182,0.6)] transition-all duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[268px] sm:w-5 dark:border-pink-100/40 ${
              isLocked
                ? "translate-y-0 scale-y-100 shadow-[0_0_26px_rgba(244,114,182,0.85)]"
                : "translate-y-7 scale-y-95 opacity-80"
            }`}
          >
            <span className="absolute left-1/2 top-3 h-2 w-2 -translate-x-1/2 rounded-full bg-white/80" />
            <span className="absolute bottom-3 left-1/2 h-8 w-1 -translate-x-1/2 rounded-full bg-white/75" />
          </div>
        </div>

        {/* Crisp Console Boot Label Beneath Slot */}
        <div className="mt-6 flex flex-col items-center gap-1.5 text-center">
          <p className="font-mono text-[11px] font-bold tracking-[0.24em] text-sky-900/85 dark:text-sky-100/90">
            {statusText}
          </p>
          <p className="text-[11px] font-medium text-sky-800/60 dark:text-sky-200/60">
            二次元游戏猫猫 · 正在启动雪境存档
          </p>
        </div>
      </div>
    </div>
  );
}
