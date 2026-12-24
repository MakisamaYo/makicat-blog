"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";

const SESSION_KEY = "yukilog-entrance-seen";

// Hypergryph x P3R "Sur le lac / lune vivante" 6-Beat Timeline (ms)
const T_BEAT1_END = 680; // Black void + vertical liquid metaball orbs + cyan serif
const T_BEAT2_END = 1220; // Cobalt-blue liquid flood + glass refraction bubbles + white serif
const T_BEAT3_END = 1840; // Cyan-azure gradient + giant cropped white sans + cyan splash + black serif
const T_FLASH_END = 2020; // High-key white flash + jagged cyan diagonal wave
const T_BEAT4_END = 2380; // Positive white ground + cyan giant letters + Maki silhouette cutout
const T_STROBE_END = 2540; // Dark strobe inversion (black bg + royal blue letters + charcoal silhouette)
const T_BEAT5_END = 2720; // Steep two-tone diagonal curtain wipe + central black seed dot
const T_BEAT6_HOLD = 3220; // Exploding black moon disc + acid-lime crescent + volumetric light beam
const T_TOTAL = 3850; // Steep diagonal reveal wipe unveils live homepage cleanly
const SKIP_FADE_MS = 240;

const SERIF_FONT =
  '"Playfair Display", "Didot", "Bodoni MT", "Georgia", "Times New Roman", "Songti SC", serif';
const SANS_DISPLAY_FONT =
  '"Inter", "Montserrat", "Helvetica Neue", "Arial Black", system-ui, sans-serif';

interface SilhouettePack {
  azure: HTMLCanvasElement;
  slate: HTMLCanvasElement;
}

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

/** Draw an organic metaball-like blob path using low-order Fourier harmonics. */
function traceOrganicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  phase: number,
  wobble: number,
  seed: number
) {
  const pts = 36;
  const coords: Array<[number, number]> = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const mod =
      1 +
      wobble *
        (0.55 * Math.sin(a * 2 + phase + seed) +
          0.32 * Math.cos(a * 3 - phase * 1.15 + seed * 1.7) +
          0.18 * Math.sin(a * 5 + phase * 0.7 - seed * 0.9));
    coords.push([cx + Math.cos(a) * rx * mod, cy + Math.sin(a) * ry * mod]);
  }
  ctx.beginPath();
  const last = coords[pts - 1];
  const first = coords[0];
  ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5);
  for (let i = 0; i < pts; i++) {
    const curr = coords[i];
    const next = coords[(i + 1) % pts];
    ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
  }
  ctx.closePath();
}

/** Extract solid anime cast silhouettes (two-tone azure & matte slate) from Maki lineart PNG. */
function buildMakiSilhouettes(img: HTMLImageElement): SilhouettePack {
  const size = 256;
  const work = document.createElement("canvas");
  work.width = size;
  work.height = size;
  const wCtx = work.getContext("2d", { willReadFrequently: true });

  const makeOut = () => {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
  };
  const azure = makeOut();
  const slate = makeOut();
  if (!wCtx) return { azure, slate };

  wCtx.fillStyle = "#ffffff";
  wCtx.fillRect(0, 0, size, size);
  wCtx.drawImage(img, 0, 0, size, size);

  const src = wCtx.getImageData(0, 0, size, size).data;
  const isInk = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const luma = src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114;
    if (luma < 222) isInk[i] = 1;
  }

  // Flood-fill exterior white pixels from top/left/right borders to isolate character cutout
  const exterior = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;
  const push = (idx: number) => {
    if (!exterior[idx] && !isInk[idx]) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < size; x++) {
    push(x);
  }
  for (let y = 0; y < size; y++) {
    push(y * size);
    push(y * size + (size - 1));
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;
    if (x > 0) push(idx - 1);
    if (x < size - 1) push(idx + 1);
    if (y > 0) push(idx - size);
    if (y < size - 1) push(idx + size);
  }

  const aCtx = azure.getContext("2d");
  const sCtx = slate.getContext("2d");
  if (!aCtx || !sCtx) return { azure, slate };

  const aImg = aCtx.createImageData(size, size);
  const sImg = sCtx.createImageData(size, size);
  const ad = aImg.data;
  const sd = sImg.data;

  for (let i = 0; i < size * size; i++) {
    if (exterior[i]) continue;
    const o = i * 4;
    const x = i % size;
    const y = (i - x) / size;
    // Two-tone anime silhouette gradient (#26B8FF upper-left -> #0E84FF lower-right)
    const mix = clamp01((x + y) / (size * 1.8));
    if (isInk[i]) {
      // Crisp deeper ink accent so facial/hair contour subtly reads inside cutout
      ad[o] = 10;
      ad[o + 1] = 112;
      ad[o + 2] = 242;
      ad[o + 3] = 235;

      sd[o] = 56;
      sd[o + 1] = 59;
      sd[o + 2] = 66;
      sd[o + 3] = 250;
    } else {
      ad[o] = Math.round(lerp(38, 14, mix));
      ad[o + 1] = Math.round(lerp(184, 132, mix));
      ad[o + 2] = 255;
      ad[o + 3] = 228;

      sd[o] = 75;
      sd[o + 1] = 78;
      sd[o + 2] = 84;
      sd[o + 3] = 246;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  sCtx.putImageData(sImg, 0, 0);
  return { azure, slate };
}

/** Crisp jagged multi-lobe electric-cyan central splash burst (Beat 3). */
function drawCyanSplash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#14c8ff";

  const spikes = 28;
  ctx.beginPath();
  for (let i = 0; i <= spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const jagged =
      0.86 +
      0.22 * Math.sin(a * 5 + 0.6) +
      0.14 * Math.cos(a * 9 - progress * 2.1) +
      (i % 4 === 0 ? 0.18 : 0);
    const r = radius * jagged;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.94;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Sharp negative white crescent cutout accents inside splash for P3R graphic punch
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.beginPath();
  ctx.ellipse(-radius * 0.18, -radius * 0.72, radius * 0.18, radius * 0.08, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(radius * 0.65, -radius * 0.42, radius * 0.12, radius * 0.06, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Scattered splash droplets orbiting burst edge
  ctx.fillStyle = "#14c8ff";
  const drops = [
    [-1.12, -0.42, 0.09],
    [-0.95, 0.58, 0.11],
    [0.98, -0.62, 0.08],
    [1.16, 0.28, 0.1],
    [0.34, -1.16, 0.07],
    [-0.22, 1.12, 0.08],
  ];
  for (const [dx, dy, dr] of drops) {
    ctx.beginPath();
    ctx.arc(dx * radius * (0.9 + progress * 0.15), dy * radius * (0.9 + progress * 0.15), radius * dr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Giant edge-cropped ultra-bold geometric sans background blocks. */
function drawGiantLetters(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  driftPx: number
) {
  const fontSize = Math.round(Math.max(h * 0.46, w * 0.23));
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `900 ${fontSize}px ${SANS_DISPLAY_FONT}`;
  ctx.textBaseline = "alphabetic";

  // Top row cropped generously off left/right edges
  ctx.textAlign = "left";
  ctx.fillText("MAKI", -w * 0.06 + driftPx, h * 0.47);

  // Bottom row drifting gently in opposite direction
  ctx.textAlign = "right";
  ctx.fillText("SNOW", w * 1.07 - driftPx * 1.15, h * 0.99);
  ctx.restore();
}

/** Top-right italic serif credit + hairline extending off-screen (Beats 3 & 4). */
function drawTopRightCredit(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.01) return;
  const isMobile = w < 640;
  const padX = isMobile ? 22 : 56;
  const y = Math.max(46, h * 0.115);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `italic 600 ${isMobile ? 16 : 22}px ${SERIF_FONT}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText("Maki Cat", w - padX - 8, y - 5);

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w - padX - (isMobile ? 120 : 190), y);
  ctx.lineTo(w, y);
  ctx.stroke();
  ctx.restore();
}

/** Persistent two-column Hypergryph x P3R editorial serif lockup. */
function drawEditorialLockup(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  blurOffsetPx: number,
  alpha: number,
  stretchX = 1
) {
  if (alpha <= 0.01) return;
  const isMobile = w < 640;
  const leftSize = Math.round(isMobile ? Math.max(15, w * 0.044) : Math.max(22, Math.min(34, w * 0.025)));
  const rightSize = Math.round(isMobile ? Math.max(28, w * 0.088) : Math.max(44, Math.min(82, w * 0.058)));

  const leftX = isMobile ? w * 0.08 : w * 0.17;
  const rightX = isMobile ? w * 0.56 : w * 0.59;
  const midY = h * 0.5;

  const drawPass = (ox: number, a: number) => {
    ctx.save();
    ctx.globalAlpha = alpha * a;
    ctx.fillStyle = color;

    // Left: "Changing Track..."
    ctx.font = `500 ${leftSize}px ${SERIF_FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Changing Track...", leftX + ox, midY);

    // Right: Two-line "Maki Cat" / "lune de neige"
    ctx.save();
    ctx.translate(rightX + ox, midY);
    if (stretchX !== 1) ctx.scale(stretchX, 1);
    ctx.font = `500 ${rightSize}px ${SERIF_FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Maki Cat", 0, -rightSize * 0.54);
    ctx.fillText("lune de neige", 0, rightSize * 0.52);
    ctx.restore();

    ctx.restore();
  };

  if (blurOffsetPx > 0.8) {
    drawPass(-blurOffsetPx, 0.24);
    drawPass(-blurOffsetPx * 0.45, 0.38);
    drawPass(blurOffsetPx * 0.45, 0.38);
    drawPass(blurOffsetPx, 0.24);
  }
  drawPass(0, 1);
}

/** Stacked 5 organic liquid orbs / glass refraction bubbles (Beats 1 & 2). */
function drawVerticalOrbs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  mode: "solid" | "bubble"
) {
  const cx = w * 0.5;
  const base = Math.max(20, Math.min(44, Math.min(w, h) * 0.056));
  const orbs = [
    { y: 0.16, rx: 0.72, ry: 0.64, seed: 0.4, type: "cyan" as const },
    { y: 0.34, rx: 0.38, ry: 0.28, seed: 1.9, type: "cyan" as const },
    { y: 0.44, rx: 0.92, ry: 0.98, seed: 3.1, type: "split" as const },
    { y: 0.71, rx: 1.24, ry: 1.18, seed: 4.7, type: "ring" as const },
    { y: 0.92, rx: 0.88, ry: 0.84, seed: 5.9, type: "split" as const },
  ];

  for (const o of orbs) {
    const ox = cx + Math.sin(timeSec * 2.1 + o.seed) * 4;
    const oy = h * o.y + Math.cos(timeSec * 1.7 + o.seed) * 5;
    const rx = base * o.rx;
    const ry = base * o.ry;

    if (mode === "solid") {
      ctx.save();
      traceOrganicBlob(ctx, ox, oy, rx, ry, timeSec * 2.2, 0.16, o.seed);
      if (o.type === "cyan") {
        ctx.fillStyle = "#00d8ff";
        ctx.fill();
      } else if (o.type === "split") {
        ctx.clip();
        ctx.fillStyle = "#00d8ff";
        ctx.fillRect(ox - rx * 1.5, oy - ry * 1.5, rx * 3, ry * 3);
        ctx.fillStyle = "#eef6ff";
        ctx.beginPath();
        ctx.ellipse(ox + rx * 0.36, oy + ry * 0.12, rx * 0.9, ry * 1.15, 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Hollow pearlescent white ring orb
        ctx.fillStyle = "#eaeef2";
        ctx.fill();
        ctx.fillStyle = "#0b0b0d";
        traceOrganicBlob(ctx, ox - rx * 0.08, oy + ry * 0.04, rx * 0.42, ry * 0.46, timeSec * 2.6, 0.2, o.seed + 2.2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Translucent glass refraction bubble mode over cobalt flood
      ctx.save();
      traceOrganicBlob(ctx, ox, oy, rx, ry, timeSec * 2.2, 0.14, o.seed);
      const bGrad = ctx.createRadialGradient(ox - rx * 0.3, oy - ry * 0.3, rx * 0.1, ox, oy, rx * 1.2);
      bGrad.addColorStop(0, "rgba(180, 238, 255, 0.34)");
      bGrad.addColorStop(0.65, "rgba(38, 168, 255, 0.14)");
      bGrad.addColorStop(1, "rgba(255, 255, 255, 0.45)");
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 235, 255, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Specular crescent highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ox, oy, Math.min(rx, ry) * 0.62, -Math.PI * 0.82, -Math.PI * 0.38);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** Iconic matte charcoal-black moon disc with acid-lime green crescent cutout (Beat 6). */
function drawEclipseDisc(
  ctx: CanvasRenderingContext2D,
  moonCanvas: HTMLCanvasElement,
  moonCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  if (radius <= 2) return;
  const dim = Math.ceil(radius * 2.2);
  if (moonCanvas.width !== dim || moonCanvas.height !== dim) {
    moonCanvas.width = Math.max(4, dim);
    moonCanvas.height = Math.max(4, dim);
  }
  const mx = moonCanvas.width * 0.5;
  const my = moonCanvas.height * 0.5;
  moonCtx.clearRect(0, 0, moonCanvas.width, moonCanvas.height);

  // Outer vivid acid-lime crescent disc
  moonCtx.fillStyle = "#84dc00";
  moonCtx.beginPath();
  moonCtx.arc(mx, my, radius * 0.72, 0, Math.PI * 2);
  moonCtx.fill();

  // Subtractive bite on upper-right carving the iconic P3R crescent
  moonCtx.save();
  moonCtx.globalCompositeOperation = "destination-out";
  moonCtx.beginPath();
  moonCtx.arc(mx + radius * 0.68, my - radius * 0.14, radius * 0.54, 0, Math.PI * 2);
  moonCtx.fill();
  moonCtx.restore();

  // Draw matte charcoal-black backing disc onto main canvas, then stamp crescent
  ctx.save();
  ctx.fillStyle = "#161210";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(moonCanvas, cx - mx, cy - my);
  ctx.restore();
}

export function EntranceSplash() {
  const [visible, setVisible] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [runId, setRunId] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skipStartRef = useRef<number | null>(null);
  const silhouettesRef = useRef<SilhouettePack | null>(null);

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

  // Preload & extract crisp Maki two-tone anime silhouettes for Beats 4 & 5
  useEffect(() => {
    if (!visible) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        silhouettesRef.current = buildMakiSilhouettes(img);
      } catch {
        silhouettesRef.current = null;
      }
    };
    img.src = "/images/maki-avatar-lineart.png";
  }, [visible]);

  // Replay anytime from Navbar Explore menu or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      skipStartRef.current = null;
      setUnlocked(false);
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
    setUnlocked(true);
  };

  // Lock scroll during active beats; unlock immediately once final reveal wipe begins
  useEffect(() => {
    if (!visible || unlocked) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, unlocked]);

  // Escape key skips cleanly anytime while visible
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        triggerSkip();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible]);

  // Main 60fps Hypergryph x P3R "Sur le lac" Canvas Engine
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Dedicated offscreen canvases for clean crescent masking & final diagonal reveal wipe
    const moonCanvas = document.createElement("canvas");
    const moonCtx = moonCanvas.getContext("2d");
    const stageCanvas = document.createElement("canvas");
    const stageCtx = stageCanvas.getContext("2d");
    if (!moonCtx || !stageCtx) return;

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

      stageCanvas.width = Math.max(1, width);
      stageCanvas.height = Math.max(1, height);
    };
    resize();
    window.addEventListener("resize", resize);

    const startTime = performance.now();
    let rafId = 0;
    let hasUnlocked = false;

    /** Render fallback bold silhouette if lineart image hasn't decoded yet. */
    const drawFallbackSilhouette = (
      target: CanvasRenderingContext2D,
      w: number,
      h: number,
      fill: string
    ) => {
      target.save();
      target.fillStyle = fill;
      target.beginPath();
      target.arc(w * 0.44, h * 0.34, Math.min(w, h) * 0.14, 0, Math.PI * 2);
      target.fill();
      target.beginPath();
      target.moveTo(w * 0.24, h);
      target.lineTo(w * 0.34, h * 0.48);
      target.lineTo(w * 0.62, h * 0.46);
      target.lineTo(w * 0.72, h);
      target.closePath();
      target.fill();
      target.restore();
    };

    const drawBeat6Scene = (
      target: CanvasRenderingContext2D,
      localT: number,
      exitP: number
    ) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);

      // Vibrant cobalt-azure gradient
      const bg = target.createLinearGradient(0, 0, width * 0.3, height);
      bg.addColorStop(0, "#0a72ec");
      bg.addColorStop(0.55, "#1090ff");
      bg.addColorStop(1, "#18adff");
      target.fillStyle = bg;
      target.fillRect(0, 0, width, height);

      // Subtle architectural line accent sweeping across right background
      const growP = easeOutExpo(localT / 440);
      const discX = lerp(cx, width * 0.14, exitP);
      const discY = lerp(cy, height * 0.14, exitP);
      const discR = lerp(14, minDim * 0.35, growP) * lerp(1, 0.42, exitP);

      // Pale cyan volumetric light beam (~25 deg) shooting behind disc toward upper-right
      if (growP > 0.15) {
        target.save();
        target.translate(discX, discY);
        target.rotate((-24 * Math.PI) / 180);
        const beamAlpha = clamp01((growP - 0.15) / 0.5) * (1 - exitP * 0.8);
        const beamGrad = target.createLinearGradient(0, 0, width * 0.9, 0);
        beamGrad.addColorStop(0, `rgba(110, 224, 255, ${(0.88 * beamAlpha).toFixed(3)})`);
        beamGrad.addColorStop(0.55, `rgba(182, 240, 255, ${(0.52 * beamAlpha).toFixed(3)})`);
        beamGrad.addColorStop(1, "rgba(182, 240, 255, 0)");
        target.fillStyle = beamGrad;
        target.beginPath();
        target.moveTo(0, -discR * 0.22);
        target.lineTo(width * 0.92, -discR * 0.62);
        target.lineTo(width * 0.92, discR * 0.5);
        target.lineTo(0, discR * 0.22);
        target.closePath();
        target.fill();
        target.restore();
      }

      // Exploding matte-black disc + vivid acid-lime green crescent moon
      drawEclipseDisc(target, moonCanvas, moonCtx, discX, discY, discR);

      // Editorial serif gleaming pure white across the moon disc
      drawEditorialLockup(target, width, height, "#ffffff", (1 - growP) * 14, 1 - exitP * 1.3);
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const timeSec = elapsed * 0.001;

      // Fast clean Escape / SKIP fade-out
      let skipAlpha = 1;
      if (skipStartRef.current !== null) {
        const skipElapsed = now - skipStartRef.current;
        if (skipElapsed >= SKIP_FADE_MS) {
          setVisible(false);
          return;
        }
        skipAlpha = 1 - easeOutCubic(skipElapsed / SKIP_FADE_MS);
      }

      if (elapsed >= T_BEAT6_HOLD && !hasUnlocked) {
        hasUnlocked = true;
        markSessionSeen();
        setUnlocked(true);
      }

      if (elapsed >= T_TOTAL) {
        markSessionSeen();
        setVisible(false);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalAlpha = skipAlpha;

      // ================================================================
      // BEAT 1 (0 -> 680ms): Black Void + Vertical Liquid Orbs + Cyan Serif
      // ================================================================
      if (elapsed < T_BEAT1_END) {
        ctx.fillStyle = "#0b0b0d";
        ctx.fillRect(0, 0, width, height);

        drawVerticalOrbs(ctx, width, height, timeSec, "solid");

        const focusP = easeOutExpo(elapsed / 360);
        drawEditorialLockup(ctx, width, height, "#00c8ff", (1 - focusP) * 26, clamp01(focusP * 1.25));
      }

      // ================================================================
      // BEAT 2 (680 -> 1220ms): Cobalt Liquid Flood + Refraction Bubbles
      // ================================================================
      else if (elapsed < T_BEAT2_END) {
        const localT = elapsed - T_BEAT1_END;
        const floodP = easeOutExpo(localT / 380);

        // Underlying void sliver at top-left
        ctx.fillStyle = "#0b0b0d";
        ctx.fillRect(0, 0, width, height);

        // Cobalt-blue (#1D48FF) curved wave surging upward/diagonally
        ctx.save();
        ctx.fillStyle = "#1d48ff";
        ctx.beginPath();
        const topLeftY = lerp(height * 0.78, -height * 0.14, floodP);
        const topRightY = lerp(height * 0.42, -height * 0.25, floodP);
        ctx.moveTo(0, height);
        ctx.lineTo(0, topLeftY);
        ctx.quadraticCurveTo(width * 0.42, topLeftY - height * 0.08 * (1 - floodP * 0.5), width, topRightY);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawVerticalOrbs(ctx, width, height, timeSec, "bubble");
        drawEditorialLockup(ctx, width, height, "#ffffff", (1 - floodP) * 8, 1);
      }

      // ================================================================
      // BEAT 3 (1220 -> 1840ms): Cyan-Azure + Giant White Sans + Splash
      // ================================================================
      else if (elapsed < T_BEAT3_END) {
        const localT = elapsed - T_BEAT2_END;
        const burstP = easeOutExpo(localT / 420);

        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, "#3ec6ff");
        grad.addColorStop(0.55, "#1ea6ff");
        grad.addColorStop(1, "#0a84ff");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        drawGiantLetters(ctx, width, height, "#ffffff", lerp(-34, 24, localT / (T_BEAT3_END - T_BEAT2_END)));

        // Central jagged electric-cyan liquid splash
        drawCyanSplash(
          ctx,
          width * 0.48,
          height * 0.47,
          Math.min(width, height) * (0.24 + 0.14 * burstP),
          burstP
        );

        // Razor-thin 1px dark-navy ring outline near center-right
        ctx.save();
        ctx.strokeStyle = "rgba(8, 18, 38, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(width * 0.64, height * 0.62, Math.min(width, height) * 0.082, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawTopRightCredit(ctx, width, height, "#081226", clamp01(burstP * 1.4));
        drawEditorialLockup(ctx, width, height, "#05080d", (1 - burstP) * 10, 1);
      }

      // ================================================================
      // BEAT 4A (1840 -> 2020ms): High-Key White Flash + Jagged Cyan Wave
      // ================================================================
      else if (elapsed < T_FLASH_END) {
        const localT = elapsed - T_BEAT3_END;
        const wp = easeOutExpo(localT / 180);

        ctx.fillStyle = "#f6f8fa";
        ctx.fillRect(0, 0, width, height);

        // Stark dark graphic bars entering lower-left
        ctx.fillStyle = "#0b0f17";
        ctx.fillRect(width * 0.04, height * 0.72, 18, height * 0.28);
        ctx.beginPath();
        ctx.arc(width * 0.28, height * 0.94, Math.min(width, height) * 0.09, 0, Math.PI * 2);
        ctx.fill();

        // Steep jagged electric-cyan diagonal wave rising from lower-right
        ctx.save();
        ctx.fillStyle = "#14aeff";
        ctx.beginPath();
        ctx.moveTo(width * lerp(0.55, 0.3, wp), height);
        ctx.lineTo(width * lerp(0.62, 0.38, wp), height * 0.56);
        ctx.lineTo(width, height * lerp(0.52, 0.3, wp));
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawTopRightCredit(ctx, width, height, "#0b1220", 1);
        drawEditorialLockup(ctx, width, height, "#05080d", 0, 1);
      }

      // ================================================================
      // BEAT 4B (2020 -> 2380ms): Positive White Ground + Maki Silhouette
      // ================================================================
      else if (elapsed < T_BEAT4_END) {
        const localT = elapsed - T_FLASH_END;
        const slideP = easeOutExpo(localT / 320);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);

        drawGiantLetters(ctx, width, height, "#00d0ff", lerp(10, 38, slideP));

        // Layered Maki two-tone azure/cobalt graphic silhouette
        const pack = silhouettesRef.current;
        if (pack) {
          const silH = height * 0.92;
          ctx.drawImage(pack.azure, width * 0.22 - (1 - slideP) * 24, height * 0.08, silH, silH);
        } else {
          drawFallbackSilhouette(ctx, width, height, "#0e84ff");
        }

        // Dynamic diagonal accent slash sweeping across right
        ctx.save();
        ctx.strokeStyle = "#0e84ff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(width * 0.54, height * 0.78);
        ctx.lineTo(width * 1.02, height * 0.32);
        ctx.stroke();
        ctx.restore();

        // Thin floating circle outline left
        ctx.strokeStyle = "rgba(8, 18, 38, 0.68)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(width * 0.1, height * 0.32, Math.min(width, height) * 0.048, 0, Math.PI * 2);
        ctx.stroke();

        drawEditorialLockup(ctx, width, height, "#05080d", 0, 1);

        // Subtle italicized cyan roster bar along bottom edge
        const isMobile = width < 640;
        ctx.save();
        ctx.fillStyle = "#0099ff";
        ctx.font = `italic 600 ${isMobile ? 10 : 13}px ${SERIF_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        const items = ["Snowfield", "Articles", "Moments", "Gallery", "Music", "ACG"];
        items.forEach((label, idx) => {
          const x = width * ((idx + 0.5) / items.length);
          ctx.fillText(label, x, height - (isMobile ? 14 : 22));
        });
        ctx.restore();
      }

      // ================================================================
      // BEAT 5A (2380 -> 2540ms): Strobe Dark-Mode Inversion
      // ================================================================
      else if (elapsed < T_STROBE_END) {
        ctx.fillStyle = "#050507";
        ctx.fillRect(0, 0, width, height);

        drawGiantLetters(ctx, width, height, "#223eff", 44);

        const pack = silhouettesRef.current;
        if (pack) {
          const silH = height * 0.96;
          ctx.drawImage(pack.slate, width * 0.2, height * 0.06, silH, silH);
        } else {
          drawFallbackSilhouette(ctx, width, height, "#4b4e54");
        }

        // Sharp cyan diagonal wedge entering bottom-left
        ctx.fillStyle = "#18a8ff";
        ctx.beginPath();
        ctx.moveTo(0, height * 0.55);
        ctx.lineTo(width * 0.16, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        drawEditorialLockup(ctx, width, height, "#2e5bff", 0, 1);
      }

      // ================================================================
      // BEAT 5B (2540 -> 2720ms): Steep Two-Tone Diagonal Wipe + Seed Dot
      // ================================================================
      else if (elapsed < T_BEAT5_END) {
        const localT = elapsed - T_STROBE_END;
        const wipeP = easeOutExpo(localT / 160);

        // Underlying dark frame peeking briefly on right
        ctx.fillStyle = "#050507";
        ctx.fillRect(0, 0, width, height);
        drawGiantLetters(ctx, width, height, "#223eff", 48);

        // Two-tone steep (~78 deg) diagonal curtain sweeping across screen
        const edgeX = lerp(width * 0.12, width * 1.15, wipeP);
        const midX = edgeX * 0.62;

        // Right cobalt panel
        ctx.fillStyle = "#127be8";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(edgeX - width * 0.08, 0);
        ctx.lineTo(edgeX + width * 0.08, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        // Left bright cyan panel
        ctx.fillStyle = "#35b8ff";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(midX - width * 0.07, 0);
        ctx.lineTo(midX + width * 0.07, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        // Central pitch-black circular seed dot (precursor to Beat 6 moon explosion!)
        ctx.fillStyle = "#0a0a0c";
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, 14 + wipeP * 6, 0, Math.PI * 2);
        ctx.fill();

        // Crisp white left serif + motion-stretched dark right serif
        const isMobile = width < 640;
        const leftSize = Math.round(isMobile ? Math.max(15, wSafe(width) * 0.044) : Math.max(22, Math.min(34, width * 0.025)));
        const rightSize = Math.round(isMobile ? Math.max(28, width * 0.088) : Math.max(44, Math.min(82, width * 0.058)));

        ctx.font = `500 ${leftSize}px ${SERIF_FONT}`;
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("Changing Track...", isMobile ? width * 0.08 : width * 0.17, height * 0.5);

        ctx.save();
        ctx.translate(isMobile ? width * 0.56 : width * 0.59, height * 0.5);
        ctx.scale(1.06, 1);
        ctx.font = `500 ${rightSize}px ${SERIF_FONT}`;
        ctx.fillStyle = "#06101f";
        ctx.globalAlpha = 0.82;
        ctx.fillText("Maki Cat", 0, -rightSize * 0.54);
        ctx.fillText("lune de neige", 0, rightSize * 0.52);
        ctx.restore();
      }

      // ================================================================
      // BEAT 6 (2720 -> 3850ms): Moon Disc Explosion -> Diagonal Reveal Wipe
      // ================================================================
      else {
        const localT = elapsed - T_BEAT5_END;
        const isExit = elapsed >= T_BEAT6_HOLD;
        const exitP = isExit
          ? easeInOutQuart((elapsed - T_BEAT6_HOLD) / (T_TOTAL - T_BEAT6_HOLD))
          : 0;

        stageCtx.clearRect(0, 0, width, height);
        stageCtx.save();
        drawBeat6Scene(stageCtx, localT, exitP);
        stageCtx.restore();

        // Steep diagonal slice reveal opening smoothly to unveil live homepage
        if (exitP > 0.01) {
          stageCtx.save();
          stageCtx.globalCompositeOperation = "destination-out";
          const cutX = lerp(-width * 0.35, width * 1.38, exitP);
          stageCtx.beginPath();
          stageCtx.moveTo(-width * 0.4, 0);
          stageCtx.lineTo(cutX + width * 0.18, 0);
          stageCtx.lineTo(cutX - width * 0.18, height);
          stageCtx.lineTo(-width * 0.4, height);
          stageCtx.closePath();
          stageCtx.fillStyle = "rgba(0, 0, 0, 1)";
          stageCtx.fill();
          stageCtx.restore();
        }

        ctx.drawImage(stageCanvas, 0, 0, width, height);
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
      aria-label={`正在进入 ${siteConfig.name}，月行水上风格开场动画`}
      className={`fixed inset-0 z-[100] select-none overflow-hidden ${
        unlocked ? "pointer-events-none" : ""
      }`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none block h-full w-full"
      />

      <button
        type="button"
        onClick={triggerSkip}
        className={`fixed right-5 top-5 z-[101] rounded-full border border-white/35 bg-slate-950/55 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.16em] text-white backdrop-blur-md transition hover:border-cyan-300/80 hover:bg-slate-950/80 sm:right-7 sm:top-6 ${
          unlocked ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        SKIP [ESC]
      </button>
    </div>
  );
}

function wSafe(w: number): number {
  return w > 0 ? w : 390;
}
