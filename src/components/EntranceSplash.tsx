"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { useBackground } from "./BackgroundProvider";

const SESSION_KEY = "yukilog-entrance-seen";

// Hypergryph x P3R "Sur le lac / lune de neige" Refined Timeline (ms)
const T_BEAT1_END = 680; // Midnight obsidian void + flowing liquid-ice orbs + cyan serif
const T_BEAT2_END = 1220; // Deep cobalt-ice liquid surge + glossy glass bubbles + white serif
const T_BEAT3_END = 1840; // Azure-ice gradient + giant MAKI/SNOW + smooth Bezier fluid burst & crystals
const T_FLASH_END = 2020; // Porcelain-white flash + jagged smooth-crested cyan diagonal wave
const T_BEAT4_END = 2380; // Oblique active-wallpaper showcase + ice-crystal compass + legible roster
const T_STROBE_END = 2550; // Chromatic strobe dark inversion (cyan/sakura split)
const T_BEAT5_END = 2740; // Steep two-tone diagonal wipe + obsidian seed dot
const T_BEAT6_HOLD = 3260; // Midnight eclipse + ice-aurora crescent + astrolabe ring + light beam
const T_TOTAL = 3900; // Steep prismatic diagonal slice unveils live homepage cleanly
const SKIP_FADE_MS = 240;

const SERIF_FONT =
  '"Playfair Display", "Didot", "Bodoni MT", "Georgia", "Times New Roman", "Songti SC", serif';
const SANS_DISPLAY_FONT =
  '"Inter", "Montserrat", "Helvetica Neue", "Arial Black", system-ui, sans-serif';
const MONO_FONT =
  '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace';

interface AmbientSnow {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  tint: "white" | "ice" | "sakura";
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

/** Organic smooth metaball contour using low-order Fourier harmonics. */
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
  const pts = 40;
  const coords: Array<[number, number]> = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const mod =
      1 +
      wobble *
        (0.5 * Math.sin(a * 2 + phase + seed) +
          0.32 * Math.cos(a * 3 - phase * 1.1 + seed * 1.7) +
          0.16 * Math.sin(a * 5 + phase * 0.65 - seed * 0.8));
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

/** Subtle architectural corner registration marks (`+`) & edge telemetry. */
function drawCornerRegistration(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.01) return;
  const pad = w < 640 ? 16 : 26;
  const arm = 6;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;

  const corners = [
    [pad, pad],
    [w - pad, pad],
    [pad, h - pad],
    [w - pad, h - pad],
  ];
  ctx.beginPath();
  for (const [cx, cy] of corners) {
    ctx.moveTo(cx - arm, cy);
    ctx.lineTo(cx + arm, cy);
    ctx.moveTo(cx, cy - arm);
    ctx.lineTo(cx, cy + arm);
  }
  ctx.stroke();

  ctx.font = `600 9.5px ${MONO_FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("35°41'N · BLUE HOUR", pad + 14, pad);

  ctx.textAlign = "left";
  ctx.fillText("SNOWFIELD ARCHIVE // 60FPS", pad + 14, h - pad);
  ctx.restore();
}

/** Draw image cover-fitted into current clip box at full native resolution. */
function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focusY = 0.28
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (!iw || !ih) return;
  const imgRatio = iw / ih;
  const boxRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (imgRatio > boxRatio) {
    sw = ih * boxRatio;
    sx = (iw - sw) * 0.5;
  } else {
    sh = iw / boxRatio;
    sy = (ih - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/** Crisp 6-pointed vector ice-crystal compass / snowflake reticle (Beat 4). */
function drawIceCrystalCompass(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  color: string,
  accent: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Outer fine reticle ring
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dashed orbital ring
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 6 crisp symmetric crystal spines + chevron barbs
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.16);
    ctx.lineTo(0, -radius * 1.18);
    // Upper chevron
    ctx.moveTo(-radius * 0.16, -radius * 0.64);
    ctx.lineTo(0, -radius * 0.8);
    ctx.lineTo(radius * 0.16, -radius * 0.64);
    // Mid chevron
    ctx.moveTo(-radius * 0.22, -radius * 0.36);
    ctx.lineTo(0, -radius * 0.52);
    ctx.lineTo(radius * 0.22, -radius * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  // Faceted center crystal diamond
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.15);
  ctx.lineTo(radius * 0.11, 0);
  ctx.lineTo(0, radius * 0.15);
  ctx.lineTo(-radius * 0.11, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/** Crisp four-point star / faceted crystal diamond. */
function drawCrystalDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  fill: string,
  stroke?: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.35);
  ctx.lineTo(size * 0.62, 0);
  ctx.lineTo(0, size * 1.35);
  ctx.lineTo(-size * 0.62, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

/** Smooth quadratic-Bezier fluid splash ribbons & faceted ice-crystal burst (Beat 3). */
function drawFluidCrystalBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer translucent cyan-ice fluid wave halo
  ctx.save();
  ctx.fillStyle = "rgba(34, 211, 238, 0.32)";
  traceOrganicBlob(ctx, 0, 0, radius * 1.18, radius * 1.05, progress * 1.8, 0.24, 1.3);
  ctx.fill();
  ctx.restore();

  // Smooth multi-lobe main electric-cyan splash
  ctx.save();
  const sGrad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.2, radius * 0.1, 0, 0, radius * 1.15);
  sGrad.addColorStop(0, "#38e8ff");
  sGrad.addColorStop(0.62, "#0ea5e9");
  sGrad.addColorStop(1, "#0284c7");
  ctx.fillStyle = sGrad;
  traceOrganicBlob(ctx, 0, 0, radius * 0.94, radius * 0.88, -progress * 1.4, 0.28, 3.7);
  ctx.fill();
  ctx.restore();

  // Sweeping calligraphic water ribbon arcs orbiting center
  const ribbons = [
    { start: -2.4, end: -0.6, r: 1.08, w: 7, color: "rgba(255, 255, 255, 0.86)" },
    { start: 0.35, end: 2.05, r: 1.16, w: 5, color: "rgba(186, 230, 253, 0.9)" },
    { start: 2.45, end: 3.45, r: 1.24, w: 3.5, color: "rgba(244, 114, 182, 0.72)" },
  ];
  ctx.lineCap = "round";
  for (const rb of ribbons) {
    ctx.strokeStyle = rb.color;
    ctx.lineWidth = rb.w * (0.4 + 0.6 * progress);
    ctx.beginPath();
    ctx.arc(0, 0, radius * rb.r, rb.start + progress * 0.28, rb.end + progress * 0.28);
    ctx.stroke();
  }

  // Faceted vector ice-crystal diamonds erupting cleanly outward
  const crystals = [
    { ang: -2.15, dist: 1.22, size: 15, fill: "#ffffff", stroke: "#38bdf8" },
    { ang: -0.85, dist: 1.28, size: 12, fill: "#bae6fd", stroke: "#ffffff" },
    { ang: 0.42, dist: 1.32, size: 16, fill: "#ffffff", stroke: "#0ea5e9" },
    { ang: 1.88, dist: 1.24, size: 11, fill: "#f9a8d4", stroke: "#ffffff" },
    { ang: 2.9, dist: 1.18, size: 13, fill: "#e0f2fe", stroke: "#38bdf8" },
    { ang: -0.15, dist: 0.98, size: 9, fill: "#f9a8d4", stroke: undefined },
  ];
  for (const c of crystals) {
    const d = radius * c.dist * (0.68 + 0.32 * progress);
    drawCrystalDiamond(
      ctx,
      Math.cos(c.ang) * d,
      Math.sin(c.ang) * d,
      c.size * (0.65 + 0.35 * progress),
      c.ang + Math.PI * 0.5,
      c.fill,
      c.stroke
    );
  }

  // Crisp flying water droplets
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  const drops = [
    [-1.36, -0.58, 5],
    [-1.12, 0.84, 7],
    [1.18, -0.88, 6],
    [1.42, 0.46, 5.5],
    [0.24, -1.42, 4.5],
    [-0.36, 1.38, 6],
  ];
  for (const [dx, dy, dr] of drops) {
    ctx.beginPath();
    ctx.arc(dx * radius * (0.76 + 0.24 * progress), dy * radius * (0.76 + 0.24 * progress), dr, 0, Math.PI * 2);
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
  const fontSize = Math.round(Math.max(h * 0.44, w * 0.22));
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `900 ${fontSize}px ${SANS_DISPLAY_FONT}`;
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "left";
  ctx.fillText("MAKI", -w * 0.05 + driftPx, h * 0.46);

  ctx.textAlign = "right";
  ctx.fillText("SNOW", w * 1.06 - driftPx * 1.15, h * 0.97);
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
  const y = Math.max(52, h * 0.12);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `italic 600 ${isMobile ? 16 : 21}px ${SERIF_FONT}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText("Maki Cat", w - padX - 8, y - 5);

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(w - padX - (isMobile ? 116 : 184), y);
  ctx.lineTo(w, y);
  ctx.stroke();
  ctx.restore();
}

/** Persistent two-column Hypergryph editorial serif lockup with optional chromatic split & micro-caption. */
function drawEditorialLockup(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  blurOffsetPx: number,
  alpha: number,
  opts?: {
    showOverline?: boolean;
    overlineColor?: string;
    showSubJp?: boolean;
    subColor?: string;
    leftOffset?: number;
    rightOffset?: number;
    chromaticSplit?: number;
    sakuraDot?: boolean;
  }
) {
  if (alpha <= 0.01) return;
  const isMobile = w < 640;
  const leftSize = Math.round(isMobile ? Math.max(14, w * 0.042) : Math.max(21, Math.min(31, w * 0.023)));
  const rightSize = Math.round(isMobile ? Math.max(26, w * 0.082) : Math.max(42, Math.min(74, w * 0.052)));

  const leftX = (isMobile ? w * 0.07 : w * 0.145) + (opts?.leftOffset ?? 0);
  const rightX = (isMobile ? w * 0.54 : w * 0.6) + (opts?.rightOffset ?? 0);
  const midY = h * 0.5;

  const drawPass = (ox: number, passColor: string, a: number) => {
    ctx.save();
    ctx.globalAlpha = alpha * a;
    ctx.fillStyle = passColor;

    // Left: "Changing Track..."
    ctx.font = `500 ${leftSize}px ${SERIF_FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Changing Track...", leftX + ox, midY);

    // Right: Two-line "Maki Cat" / "lune de neige"
    ctx.font = `500 ${rightSize}px ${SERIF_FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Maki Cat", rightX + ox, midY - rightSize * 0.52);
    ctx.fillText("lune de neige", rightX + ox, midY + rightSize * 0.5);

    ctx.restore();
  };

  // Optional crisp cyan/sakura chromatic split on Beat 5 strobe
  if (opts?.chromaticSplit && opts.chromaticSplit > 0) {
    drawPass(-opts.chromaticSplit, "#38bdf8", 0.9);
    drawPass(opts.chromaticSplit, "#f472b6", 0.85);
  }

  if (blurOffsetPx > 0.8) {
    drawPass(-blurOffsetPx, color, 0.22);
    drawPass(-blurOffsetPx * 0.45, color, 0.36);
    drawPass(blurOffsetPx * 0.45, color, 0.36);
    drawPass(blurOffsetPx, color, 0.22);
  }
  drawPass(0, color, 1);

  // Subtle decorative details (no clutter, high editorial craft)
  ctx.save();
  ctx.globalAlpha = alpha;
  if (opts?.showOverline) {
    ctx.font = `600 ${isMobile ? 8.5 : 10}px ${MONO_FONT}`;
    ctx.fillStyle = opts.overlineColor ?? color;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.globalAlpha = alpha * 0.72;
    ctx.fillText("TRACK 01 // SNOWFIELD", leftX, midY - leftSize * 0.95);
    ctx.globalAlpha = alpha;
  }
  if (opts?.sakuraDot) {
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.arc(leftX - 10, midY - leftSize * 0.95 - 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (opts?.showSubJp) {
    ctx.font = `600 ${isMobile ? 11 : 13}px ${SANS_DISPLAY_FONT}`;
    ctx.fillStyle = opts.subColor ?? color;
    ctx.globalAlpha = alpha * 0.82;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("の小破站  ·  WINTER BLUE HOUR", rightX + 2, midY + rightSize * 1.12);
  }
  ctx.restore();
}

/** Stacked 5 organic liquid-ice orbs / glossy glass refraction bubbles (Beats 1 & 2). */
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
    { y: 0.34, rx: 0.36, ry: 0.27, seed: 1.9, type: "cyan" as const },
    { y: 0.45, rx: 0.94, ry: 0.96, seed: 3.1, type: "split" as const },
    { y: 0.71, rx: 1.24, ry: 1.16, seed: 4.7, type: "ring" as const },
    { y: 0.92, rx: 0.86, ry: 0.84, seed: 5.9, type: "split" as const },
  ];

  for (const o of orbs) {
    const ox = cx + Math.sin(timeSec * 2.1 + o.seed) * 4;
    const oy = h * o.y + Math.cos(timeSec * 1.7 + o.seed) * 5 + timeSec * 10;
    const rx = base * o.rx;
    const ry = base * o.ry;

    if (mode === "solid") {
      ctx.save();
      traceOrganicBlob(ctx, ox, oy, rx, ry, timeSec * 2.2, 0.15, o.seed);
      if (o.type === "cyan") {
        const g = ctx.createRadialGradient(ox - rx * 0.25, oy - ry * 0.25, rx * 0.1, ox, oy, rx * 1.2);
        g.addColorStop(0, "#7dd3fc");
        g.addColorStop(1, "#0ea5e9");
        ctx.fillStyle = g;
        ctx.fill();
      } else if (o.type === "split") {
        ctx.clip();
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(ox - rx * 1.5, oy - ry * 1.5, rx * 3, ry * 3);
        ctx.fillStyle = "#f4f9ff";
        ctx.beginPath();
        ctx.ellipse(ox + rx * 0.36, oy + ry * 0.12, rx * 0.9, ry * 1.15, 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Iconic hollow porcelain-white ring orb
        ctx.fillStyle = "#f0f7ff";
        ctx.fill();
        ctx.fillStyle = "#070b14";
        traceOrganicBlob(ctx, ox - rx * 0.08, oy + ry * 0.04, rx * 0.42, ry * 0.45, timeSec * 2.5, 0.18, o.seed + 2.2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Glossy glass refraction water bubble with dual specular reflection
      ctx.save();
      traceOrganicBlob(ctx, ox, oy, rx, ry, timeSec * 2.1, 0.13, o.seed);
      const bGrad = ctx.createRadialGradient(ox - rx * 0.32, oy - ry * 0.34, rx * 0.08, ox, oy, rx * 1.18);
      bGrad.addColorStop(0, "rgba(224, 247, 255, 0.46)");
      bGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
      bGrad.addColorStop(1, "rgba(255, 255, 255, 0.56)");
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(165, 243, 252, 0.92)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Primary curved specular crescent
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(ox, oy, Math.min(rx, ry) * 0.62, -Math.PI * 0.82, -Math.PI * 0.38);
      ctx.stroke();

      // Secondary pinpoint specular dot
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(ox - rx * 0.32, oy + ry * 0.24, Math.max(1.8, rx * 0.075), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/** Midnight-obsidian eclipse disc with ice-white -> cyan-aurora crescent & sakura inner halo (Beat 6). */
function drawAuroraEclipseDisc(
  ctx: CanvasRenderingContext2D,
  moonCanvas: HTMLCanvasElement,
  moonCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number
) {
  if (radius <= 2) return;

  // Delicate rotating 1px orbital winter-clock / astrolabe tick ring outside disc
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const ringR = radius * 1.11;
  ctx.strokeStyle = "rgba(224, 242, 254, 0.42)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();

  const ticks = 48;
  ctx.beginPath();
  for (let i = 0; i < ticks; i++) {
    const ang = (i / ticks) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = ringR - (major ? 6 : 2);
    const r1 = ringR + (major ? 6 : 3);
    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
  }
  ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
  ctx.stroke();

  // Two delicate orbiting crystal nodes
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ringR, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.arc(-ringR, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Matte midnight-obsidian backing disc
  ctx.save();
  ctx.fillStyle = "#090e1a";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();

  // Offscreen ice-white -> cyan-aurora crescent moon with subtractive bite
  const dim = Math.ceil(radius * 2.2);
  if (moonCanvas.width !== dim || moonCanvas.height !== dim) {
    moonCanvas.width = Math.max(4, dim);
    moonCanvas.height = Math.max(4, dim);
  }
  const mx = moonCanvas.width * 0.5;
  const my = moonCanvas.height * 0.5;
  moonCtx.clearRect(0, 0, moonCanvas.width, moonCanvas.height);

  // Outer sakura-tinted atmospheric rim halo behind crescent
  const haloGrad = moonCtx.createRadialGradient(mx, my, radius * 0.55, mx, my, radius * 0.88);
  haloGrad.addColorStop(0, "rgba(244, 114, 182, 0.42)");
  haloGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.25)");
  haloGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
  moonCtx.fillStyle = haloGrad;
  moonCtx.beginPath();
  moonCtx.arc(mx, my, radius * 0.88, 0, Math.PI * 2);
  moonCtx.fill();

  // Ice-white -> cyan-aurora gradient moon body
  const moonGrad = moonCtx.createLinearGradient(
    mx - radius * 0.65,
    my - radius * 0.65,
    mx + radius * 0.55,
    my + radius * 0.65
  );
  moonGrad.addColorStop(0, "#ffffff");
  moonGrad.addColorStop(0.45, "#bae6fd");
  moonGrad.addColorStop(0.85, "#38bdf8");
  moonGrad.addColorStop(1, "#0ea5e9");
  moonCtx.fillStyle = moonGrad;
  moonCtx.beginPath();
  moonCtx.arc(mx, my, radius * 0.72, 0, Math.PI * 2);
  moonCtx.fill();

  // Subtle inner sakura blush along crescent bite edge
  moonCtx.save();
  moonCtx.globalCompositeOperation = "source-atop";
  moonCtx.strokeStyle = "rgba(244, 114, 182, 0.78)";
  moonCtx.lineWidth = Math.max(4, radius * 0.055);
  moonCtx.beginPath();
  moonCtx.arc(mx + radius * 0.64, my - radius * 0.14, radius * 0.56, 0, Math.PI * 2);
  moonCtx.stroke();
  moonCtx.restore();

  // Subtractive bite on upper-right carving the iconic crisp crescent
  moonCtx.save();
  moonCtx.globalCompositeOperation = "destination-out";
  moonCtx.beginPath();
  moonCtx.arc(mx + radius * 0.66, my - radius * 0.14, radius * 0.54, 0, Math.PI * 2);
  moonCtx.fill();
  moonCtx.restore();

  ctx.drawImage(moonCanvas, cx - mx, cy - my);
}

/** Parallel oblique `-18deg` clipped architectural wallpaper showcase windows (Beats 4B & 5A). */
function drawObliqueWallpaperWindows(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  img: HTMLImageElement | null,
  slideP: number,
  mode: "positive" | "strobe"
) {
  const isMobile = w < 640;
  const skew = h * 0.24;
  const centerX = w * 0.45;
  const mainW = isMobile ? w * 0.52 : Math.min(440, w * 0.34);
  const subW = isMobile ? w * 0.16 : Math.min(126, w * 0.1);
  const gap = isMobile ? 14 : 26;

  const panels = [
    { x0: centerX - mainW * 0.5, width: mainW, yShift: (1 - slideP) * 42 },
    { x0: centerX + mainW * 0.5 + gap, width: subW, yShift: -(1 - slideP) * 52 },
  ];

  for (let i = 0; i < panels.length; i++) {
    const p = panels[i];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.x0 + skew * 0.5, -20 + p.yShift);
    ctx.lineTo(p.x0 + p.width + skew * 0.5, -20 + p.yShift);
    ctx.lineTo(p.x0 + p.width - skew * 0.5, h + 20 + p.yShift);
    ctx.lineTo(p.x0 - skew * 0.5, h + 20 + p.yShift);
    ctx.closePath();
    ctx.clip();

    if (img && img.naturalWidth > 0) {
      drawCoverImage(ctx, img, p.x0 - skew * 0.6, 0, p.width + skew * 1.2, h, 0.26);
    } else {
      const fb = ctx.createLinearGradient(p.x0, 0, p.x0 + p.width, h);
      fb.addColorStop(0, mode === "strobe" ? "#0f172a" : "#0ea5e9");
      fb.addColorStop(1, mode === "strobe" ? "#1e3a8a" : "#bae6fd");
      ctx.fillStyle = fb;
      ctx.fillRect(p.x0 - skew, 0, p.width + skew * 2, h);
    }

    // Crisp editorial duotone glaze matching Hypergryph PV poster aesthetic
    if (mode === "positive") {
      const glaze = ctx.createLinearGradient(0, 0, 0, h);
      glaze.addColorStop(0, "rgba(14, 165, 233, 0.34)");
      glaze.addColorStop(0.55, "rgba(56, 189, 248, 0.16)");
      glaze.addColorStop(1, "rgba(12, 74, 110, 0.36)");
      ctx.fillStyle = glaze;
      ctx.fillRect(p.x0 - skew, 0, p.width + skew * 2, h);
    } else {
      // Strobe high-contrast blue-hour monochrome wash
      ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
      ctx.fillRect(p.x0 - skew, 0, p.width + skew * 2, h);
      ctx.fillStyle = i === 0 ? "rgba(37, 99, 235, 0.28)" : "rgba(244, 114, 182, 0.32)";
      ctx.fillRect(p.x0 - skew, 0, p.width + skew * 2, h);
    }
    ctx.restore();

    // Razor hairline border framing each oblique window
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.x0 + skew * 0.5, -20 + p.yShift);
    ctx.lineTo(p.x0 + p.width + skew * 0.5, -20 + p.yShift);
    ctx.lineTo(p.x0 + p.width - skew * 0.5, h + 20 + p.yShift);
    ctx.lineTo(p.x0 - skew * 0.5, h + 20 + p.yShift);
    ctx.closePath();
    ctx.strokeStyle =
      mode === "strobe"
        ? i === 1
          ? "rgba(244, 114, 182, 0.85)"
          : "rgba(56, 189, 248, 0.72)"
        : "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = mode === "strobe" ? 1.8 : 2;
    ctx.stroke();
    ctx.restore();
  }
}

export function EntranceSplash() {
  const { activeRenderUrl } = useBackground();
  const [visible, setVisible] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [runId, setRunId] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skipStartRef = useRef<number | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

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

  // Preload active high-res wallpaper for crisp oblique duotone windows (Beats 4 & 5)
  useEffect(() => {
    if (!visible) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      bgImgRef.current = img;
    };
    img.onerror = () => {
      bgImgRef.current = null;
    };
    img.src = activeRenderUrl || "/images/ice-water-day.jpg";
  }, [visible, activeRenderUrl]);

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

  // Main 60fps Refined Hypergryph x P3R Winter Blue-Hour Canvas Engine
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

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

    const motes: AmbientSnow[] = Array.from({ length: 26 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.4,
      vx: 0.4 + Math.random() * 0.9,
      vy: -0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      tint: i % 5 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    const startTime = performance.now();
    let rafId = 0;
    let hasUnlocked = false;

    const drawBeat6Scene = (
      target: CanvasRenderingContext2D,
      localT: number,
      exitP: number,
      timeSec: number
    ) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);

      // Rich winter blue-hour gradient
      const bg = target.createLinearGradient(0, 0, width * 0.35, height);
      bg.addColorStop(0, "#0b63e5");
      bg.addColorStop(0.55, "#1698ff");
      bg.addColorStop(1, "#38bdf8");
      target.fillStyle = bg;
      target.fillRect(0, 0, width, height);

      const growP = easeOutExpo(localT / 440);
      const discX = lerp(cx, width * 0.14, exitP);
      const discY = lerp(cy, height * 0.14, exitP);
      const discR = lerp(14, minDim * 0.33, growP) * lerp(1, 0.44, exitP);

      // Pale cyan volumetric diagonal light beam (-24 deg) with drifting sparkles
      if (growP > 0.14) {
        target.save();
        target.translate(discX, discY);
        target.rotate((-24 * Math.PI) / 180);
        const beamAlpha = clamp01((growP - 0.14) / 0.5) * (1 - exitP * 0.78);
        const beamGrad = target.createLinearGradient(0, 0, width * 0.88, 0);
        beamGrad.addColorStop(0, `rgba(186, 230, 253, ${(0.82 * beamAlpha).toFixed(3)})`);
        beamGrad.addColorStop(0.5, `rgba(224, 242, 254, ${(0.45 * beamAlpha).toFixed(3)})`);
        beamGrad.addColorStop(1, "rgba(224, 242, 254, 0)");
        target.fillStyle = beamGrad;
        target.beginPath();
        target.moveTo(0, -discR * 0.22);
        target.lineTo(width * 0.9, -discR * 0.62);
        target.lineTo(width * 0.9, discR * 0.48);
        target.lineTo(0, discR * 0.22);
        target.closePath();
        target.fill();
        target.restore();
      }

      // Drifting crystalline snow motes illuminating Beat 6
      for (const m of motes) {
        const mx = (m.x + timeSec * 36 * m.vx) % width;
        const my = (m.y + timeSec * 18 * m.vy + height) % height;
        const shimmer = 0.45 + 0.55 * Math.sin(timeSec * 3.2 + m.phase);
        target.fillStyle =
          m.tint === "sakura"
            ? `rgba(249, 168, 212, ${(shimmer * 0.75 * (1 - exitP)).toFixed(3)})`
            : `rgba(255, 255, 255, ${(shimmer * 0.82 * (1 - exitP)).toFixed(3)})`;
        target.beginPath();
        target.arc(mx, my, m.r, 0, Math.PI * 2);
        target.fill();
      }

      // Exploding midnight-obsidian eclipse disc + ice-aurora crescent + astrolabe ring
      drawAuroraEclipseDisc(target, moonCanvas, moonCtx, discX, discY, discR, timeSec * 0.35);

      // Editorial serif gleaming pure white (safely spaced from disc rim)
      const isMobile = width < 640;
      drawEditorialLockup(target, width, height, "#ffffff", (1 - growP) * 12, 1 - exitP * 1.25, {
        showOverline: true,
        overlineColor: "#bae6fd",
        showSubJp: true,
        subColor: "#e0f2fe",
        sakuraDot: true,
        leftOffset: isMobile ? 0 : -width * 0.04,
        rightOffset: isMobile ? 0 : width * 0.025,
      });

      drawCornerRegistration(target, width, height, "rgba(224, 242, 254, 0.78)", 1 - exitP);
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const timeSec = elapsed * 0.001;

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
      // BEAT 1 (0 -> 680ms): Midnight Obsidian Void + Liquid-Ice Orbs
      // ================================================================
      if (elapsed < T_BEAT1_END) {
        ctx.fillStyle = "#070b14";
        ctx.fillRect(0, 0, width, height);

        // Faint blue-hour radial aura behind center orb stack
        const aura = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          0,
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.45
        );
        aura.addColorStop(0, "rgba(56, 189, 248, 0.14)");
        aura.addColorStop(1, "rgba(7, 11, 20, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);

        drawVerticalOrbs(ctx, width, height, timeSec, "solid");

        const focusP = easeOutExpo(elapsed / 360);
        drawEditorialLockup(ctx, width, height, "#38bdf8", (1 - focusP) * 24, clamp01(focusP * 1.25), {
          showOverline: true,
          overlineColor: "#7dd3fc",
          showSubJp: true,
          subColor: "#bae6fd",
          sakuraDot: true,
        });

        drawCornerRegistration(ctx, width, height, "rgba(186, 230, 253, 0.55)", clamp01(elapsed / 260));
      }

      // ================================================================
      // BEAT 2 (680 -> 1220ms): Cobalt-Ice Liquid Surge + Glass Bubbles
      // ================================================================
      else if (elapsed < T_BEAT2_END) {
        const localT = elapsed - T_BEAT1_END;
        const floodP = easeOutExpo(localT / 380);

        ctx.fillStyle = "#070b14";
        ctx.fillRect(0, 0, width, height);

        const topLeftY = lerp(height * 0.78, -height * 0.15, floodP);
        const topRightY = lerp(height * 0.42, -height * 0.25, floodP);
        const waveGrad = ctx.createLinearGradient(0, height, width, 0);
        waveGrad.addColorStop(0, "#1546f5");
        waveGrad.addColorStop(1, "#1e64ff");

        ctx.save();
        ctx.fillStyle = waveGrad;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, topLeftY);
        ctx.quadraticCurveTo(width * 0.42, topLeftY - height * 0.08 * (1 - floodP * 0.5), width, topRightY);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Crisp glowing ice-white crest rim along leading edge of flood wave
        ctx.strokeStyle = "rgba(186, 230, 253, 0.75)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, topLeftY);
        ctx.quadraticCurveTo(width * 0.42, topLeftY - height * 0.08 * (1 - floodP * 0.5), width, topRightY);
        ctx.stroke();
        ctx.restore();

        drawVerticalOrbs(ctx, width, height, timeSec, "bubble");
        drawEditorialLockup(ctx, width, height, "#ffffff", (1 - floodP) * 7, 1, {
          showOverline: true,
          overlineColor: "#bae6fd",
          showSubJp: true,
          subColor: "#e0f2fe",
          sakuraDot: true,
        });

        drawCornerRegistration(ctx, width, height, "rgba(224, 242, 254, 0.65)", 1);
      }

      // ================================================================
      // BEAT 3 (1220 -> 1840ms): Azure-Ice + Smooth Fluid Burst & Crystals
      // ================================================================
      else if (elapsed < T_BEAT3_END) {
        const localT = elapsed - T_BEAT2_END;
        const burstP = easeOutExpo(localT / 420);

        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, "#38c6ff");
        grad.addColorStop(0.55, "#1ea6ff");
        grad.addColorStop(1, "#0a84ff");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        drawGiantLetters(ctx, width, height, "#ffffff", lerp(-34, 24, localT / (T_BEAT3_END - T_BEAT2_END)));

        drawFluidCrystalBurst(
          ctx,
          width * 0.48,
          height * 0.48,
          Math.min(width, height) * (0.21 + 0.13 * burstP),
          burstP
        );

        // Delicate concentric editorial reticle rings
        ctx.save();
        ctx.strokeStyle = "rgba(6, 13, 31, 0.78)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(width * 0.66, height * 0.62, Math.min(width, height) * 0.082, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(width * 0.66, height * 0.62, Math.min(width, height) * 0.105, -0.6, 1.8);
        ctx.stroke();
        ctx.restore();

        drawTopRightCredit(ctx, width, height, "#060d1f", clamp01(burstP * 1.4));
        drawEditorialLockup(ctx, width, height, "#060d1f", (1 - burstP) * 8, 1);
      }

      // ================================================================
      // BEAT 4A (1840 -> 2020ms): White Flash + Cyan Diagonal Surge
      // ================================================================
      else if (elapsed < T_FLASH_END) {
        const localT = elapsed - T_BEAT3_END;
        const wp = easeOutExpo(localT / 180);

        ctx.fillStyle = "#f8fbff";
        ctx.fillRect(0, 0, width, height);

        // Oblique dark graphic accents entering lower-left
        ctx.fillStyle = "#0b1220";
        ctx.fillRect(width * 0.04, height * 0.72, 16, height * 0.28);
        ctx.fillStyle = "#f472b6";
        ctx.fillRect(width * 0.04 + 22, height * 0.82, 5, height * 0.18);

        // Smooth-crested diagonal cyan wave surging from lower-right
        ctx.save();
        ctx.fillStyle = "#14aeff";
        ctx.beginPath();
        ctx.moveTo(width * lerp(0.56, 0.28, wp), height);
        ctx.quadraticCurveTo(
          width * lerp(0.68, 0.44, wp),
          height * 0.56,
          width,
          height * lerp(0.5, 0.28, wp)
        );
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawTopRightCredit(ctx, width, height, "#0b1220", 1);
        drawEditorialLockup(ctx, width, height, "#060d1f", 0, 1);
      }

      // ================================================================
      // BEAT 4B (2020 -> 2380ms): Oblique Wallpaper Showcase & Compass
      // ================================================================
      else if (elapsed < T_BEAT4_END) {
        const localT = elapsed - T_FLASH_END;
        const slideP = easeOutExpo(localT / 320);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);

        drawGiantLetters(ctx, width, height, "#00c8ff", lerp(10, 36, slideP));

        // Crisp native-resolution oblique active-wallpaper windows (replaces blurry lineart!)
        drawObliqueWallpaperWindows(ctx, width, height, bgImgRef.current, slideP, "positive");

        // Vector 6-pointed ice-crystal compass reticle gleaming over showcase
        drawIceCrystalCompass(
          ctx,
          width * 0.44,
          height * 0.5,
          Math.min(width, height) * (0.145 + 0.015 * slideP),
          localT * 0.0008,
          "rgba(255, 255, 255, 0.94)",
          "#f472b6"
        );

        // Sakura-pink diagonal accent blade sweeping cleanly across right
        ctx.save();
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(width * 0.52, height * 0.8);
        ctx.lineTo(width * 1.02, height * 0.28);
        ctx.stroke();
        ctx.restore();

        drawTopRightCredit(ctx, width, height, "#0b1220", 1);
        drawEditorialLockup(ctx, width, height, "#060d1f", 0, 1);

        // Crisp translucent bottom bar guaranteeing 100% legible roster contrast
        const isMobile = width < 640;
        const barH = isMobile ? 38 : 44;
        const barGrad = ctx.createLinearGradient(0, height - barH, 0, height);
        barGrad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
        barGrad.addColorStop(1, "rgba(255, 255, 255, 0.94)");
        ctx.fillStyle = barGrad;
        ctx.fillRect(0, height - barH, width, barH);
        ctx.fillStyle = "rgba(14, 165, 233, 0.35)";
        ctx.fillRect(0, height - barH, width, 1);

        ctx.save();
        ctx.fillStyle = "#0369a1";
        ctx.font = `italic 600 ${isMobile ? 10 : 12.5}px ${SERIF_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const items = ["Snowfield", "Articles", "Moments", "Gallery", "Music", "ACG"];
        items.forEach((label, idx) => {
          const x = width * ((idx + 0.5) / items.length);
          ctx.fillText(label, x, height - barH * 0.48);
        });
        ctx.restore();
      }

      // ================================================================
      // BEAT 5A (2380 -> 2550ms): Chromatic Strobe Dark Inversion
      // ================================================================
      else if (elapsed < T_STROBE_END) {
        const localT = elapsed - T_BEAT4_END;
        ctx.fillStyle = "#050812";
        ctx.fillRect(0, 0, width, height);

        drawGiantLetters(ctx, width, height, "#2563eb", 44);
        drawObliqueWallpaperWindows(ctx, width, height, bgImgRef.current, 1, "strobe");

        // Sharp cyan diagonal wedge + sakura accent line
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(0, height * 0.56);
        ctx.lineTo(width * 0.16, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(width * 0.36, height * 0.92);
        ctx.lineTo(width * 0.96, height * 0.12);
        ctx.stroke();

        // Crisp 2.5px cyan + sakura chromatic split typography
        drawEditorialLockup(ctx, width, height, "#ffffff", 0, 1, {
          chromaticSplit: 3.2 - (localT / 170) * 1.2,
        });
      }

      // ================================================================
      // BEAT 5B (2550 -> 2740ms): Two-Tone Diagonal Wipe + Seed Dot
      // ================================================================
      else if (elapsed < T_BEAT5_END) {
        const localT = elapsed - T_STROBE_END;
        const wipeP = easeOutExpo(localT / 175);

        ctx.fillStyle = "#050812";
        ctx.fillRect(0, 0, width, height);
        drawGiantLetters(ctx, width, height, "#2563eb", 48);

        const edgeX = lerp(width * 0.12, width * 1.15, wipeP);
        const midX = edgeX * 0.62;

        ctx.fillStyle = "#126ce8";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(edgeX - width * 0.08, 0);
        ctx.lineTo(edgeX + width * 0.08, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(midX - width * 0.07, 0);
        ctx.lineTo(midX + width * 0.07, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        // Pitch-obsidian seed dot expanding into Beat 6 eclipse disc
        ctx.fillStyle = "#090e1a";
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, 14 + wipeP * 6, 0, Math.PI * 2);
        ctx.fill();

        const isMobile = width < 640;
        const leftSize = Math.round(isMobile ? Math.max(14, width * 0.042) : Math.max(21, Math.min(31, width * 0.023)));
        const rightSize = Math.round(isMobile ? Math.max(26, width * 0.082) : Math.max(42, Math.min(74, width * 0.052)));

        ctx.font = `500 ${leftSize}px ${SERIF_FONT}`;
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("Changing Track...", isMobile ? width * 0.07 : width * 0.105, height * 0.5);

        ctx.save();
        ctx.translate(isMobile ? width * 0.54 : width * 0.625, height * 0.5);
        ctx.scale(1.05, 1);
        ctx.font = `500 ${rightSize}px ${SERIF_FONT}`;
        ctx.fillStyle = "#060d1f";
        ctx.globalAlpha = 0.85;
        ctx.fillText("Maki Cat", 0, -rightSize * 0.52);
        ctx.fillText("lune de neige", 0, rightSize * 0.5);
        ctx.restore();
      }

      // ================================================================
      // BEAT 6 (2740 -> 3900ms): Eclipse Disc -> Prismatic Diagonal Wipe
      // ================================================================
      else {
        const localT = elapsed - T_BEAT5_END;
        const isExit = elapsed >= T_BEAT6_HOLD;
        const exitP = isExit
          ? easeInOutQuart((elapsed - T_BEAT6_HOLD) / (T_TOTAL - T_BEAT6_HOLD))
          : 0;

        stageCtx.clearRect(0, 0, width, height);
        stageCtx.save();
        drawBeat6Scene(stageCtx, localT, exitP, timeSec);
        stageCtx.restore();

        const cutX = lerp(-width * 0.35, width * 1.38, exitP);
        if (exitP > 0.01) {
          stageCtx.save();
          stageCtx.globalCompositeOperation = "destination-out";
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

        // Glowing prismatic light blade (#38BDF8 -> #FFFFFF -> #F472B6) riding the reveal cut edge
        if (exitP > 0.01 && exitP < 0.99) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cutX + width * 0.18, 0);
          ctx.lineTo(cutX - width * 0.18, height);
          const edgeGrad = ctx.createLinearGradient(cutX, 0, cutX, height);
          edgeGrad.addColorStop(0, "#38bdf8");
          edgeGrad.addColorStop(0.5, "#ffffff");
          edgeGrad.addColorStop(1, "#f472b6");
          ctx.strokeStyle = edgeGrad;
          ctx.lineWidth = 4;
          ctx.shadowColor = "rgba(56, 189, 248, 0.85)";
          ctx.shadowBlur = 18;
          ctx.stroke();
          ctx.restore();
        }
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
      aria-label={`正在进入 ${siteConfig.name}，月行水上冬日蓝调开场动画`}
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
