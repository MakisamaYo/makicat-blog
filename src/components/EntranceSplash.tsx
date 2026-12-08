"use client";

import { useEffect, useRef, useState } from "react";
import { Snowflake, Sparkles } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  sway: number;
  pastel: "white" | "ice" | "pink";
}

interface BurstStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  angle: number;
  spin: number;
  color: string;
}

const SESSION_KEY = "yukilog-entrance-seen";

function getLoadingCaption(progress: number) {
  if (progress < 34) return "❄️ 正在收集窗外初雪...";
  if (progress < 68) return "🐾 正在唤醒 Maki Cat 看板娘...";
  if (progress < 99) return "✨ 正在铺开冰晶毛玻璃...";
  return "🌸 欢迎光临小破站 ♡";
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
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstRef = useRef<BurstStar[]>([]);
  const exitingRef = useRef(false);

  // Only auto-play once per browser session on initial load
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Listen for manual replay from Navbar or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      exitingRef.current = false;
      burstRef.current = [];
      setProgress(0);
      setExiting(false);
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  // Lock page scroll only while visible and not exiting
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  // Automatic smooth loading progress 0% -> 100% -> sparkle burst -> seamless exit (no click required!)
  useEffect(() => {
    if (!visible) return;

    exitingRef.current = false;
    setExiting(false);
    setProgress(0);

    const startTime = performance.now();
    const loadDurationMs = 1550; // Silky ~1.55s automatic load
    let rafId = 0;
    let exitTimer = 0;
    let hideTimer = 0;
    let completed = false;

    const triggerSparkleBurst = () => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2 - 54;
      const colors = ["#ffffff", "#bae6fd", "#7dd3fc", "#fbcfe8", "#c7d2fe"];
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
        const speed = 2.8 + Math.random() * 6.5;
        burstRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          size: 4.5 + Math.random() * 6.5,
          life: 0,
          maxLife: 34 + Math.random() * 18,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.16,
          color: colors[i % colors.length],
        });
      }
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / loadDurationMs);
      // Smooth cubic ease-out with slight organic mid-beat
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        markSessionSeen();
        triggerSparkleBurst();

        // Short celebratory beat at 100%, then lift curtain smoothly
        exitTimer = window.setTimeout(() => {
          exitingRef.current = true;
          setExiting(true);
        }, 220);

        hideTimer = window.setTimeout(() => {
          setVisible(false);
        }, 880);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, runId]);

  // Lightweight 60fps pastel snowfall + completion sparkle burst canvas
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakes: Flake[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: 0.45 + Math.random() * 1.1,
      r: 1.5 + Math.random() * 2.8,
      alpha: 0.35 + Math.random() * 0.5,
      sway: Math.random() * Math.PI * 2,
      pastel: i % 5 === 0 ? "pink" : i % 2 === 0 ? "ice" : "white",
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const drawStar = (
      x: number,
      y: number,
      size: number,
      angle: number,
      color: string,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.shadowColor = "#7dd3fc";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? size : size * 0.32;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const fade = exitingRef.current ? 0.45 : 1;

      for (const f of flakes) {
        f.sway += 0.018;
        f.x += f.vx + Math.sin(f.sway) * 0.38;
        f.y += f.vy;
        if (f.y > height + 16) {
          f.y = -16;
          f.x = Math.random() * width;
        }
        if (f.x > width + 16) f.x = -16;
        if (f.x < -16) f.x = width + 16;

        ctx.save();
        ctx.fillStyle =
          f.pastel === "pink"
            ? `rgba(244, 114, 182, ${(f.alpha * 0.75 * fade).toFixed(3)})`
            : f.pastel === "ice"
              ? `rgba(56, 189, 248, ${(f.alpha * 0.8 * fade).toFixed(3)})`
              : `rgba(255, 255, 255, ${(f.alpha * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = burstRef.current.length - 1; i >= 0; i--) {
        const p = burstRef.current[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy = p.vy * 0.95 + 0.04;
        p.angle += p.spin;
        const remain = 1 - p.life / p.maxLife;
        if (remain <= 0) {
          burstRef.current.splice(i, 1);
          continue;
        }
        drawStar(p.x, p.y, p.size * (0.45 + 0.55 * remain), p.angle, p.color, remain);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [visible]);

  if (!visible) return null;

  // Circular SVG ring metrics
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);
  const tipAngleRad = ((progress / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = 100 + radius * Math.cos(tipAngleRad);
  const tipY = 100 + radius * Math.sin(tipAngleRad);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`正在加载 ${siteConfig.name}，当前进度 ${progress}%`}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#e8f6ff] via-[#f2f8ff] to-[#fcebf5] transition-all duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] dark:from-[#07142b] dark:via-[#0b1f42] dark:to-[#18173a] ${
        exiting
          ? "pointer-events-none scale-[1.03] opacity-0 blur-md"
          : "opacity-100"
      }`}
    >
      {/* Soft Pastel Ambient Aurora Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-sky-300/35 blur-3xl dark:bg-sky-500/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-pink-300/30 blur-3xl dark:bg-pink-500/18"
      />

      {/* Lightweight Snow & Sparkle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Center Cute Crystal Snowglobe Loader */}
      <div
        className={`relative z-10 flex flex-col items-center px-6 text-center transition-transform duration-500 ${
          exiting ? "-translate-y-4 scale-95" : "translate-y-0 scale-100"
        }`}
      >
        {/* Circular Snowglobe Medallion + Live SVG Progress Ring */}
        <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
          {/* Gentle rotating outer dotted starlight ring */}
          <svg
            viewBox="0 0 220 220"
            aria-hidden="true"
            className="animate-spin-slow pointer-events-none absolute inset-0 h-full w-full opacity-65"
            fill="none"
          >
            <circle
              cx="110"
              cy="110"
              r="102"
              stroke="url(#loaderHaloGrad)"
              strokeWidth="1.2"
              strokeDasharray="4 10"
            />
            <defs>
              <linearGradient id="loaderHaloGrad" x1="0" y1="0" x2="220" y2="220">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#a5b4fc" />
                <stop offset="100%" stopColor="#f472b6" />
              </linearGradient>
            </defs>
          </svg>

          {/* Animated Circular Progress Ring */}
          <svg
            viewBox="0 0 200 200"
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)]"
            fill="none"
          >
            <defs>
              <linearGradient id="loaderRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="55%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#f472b6" />
              </linearGradient>
            </defs>
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="rgba(125,211,252,0.28)"
              strokeWidth="5"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="url(#loaderRingGrad)"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 100 100)"
            />
            {/* Glowing pearl dot riding the tip of the progress ring */}
            <circle
              cx={tipX}
              cy={tipY}
              r="4.5"
              fill="#ffffff"
              stroke="#38bdf8"
              strokeWidth="2"
            />
          </svg>

          {/* Cute Floating Character Portrait inside Crystal Medallion */}
          <div className="animate-float-slow relative h-44 w-44 overflow-hidden rounded-full border-4 border-white/90 shadow-[0_18px_48px_-8px_rgba(56,189,248,0.58)] sm:h-52 sm:w-52 dark:border-sky-300/65">
            <img
              src="/images/entrance-bg.jpg"
              alt="Maki Cat 可爱加载插画"
              className="h-full w-full object-cover object-[50%_38%]"
            />
            <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_28px_rgba(255,255,255,0.45)]" />
          </div>

          {/* Cute floating corner sparkles */}
          <Sparkles
            aria-hidden="true"
            className="absolute right-4 top-5 h-6 w-6 animate-pulse text-pink-400 drop-shadow"
          />
          <Snowflake
            aria-hidden="true"
            className="animate-spin-slow absolute bottom-5 left-4 h-6 w-6 text-sky-400 drop-shadow"
          />
        </div>

        {/* Brand Name & Cute Dynamic Loading Message */}
        <h1 className="mt-6 bg-gradient-to-r from-sky-600 via-cyan-500 to-pink-500 bg-clip-text text-3xl font-extrabold tracking-wide text-transparent sm:text-4xl dark:from-white dark:via-sky-200 dark:to-pink-200">
          {siteConfig.name}
        </h1>

        <p className="mt-2.5 text-sm font-semibold text-sky-700/90 sm:text-base dark:text-sky-100/90">
          {getLoadingCaption(progress)}
        </p>

        {/* Sleek Pastel Loading Progress Bar + Percentage */}
        <div className="mt-5 w-72 sm:w-80">
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/75 bg-white/65 shadow-inner dark:border-sky-300/25 dark:bg-slate-900/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400 transition-[width] duration-100 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-xs font-bold text-sky-600/85 dark:text-sky-300/90">
            <span>LOADING SNOWFIELD</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
