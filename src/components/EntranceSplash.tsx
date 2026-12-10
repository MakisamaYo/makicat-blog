"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";

interface WarpShard {
  x: number;
  y: number;
  z: number;
  pz: number;
  speed: number;
  size: number;
  tint: "ice" | "white" | "sakura";
}

interface BurstShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  tint: "ice" | "white" | "sakura";
}

interface ShockRing {
  r: number;
  maxR: number;
  alpha: number;
  width: number;
  tint: "ice" | "sakura";
}

const SESSION_KEY = "yukilog-entrance-seen";

function getPvPhaseMeta(progress: number) {
  if (progress < 36) {
    return {
      act: "ACT.01",
      en: "IGNITING SNOWFIELD ENGINE",
      zh: "正在启动雪境三维空间",
    };
  }
  if (progress < 74) {
    return {
      act: "ACT.02",
      en: "SYNCING CRYSTAL GYROSCOPE",
      zh: "正在校准冰晶星轨视界",
    };
  }
  if (progress < 100) {
    return {
      act: "ACT.03",
      en: "CRITICAL RESONANCE // READY",
      zh: "临界蓄力 · 破冰入场",
    };
  }
  return {
    act: "BREAK",
    en: "WELCOME TO MAKI CAT SNOWFIELD",
    zh: "破冰降临 · 欢迎来到小破站",
  };
}

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export function EntranceSplash() {
  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<"loading" | "impact" | "split">("loading");
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const stageRef = useRef<"loading" | "impact" | "split">("loading");
  const burstsRef = useRef<BurstShard[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);

  // Auto-play once per browser session on first visit
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Replay anytime from Navbar sparkle button or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      progressRef.current = 0;
      stageRef.current = "loading";
      burstsRef.current = [];
      ringsRef.current = [];
      setProgress(0);
      setStage("loading");
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  // Lock page scroll while splash covers viewport
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  const handleSkip = () => {
    markSessionSeen();
    stageRef.current = "split";
    setStage("split");
    window.setTimeout(() => setVisible(false), 480);
  };

  // Automatic 3-Stage Anime PV Timeline: 0->100% Warp -> Impact Slash & Burst -> 3D Diagonal Fracture Exit
  useEffect(() => {
    if (!visible) return;

    progressRef.current = 0;
    stageRef.current = "loading";
    setStage("loading");
    setProgress(0);

    const startTime = performance.now();
    const loadDurationMs = 1780;
    let rafId = 0;
    let splitTimer = 0;
    let hideTimer = 0;
    let completed = false;

    const triggerImpactExplosion = () => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const tints: Array<"ice" | "white" | "sakura"> = ["ice", "white", "sakura"];

      // High-velocity angular crystal shards bursting radially in 3D feel
      for (let i = 0; i < 64; i++) {
        const angle = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.22;
        const speed = 5.5 + Math.random() * 14.5;
        burstsRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 4 + Math.random() * 10,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.34,
          life: 0,
          maxLife: 34 + Math.random() * 20,
          tint: tints[i % tints.length],
        });
      }

      // Dual expanding shockwave rings
      ringsRef.current.push(
        {
          r: 26,
          maxR: Math.max(window.innerWidth, window.innerHeight) * 0.85,
          alpha: 0.95,
          width: 4.5,
          tint: "ice",
        },
        {
          r: 10,
          maxR: Math.max(window.innerWidth, window.innerHeight) * 0.62,
          alpha: 0.82,
          width: 2.8,
          tint: "sakura",
        }
      );
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / loadDurationMs);
      // Punchy Anime PV pacing curve: strong launch -> rhythmic cruise -> explosive surge to 100%
      const eased =
        t < 0.72
          ? Math.pow(t / 0.72, 0.88) * 0.84
          : 0.84 + Math.pow((t - 0.72) / 0.28, 1.55) * 0.16;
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
        triggerImpactExplosion();

        // Short crisp 240ms impact beat (slash + shake + flash), then 3D diagonal split open!
        splitTimer = window.setTimeout(() => {
          stageRef.current = "split";
          setStage("split");
        }, 240);

        hideTimer = window.setTimeout(() => {
          setVisible(false);
        }, 980);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(splitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, runId]);

  // 60fps True 3D Z-Perspective Crystal Warp Tunnel + Impact Shatter Canvas
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const spread = 1200;
    const maxDepth = 1100;
    const tints: Array<"ice" | "white" | "sakura"> = ["ice", "white", "sakura"];

    const shards: WarpShard[] = Array.from({ length: 115 }, (_, i) => {
      const z = 120 + Math.random() * maxDepth;
      return {
        x: (Math.random() - 0.5) * spread * 2,
        y: (Math.random() - 0.5) * spread * 1.4,
        z,
        pz: z,
        speed: 14 + Math.random() * 20,
        size: 1.4 + Math.random() * 2.6,
        tint: i % 5 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
      };
    });

    let rafId = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const fov = Math.min(width, height) * 0.72;
      const pNorm = progressRef.current / 100;
      const currentStage = stageRef.current;

      // Warp speed accelerates dramatically into critical impact!
      const warpMul =
        currentStage === "split"
          ? 2.6
          : currentStage === "impact"
            ? 3.2
            : 0.75 + Math.pow(pNorm, 1.8) * 2.1;
      const globalFade = currentStage === "split" ? 0.42 : 1;

      // 1) True 3D Z-Depth Star & Crystal-Shard Warp Speedlines
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const s of shards) {
        s.pz = s.z;
        s.z -= s.speed * warpMul;
        if (s.z <= 12) {
          s.z = maxDepth;
          s.pz = maxDepth;
          s.x = (Math.random() - 0.5) * spread * 2;
          s.y = (Math.random() - 0.5) * spread * 1.4;
        }

        const sx = cx + (s.x / s.z) * fov;
        const sy = cy + (s.y / s.z) * fov;
        const px = cx + (s.x / s.pz) * fov;
        const py = cy + (s.y / s.pz) * fov;

        if (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) continue;

        const depthFactor = Math.max(0, Math.min(1, 1 - s.z / maxDepth));
        const alpha = depthFactor * 0.92 * globalFade;
        const lw = Math.max(0.8, s.size * depthFactor * 1.8);

        const rgb =
          s.tint === "sakura"
            ? "244, 114, 182"
            : s.tint === "ice"
              ? "56, 189, 248"
              : "240, 249, 255";

        ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        // Bright diamond tip on close shards
        if (depthFactor > 0.62) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, lw * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2) Shockwave Rings on 100% Critical Impact
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.r += (ring.maxR - ring.r) * 0.14 + 14;
        ring.alpha *= 0.89;
        if (ring.alpha < 0.02) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        const rgb = ring.tint === "sakura" ? "244, 114, 182" : "125, 211, 252";
        ctx.strokeStyle = `rgba(${rgb}, ${ring.alpha.toFixed(3)})`;
        ctx.lineWidth = ring.width * ring.alpha + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3) Angular Crystal Shards Bursting on Impact
      for (let i = burstsRef.current.length - 1; i >= 0; i--) {
        const b = burstsRef.current[i];
        b.life += 1;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.94;
        b.vy *= 0.94;
        b.angle += b.spin;
        const remain = 1 - b.life / b.maxLife;
        if (remain <= 0) {
          burstsRef.current.splice(i, 1);
          continue;
        }

        const rgb =
          b.tint === "sakura"
            ? "249, 168, 212"
            : b.tint === "ice"
              ? "125, 211, 252"
              : "255, 255, 255";

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.fillStyle = `rgba(${rgb}, ${(remain * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -b.size);
        ctx.lineTo(b.size * 0.48, 0);
        ctx.lineTo(0, b.size);
        ctx.lineTo(-b.size * 0.48, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [visible]);

  if (!visible) return null;

  const meta = getPvPhaseMeta(progress);
  const isImpact = stage === "impact";
  const isSplit = stage === "split";
  const paddedPct = String(progress).padStart(2, "0");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`正在进入 ${siteConfig.name}，当前进度 ${progress}%`}
      style={{ perspective: "1200px" }}
      className={`fixed inset-0 z-[100] overflow-hidden select-none ${
        isSplit ? "pointer-events-none" : ""
      } ${isImpact ? "pv-impact-shake" : ""}`}
    >
      {/* ===== 3D DIAGONAL FRACTURE CURTAINS (Split cleanly along diagonal blade slash on exit!) ===== */}
      {/* Upper-Left Diagonal Half Curtain */}
      <div
        aria-hidden="true"
        style={{
          clipPath: "polygon(0 0, 100% 0, 100% 34%, 0 66%)",
        }}
        className={`absolute inset-0 bg-gradient-to-br from-[#040c1f] via-[#091b3a] to-[#122a54] transition-all duration-[740ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform ${
          isSplit
            ? "-translate-x-[108%] -translate-y-[32%] scale-[1.06] opacity-0"
            : "translate-x-0 translate-y-0 opacity-100"
        }`}
      >
        {/* Tilted 3D Kinetic Background Typography inside Upper Curtain */}
        <div className="pv-bg-strip-left absolute -left-24 top-[14%] whitespace-nowrap font-black uppercase tracking-[0.22em] text-sky-300/[0.06] text-[96px] sm:text-[148px]">
          MAKI CAT // SNOWFIELD // PV.01 // MAKI CAT // SNOWFIELD
        </div>
        {/* Subtle luminous ice-blue radial core glow */}
        <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-500/20 blur-[110px]" />
      </div>

      {/* Lower-Right Diagonal Half Curtain */}
      <div
        aria-hidden="true"
        style={{
          clipPath: "polygon(0 66%, 100% 34%, 100% 100%, 0 100%)",
        }}
        className={`absolute inset-0 bg-gradient-to-tl from-[#050c20] via-[#0d1c3d] to-[#1a1840] transition-all duration-[740ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform ${
          isSplit
            ? "translate-x-[108%] translate-y-[32%] scale-[1.06] opacity-0"
            : "translate-x-0 translate-y-0 opacity-100"
        }`}
      >
        {/* Tilted 3D Kinetic Background Typography inside Lower Curtain */}
        <div className="pv-bg-strip-right absolute -right-24 bottom-[12%] whitespace-nowrap font-black uppercase tracking-[0.22em] text-pink-300/[0.06] text-[96px] sm:text-[148px]">
          BLUE HOUR // CRYSTAL ARCHIVE // 2026 // BLUE HOUR
        </div>
        {/* Subtle sakura-pink radial accent glow */}
        <div className="absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/16 blur-[120px]" />
      </div>

      {/* ===== 60FPS TRUE 3D WARP-SPEED CRYSTAL TUNNEL & IMPACT SHATTER CANVAS ===== */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 h-full w-full transition-opacity duration-500 ${
          isSplit ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* ===== 2.35:1 THEATRICAL ANIME PV LETTERBOX BARS (Retract smoothly on split!) ===== */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex h-11 items-center justify-between border-b border-sky-300/15 bg-slate-950/92 px-5 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] sm:h-12 sm:px-8 ${
          isSplit ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="flex items-center gap-2.5 font-mono text-[10px] font-bold tracking-[0.26em] text-sky-300/85">
          <span className="h-2 w-2 animate-pulse rounded-full bg-pink-400 shadow-[0_0_10px_rgba(244,114,182,0.95)]" />
          <span>PV.01 // SNOWFIELD OVERDRIVE</span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="pointer-events-auto rounded-full border border-sky-300/25 bg-white/5 px-3 py-0.5 font-mono text-[10px] font-semibold tracking-[0.2em] text-sky-200/80 transition hover:border-sky-300/60 hover:bg-sky-400/15 hover:text-white"
        >
          SKIP ›
        </button>
      </div>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 flex h-11 items-center justify-between border-t border-sky-300/15 bg-slate-950/92 px-5 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] sm:h-12 sm:px-8 ${
          isSplit ? "translate-y-full" : "translate-y-0"
        }`}
      >
        <span className="font-mono text-[10px] tracking-[0.22em] text-sky-200/60">
          {meta.act} — {meta.en}
        </span>
        <span className="hidden font-mono text-[10px] tracking-[0.22em] text-pink-200/65 sm:inline">
          FPS 60 · 3D GYRO LOCK
        </span>
      </div>

      {/* ===== CENTER TRUE 3D GYROSCOPIC CRYSTAL STAGE (Dives through camera on split!) ===== */}
      <div
        style={{ transformStyle: "preserve-3d" }}
        className={`relative z-20 flex h-full w-full flex-col items-center justify-center px-6 transition-all duration-[640ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSplit
            ? "scale-[2.35] opacity-0 blur-[6px]"
            : isImpact
              ? "scale-[1.09] opacity-100"
              : "scale-100 opacity-100"
        }`}
      >
        {/* 3D Gyroscopic Multi-Axis Crystal Orbit Assembly */}
        <div
          className="relative flex h-60 w-60 items-center justify-center sm:h-72 sm:w-72"
          style={{ perspective: "980px", transformStyle: "preserve-3d" }}
        >
          {/* Outer Tilted 3D Ice Orbit Ring 1 */}
          <div
            aria-hidden="true"
            className="pv-gyro-ring-1 pointer-events-none absolute inset-0 rounded-full border-[1.5px] border-sky-300/65 shadow-[0_0_28px_rgba(56,189,248,0.45),inset_0_0_24px_rgba(56,189,248,0.2)]"
          >
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-[0_0_14px_#7dd3fc]" />
            <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-pink-300 shadow-[0_0_12px_#f472b6]" />
          </div>

          {/* Middle Cross-Axis 3D Sakura Orbit Ring 2 */}
          <div
            aria-hidden="true"
            className="pv-gyro-ring-2 pointer-events-none absolute inset-4 rounded-full border border-dashed border-pink-300/75 shadow-[0_0_24px_rgba(244,114,182,0.38)]"
          >
            <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-200 shadow-[0_0_14px_#67e8f9]" />
          </div>

          {/* Inner High-Speed 3D Geometric Diamond Frame 3 */}
          <div
            aria-hidden="true"
            className="pv-gyro-ring-3 pointer-events-none absolute inset-9 rounded-[2rem] border border-cyan-200/55 shadow-[0_0_30px_rgba(103,232,249,0.35)]"
          />

          {/* Center Floating 3D Crystal Crest + Maki Cat Medallion */}
          <div className="relative flex flex-col items-center justify-center">
            <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-white/80 p-1 shadow-[0_0_40px_rgba(56,189,248,0.65),0_0_65px_rgba(244,114,182,0.35)] sm:h-28 sm:w-28">
              <img
                src="/images/avatar-maki.jpg"
                alt={siteConfig.author.name}
                className="h-full w-full rounded-full object-cover"
              />
              {/* Crisp rotating gloss ring over medallion */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-sky-400/25 via-transparent to-pink-300/30"
              />
            </div>

            {/* Tiny Floating Japanese PV Crest Badge */}
            <span className="mt-3 rounded-full border border-sky-300/45 bg-slate-950/75 px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.26em] text-sky-200 backdrop-blur-md">
              MAKI CAT // 2026
            </span>
          </div>
        </div>

        {/* High-Impact Anime PV Kinetic Title + Oversized Speed Counter */}
        <div className="mt-5 flex flex-col items-center">
          <div className="flex items-baseline gap-4">
            <span className="font-mono text-5xl font-black italic tracking-tighter text-white drop-shadow-[0_0_24px_rgba(56,189,248,0.75)] sm:text-7xl">
              {paddedPct}
              <span className="ml-0.5 text-2xl font-bold text-sky-300 sm:text-3xl">
                %
              </span>
            </span>

            <div className="text-left">
              <p className="font-mono text-[10px] font-bold tracking-[0.28em] text-pink-300">
                {meta.act}
              </p>
              <p className="mt-0.5 text-sm font-bold tracking-[0.12em] text-sky-50 sm:text-base">
                {meta.zh}
              </p>
            </div>
          </div>

          {/* Razor-Sharp Segmented PV Energy Charge Rail */}
          <div className="mt-4 h-[3px] w-64 overflow-hidden rounded-full bg-white/12 sm:w-80">
            <div
              style={{ width: `${progress}%` }}
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-200 to-pink-400 shadow-[0_0_16px_rgba(125,211,252,0.95)] transition-[width] duration-75"
            />
          </div>
        </div>
      </div>

      {/* ===== CRITICAL IMPACT DIAGONAL PRISM BLADE SLASH + 1-FRAME FLASH ===== */}
      {(isImpact || isSplit) && (
        <>
          {/* Exact Sub-Pixel Diagonal Blade Slash matching polygon(0 66% -> 100% 34%) at EVERY aspect ratio */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="pvSlashGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
                <stop offset="28%" stopColor="#e0f7ff" stopOpacity="1" />
                <stop offset="52%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="76%" stopColor="#f9a8d4" stopOpacity="1" />
                <stop offset="100%" stopColor="#f472b6" stopOpacity="0.2" />
              </linearGradient>
              <filter id="pvSlashGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <line
              x1="0%"
              y1="66%"
              x2="100%"
              y2="34%"
              pathLength="100"
              stroke="url(#pvSlashGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              filter="url(#pvSlashGlow)"
              className="pv-slash-line"
            />
          </svg>
          {/* Crisp 1-beat Anime Impact Flash */}
          <div
            aria-hidden="true"
            className="pv-impact-flash pointer-events-none absolute inset-0 z-40 bg-gradient-to-br from-sky-200/85 via-white/95 to-pink-200/85"
          />
        </>
      )}
    </div>
  );
}
