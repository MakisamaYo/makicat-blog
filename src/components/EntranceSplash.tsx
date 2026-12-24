"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { useBackground } from "./BackgroundProvider";
import { useYukiTheme } from "./ThemeProvider";

type GameSparkKind = "tri" | "circle" | "cross" | "square" | "star";

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  tint: "ice" | "sakura" | "white";
  kind: GameSparkKind;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  tint: "ice" | "sakura" | "white";
}

const SESSION_KEY = "yukilog-entrance-seen";

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

function getGameStage(progress: number) {
  if (progress < 42) {
    return {
      scene: "STAGE 01",
      tag: "SKETCHING CHARACTER LINEART",
      jp: "線画、起動中。",
    };
  }
  if (progress < 74) {
    return {
      scene: "STAGE 02",
      tag: "SYNCING SNOWFIELD SAVE DATA",
      jp: "セーブデータ読込中。",
    };
  }
  return {
    scene: "STAGE 03",
    tag: "AWAKENING · PRESS START",
    jp: "さあ、冒険へ。",
  };
}

function drawFourPointGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.55);
  ctx.quadraticCurveTo(0, 0, size * 1.55, 0);
  ctx.quadraticCurveTo(0, 0, 0, size * 1.55);
  ctx.quadraticCurveTo(0, 0, -size * 1.55, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size * 1.55);
  ctx.fill();
  ctx.restore();
}

function drawGameSpark(ctx: CanvasRenderingContext2D, sp: BurstSpark, remain: number) {
  const color =
    sp.tint === "sakura"
      ? `rgba(249, 168, 212, ${remain.toFixed(3)})`
      : sp.tint === "ice"
        ? `rgba(56, 189, 248, ${remain.toFixed(3)})`
        : `rgba(255, 255, 255, ${remain.toFixed(3)})`;
  const s = sp.size * (0.45 + 0.55 * remain);

  if (sp.kind === "star") {
    drawFourPointGlint(ctx, sp.x, sp.y, s, color);
    return;
  }

  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(sp.angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (sp.kind === "tri") {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.9, s * 0.72);
    ctx.lineTo(-s * 0.9, s * 0.72);
    ctx.closePath();
    ctx.stroke();
  } else if (sp.kind === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sp.kind === "cross") {
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.72);
    ctx.lineTo(s * 0.72, s * 0.72);
    ctx.moveTo(s * 0.72, -s * 0.72);
    ctx.lineTo(-s * 0.72, s * 0.72);
    ctx.stroke();
  } else {
    ctx.strokeRect(-s * 0.68, -s * 0.68, s * 1.36, s * 1.36);
  }
  ctx.restore();
}

export function EntranceSplash() {
  const { activeRenderUrl } = useBackground();
  const { theme } = useYukiTheme();
  const isDark = theme === "dark";

  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<"loading" | "impact" | "shutter">("loading");
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const stageRef = useRef<"loading" | "impact" | "shutter">("loading");
  const sparksRef = useRef<BurstSpark[]>([]);
  const pointerRef = useRef({ nx: 0, ny: 0 });

  // Auto-play once per browser session on first visit (respect reduced motion)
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
      progressRef.current = 0;
      stageRef.current = "loading";
      sparksRef.current = [];
      setProgress(0);
      setStage("loading");
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  // Lock scroll & allow Escape to skip cleanly
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markSessionSeen();
        stageRef.current = "shutter";
        setStage("shutter");
        window.setTimeout(() => setVisible(false), 620);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  const handleSkip = () => {
    markSessionSeen();
    stageRef.current = "shutter";
    setStage("shutter");
    window.setTimeout(() => setVisible(false), 620);
  };

  // Automatic 3-Stage Opening Timeline (~2.1s load + 160ms impact + shutter reveal)
  useEffect(() => {
    if (!visible) return;

    progressRef.current = 0;
    stageRef.current = "loading";
    sparksRef.current = [];
    setStage("loading");
    setProgress(0);

    const startTime = performance.now();
    const loadDurationMs = 2150;
    let rafId = 0;
    let shutterTimer = 0;
    let hideTimer = 0;
    let completed = false;

    const triggerGameBurst = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const kinds: GameSparkKind[] = ["tri", "circle", "cross", "square", "star"];
      const tints: Array<"ice" | "sakura" | "white"> = ["ice", "sakura", "white"];
      sparksRef.current = Array.from({ length: 36 }, (_, i) => {
        const ang = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const spd = 4.6 + Math.random() * 9.5;
        return {
          x: w * 0.5,
          y: h * 0.48,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 4.5 + Math.random() * 5.2,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.14,
          life: 0,
          maxLife: 32 + Math.random() * 20,
          tint: tints[i % tints.length],
          kind: kinds[i % kinds.length],
        };
      });
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / loadDurationMs);
      // Smooth ease-in-out with a gentle linger during lineart -> color awakening
      const eased =
        t < 0.5
          ? 2 * t * t * 0.92
          : 0.46 + (1 - Math.pow(1 - (t - 0.5) * 2, 2.2)) * 0.54;
      const pct = Math.min(100, Math.round(eased * 100));
      progressRef.current = pct;
      setProgress(pct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        markSessionSeen();
        stageRef.current = "impact";
        setStage("impact");
        triggerGameBurst();

        shutterTimer = window.setTimeout(() => {
          stageRef.current = "shutter";
          setStage("shutter");
        }, 160);

        hideTimer = window.setTimeout(() => {
          setVisible(false);
        }, 980);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(shutterTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, runId]);

  // 60fps Canvas: Rotating RPG Target Reticle + Progress Arc + Ambient Snow Motes + △○×□ Impact Burst
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let tiltRaf = 0;
    const onPointerMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      const ny = (e.clientY / Math.max(height, 1) - 0.5) * 2;
      pointerRef.current = { nx, ny };
      if (!tiltRaf) {
        tiltRaf = requestAnimationFrame(() => {
          tiltRaf = 0;
          setTilt({ rx: -ny * 6, ry: nx * 6 });
        });
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onPointerMove, { passive: true });

    const motes: AmbientMote[] = Array.from({ length: 22 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.6,
      vx: (Math.random() - 0.5) * 0.28,
      vy: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      tint: i % 4 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    let rafId = 0;

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const dark = document.documentElement.classList.contains("dark");
      const currentStage = stageRef.current;
      const pNorm = progressRef.current / 100;
      const timeSec = now * 0.001;

      if (currentStage === "loading") {
        // 1) Slow drifting snowlight motes
        for (const m of motes) {
          m.x += m.vx + Math.sin(timeSec + m.phase) * 0.2;
          m.y += m.vy;
          if (m.y > height + 10) {
            m.y = -10;
            m.x = Math.random() * width;
          }
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;
          const shimmer = 0.35 + 0.65 * Math.sin(timeSec * 1.9 + m.phase);
          ctx.fillStyle =
            m.tint === "sakura"
              ? `rgba(244, 114, 182, ${(shimmer * (dark ? 0.42 : 0.36)).toFixed(3)})`
              : m.tint === "ice"
                ? `rgba(56, 189, 248, ${(shimmer * (dark ? 0.48 : 0.4)).toFixed(3)})`
                : `rgba(${dark ? "224, 247, 255" : "255, 255, 255"}, ${(shimmer * 0.72).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2) Rotating RPG Target Reticle & Progress Arc centered around character emblem
        const cx = width * 0.5 + pointerRef.current.nx * 5;
        const cy = height * 0.48 + pointerRef.current.ny * 4;
        const baseR = Math.min(width, height) * (width < 640 ? 0.34 : 0.245);

        ctx.save();
        ctx.translate(cx, cy);

        // Soft ambient studio aura behind emblem
        const aura = ctx.createRadialGradient(0, 0, baseR * 0.2, 0, 0, baseR * 1.2);
        aura.addColorStop(
          0,
          dark ? "rgba(56, 189, 248, 0.2)" : "rgba(255, 255, 255, 0.7)"
        );
        aura.addColorStop(
          0.55,
          dark ? "rgba(244, 114, 182, 0.1)" : "rgba(186, 230, 253, 0.22)"
        );
        aura.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Outer fine reticle track
        ctx.strokeStyle = dark
          ? "rgba(186, 230, 253, 0.16)"
          : "rgba(14, 116, 198, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating dashed lock-on ticks (RPG target ring)
        ctx.save();
        ctx.rotate(timeSec * 0.32);
        ctx.strokeStyle = dark
          ? "rgba(125, 211, 252, 0.42)"
          : "rgba(14, 165, 233, 0.38)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([12, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (baseR - 6), Math.sin(ang) * (baseR - 6));
          ctx.lineTo(Math.cos(ang) * (baseR + 20), Math.sin(ang) * (baseR + 20));
          ctx.stroke();
        }
        ctx.restore();

        // Counter-rotating gradient 0 -> 100% progress arc
        const arcGrad = ctx.createLinearGradient(-baseR, -baseR, baseR, baseR);
        arcGrad.addColorStop(0, dark ? "#7dd3fc" : "#0ea5e9");
        arcGrad.addColorStop(0.55, dark ? "#a5f3fc" : "#38bdf8");
        arcGrad.addColorStop(1, "#f472b6");

        ctx.strokeStyle = arcGrad;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 0, baseR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pNorm);
        ctx.stroke();

        ctx.restore();
      } else {
        // IMPACT & SHUTTER: 36 geometric game sparks (△ ○ × □ + 4-point glints)
        for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const sp = sparksRef.current[i];
          sp.life += 1;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.962;
          sp.vy *= 0.962;
          sp.angle += sp.spin;
          const remain = 1 - sp.life / sp.maxLife;
          if (remain <= 0) {
            sparksRef.current.splice(i, 1);
            continue;
          }
          drawGameSpark(ctx, sp, remain);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      if (tiltRaf) cancelAnimationFrame(tiltRaf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onPointerMove);
    };
  }, [visible]);

  if (!visible) return null;

  const cut = getGameStage(progress);
  const isImpact = stage === "impact";
  const isShutter = stage === "shutter";
  const apertureOpen = progress >= 22;
  const paddedPct = String(progress).padStart(3, "0");
  const apertureImage = activeRenderUrl || "/images/ice-water-day.jpg";

  // Phase 1: Lineart draws in smoothly top -> bottom (0% -> 72%)
  const lineReveal = Math.min(100, (progress / 72) * 100);
  // Phase 2: Full-color portrait awakens smoothly over the lineart (72% -> 100%)
  const colorReveal = progress <= 72 ? 0 : Math.min(100, ((progress - 72) / 28) * 100);
  const activeScanY = progress <= 72 ? lineReveal : colorReveal;
  const isColorPhase = progress > 72;

  const litBlocks = Math.round((progress / 100) * 20);
  const miniStats = [
    { label: "ACG", val: Math.min(100, Math.round(progress * 1.15)), bar: "from-sky-400 to-cyan-300" },
    { label: "GAME", val: Math.min(100, Math.round(progress * 1.0)), bar: "from-pink-400 to-rose-300" },
    { label: "BGM", val: Math.min(100, Math.round(progress * 1.08)), bar: "from-indigo-400 to-sky-300" },
  ];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`正在进入 ${siteConfig.name}，当前进度 ${progress}%`}
      className={`fixed inset-0 z-[100] select-none overflow-hidden ${
        isShutter ? "pointer-events-none" : ""
      }`}
    >
      {/* ===== 5-COLUMN ARCHITECTURAL STUDIO SHUTTER BACKDROP (with glowing bottom blade rim) ===== */}
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5">
        {[0, 1, 2, 3, 4].map((col) => (
          <div
            key={col}
            style={{
              transitionDelay: isShutter ? `${col * 56}ms` : "0ms",
            }}
            className={`relative h-full w-full border-r border-slate-900/[0.06] transition-transform duration-[680ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform last:border-r-0 dark:border-sky-100/[0.07] ${
              isImpact
                ? "bg-slate-950 dark:bg-white"
                : "bg-[#f5f8fc] dark:bg-[#090d16]"
            } ${isShutter ? "-translate-y-full" : "translate-y-0"}`}
          >
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-sky-400/75 via-cyan-300/75 to-pink-400/75" />
          </div>
        ))}
      </div>

      {/* ===== 60FPS CANVAS (RPG Target Reticle + Arc + Snow Motes + △○×□ Burst) ===== */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* ===== MAIN EDITORIAL GAME HUD LAYER ===== */}
      <div
        className={`relative z-20 flex h-full w-full flex-col justify-between p-5 transition-opacity duration-300 sm:p-9 ${
          isShutter ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Top Game HUD Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-slate-900/80 dark:text-sky-100/85">
            <span
              className={`inline-block h-2 w-2 rounded-full transition-colors ${
                isImpact
                  ? "bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.95)]"
                  : "bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.85)]"
              }`}
            />
            <span className={isImpact ? "text-white dark:text-slate-950" : ""}>
              MAKI CAT // PLAYER.01
            </span>
            <span className="hidden rounded border border-sky-400/45 bg-sky-500/12 px-1.5 py-0.5 text-[9px] font-black text-sky-700 sm:inline dark:border-cyan-300/35 dark:text-cyan-200">
              LV.99
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <span
              className={`hidden font-mono text-[10px] tracking-[0.18em] sm:inline ${
                isImpact
                  ? "text-sky-300 dark:text-slate-700"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              SERVER: SNOWFIELD · ONLINE
            </span>
            <button
              type="button"
              onClick={handleSkip}
              className={`pointer-events-auto rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-[0.16em] transition ${
                isImpact
                  ? "border-white/30 text-white"
                  : "border-slate-900/15 bg-white/75 text-slate-700 hover:border-sky-400/60 hover:bg-white dark:border-sky-200/20 dark:bg-slate-900/65 dark:text-sky-200"
              }`}
            >
              SKIP [ESC]
            </button>
          </div>
        </div>

        {/* Center Widescreen 2.4:1 Cinema Aperture + Character Lineart Awakening Frame */}
        <div className="pointer-events-none relative mx-auto flex w-full max-w-4xl flex-col items-center justify-center">
          {/* Widescreen Active-Wallpaper Film Strip behind character frame */}
          <div
            className={`relative w-full overflow-hidden border-y transition-all duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isImpact
                ? "border-white/70 opacity-20"
                : "border-sky-400/35 dark:border-sky-200/25"
            } ${
              apertureOpen
                ? "h-[196px] opacity-100 sm:h-[248px]"
                : "h-0 opacity-0"
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[1px] bg-gradient-to-r from-sky-400/75 via-cyan-300/60 to-pink-400/75"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[1px] bg-gradient-to-r from-pink-400/75 via-cyan-300/60 to-sky-400/75"
            />

            <img
              src={apertureImage}
              alt=""
              className={`h-full w-full object-cover object-[50%_30%] transition-transform duration-[1600ms] ease-out ${
                apertureOpen ? "scale-100" : "scale-115"
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#f5f8fc]/86 via-[#f5f8fc]/42 to-[#f5f8fc]/86 dark:from-[#090d16]/88 dark:via-[#090d16]/46 dark:to-[#090d16]/88" />
          </div>

          {/* Floating Centerpiece: Chamfered Maki Lineart -> Color Awakening Frame */}
          <div
            className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-[58%] sm:-translate-y-[56%]"
            style={{
              perspective: "900px",
            }}
          >
            <div
              className={`relative h-48 w-48 overflow-hidden border-2 bg-white shadow-[0_20px_54px_-16px_rgba(14,165,233,0.45)] transition-[transform,opacity] duration-150 sm:h-60 sm:w-60 dark:bg-[#0c162c] ${
                isImpact
                  ? "scale-105 border-pink-400 opacity-0"
                  : isColorPhase
                    ? "border-pink-300/80 dark:border-pink-300/55"
                    : "border-sky-300/85 dark:border-cyan-300/55"
              }`}
              style={{
                borderRadius: "24px",
                clipPath:
                  "polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px)",
                transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
              }}
            >
              {/* Subtle drafting grid behind lineart */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-45"
                style={{
                  backgroundImage: isDark
                    ? "linear-gradient(to right, rgba(56,189,248,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.14) 1px, transparent 1px)"
                    : "linear-gradient(to right, rgba(14,165,233,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,165,233,0.1) 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              />

              {/* Phase 1: Pure Anime Genga Lineart of avatar-maki.jpg drawing top -> bottom */}
              <img
                src="/images/maki-avatar-lineart.png"
                alt="Maki lineart"
                decoding="async"
                fetchPriority="high"
                className={`absolute inset-0 h-full w-full object-cover ${
                  isDark ? "invert mix-blend-screen opacity-90" : "mix-blend-multiply"
                }`}
                style={{
                  clipPath: `inset(0 0 ${Math.max(0, 100 - lineReveal).toFixed(2)}% 0)`,
                  filter: isDark
                    ? "invert(1) sepia(1) hue-rotate(172deg) saturate(2.2) brightness(1.15)"
                    : undefined,
                }}
              />

              {/* Phase 2: Full-Color Avatar Awakening Sweep directly over the aligned lineart */}
              <img
                src="/images/avatar-maki.jpg"
                alt="Maki Cat"
                decoding="async"
                fetchPriority="high"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  clipPath: `inset(0 0 ${Math.max(0, 100 - colorReveal).toFixed(2)}% 0)`,
                }}
              />

              {/* Live Glowing Drafting / Awakening Scanline Beam */}
              {progress < 100 && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 h-[2.5px] ${
                    isColorPhase
                      ? "bg-gradient-to-r from-pink-400 via-white to-sky-400 shadow-[0_0_16px_4px_rgba(244,114,182,0.85)]"
                      : "bg-gradient-to-r from-sky-400 via-cyan-200 to-pink-400 shadow-[0_0_16px_4px_rgba(56,189,248,0.85)]"
                  }`}
                  style={{
                    top: `${Math.min(100, Math.max(0, activeScanY)).toFixed(2)}%`,
                  }}
                />
              )}

              {/* Crisp Frame Status Micro-Chip */}
              <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between font-mono text-[8px] font-bold tracking-[0.14em]">
                <span className="rounded bg-slate-950/65 px-1.5 py-0.5 text-cyan-200 backdrop-blur-sm">
                  {isColorPhase ? "COLOR · ON" : "LINEART · SCAN"}
                </span>
                <span className="rounded bg-slate-950/65 px-1.5 py-0.5 text-pink-200 backdrop-blur-sm">
                  ID.01
                </span>
              </div>
            </div>
          </div>

          {/* Editorial Title Lockup + Mini RPG Stat Bars below aperture */}
          <div className="mt-16 flex w-full flex-col justify-between gap-3 px-1 sm:mt-20 sm:flex-row sm:items-end">
            <div className="overflow-hidden">
              <p
                className={`font-mono text-[10px] font-bold tracking-[0.24em] ${
                  isImpact
                    ? "text-sky-300 dark:text-slate-700"
                    : "text-sky-600 dark:text-sky-300"
                }`}
              >
                {cut.scene} // {cut.tag}
              </p>
              <h2
                className={`pv-mask-rise mt-1 text-2xl font-black tracking-[-0.03em] sm:text-4xl ${
                  isImpact
                    ? "text-white dark:text-slate-950"
                    : "text-slate-900 dark:text-white"
                }`}
              >
                Maki Cat{" "}
                <span className="bg-gradient-to-r from-sky-500 to-pink-500 bg-clip-text font-semibold text-transparent dark:from-sky-300 dark:to-pink-300">
                  の小破站
                </span>
              </h2>
            </div>

            {/* Clean Mini RPG Attribute Bars (ACG / GAME / BGM) */}
            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <p
                className={`hidden text-xs font-medium tracking-[0.26em] sm:block ${
                  isImpact
                    ? "text-white/80 dark:text-slate-800"
                    : "text-slate-600 dark:text-sky-200/75"
                }`}
              >
                {cut.jp}
              </p>
              <div className="flex items-center gap-3">
                {miniStats.map((stat) => (
                  <div key={stat.label} className="flex items-center gap-1.5">
                    <span className="font-mono text-[9px] font-bold tracking-wider text-slate-500 dark:text-sky-200/70">
                      {stat.label}
                    </span>
                    <span className="h-1.5 w-10 overflow-hidden rounded-full bg-slate-900/12 dark:bg-sky-200/15">
                      <span
                        className={`block h-full rounded-full bg-gradient-to-r ${stat.bar} transition-[width] duration-75`}
                        style={{ width: `${stat.val}%` }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Game HUD: Segmented Save-Slot Loading Gauge + Monumental Counter */}
        <div className="flex items-end justify-between gap-4">
          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-slate-500 dark:text-slate-400">
              <span>CHARACTER LINEART // SLOT 01</span>
              <span className="hidden sm:inline">60 FPS</span>
            </div>
            {/* 20-Segment Ice-to-Sakura Crystal Game Loading Gauge */}
            <div className="flex items-center gap-1">
              {Array.from({ length: 20 }).map((_, idx) => {
                const active = idx < litBlocks;
                const isPinkZone = idx >= 14;
                return (
                  <span
                    key={idx}
                    className={`h-2 flex-1 rounded-[2px] transition-all duration-100 ${
                      active
                        ? isImpact
                          ? "bg-white dark:bg-slate-950"
                          : isPinkZone
                            ? "bg-gradient-to-t from-pink-400 to-rose-300 shadow-[0_0_6px_rgba(244,114,182,0.75)]"
                            : "bg-gradient-to-t from-sky-500 to-cyan-300 shadow-[0_0_6px_rgba(56,189,248,0.65)]"
                        : "bg-slate-900/10 dark:bg-sky-200/14"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-baseline font-mono leading-none">
            <span
              className={`text-4xl font-black tracking-[-0.06em] sm:text-7xl ${
                isImpact
                  ? "text-white dark:text-slate-950"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {paddedPct}
            </span>
            <span className="ml-1 bg-gradient-to-b from-sky-500 to-pink-500 bg-clip-text text-sm font-bold text-transparent sm:text-base">
              %
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Corner Gamepad Geometric Marks (△ ○ × □) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-300 ${
          isShutter ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="absolute left-5 top-14 font-mono text-sm font-bold text-sky-600/30 dark:text-cyan-300/30">
          △
        </span>
        <span className="absolute right-5 top-14 font-mono text-sm font-bold text-pink-500/30 dark:text-pink-300/30">
          ○
        </span>
        <span className="absolute bottom-14 left-5 font-mono text-sm font-bold text-indigo-500/30 dark:text-indigo-300/30">
          ×
        </span>
        <span className="absolute bottom-14 right-5 font-mono text-sm font-bold text-cyan-600/30 dark:text-sky-300/30">
          □
        </span>
      </div>
    </div>
  );
}
