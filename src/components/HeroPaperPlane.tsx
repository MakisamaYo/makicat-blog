"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";
import {
  DEFAULT_PAPER_PLANE_MESSAGES,
  DEFAULT_PAPER_PLANE_SETTINGS,
  normalizePaperPlaneSettings,
  type PaperPlaneModel,
  type PaperPlaneSettings,
} from "@/lib/site-customization";

interface TrailPoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  s: number;
  age: number;
  maxAge: number;
}

interface SparkleMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  maxAge: number;
  rot: number;
  vRot: number;
  wobblePhase: number;
  kind: "diamond" | "dot" | "snowflake" | "petal" | "note" | "ring";
  tint: "ice" | "cyan" | "pink" | "violet" | "gold";
}

interface CaughtWhisper {
  id: number;
  x: number;
  y: number;
  text: string;
}

const FLIGHT_DURATIONS_MS = [10400, 9200, 8800];
const INITIAL_DELAY_MS = 1000;

/**
 * Reusable refined swept-wing origami SVG model (shared by Hero & Admin preview)
 */
export function PaperPlaneSvg({
  model = "origami",
  className = "h-11 w-[68px]",
}: {
  model?: PaperPlaneModel;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  if (model === "crystal") {
    return (
      <svg
        viewBox="0 0 80 44"
        className={`overflow-visible drop-shadow-[0_6px_16px_rgba(56,189,248,0.52)] dark:drop-shadow-[0_0_18px_rgba(103,232,249,0.85)] ${className}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`${uid}-cu`} x1="4" y1="6" x2="76" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.96" />
            <stop offset="48%" stopColor="#bae6fd" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#a5b4fc" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id={`${uid}-cv`} x1="18" y1="26" x2="76" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={`${uid}-cn`} x1="16" y1="30" x2="76" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`${uid}-ck`} x1="21" y1="36" x2="36" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0369a1" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.62" />
          </linearGradient>
        </defs>

        {/* Swept Far Prismatic Wing */}
        <path
          d="M4.5 7.5 L76 20.5 L20.5 22.4 L11.5 15.8 Z"
          fill={`url(#${uid}-cu)`}
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Inner Facet Refraction Line */}
        <path
          d="M11.5 15.8 L56 19.6"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="0.7"
        />
        {/* Deep Prismatic Valley */}
        <path
          d="M20.5 22.4 L76 20.5 L22.5 35.8 Z"
          fill={`url(#${uid}-cv)`}
          stroke="rgba(186,230,253,0.75)"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        {/* Sculptural Keel Flap */}
        <path
          d="M22.5 35.8 L35 27.6 L28.4 24.4 Z"
          fill={`url(#${uid}-ck)`}
        />
        {/* Near Glass Wing */}
        <path
          d="M20.5 22.4 L76 20.5 L40.5 33.4 L18.5 28.4 Z"
          fill={`url(#${uid}-cn)`}
          stroke="rgba(56,189,248,0.58)"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        {/* Specular Spine & Wingtip Highlight */}
        <path
          d="M21 22.2 L74.8 20.5"
          stroke="#ffffff"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M28 28.8 L68 21.3"
          stroke="rgba(103,232,249,0.7)"
          strokeWidth="0.75"
          strokeLinecap="round"
        />
        {/* Diamond Nose Glint */}
        <path
          d="M76 16.4 L76.7 19.8 L80 20.5 L76.7 21.2 L76 24.6 L75.3 21.2 L72 20.5 L75.3 19.8 Z"
          fill="#ffffff"
          opacity="0.96"
        />
      </svg>
    );
  }

  if (model === "sakura") {
    return (
      <svg
        viewBox="0 0 80 44"
        className={`overflow-visible drop-shadow-[0_6px_15px_rgba(236,72,153,0.38)] dark:drop-shadow-[0_0_16px_rgba(249,168,212,0.75)] ${className}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`${uid}-su`} x1="5" y1="8" x2="76" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fffdfb" stopOpacity="0.99" />
            <stop offset="68%" stopColor="#fff1f2" stopOpacity="0.97" />
            <stop offset="100%" stopColor="#fecdd3" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={`${uid}-sv`} x1="19" y1="26" x2="76" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f9a8d4" stopOpacity="0.95" />
            <stop offset="58%" stopColor="#f472b6" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#fb7185" stopOpacity="0.86" />
          </linearGradient>
          <linearGradient id={`${uid}-sn`} x1="16" y1="30" x2="76" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffe4e6" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#ffffff" stopOpacity="0.99" />
            <stop offset="100%" stopColor="#fce7f3" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={`${uid}-sk`} x1="22" y1="35" x2="36" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#be123c" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#ec4899" stopOpacity="0.52" />
          </linearGradient>
        </defs>

        {/* Washi Far Wing */}
        <path
          d="M5 8.5 L76 20.5 L20.5 22.4 L12.5 16.5 Z"
          fill={`url(#${uid}-su)`}
          stroke="rgba(244,114,182,0.45)"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Inner Sakura Valley */}
        <path
          d="M20.5 22.4 L76 20.5 L22.5 35.6 Z"
          fill={`url(#${uid}-sv)`}
          stroke="rgba(244,114,182,0.52)"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        {/* Keel Flap */}
        <path
          d="M22.5 35.6 L35 27.5 L28.4 24.4 Z"
          fill={`url(#${uid}-sk)`}
        />
        {/* Near Sunlit Washi Wing */}
        <path
          d="M20.5 22.4 L76 20.5 L39.5 33.2 L19 28.2 Z"
          fill={`url(#${uid}-sn)`}
          stroke="rgba(244,114,182,0.42)"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Spine Highlight */}
        <path
          d="M21 22.2 L74.8 20.5"
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Tiny Crimson Wax Seal Accent on the Letter Wing */}
        <circle cx="33.5" cy="25.6" r="2.1" fill="#f43f5e" opacity="0.86" />
        <circle cx="32.9" cy="25.0" r="0.65" fill="#fff1f2" opacity="0.9" />
        {/* Soft Rose Nose Glint */}
        <path
          d="M76 17 L76.6 19.9 L79.5 20.5 L76.6 21.1 L76 24 L75.4 21.1 L72.5 20.5 L75.4 19.9 Z"
          fill="#fff1f2"
          opacity="0.95"
        />
      </svg>
    );
  }

  // Default: "origami" — Sleek Multi-Faceted Anime Ice-Blue Dart Origami
  return (
    <svg
      viewBox="0 0 80 44"
      className={`overflow-visible drop-shadow-[0_6px_15px_rgba(2,132,199,0.44)] dark:drop-shadow-[0_0_16px_rgba(125,211,252,0.82)] ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`${uid}-ou`} x1="5" y1="8" x2="76" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.99" />
          <stop offset="62%" stopColor="#f0f9ff" stopOpacity="0.97" />
          <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id={`${uid}-ov`} x1="19" y1="26" x2="76" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
          <stop offset="52%" stopColor="#38bdf8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.84" />
        </linearGradient>
        <linearGradient id={`${uid}-ok`} x1="22" y1="35" x2="36" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0369a1" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.58" />
        </linearGradient>
        <linearGradient id={`${uid}-on`} x1="16" y1="30" x2="76" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.96" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.99" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.97" />
        </linearGradient>
      </defs>

      {/* Far Swept Wing */}
      <path
        d="M5 8.5 L76 20.5 L20.5 22.4 L12.5 16.5 Z"
        fill={`url(#${uid}-ou)`}
        stroke="rgba(14,165,233,0.42)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Delicate Paper Crease Line on Far Wing */}
      <path
        d="M12.5 16.5 L62 19.9"
        stroke="rgba(14,165,233,0.22)"
        strokeWidth="0.65"
      />
      {/* Deep Sculptural Center Valley */}
      <path
        d="M20.5 22.4 L76 20.5 L22.5 35.6 Z"
        fill={`url(#${uid}-ov)`}
        stroke="rgba(56,189,248,0.52)"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      {/* Folded Underbelly Keel Flap */}
      <path
        d="M22.5 35.6 L35 27.5 L28.4 24.4 Z"
        fill={`url(#${uid}-ok)`}
      />
      {/* Near Sunlit Lower Wing */}
      <path
        d="M20.5 22.4 L76 20.5 L39.5 33.2 L19 28.2 Z"
        fill={`url(#${uid}-on)`}
        stroke="rgba(14,165,233,0.38)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Subtle Inner Fold Accent on Near Wing */}
      <path
        d="M26 28.4 L67 21.3"
        stroke="rgba(56,189,248,0.32)"
        strokeWidth="0.65"
        strokeLinecap="round"
      />
      {/* Crisp Specular Spine Ridge */}
      <path
        d="M21 22.2 L74.8 20.5"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.95"
      />
      {/* Crystal Star Glint at Nose */}
      <circle cx="76" cy="20.5" r="1.45" fill="#ffffff" opacity="0.96" />
      <path
        d="M76 16.9 L76.6 19.9 L79.6 20.5 L76.6 21.1 L76 24.1 L75.4 21.1 L72.4 20.5 L75.4 19.9 Z"
        fill="#e0f2fe"
        opacity="0.95"
      />
    </svg>
  );
}

/**
 * Sample 3 distinct C-infinity smooth left-to-right anime flight trajectories
 * across the open upper-middle sky of the Hero stage (y stays in ~12%..44% of H).
 */
function sampleFlightPoint(
  variant: number,
  u: number,
  w: number,
  h: number
): { x: number; y: number } {
  const mode = ((variant % 3) + 3) % 3;

  if (mode === 0) {
    // Variant 0: "雪空回环" — Smooth anime OP aerial loop-de-loop in open sky
    const baseX = -76 + (w + 152) * u;
    const baseY = h * (0.4 - 0.11 * u) - Math.sin(u * Math.PI) * h * 0.04;

    const u0 = 0.5;
    const s = (u - u0) / 0.112;
    const env = Math.exp(-0.5 * s * s);
    const theta = Math.PI * Math.tanh(s * 1.18);

    const loopRx = Math.max(48, Math.min(w * 0.072, 112));
    const loopRy = Math.max(56, Math.min(h * 0.21, 132));

    const dxLoop = -loopRx * Math.sin(theta) * env;
    const dyLoop = -0.5 * (1 + Math.cos(theta)) * loopRy * env;

    return {
      x: baseX + dxLoop,
      y: baseY + dyLoop,
    };
  }

  if (mode === 1) {
    // Variant 1: "乘风滑翔" — Buoyant updraft arc & gentle wave glide
    const x = -76 + (w + 152) * u;
    const y =
      h * (0.34 - 0.08 * u) -
      Math.sin(u * Math.PI * 2.1 - 0.25) * h * 0.095 -
      Math.sin(u * Math.PI) * h * 0.03;
    return { x, y };
  }

  // Variant 2: "蓝调掠风" — High entry swoop with rising exit toward vertical poem
  const x = -76 + (w + 152) * u;
  const y =
    h * (0.2 + 0.04 * u) +
    Math.sin(u * Math.PI * 1.25) * h * 0.155 -
    Math.pow(u, 2.2) * h * 0.085;
  return { x, y };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  const inner = r * 0.24;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrystalSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineWidth = Math.max(0.75, r * 0.16);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI) / 3;
    const cx = Math.cos(ang) * r;
    const cy = Math.sin(ang) * r;
    ctx.moveTo(-cx, -cy);
    ctx.lineTo(cx, cy);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTumblingPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  flipScale: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.28, Math.abs(flipScale)));
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.95, -r * 0.45, r * 0.72, r * 0.78, 0, r);
  ctx.bezierCurveTo(-r * 0.72, r * 0.78, -r * 0.95, -r * 0.45, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTinyNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot * 0.25);
  // Note head
  ctx.beginPath();
  ctx.ellipse(-r * 0.25, r * 0.45, r * 0.42, r * 0.3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // Stem & flag
  ctx.lineWidth = Math.max(1.0, r * 0.18);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(r * 0.12, r * 0.38);
  ctx.lineTo(r * 0.12, -r * 0.85);
  ctx.quadraticCurveTo(r * 0.85, -r * 0.65, r * 0.65, -r * 0.12);
  ctx.stroke();
  ctx.restore();
}

export function HeroPaperPlane({
  initialConfig = DEFAULT_PAPER_PLANE_SETTINGS,
}: {
  initialConfig?: PaperPlaneSettings;
}) {
  const { pureMode } = useYukiTheme();
  const [config, setConfig] = useState<PaperPlaneSettings>(() =>
    normalizePaperPlaneSettings(initialConfig)
  );
  const configRef = useRef<PaperPlaneSettings>(config);
  configRef.current = config;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const planeRef = useRef<HTMLButtonElement | null>(null);
  const [whisper, setWhisper] = useState<CaughtWhisper | null>(null);

  const catchSignalRef = useRef<{
    triggerSpin: () => { x: number; y: number } | null;
  }>({ triggerSpin: () => null });
  const whisperIdRef = useRef(0);
  const whisperTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setConfig(normalizePaperPlaneSettings(initialConfig));
  }, [initialConfig]);

  useEffect(() => {
    const onSettingsUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ paperPlane?: PaperPlaneSettings }>).detail;
      if (detail?.paperPlane) {
        setConfig(normalizePaperPlaneSettings(detail.paperPlane));
      }
    };
    window.addEventListener("yukilog:site-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener(
        "yukilog:site-settings-updated",
        onSettingsUpdated
      );
    };
  }, []);

  useEffect(() => {
    if (!config.enabled || pureMode) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const planeEl = planeRef.current;
    if (!stage || !canvas || !planeEl) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 1280;
    let height = 560;
    let dpr = 1;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(260, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let rafId = 0;
    let restTimer: number | null = null;
    let isHeroVisible = true;
    let isDark = document.documentElement.classList.contains("dark");

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const io = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries.some((e) => e.isIntersecting);
        if (
          isHeroVisible &&
          !document.hidden &&
          (flightActive || sparkles.length > 0 || trail.length > 0)
        ) {
          startLoop();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(stage);

    // Flight state
    let variant = 0;
    let flightActive = false;
    let flightElapsed = 0;
    let flightDuration = FLIGHT_DURATIONS_MS[0];
    let lastTs = 0;
    let lastTrailX = -9999;
    let lastTrailY = -9999;
    let totalArcLen = 0;
    let sparkleAcc = 0;
    let lastAngle = 0;
    let smoothBankY = 1;
    let currentX = -100;
    let currentY = 200;
    let catchSpinProgress = 1;

    const trail: TrailPoint[] = [];
    const sparkles: SparkleMote[] = [];

    const getSpeedMultiplier = () => {
      const sp = configRef.current.speed;
      if (sp === "slow") return 1.32;
      if (sp === "fast") return 0.72;
      return 1;
    };

    const getScaleMultiplier = () => {
      const sc = configRef.current.scale;
      if (sc === "sm") return 0.84;
      if (sc === "lg") return 1.22;
      return 1;
    };

    const spawnMote = (x: number, y: number, burst = false) => {
      if (sparkles.length > 120) return;
      const style = configRef.current.trailStyle;
      const model = configRef.current.model;

      const angle = burst
        ? Math.random() * Math.PI * 2
        : Math.PI + (Math.random() - 0.5) * (style === "petals" ? 1.5 : 1.0);
      const speed = burst
        ? 30 + Math.random() * 78
        : style === "petals"
          ? 10 + Math.random() * 24
          : 7 + Math.random() * 18;

      let kind: SparkleMote["kind"] = "diamond";
      let tints: SparkleMote["tint"][] = ["ice", "cyan", "violet"];
      let size = burst ? 3.2 + Math.random() * 3.8 : 2.2 + Math.random() * 2.8;
      let maxAge = burst ? 0.85 + Math.random() * 0.6 : 1.25 + Math.random() * 0.9;

      if (style === "petals") {
        const r = Math.random();
        kind = r < 0.68 ? "petal" : r < 0.9 ? "snowflake" : "dot";
        tints =
          model === "sakura"
            ? ["pink", "pink", "ice"]
            : ["ice", "pink", "cyan"];
        size = burst ? 4.4 + Math.random() * 3.4 : 3.6 + Math.random() * 3.2;
        maxAge = 1.6 + Math.random() * 1.1;
      } else if (style === "stardust") {
        const r = Math.random();
        kind = r < 0.34 ? "note" : r < 0.72 ? "diamond" : r < 0.88 ? "ring" : "dot";
        tints = ["gold", "cyan", "violet", "pink", "ice"];
        size =
          kind === "note"
            ? 5.2 + Math.random() * 2.2
            : 2.6 + Math.random() * 3.2;
        maxAge = 1.4 + Math.random() * 0.95;
      } else {
        // "comet" — Shinkai-style icy comet shards & snowflakes
        const r = Math.random();
        kind = r < 0.48 ? "diamond" : r < 0.78 ? "snowflake" : r < 0.9 ? "ring" : "dot";
        tints =
          model === "sakura"
            ? ["ice", "pink", "gold"]
            : ["ice", "cyan", "violet"];
        size =
          kind === "snowflake"
            ? 3.8 + Math.random() * 2.8
            : 2.4 + Math.random() * 3.2;
        maxAge = 1.2 + Math.random() * 0.85;
      }

      sparkles.push({
        x: x + (Math.random() - 0.5) * (burst ? 12 : 10),
        y: y + (Math.random() - 0.5) * (burst ? 12 : 10),
        vx: Math.cos(angle) * speed,
        vy:
          Math.sin(angle) * speed +
          (burst ? -8 : style === "stardust" ? -8 : 6),
        size,
        age: 0,
        maxAge,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * (style === "petals" ? 3.8 : 2.6),
        wobblePhase: Math.random() * Math.PI * 2,
        kind,
        tint: tints[Math.floor(Math.random() * tints.length)],
      });
    };

    const clearRestTimer = () => {
      if (restTimer !== null) {
        window.clearTimeout(restTimer);
        restTimer = null;
      }
    };

    const hidePlane = () => {
      planeEl.style.opacity = "0";
      planeEl.style.pointerEvents = "none";
      planeEl.style.transform = "translate3d(-160px, -160px, 0)";
    };

    const launchFlight = (forcedVariant?: number) => {
      clearRestTimer();
      if (typeof forcedVariant === "number") {
        variant = forcedVariant;
      }
      flightActive = true;
      flightElapsed = 0;
      flightDuration =
        FLIGHT_DURATIONS_MS[variant % FLIGHT_DURATIONS_MS.length] *
        getSpeedMultiplier();
      lastTs = 0;
      lastTrailX = -9999;
      lastTrailY = -9999;
      totalArcLen = 0;
      sparkleAcc = 0;
      smoothBankY = 1;
      catchSpinProgress = 1;
      trail.length = 0;
      startLoop();
    };

    const scheduleNextFlight = (delayMs: number) => {
      clearRestTimer();
      restTimer = window.setTimeout(() => {
        restTimer = null;
        if (document.hidden || !isHeroVisible) {
          scheduleNextFlight(4000);
          return;
        }
        variant = (variant + 1) % 3;
        launchFlight();
      }, delayMs);
    };

    catchSignalRef.current.triggerSpin = () => {
      if (!flightActive) return null;
      catchSpinProgress = 0;
      for (let i = 0; i < 18; i++) {
        spawnMote(currentX, currentY, true);
      }
      startLoop();
      return { x: currentX, y: currentY };
    };

    const renderFrame = (ts: number) => {
      rafId = 0;
      if (document.hidden || !isHeroVisible) {
        lastTs = 0;
        return;
      }

      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, width, height);

      const curCfg = configRef.current;
      const baseScale = getScaleMultiplier();

      if (flightActive) {
        flightElapsed += dt * 1000;
        const u = Math.min(1, flightElapsed / flightDuration);

        const pt = sampleFlightPoint(variant, u, width, height);
        const eps = 0.003;
        const ptPrev = sampleFlightPoint(variant, Math.max(0, u - eps), width, height);
        const ptNext = sampleFlightPoint(variant, Math.min(1, u + eps), width, height);

        const dx = ptNext.x - ptPrev.x;
        const dy = ptNext.y - ptPrev.y;
        const angle = Math.atan2(dy, dx);
        const angleDelta = Math.atan2(
          Math.sin(angle - lastAngle),
          Math.cos(angle - lastAngle)
        );
        lastAngle = angle;

        currentX = pt.x;
        currentY = pt.y;

        // Smoothly damped aerodynamic banking + gentle wing flutter
        const targetBankY =
          1 -
          Math.min(0.22, Math.abs(angleDelta) * 2.6) +
          Math.sin(flightElapsed * 0.0065) * 0.035;
        smoothBankY += (targetBankY - smoothBankY) * Math.min(1, dt * 10);

        let bankScaleY = smoothBankY;
        let extraScale = baseScale;
        if (catchSpinProgress < 1) {
          catchSpinProgress = Math.min(1, catchSpinProgress + dt / 0.65);
          bankScaleY = Math.cos(catchSpinProgress * Math.PI * 2);
          extraScale = baseScale * (1 + Math.sin(catchSpinProgress * Math.PI) * 0.22);
        }

        const edgeFade =
          u < 0.06 ? u / 0.06 : u > 0.92 ? Math.max(0, (1 - u) / 0.08) : 1;

        // Tail anchor point & unit normal for wingtip filaments
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const tailOffset = 22 * baseScale;
        const tailX = pt.x - cosA * tailOffset;
        const tailY = pt.y - sinA * tailOffset;
        const nx = -sinA;
        const ny = cosA;

        if (curCfg.trailStyle !== "none") {
          const maxTrailAge =
            curCfg.trailStyle === "petals"
              ? 1.9
              : curCfg.trailStyle === "stardust"
                ? 2.75
                : 2.5;
          const distFromLast = Math.hypot(tailX - lastTrailX, tailY - lastTrailY);
          if (lastTrailX === -9999) {
            totalArcLen = 0;
            trail.push({
              x: tailX,
              y: tailY,
              nx,
              ny,
              s: 0,
              age: 0,
              maxAge: maxTrailAge,
            });
            lastTrailX = tailX;
            lastTrailY = tailY;
          } else if (distFromLast >= 3.8) {
            totalArcLen += distFromLast;
            trail.push({
              x: tailX,
              y: tailY,
              nx,
              ny,
              s: totalArcLen,
              age: 0,
              maxAge: maxTrailAge,
            });
            if (trail.length > 190) {
              trail.shift();
            }
            lastTrailX = tailX;
            lastTrailY = tailY;
          }

          const sparklePeriod =
            curCfg.trailStyle === "petals"
              ? 0.055
              : curCfg.trailStyle === "stardust"
                ? 0.06
                : 0.068;
          sparkleAcc += dt;
          if (sparkleAcc >= sparklePeriod && edgeFade > 0.25) {
            sparkleAcc = 0;
            spawnMote(tailX, tailY, false);
          }
        } else if (trail.length > 0) {
          trail.length = 0;
        }

        const deg = (angle * 180) / Math.PI;
        planeEl.style.opacity = edgeFade.toFixed(3);
        planeEl.style.pointerEvents = edgeFade > 0.25 ? "auto" : "none";
        planeEl.style.transform = `translate3d(${pt.x.toFixed(2)}px, ${pt.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(2)}deg) scale(${extraScale.toFixed(3)}, ${(bankScaleY * extraScale).toFixed(3)})`;

        if (u >= 1) {
          flightActive = false;
          hidePlane();
          scheduleNextFlight((configRef.current.intervalSeconds || 10) * 1000);
        }
      }

      // Age & prune trail
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age >= trail[i].maxAge) {
          trail.splice(i, 1);
        }
      }

      // Draw 3 creative anime contrail styles (or skip entirely in "none" pure mode)
      if (curCfg.trailStyle !== "none" && trail.length >= 3) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        const isSakuraModel = curCfg.model === "sakura";
        const trailStyle = curCfg.trailStyle;

        const strokeSmoothSegment = (idx: number) => {
          const p0 = trail[idx - 1];
          const p1 = trail[idx];
          const p2 = trail[idx + 1];
          const x0 = (p0.x + p1.x) * 0.5;
          const y0 = (p0.y + p1.y) * 0.5;
          const x1 = (p1.x + p2.x) * 0.5;
          const y1 = (p1.y + p2.y) * 0.5;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(p1.x, p1.y, x1, y1);
          ctx.stroke();
        };

        if (trailStyle === "comet") {
          // Style 1: "彗星冰晶尾" — Shinkai-style luminous tapered comet plume polygon + crystal core
          const buildPlumePoly = (maxHalfW: number, flarePower: number) => {
            ctx.beginPath();
            for (let i = 0; i < trail.length; i++) {
              const p = trail[i];
              const life = Math.max(0, 1 - p.age / p.maxAge);
              const hw = Math.pow(life, flarePower) * maxHalfW;
              const px = p.x + p.nx * hw;
              const py = p.y + p.ny * hw;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            for (let i = trail.length - 1; i >= 0; i--) {
              const p = trail[i];
              const life = Math.max(0, 1 - p.age / p.maxAge);
              const hw = Math.pow(life, flarePower) * maxHalfW;
              ctx.lineTo(p.x - p.nx * hw, p.y - p.ny * hw);
            }
            ctx.closePath();
          };

          const head = trail[trail.length - 1];
          const tailEnd = trail[0];

          // Outer atmospheric comet mist plume
          const outerGrad = ctx.createLinearGradient(
            tailEnd.x,
            tailEnd.y,
            head.x,
            head.y
          );
          if (isSakuraModel) {
            outerGrad.addColorStop(0, "rgba(251, 207, 232, 0)");
            outerGrad.addColorStop(0.55, "rgba(244, 114, 182, 0.24)");
            outerGrad.addColorStop(1, "rgba(255, 241, 242, 0.52)");
          } else {
            outerGrad.addColorStop(0, "rgba(125, 211, 252, 0)");
            outerGrad.addColorStop(
              0.5,
              isDark ? "rgba(56, 189, 248, 0.28)" : "rgba(186, 230, 253, 0.38)"
            );
            outerGrad.addColorStop(1, "rgba(255, 255, 255, 0.62)");
          }
          buildPlumePoly(8.5 * baseScale, 1.45);
          ctx.fillStyle = outerGrad;
          ctx.fill();

          // Sharp pearlescent comet needle core
          const coreGrad = ctx.createLinearGradient(
            tailEnd.x,
            tailEnd.y,
            head.x,
            head.y
          );
          coreGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          coreGrad.addColorStop(0.65, "rgba(224, 242, 254, 0.58)");
          coreGrad.addColorStop(1, "rgba(255, 255, 255, 0.96)");
          buildPlumePoly(2.4 * baseScale, 1.9);
          ctx.fillStyle = coreGrad;
          ctx.fill();
        } else if (trailStyle === "petals") {
          // Style 2: "花瓣风羽尾" — Whisper-airy wind draft ribbon carrying fluttering blossoms & snow
          for (let i = 1; i < trail.length - 1; i++) {
            const p1 = trail[i];
            const life = Math.max(0, 1 - p1.age / p1.maxAge);
            const alpha = life * life * (isDark ? 0.22 : 0.28);
            if (alpha <= 0.008) continue;

            ctx.lineWidth = 1.0 + life * 4.2 * baseScale;
            ctx.strokeStyle = isSakuraModel
              ? `rgba(255, 228, 230, ${alpha.toFixed(3)})`
              : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            strokeSmoothSegment(i);
          }
        } else {
          // Style 3: "星轨音符尾" — Shimmering constellation starlight ribbon + glowing nodes
          for (let i = 1; i < trail.length - 1; i++) {
            const p1 = trail[i];
            const life = Math.max(0, 1 - p1.age / p1.maxAge);
            const alpha = life * life * (isDark ? 0.36 : 0.4);
            if (alpha <= 0.008) continue;

            const hue = (205 + p1.s * 0.28) % 360;
            ctx.lineWidth = 1.2 + life * 5.6 * baseScale;
            ctx.strokeStyle = `hsla(${hue.toFixed(0)}, 88%, ${isDark ? 76 : 70}%, ${alpha.toFixed(3)})`;
            strokeSmoothSegment(i);
          }

          for (let i = 1; i < trail.length - 1; i++) {
            const p1 = trail[i];
            const life = Math.max(0, 1 - p1.age / p1.maxAge);
            const alpha = Math.pow(life, 1.4) * 0.78;
            if (alpha <= 0.015) continue;

            ctx.lineWidth = 0.5 + life * 1.6 * baseScale;
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            strokeSmoothSegment(i);

            // Constellation glowing star-nodes along the orbital path
            if (i % 12 === 0 && life > 0.22) {
              ctx.beginPath();
              ctx.arc(p1.x, p1.y, 1.4 + life * 1.8, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(254, 249, 195, ${(life * 0.85).toFixed(3)})`;
              ctx.fill();
            }
          }
        }

        ctx.restore();
      }

      // Age, move & draw custom wake particles (snowflakes, tumbling petals, notes, starlight)
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const m = sparkles[i];
        m.age += dt;
        if (m.age >= m.maxAge) {
          sparkles.splice(i, 1);
          continue;
        }

        // Gentle aerodynamic flutter physics per particle kind
        if (m.kind === "petal") {
          m.x += (m.vx + Math.sin(m.age * 4.2 + m.wobblePhase) * 18) * dt;
          m.y += (m.vy + 14) * dt;
          m.vx *= 0.975;
        } else if (m.kind === "note") {
          m.x += (m.vx + Math.sin(m.age * 3.4 + m.wobblePhase) * 9) * dt;
          m.y += (m.vy - 10) * dt;
          m.vx *= 0.98;
        } else {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.vx *= 0.982;
          m.vy += 9 * dt;
        }
        m.rot += m.vRot * dt;

        const life = 1 - m.age / m.maxAge;
        const alpha = Math.sin(life * Math.PI) * (isDark ? 0.95 : 0.9);
        if (alpha <= 0.01) continue;

        let colorStr = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        if (m.tint === "cyan") {
          colorStr = isDark
            ? `rgba(103, 232, 249, ${alpha.toFixed(3)})`
            : `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
        } else if (m.tint === "pink") {
          colorStr = isDark
            ? `rgba(251, 207, 232, ${alpha.toFixed(3)})`
            : `rgba(244, 114, 182, ${alpha.toFixed(3)})`;
        } else if (m.tint === "violet") {
          colorStr = isDark
            ? `rgba(196, 181, 253, ${alpha.toFixed(3)})`
            : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        } else if (m.tint === "gold") {
          colorStr = isDark
            ? `rgba(254, 240, 138, ${alpha.toFixed(3)})`
            : `rgba(251, 191, 36, ${alpha.toFixed(3)})`;
        }

        ctx.fillStyle = colorStr;
        ctx.strokeStyle = colorStr;

        if (m.kind === "snowflake") {
          drawCrystalSnowflake(
            ctx,
            m.x,
            m.y,
            m.size * (0.7 + life * 0.4),
            m.rot
          );
        } else if (m.kind === "petal") {
          drawTumblingPetal(
            ctx,
            m.x,
            m.y,
            m.size * (0.75 + life * 0.35),
            m.rot,
            Math.cos(m.age * 4.5 + m.wobblePhase)
          );
        } else if (m.kind === "note") {
          drawTinyNote(ctx, m.x, m.y, m.size * (0.8 + life * 0.25), m.rot);
        } else if (m.kind === "ring") {
          ctx.save();
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * (0.55 + (1 - life) * 0.9), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (m.kind === "diamond") {
          drawFourPointStar(ctx, m.x, m.y, m.size * (0.65 + life * 0.45), m.rot);
        } else {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (flightActive || trail.length > 0 || sparkles.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      if (!rafId && !document.hidden && isHeroVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTs = 0;
      } else if (
        isHeroVisible &&
        (flightActive || trail.length > 0 || sparkles.length > 0)
      ) {
        startLoop();
      }
    };

    const onBackdropSwitched = () => {
      if (flightActive || document.hidden || !isHeroVisible) return;
      clearRestTimer();
      restTimer = window.setTimeout(() => {
        restTimer = null;
        if (!flightActive && !document.hidden && isHeroVisible) {
          variant = (variant + 1) % 3;
          launchFlight();
        }
      }, 650);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("yukilog:backdrop-switched", onBackdropSwitched);

    hidePlane();
    restTimer = window.setTimeout(() => {
      restTimer = null;
      if (!document.hidden && isHeroVisible) {
        launchFlight(0);
      } else {
        scheduleNextFlight(3000);
      }
    }, INITIAL_DELAY_MS);

    return () => {
      clearRestTimer();
      if (rafId) window.cancelAnimationFrame(rafId);
      if (whisperTimerRef.current !== null) {
        window.clearTimeout(whisperTimerRef.current);
      }
      ro.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("yukilog:backdrop-switched", onBackdropSwitched);
    };
  }, [config.enabled, pureMode]);

  if (!config.enabled || pureMode) {
    return null;
  }

  const handleCatchPlane = () => {
    const pos = catchSignalRef.current.triggerSpin();
    if (!pos) return;
    const pool =
      config.messages.length > 0
        ? config.messages
        : DEFAULT_PAPER_PLANE_MESSAGES;
    const text = pool[whisperIdRef.current % pool.length];
    const nextId = ++whisperIdRef.current;

    const stageWidth = stageRef.current?.clientWidth || 1200;
    const clampedX = Math.max(150, Math.min(stageWidth - 150, pos.x));
    const clampedY = Math.max(46, pos.y - 26);

    setWhisper({ id: nextId, x: clampedX, y: clampedY, text });
    window.dispatchEvent(
      new CustomEvent("yukilog:paper-plane-caught", { detail: { text } })
    );

    if (whisperTimerRef.current !== null) {
      window.clearTimeout(whisperTimerRef.current);
    }
    whisperTimerRef.current = window.setTimeout(() => {
      setWhisper((curr) => (curr?.id === nextId ? null : curr));
      whisperTimerRef.current = null;
    }, 3200);
  };

  return (
    <div
      ref={stageRef}
      data-testid="hero-paper-plane-stage"
      aria-hidden="false"
      className="pointer-events-none absolute inset-y-0 left-1/2 z-[15] w-screen -translate-x-1/2 overflow-hidden"
    >
      {/* Silky Multi-Layer Aerodynamic Contrail & Frost Sparkles Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Refined Multi-Faceted Origami Paper Plane */}
      <button
        ref={planeRef}
        type="button"
        onClick={handleCatchPlane}
        data-testid="hero-paper-plane"
        aria-label="接住飞过的雪境纸飞机，拆开一封冬日小纸条"
        title="点我接住雪境纸飞机 ✦"
        style={{ opacity: 0, transform: "translate3d(-160px, -160px, 0)" }}
        className="group pointer-events-none absolute left-0 top-0 flex h-16 w-20 cursor-pointer items-center justify-center rounded-full will-change-transform focus:outline-none"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-2.5 rounded-full blur-md transition-opacity duration-300 ${
            config.model === "sakura"
              ? "bg-pink-300/35 group-hover:bg-rose-300/55"
              : "bg-sky-300/35 group-hover:bg-cyan-300/60 dark:bg-cyan-300/40"
          }`}
        />
        <PaperPlaneSvg
          model={config.model}
          className="relative h-10 w-[68px] transition-transform duration-300 group-hover:scale-110"
        />
      </button>

      {/* Floating Frosted Snow-Letter Whisper when the User Catches the Plane */}
      {whisper && (
        <div
          key={whisper.id}
          data-testid="paper-plane-whisper"
          style={{
            left: `${whisper.x}px`,
            top: `${whisper.y}px`,
          }}
          className="paper-plane-whisper-float pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-white/75 bg-white/78 px-3.5 py-1.5 text-xs font-semibold text-sky-950 shadow-[0_10px_28px_-10px_rgba(14,165,233,0.55)] backdrop-blur-md dark:border-cyan-200/30 dark:bg-slate-900/78 dark:text-sky-100"
        >
          {whisper.text}
        </div>
      )}
    </div>
  );
}
