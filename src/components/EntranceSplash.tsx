"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { useBackground } from "./BackgroundProvider";
import { useYukiTheme } from "./ThemeProvider";

const SESSION_KEY = "yukilog-entrance-seen";
const TOTAL_DURATION_MS = 3950;
const SKIP_FADE_MS = 260;

// AE Motion Graphics Timeline Markers (ms)
const T_BEAT1_END = 520; // Pure black + corner ┐ trim-path drafting line + inverse snap
const T_BEAT2_END = 1060; // Gallery paper canvas + single pixel-notched sky-blue square
const T_BEAT3_END = 1620; // 1-to-5 horizontal array split (expo.out)
const T_BEAT4_END = 2160; // Node-graph topology scatter (9 nodes + vector lines)
const T_BEAT5_END = 2840; // Halftone dither band + split kinetic typography (BLUE [MAKI CAT] SKY)
const T_FLASH_END = 2980; // High-key white flash transition
const T_BEAT6_HOLD = 3580; // Stepped pixel-block Track Matte + soaring flock (SNOW [IN] FIELD)

const FONT_STACK =
  '"Inter", "HarmonyOS Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
const MONO_STACK =
  '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace';

interface NodeTarget {
  /** Normalized offset from screen center (-0.5..0.5) */
  dx: number;
  dy: number;
  /** Relative size scale compared to baseSquare */
  scale: number;
  /** Opacity multiplier */
  alpha: number;
  /** Sky texture crop anchor (0..1) */
  cropU: number;
  cropV: number;
  /** Whether node draws solid electric-blue fill instead of sky texture */
  isSatellite?: boolean;
  /** Tiny coordinate label for main nodes */
  label?: string;
}

const MAIN_NODES: NodeTarget[] = [
  { dx: -0.34, dy: -0.19, scale: 0.72, alpha: 1, cropU: 0.08, cropV: 0.18, label: "N.01" },
  { dx: -0.16, dy: 0.24, scale: 0.94, alpha: 1, cropU: 0.26, cropV: 0.62, label: "N.02" },
  { dx: 0.02, dy: -0.25, scale: 0.82, alpha: 1, cropU: 0.48, cropV: 0.2, label: "N.03" },
  { dx: 0.2, dy: 0.19, scale: 0.66, alpha: 1, cropU: 0.68, cropV: 0.56, label: "N.04" },
  { dx: 0.35, dy: -0.12, scale: 0.9, alpha: 1, cropU: 0.85, cropV: 0.3, label: "N.05" },
];

const SATELLITE_NODES: NodeTarget[] = [
  { dx: -0.4, dy: 0.12, scale: 0.26, alpha: 0.85, cropU: 0.14, cropV: 0.5, isSatellite: true },
  { dx: -0.09, dy: 0.03, scale: 0.22, alpha: 0.65, cropU: 0.42, cropV: 0.48, isSatellite: true },
  { dx: 0.13, dy: -0.04, scale: 0.24, alpha: 0.72, cropU: 0.62, cropV: 0.44, isSatellite: true },
  { dx: 0.41, dy: 0.24, scale: 0.28, alpha: 0.8, cropU: 0.9, cropV: 0.72, isSatellite: true },
];

// Graph connections referencing combined array [0..4] main + [5..8] satellites
const GRAPH_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 4],
  [0, 5],
  [5, 1],
  [1, 6],
  [6, 2],
  [2, 7],
  [7, 3],
  [3, 8],
  [4, 8],
];

interface MatteBlock {
  /** Normalized center x position (-0.5..0.5 of matte span) */
  nx: number;
  /** Vertical offset in row steps */
  ny: number;
  /** Size multiplier */
  s: number;
  /** Entry stagger (0..1) */
  stagger: number;
  /** Color tone: pure electric blue or vibrant sky blue */
  bright: boolean;
  /** Whether block participates in sky/bird Track Matte clip */
  isWindow: boolean;
  /** Slight exit speed variance for dynamic mosaic burst */
  exitSpeed: number;
}

// 28 stepped pixel squares forming the iconic undulating horizontal Track Matte mosaic
const MATTE_BLOCKS: MatteBlock[] = Array.from({ length: 28 }, (_, i) => {
  const t = i / 27;
  const nx = -0.5 + t;
  const wave = Math.sin(t * Math.PI * 3.1 + 0.35) * 0.55;
  const ny = i % 3 === 0 ? wave - 0.38 : i % 3 === 1 ? wave + 0.36 : wave;
  const edgeFade = Math.sin(t * Math.PI);
  const s = 0.76 + edgeFade * 0.52 + ((i * 7) % 5) * 0.06;
  return {
    nx,
    ny,
    s,
    stagger: Math.min(1, t * 0.78 + ((i * 13) % 7) * 0.03),
    bright: i % 2 === 0,
    isWindow: i % 5 !== 4,
    exitSpeed: 0.88 + ((i * 11) % 7) * 0.07,
  };
});

interface BirdSprite {
  baseX: number;
  baseY: number;
  scale: number;
  speed: number;
  flapPhase: number;
  flapSpeed: number;
}

const BIRD_FLOCK: BirdSprite[] = [
  { baseX: -0.18, baseY: -0.14, scale: 1.05, speed: 1.05, flapPhase: 0.2, flapSpeed: 9.5 },
  { baseX: -0.08, baseY: 0.12, scale: 0.88, speed: 1.12, flapPhase: 1.4, flapSpeed: 10.2 },
  { baseX: 0.06, baseY: -0.05, scale: 1.18, speed: 0.96, flapPhase: 2.3, flapSpeed: 8.8 },
  { baseX: 0.16, baseY: 0.18, scale: 0.8, speed: 1.2, flapPhase: 0.9, flapSpeed: 11.0 },
  { baseX: 0.28, baseY: -0.22, scale: 0.95, speed: 1.02, flapPhase: 3.1, flapSpeed: 9.2 },
  { baseX: 0.39, baseY: 0.04, scale: 1.08, speed: 1.15, flapPhase: 4.0, flapSpeed: 9.8 },
  { baseX: 0.51, baseY: -0.11, scale: 0.78, speed: 1.25, flapPhase: 5.2, flapSpeed: 11.4 },
  { baseX: -0.28, baseY: 0.03, scale: 0.72, speed: 1.18, flapPhase: 2.7, flapSpeed: 10.5 },
];

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeOutExpo(x: number): number {
  const t = clamp01(x);
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Trace a crisp square path with diagonal pixel notches on two opposite corners. */
function traceNotchedSquare(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  notch: number
) {
  const half = size * 0.5;
  const x0 = cx - half;
  const y0 = cy - half;
  const x1 = cx + half;
  const y1 = cy + half;
  const n = Math.min(notch, half * 0.35);

  ctx.beginPath();
  ctx.moveTo(x0 + n, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1 - n);
  ctx.lineTo(x1 - n, y1);
  ctx.lineTo(x0, y1);
  ctx.lineTo(x0, y0 + n);
  ctx.closePath();
}

function createPaperGrainCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const g = c.getContext("2d");
  if (!g) return c;
  const img = g.createImageData(96, 96);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 128 + ((Math.random() - 0.5) * 46) | 0;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 15;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function createHalftoneCanvas(dark: boolean): HTMLCanvasElement {
  const size = 10;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  g.fillStyle = dark ? "rgba(56, 189, 248, 0.28)" : "rgba(15, 23, 42, 0.14)";
  g.beginPath();
  g.arc(size * 0.5, size * 0.5, 2.25, 0, Math.PI * 2);
  g.fill();
  return c;
}

function createSkyTextureCanvas(bgImg: HTMLImageElement | null): HTMLCanvasElement {
  const w = 960;
  const h = 420;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return c;

  // Base vibrant Blue Sky gradient (#005EFF -> #1E90FF -> #82D8FF)
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#0059f5");
  grad.addColorStop(0.42, "#1c8cff");
  grad.addColorStop(0.78, "#5ec4ff");
  grad.addColorStop(1, "#b4e9ff");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Subtle blended active wallpaper texture when decoded
  if (bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0) {
    g.save();
    g.globalAlpha = 0.28;
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const canvasRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (imgRatio > canvasRatio) {
      dw = h * imgRatio;
      dx = (w - dw) * 0.5;
    } else {
      dh = w / imgRatio;
      dy = (h - dh) * 0.25;
    }
    g.drawImage(bgImg, dx, dy, dw, dh);
    g.restore();

    // Re-tint upward so vibrant Blue Sky identity stays crisp
    const glaze = g.createLinearGradient(0, 0, 0, h);
    glaze.addColorStop(0, "rgba(0, 102, 255, 0.38)");
    glaze.addColorStop(0.6, "rgba(41, 163, 255, 0.22)");
    glaze.addColorStop(1, "rgba(180, 233, 255, 0.35)");
    g.fillStyle = glaze;
    g.fillRect(0, 0, w, h);
  }

  // Stylized layered anime cloud puffs
  const drawCloudCluster = (
    cx: number,
    cy: number,
    scale: number,
    alpha: number
  ) => {
    g.save();
    g.translate(cx, cy);
    g.scale(scale, scale);
    g.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    const puffs = [
      [-64, 14, 30],
      [-34, 4, 36],
      [0, -10, 44],
      [38, 0, 34],
      [66, 16, 26],
      [-12, 22, 34],
      [22, 22, 32],
    ];
    g.beginPath();
    for (const [px, py, pr] of puffs) {
      g.moveTo(px + pr, py);
      g.arc(px, py, pr, 0, Math.PI * 2);
    }
    g.fill();
    g.restore();
  };

  drawCloudCluster(140, 290, 1.35, 0.72);
  drawCloudCluster(360, 240, 1.05, 0.56);
  drawCloudCluster(560, 310, 1.5, 0.8);
  drawCloudCluster(790, 220, 1.15, 0.62);
  drawCloudCluster(880, 325, 1.25, 0.74);
  drawCloudCluster(250, 145, 0.78, 0.32);
  drawCloudCluster(670, 130, 0.84, 0.3);

  return c;
}

/** Draw minimalist crisp white gliding bird silhouette. */
function drawGlidingBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  wingAngle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const flap = Math.sin(wingAngle) * 7.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = 2.1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  // Left swept wing
  ctx.moveTo(-14, -3 + flap * 0.6);
  ctx.quadraticCurveTo(-5, -10 - flap * 0.35, 0, 0);
  // Right swept wing
  ctx.quadraticCurveTo(5, -10 - flap * 0.35, 14, -3 + flap * 0.6);
  // Delicate inner contour for silhouette body
  ctx.quadraticCurveTo(5, -3 + flap * 0.15, 0, 3.2);
  ctx.quadraticCurveTo(-5, -3 + flap * 0.15, -14, -3 + flap * 0.6);
  ctx.fill();
  ctx.restore();
}

/** Persistent AE graphic HUD anchors (left/right tick rulers, top micro dashes, credits). */
function drawDraftingHud(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dark: boolean,
  alpha: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const tickColor = dark ? "rgba(186, 230, 253, 0.28)" : "rgba(15, 23, 42, 0.2)";
  const accentColor = dark ? "#38bdf8" : "#0066ff";
  const mutedText = dark ? "rgba(186, 230, 253, 0.48)" : "rgba(15, 23, 42, 0.44)";

  // Vertical edge drafting tick rulers
  const edgePad = w < 640 ? 12 : 22;
  const topY = h * 0.16;
  const bottomY = h * 0.84;
  const steps = 16;

  ctx.strokeStyle = tickColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  // Left vertical rail
  ctx.moveTo(edgePad, topY);
  ctx.lineTo(edgePad, bottomY);
  // Right vertical rail
  ctx.moveTo(w - edgePad, topY);
  ctx.lineTo(w - edgePad, bottomY);
  for (let i = 0; i <= steps; i++) {
    const ty = lerp(topY, bottomY, i / steps);
    const len = i % 4 === 0 ? 10 : 5;
    ctx.moveTo(edgePad, ty);
    ctx.lineTo(edgePad + len, ty);
    ctx.moveTo(w - edgePad, ty);
    ctx.lineTo(w - edgePad - len, ty);
  }
  ctx.stroke();

  // Top-center micro pixel cyan/blue dashes
  const dashY = w < 640 ? 22 : 26;
  const cx = w * 0.5;
  ctx.fillStyle = accentColor;
  ctx.fillRect(cx - 28, dashY, 12, 3);
  ctx.fillRect(cx - 10, dashY, 4, 3);
  ctx.fillStyle = dark ? "#7dd3fc" : "#38bdf8";
  ctx.fillRect(cx + 2, dashY, 16, 3);
  ctx.fillRect(cx + 22, dashY, 4, 3);

  // Subtle corner watermark (top-left)
  ctx.font = `700 ${w < 640 ? 9 : 10}px ${MONO_STACK}`;
  ctx.fillStyle = mutedText;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("MAKI CAT · SNOWFIELD", edgePad + 14, dashY + 2);

  // Bottom-right micro credit
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.font = `600 ${w < 640 ? 8.5 : 9.5}px ${MONO_STACK}`;
  ctx.fillText("MOTION FOR MAKI CAT // BLUE SKY", w - edgePad - 8, h - (w < 640 ? 18 : 22));

  // Bottom-left mini square index bar
  ctx.textAlign = "left";
  ctx.fillStyle = accentColor;
  ctx.fillRect(edgePad + 10, h - (w < 640 ? 24 : 28), 6, 6);
  ctx.fillStyle = mutedText;
  ctx.fillText("CH.01 // 60FPS MG", edgePad + 22, h - (w < 640 ? 18 : 22));

  ctx.restore();
}

export function EntranceSplash() {
  const { activeRenderUrl } = useBackground();
  const { theme } = useYukiTheme();

  const [visible, setVisible] = useState(true);
  const [runId, setRunId] = useState(0);
  const [isDarkBeat, setIsDarkBeat] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const bgUrlRef = useRef(activeRenderUrl);
  const skipStartRef = useRef<number | null>(null);
  const skyImgRef = useRef<HTMLImageElement | null>(null);
  const skyDirtyRef = useRef(true);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    bgUrlRef.current = activeRenderUrl;
  }, [activeRenderUrl]);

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

  // Preload active wallpaper so sky viewports subtly echo the site's winter sky
  useEffect(() => {
    if (!visible) return;
    const targetUrl = activeRenderUrl || "/images/ice-water-day.jpg";
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      skyImgRef.current = img;
      skyDirtyRef.current = true;
    };
    img.onerror = () => {
      skyImgRef.current = null;
      skyDirtyRef.current = true;
    };
    img.src = targetUrl;
  }, [visible, activeRenderUrl]);

  // Replay anytime from Navbar Explore menu or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      skipStartRef.current = null;
      setIsDarkBeat(true);
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  const triggerSkip = () => {
    if (skipStartRef.current !== null) return;
    markSessionSeen();
    skipStartRef.current = performance.now();
  };

  // Lock scroll & allow Escape to skip cleanly
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        triggerSkip();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  // Main 60fps AE Motion Graphics Canvas Engine (zero per-frame React state updates)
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
    window.addEventListener("resize", resize);

    // Pre-build cached offscreen textures
    const grainCanvas = createPaperGrainCanvas();
    const grainPattern = ctx.createPattern(grainCanvas, "repeat");
    const halftoneLight = createHalftoneCanvas(false);
    const halftoneDark = createHalftoneCanvas(true);
    const htPatternLight = ctx.createPattern(halftoneLight, "repeat");
    const htPatternDark = ctx.createPattern(halftoneDark, "repeat");
    let skyCanvas = createSkyTextureCanvas(skyImgRef.current);
    skyDirtyRef.current = false;

    const startTime = performance.now();
    let rafId = 0;
    let lastDarkBeat = true;

    const drawSkySlice = (
      dx: number,
      dy: number,
      dw: number,
      dh: number,
      u: number,
      v: number,
      driftPx: number
    ) => {
      const sw = Math.min(skyCanvas.width * 0.36, 320);
      const sh = Math.min(skyCanvas.height * 0.72, 280);
      const maxSx = skyCanvas.width - sw;
      const maxSy = skyCanvas.height - sh;
      const sx = clamp01(u) * maxSx + Math.sin(driftPx * 0.015) * 14;
      const clampedSx = Math.max(0, Math.min(maxSx, sx));
      const sy = Math.max(0, Math.min(maxSy, clamp01(v) * maxSy));
      ctx.drawImage(skyCanvas, clampedSx, sy, sw, sh, dx, dy, dw, dh);
    };

    const drawPaperBackdrop = (dark: boolean, alpha: number) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = dark ? "#070d19" : "#ecece9";
      ctx.fillRect(0, 0, width, height);
      if (grainPattern) {
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    };

    const render = (now: number) => {
      if (skyDirtyRef.current) {
        skyCanvas = createSkyTextureCanvas(skyImgRef.current);
        skyDirtyRef.current = false;
      }

      const elapsed = now - startTime;
      const isDark =
        themeRef.current === "dark" ||
        document.documentElement.classList.contains("dark");
      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseSq = Math.max(92, Math.min(156, Math.min(width, height) * 0.175));
      const isMobile = width < 640;

      // Handle fast clean skip fade-out if user triggered Escape / SKIP
      let skipAlpha = 1;
      if (skipStartRef.current !== null) {
        const skipElapsed = now - skipStartRef.current;
        if (skipElapsed >= SKIP_FADE_MS) {
          setVisible(false);
          return;
        }
        skipAlpha = 1 - easeOutCubic(skipElapsed / SKIP_FADE_MS);
      }

      // Sync SKIP button contrast only when crossing Beat 1 -> Beat 2
      const nextDarkBeat = elapsed < T_BEAT1_END || isDark;
      if (nextDarkBeat !== lastDarkBeat) {
        lastDarkBeat = nextDarkBeat;
        setIsDarkBeat(nextDarkBeat);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalAlpha = skipAlpha;

      // ================================================================
      // BEAT 1 (0 -> 520ms): Pure Black + Corner `┐` Trim-Path Line
      // ================================================================
      if (elapsed < T_BEAT1_END) {
        ctx.fillStyle = "#05070b";
        ctx.fillRect(0, 0, width, height);

        const p = easeOutExpo(elapsed / 420);
        const startX = cx - Math.min(width * 0.28, 220);
        const cornerX = cx + Math.min(width * 0.2, 165);
        const topY = cy - Math.min(height * 0.18, 118);
        const bottomY = cy + Math.min(height * 0.22, 148);

        const horizLen = cornerX - startX;
        const vertLen = bottomY - topY;
        const totalLen = horizLen + vertLen;
        const drawn = totalLen * p;

        // Crisp `┐` right-angle trim-path drafting line
        ctx.strokeStyle = "#dce7f5";
        ctx.lineWidth = 1.6;
        ctx.lineCap = "square";
        ctx.beginPath();
        ctx.moveTo(startX, topY);
        if (drawn <= horizLen) {
          ctx.lineTo(startX + drawn, topY);
        } else {
          ctx.lineTo(cornerX, topY);
          ctx.lineTo(cornerX, topY + (drawn - horizLen));
        }
        ctx.stroke();

        // Micro crosshair anchor at corner vertex
        if (drawn >= horizLen) {
          const dotAlpha = clamp01((elapsed - 160) / 140);
          ctx.fillStyle = `rgba(56, 189, 248, ${dotAlpha})`;
          ctx.fillRect(cornerX - 3, topY - 3, 6, 6);
        }

        // Subtle opposite corner drafting bracket for composition balance
        const oppP = easeOutExpo((elapsed - 100) / 340);
        if (oppP > 0) {
          ctx.strokeStyle = `rgba(220, 231, 245, ${(0.32 * oppP).toFixed(3)})`;
          ctx.lineWidth = 1;
          const ox = startX - 18;
          const oy = bottomY;
          ctx.beginPath();
          ctx.moveTo(ox, oy - 36 * oppP);
          ctx.lineTo(ox, oy);
          ctx.lineTo(ox + 56 * oppP, oy);
          ctx.stroke();
        }

        // Subtle center target dot + 00:00 // BLUE SKY telemetry
        ctx.fillStyle = `rgba(56, 189, 248, ${clamp01(elapsed / 180) * 0.85})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `600 10px ${MONO_STACK}`;
        ctx.fillStyle = "rgba(220, 231, 245, 0.56)";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText("00:00 // BLUE SKY", startX, topY - 12);

        // High-contrast inverse flash snap at 475 -> 520ms
        if (elapsed > 475) {
          const flashA = clamp01((elapsed - 475) / 45);
          ctx.fillStyle = isDark
            ? `rgba(14, 29, 56, ${flashA})`
            : `rgba(255, 255, 255, ${flashA})`;
          ctx.fillRect(0, 0, width, height);
        }
      }

      // ================================================================
      // BEAT 2 (520 -> 1060ms): Paper Canvas + Pixel-Notched Sky Square
      // ================================================================
      else if (elapsed < T_BEAT2_END) {
        const localT = elapsed - T_BEAT1_END;
        drawPaperBackdrop(isDark, 1);
        drawDraftingHud(ctx, width, height, isDark, clamp01(localT / 180));

        const pop = easeOutExpo(localT / 320);
        const sq = baseSq * (0.28 + 0.72 * pop);

        // Crisp subtle ambient drop frame behind the square
        ctx.save();
        traceNotchedSquare(ctx, cx + 6, cy + 6, sq, 7);
        ctx.strokeStyle = isDark
          ? "rgba(56, 189, 248, 0.25)"
          : "rgba(0, 102, 255, 0.16)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // Main notched sky-blue square
        ctx.save();
        traceNotchedSquare(ctx, cx, cy, sq, 7);
        ctx.clip();
        drawSkySlice(cx - sq * 0.5, cy - sq * 0.5, sq, sq, 0.5, 0.36, localT);
        // Subtle blue vignette edge
        ctx.fillStyle = "rgba(0, 102, 255, 0.08)";
        ctx.fillRect(cx - sq * 0.5, cy - sq * 0.5, sq, sq);
        ctx.restore();

        // Razor outline
        ctx.save();
        traceNotchedSquare(ctx, cx, cy, sq, 7);
        ctx.strokeStyle = isDark ? "rgba(125, 211, 252, 0.65)" : "rgba(0, 102, 255, 0.45)";
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // Micro pixel accent square hovering top-right
        ctx.fillStyle = isDark ? "#38bdf8" : "#0066ff";
        ctx.fillRect(cx + sq * 0.5 + 8, cy - sq * 0.5 - 2, 6, 6);

        // Brief fading white snap residue at the very start of Beat 2
        if (localT < 90) {
          const residue = 1 - localT / 90;
          ctx.fillStyle = isDark
            ? `rgba(125, 211, 252, ${residue * 0.32})`
            : `rgba(255, 255, 255, ${residue * 0.72})`;
          ctx.fillRect(0, 0, width, height);
        }
      }

      // ================================================================
      // BEAT 3 (1060 -> 1620ms): 1-to-5 Horizontal Array Split
      // ================================================================
      else if (elapsed < T_BEAT3_END) {
        const localT = elapsed - T_BEAT2_END;
        drawPaperBackdrop(isDark, 1);
        drawDraftingHud(ctx, width, height, isDark, 1);

        const split = easeOutExpo(localT / 420);
        const maxSpan = isMobile ? width * 0.78 : Math.min(width * 0.66, 860);
        const sq = isMobile
          ? Math.max(46, Math.min(62, maxSpan / 5.4))
          : Math.max(82, Math.min(baseSq * 0.88, maxSpan / 5.65));
        const stepX = (maxSpan - sq) / 4;

        // Subtle horizontal drafting baseline behind array
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.18)" : "rgba(0, 102, 255, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - maxSpan * 0.56 * split, cy);
        ctx.lineTo(cx + maxSpan * 0.56 * split, cy);
        ctx.stroke();

        // Draw 5 equidistant sky-blue squares (center on top during split)
        const order = [0, 4, 1, 3, 2];
        for (const i of order) {
          const offsetIdx = i - 2; // -2..+2
          const x = cx + offsetIdx * stepX * split;
          const u = i / 4;
          const v = 0.24 + (i % 2) * 0.24;

          ctx.save();
          traceNotchedSquare(ctx, x, cy, sq, isMobile ? 4 : 6);
          ctx.clip();
          drawSkySlice(x - sq * 0.5, cy - sq * 0.5, sq, sq, u, v, localT + i * 24);
          // Slight rhythmic tint shift across array
          ctx.fillStyle =
            i % 2 === 0 ? "rgba(0, 102, 255, 0.08)" : "rgba(125, 211, 252, 0.1)";
          ctx.fillRect(x - sq * 0.5, cy - sq * 0.5, sq, sq);
          ctx.restore();

          ctx.save();
          traceNotchedSquare(ctx, x, cy, sq, isMobile ? 4 : 6);
          ctx.strokeStyle = isDark
            ? "rgba(125, 211, 252, 0.55)"
            : "rgba(0, 102, 255, 0.35)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();

          // Tiny pixel/mono stamps: SKY on Square #1 top-left, CAT on Square #5 bottom-right
          if (split > 0.35) {
            const stampA = clamp01((split - 0.35) / 0.5);
            ctx.save();
            ctx.globalAlpha = stampA;
            ctx.font = `700 ${isMobile ? 9 : 10}px ${MONO_STACK}`;
            if (i === 0) {
              ctx.fillStyle = isDark ? "#7dd3fc" : "#0066ff";
              ctx.textAlign = "left";
              ctx.textBaseline = "bottom";
              ctx.fillText("SKY", x - sq * 0.5, cy - sq * 0.5 - 7);
            } else if (i === 4) {
              ctx.fillStyle = isDark ? "#7dd3fc" : "#0066ff";
              ctx.textAlign = "right";
              ctx.textBaseline = "top";
              ctx.fillText("CAT", x + sq * 0.5, cy + sq * 0.5 + 7);
            }
            ctx.restore();
          }
        }
      }

      // ================================================================
      // BEAT 4 (1620 -> 2160ms): Dynamic Node-Graph Topology Scatter
      // ================================================================
      else if (elapsed < T_BEAT4_END) {
        const localT = elapsed - T_BEAT3_END;
        drawPaperBackdrop(isDark, 1);
        drawDraftingHud(ctx, width, height, isDark, 1);

        const burst = easeOutExpo(localT / 440);
        const drift = localT * 0.001;
        const maxSpan = isMobile ? width * 0.78 : Math.min(width * 0.66, 860);
        const rowSq = isMobile
          ? Math.max(46, Math.min(62, maxSpan / 5.4))
          : Math.max(82, Math.min(baseSq * 0.88, maxSpan / 5.65));
        const rowStep = (maxSpan - rowSq) / 4;

        const allNodes = [...MAIN_NODES, ...SATELLITE_NODES];
        const liveNodes = allNodes.map((n, idx) => {
          const isMain = idx < MAIN_NODES.length;
          const startX = isMain ? cx + (idx - 2) * rowStep : cx + n.dx * width * 0.35;
          const startY = isMain ? cy : cy + n.dy * height * 0.35;
          const endX = cx + n.dx * width * (isMobile ? 0.82 : 0.94);
          const endY = cy + n.dy * height * 0.86;
          const floatX = Math.sin(drift * 2.2 + idx * 1.7) * 6;
          const floatY = Math.cos(drift * 1.9 + idx * 2.1) * 6;
          const size = (isMain ? rowSq : baseSq * 0.7) * lerp(1, n.scale, burst);
          return {
            x: lerp(startX, endX, burst) + floatX,
            y: lerp(startY, endY, burst) + floatY,
            size,
            cfg: n,
          };
        });

        // Vector node-graph connecting lines underneath squares
        ctx.save();
        ctx.strokeStyle = isDark
          ? `rgba(125, 211, 252, ${(0.42 * burst).toFixed(3)})`
          : `rgba(15, 23, 42, ${(0.3 * burst).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [a, b] of GRAPH_EDGES) {
          const na = liveNodes[a];
          const nb = liveNodes[b];
          if (!na || !nb) continue;
          ctx.moveTo(na.x, na.y);
          ctx.lineTo(nb.x, nb.y);
        }
        ctx.stroke();
        ctx.restore();

        // Draw satellite & main nodes
        for (let i = liveNodes.length - 1; i >= 0; i--) {
          const node = liveNodes[i];
          const s = node.size;
          ctx.save();
          ctx.globalAlpha = node.cfg.alpha * (node.cfg.isSatellite ? burst : 1);
          if (node.cfg.isSatellite) {
            ctx.fillStyle = i % 2 === 0 ? "#0066ff" : "#38bdf8";
            ctx.fillRect(node.x - s * 0.5, node.y - s * 0.5, s, s);
          } else {
            traceNotchedSquare(ctx, node.x, node.y, s, isMobile ? 4 : 6);
            ctx.clip();
            drawSkySlice(
              node.x - s * 0.5,
              node.y - s * 0.5,
              s,
              s,
              node.cfg.cropU,
              node.cfg.cropV,
              localT + i * 32
            );
          }
          ctx.restore();

          // Crisp border + vertex marker + tiny N.0x tag
          if (!node.cfg.isSatellite) {
            ctx.save();
            traceNotchedSquare(ctx, node.x, node.y, s, isMobile ? 4 : 6);
            ctx.strokeStyle = isDark
              ? "rgba(125, 211, 252, 0.72)"
              : "rgba(0, 102, 255, 0.45)";
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = isDark ? "#38bdf8" : "#0066ff";
            ctx.fillRect(node.x - 2, node.y - 2, 4, 4);

            if (node.cfg.label) {
              ctx.font = `700 9px ${MONO_STACK}`;
              ctx.fillStyle = isDark ? "rgba(186,230,253,0.75)" : "rgba(15,23,42,0.58)";
              ctx.textAlign = "left";
              ctx.textBaseline = "top";
              ctx.fillText(node.cfg.label, node.x - s * 0.5, node.y + s * 0.5 + 5);
            }
          }
        }
      }

      // ================================================================
      // BEAT 5 (2160 -> 2840ms): Halftone Band + Split Kinetic Type
      // ================================================================
      else if (elapsed < T_BEAT5_END) {
        const localT = elapsed - T_BEAT4_END;
        drawPaperBackdrop(isDark, 1);

        // Full-width horizontal coarse halftone dither band
        const bandP = easeOutExpo(localT / 320);
        const bandH = Math.max(150, height * 0.28) * bandP;
        const pat = isDark ? htPatternDark : htPatternLight;
        if (pat && bandH > 1) {
          ctx.save();
          ctx.fillStyle = pat;
          ctx.fillRect(0, cy - bandH * 0.5, width, bandH);
          ctx.strokeStyle = isDark
            ? "rgba(56, 189, 248, 0.25)"
            : "rgba(15, 23, 42, 0.14)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, cy - bandH * 0.5);
          ctx.lineTo(width, cy - bandH * 0.5);
          ctx.moveTo(0, cy + bandH * 0.5);
          ctx.lineTo(width, cy + bandH * 0.5);
          ctx.stroke();
          ctx.restore();
        }

        drawDraftingHud(ctx, width, height, isDark, 1);

        const sqP = easeOutExpo(localT / 300);
        const sq = Math.max(96, Math.min(184, Math.min(width, height) * 0.21)) * (0.45 + 0.55 * sqP);

        // Split monumental condensed bright-blue letters sliding out behind center square
        const letterP = easeOutExpo((localT - 70) / 420);
        const fontSize = Math.round(
          Math.max(40, Math.min(138, width * (isMobile ? 0.125 : 0.11)))
        );
        const gapFromSquare = sq * 0.5 + (isMobile ? 12 : 26) * letterP;

        ctx.save();
        ctx.font = `900 ${fontSize}px ${FONT_STACK}`;
        ctx.textBaseline = "middle";
        ctx.fillStyle = isDark ? "#38bdf8" : "#0066ff";
        ctx.globalAlpha = clamp01(letterP * 1.35);

        // Left: BLUE (clipped so it emerges smoothly from behind center square edge)
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, cx - sq * 0.5, height);
        ctx.clip();
        ctx.textAlign = "right";
        ctx.fillText("BLUE", cx - gapFromSquare + (1 - letterP) * 90, cy + fontSize * 0.03);
        ctx.restore();

        // Right: SKY
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx + sq * 0.5, 0, width - (cx + sq * 0.5), height);
        ctx.clip();
        ctx.textAlign = "left";
        ctx.fillText("SKY", cx + gapFromSquare - (1 - letterP) * 90, cy + fontSize * 0.03);
        ctx.restore();
        ctx.restore();

        // Center electric-blue square housing crisp white MAKI CAT
        ctx.save();
        traceNotchedSquare(ctx, cx, cy, sq, isMobile ? 6 : 9);
        ctx.clip();
        drawSkySlice(cx - sq * 0.5, cy - sq * 0.5, sq, sq, 0.5, 0.34, localT * 1.4);
        const sqTint = ctx.createLinearGradient(0, cy - sq * 0.5, 0, cy + sq * 0.5);
        sqTint.addColorStop(0, "rgba(0, 96, 255, 0.78)");
        sqTint.addColorStop(1, "rgba(30, 144, 255, 0.62)");
        ctx.fillStyle = sqTint;
        ctx.fillRect(cx - sq * 0.5, cy - sq * 0.5, sq, sq);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        const innerSize = Math.round(sq * 0.175);
        ctx.font = `900 ${innerSize}px ${FONT_STACK}`;
        ctx.fillText("MAKI CAT", cx, cy - sq * 0.06);

        ctx.font = `600 ${Math.max(10, Math.round(sq * 0.085))}px ${FONT_STACK}`;
        ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
        ctx.fillText("の小破站", cx, cy + sq * 0.16);
        ctx.restore();

        ctx.save();
        traceNotchedSquare(ctx, cx, cy, sq, isMobile ? 6 : 9);
        ctx.strokeStyle = isDark ? "rgba(224,242,254,0.8)" : "rgba(255,255,255,0.82)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // ================================================================
      // BEAT 6 (2840 -> 3950ms): Flash -> Stepped Pixel Matte + Flock -> Reveal
      // ================================================================
      else if (elapsed < TOTAL_DURATION_MS) {
        const isExit = elapsed >= T_BEAT6_HOLD;
        const exitP = isExit
          ? easeInOutQuart((elapsed - T_BEAT6_HOLD) / (TOTAL_DURATION_MS - T_BEAT6_HOLD))
          : 0;

        // Clean backdrop wipe: staggered horizontal strips dissolve out during final 370ms
        if (!isExit) {
          ctx.fillStyle = isDark ? "#081225" : "#f7f9fc";
          ctx.fillRect(0, 0, width, height);
        } else {
          const stripCount = 10;
          const stripH = height / stripCount;
          for (let s = 0; s < stripCount; s++) {
            const delay = Math.abs(s - stripCount * 0.5) * 0.06;
            const localExit = clamp01((exitP - delay) / 0.72);
            const wipeX = -width * easeInOutQuart(localExit);
            ctx.fillStyle = isDark ? "#081225" : "#f7f9fc";
            ctx.globalAlpha = skipAlpha * (1 - localExit * 0.35);
            ctx.fillRect(wipeX, s * stripH, width, stripH + 1);
          }
          ctx.globalAlpha = skipAlpha;
        }

        // High-key flash fade right after Beat 5 (2840 -> 2980ms)
        if (elapsed < T_FLASH_END) {
          const flashFade = 1 - (elapsed - T_BEAT5_END) / (T_FLASH_END - T_BEAT5_END);
          ctx.fillStyle = isDark
            ? `rgba(186, 230, 253, ${flashFade * 0.42})`
            : `rgba(255, 255, 255, ${flashFade * 0.92})`;
          ctx.fillRect(0, 0, width, height);
        }

        drawDraftingHud(ctx, width, height, isDark, 1 - exitP);

        const matteTime = Math.max(0, elapsed - T_FLASH_END);
        const spanW = isMobile ? width * 0.92 : Math.min(width * 0.84, 1080);
        const unit = isMobile
          ? Math.max(22, Math.min(34, spanW / 14))
          : Math.max(34, Math.min(54, spanW / 18));

        // Build live stepped pixel-block rects
        const activeRects: Array<{
          x: number;
          y: number;
          s: number;
          bright: boolean;
          isWindow: boolean;
          alpha: number;
        }> = [];

        for (const b of MATTE_BLOCKS) {
          const enter = easeOutExpo((matteTime - b.stagger * 230) / 260);
          if (enter <= 0.01) continue;
          const xOffsetExit = -exitP * width * 1.15 * b.exitSpeed;
          const bx = cx + b.nx * spanW + xOffsetExit;
          const by = cy + b.ny * unit * 1.55;
          const bs = unit * b.s * (0.25 + 0.75 * enter);
          activeRects.push({
            x: bx - bs * 0.5,
            y: by - bs * 0.5,
            s: bs,
            bright: b.bright,
            isWindow: b.isWindow,
            alpha: clamp01(enter * 1.25),
          });
        }

        // 1) Solid electric/sky blue backing squares
        for (const r of activeRects) {
          if (r.isWindow) continue;
          ctx.save();
          ctx.globalAlpha = skipAlpha * r.alpha * (1 - exitP * 0.25);
          ctx.fillStyle = r.bright ? "#0066ff" : "#38bdf8";
          ctx.fillRect(r.x, r.y, r.s, r.s);
          ctx.restore();
        }

        // 2) Combined Track Matte clip revealing blue sky, clouds & soaring flock
        ctx.save();
        ctx.beginPath();
        for (const r of activeRects) {
          if (!r.isWindow) continue;
          ctx.rect(r.x, r.y, r.s, r.s);
        }
        ctx.clip();

        // Sky backdrop inside pixel matte windows
        const skyShift = -matteTime * 0.08;
        ctx.drawImage(
          skyCanvas,
          cx - spanW * 0.56 + skyShift,
          cy - unit * 3.1,
          spanW * 1.32,
          unit * 6.2
        );

        // Animated flock of crisp white minimalist gliding birds sweeping left-to-right
        const flightNorm = matteTime / 920;
        for (const bird of BIRD_FLOCK) {
          const bx =
            cx +
            (bird.baseX - 0.14 + flightNorm * 0.62 * bird.speed) * spanW -
            exitP * width * 0.6;
          const by =
            cy + bird.baseY * unit * 4.4 + Math.sin(flightNorm * 6 + bird.flapPhase) * 6;
          drawGlidingBird(
            ctx,
            bx,
            by,
            bird.scale * (isMobile ? 0.72 : 1),
            flightNorm * bird.flapSpeed + bird.flapPhase
          );
        }
        ctx.restore();

        // 3) Subtle crisp electric-blue frame around window pixels
        ctx.save();
        ctx.strokeStyle = isDark ? "rgba(125,211,252,0.55)" : "rgba(0,102,255,0.28)";
        ctx.lineWidth = 1;
        for (const r of activeRects) {
          if (!r.isWindow) continue;
          ctx.strokeRect(r.x, r.y, r.s, r.s);
        }
        ctx.restore();

        // 4) Editorial typography lockup: SNOW  [IN]  FIELD
        const wordP = easeOutExpo((matteTime - 60) / 300);
        if (wordP > 0.01) {
          const wordAlpha = skipAlpha * wordP * (1 - exitP * 1.2);
          if (wordAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, wordAlpha);
            const wSize = isMobile ? 20 : 28;
            ctx.font = `900 ${wSize}px ${FONT_STACK}`;
            ctx.textBaseline = "middle";
            ctx.fillStyle = isDark ? "#7dd3fc" : "#0066ff";

            // SNOW (top-left above mosaic)
            ctx.textAlign = "left";
            ctx.fillText(
              "SNOW",
              cx - spanW * 0.44 - exitP * 120,
              cy - unit * (isMobile ? 2.55 : 2.35)
            );

            // FIELD (bottom-right below mosaic)
            ctx.textAlign = "right";
            ctx.fillText(
              "FIELD",
              cx + spanW * 0.44 - exitP * 120,
              cy + unit * (isMobile ? 2.55 : 2.35)
            );

            // Centered crisp electric-blue [IN] square badge
            const badgeS = isMobile ? 38 : 48;
            const bx = cx - exitP * width * 0.72;
            ctx.fillStyle = "#0066ff";
            ctx.fillRect(bx - badgeS * 0.5, cy - badgeS * 0.5, badgeS, badgeS);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.4;
            ctx.strokeRect(bx - badgeS * 0.5, cy - badgeS * 0.5, badgeS, badgeS);
            ctx.fillStyle = "#ffffff";
            ctx.font = `900 ${isMobile ? 15 : 19}px ${FONT_STACK}`;
            ctx.textAlign = "center";
            ctx.fillText("IN", bx, cy + 1);
            ctx.restore();
          }
        }
      } else {
        // Animation complete
        markSessionSeen();
        setVisible(false);
        return;
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [visible, runId]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`正在进入 ${siteConfig.name}，Blue Sky 动态图形开场动画`}
      className="fixed inset-0 z-[100] select-none overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none block h-full w-full"
      />

      <button
        type="button"
        onClick={triggerSkip}
        className={`fixed right-5 top-5 z-[101] rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-[0.16em] transition sm:right-7 sm:top-6 ${
          isDarkBeat
            ? "border-sky-200/30 bg-slate-950/60 text-sky-100 hover:border-sky-300/70 hover:bg-slate-900/80"
            : "border-slate-900/18 bg-white/75 text-slate-800 hover:border-[#0066ff]/60 hover:bg-white"
        }`}
      >
        SKIP [ESC]
      </button>
    </div>
  );
}
