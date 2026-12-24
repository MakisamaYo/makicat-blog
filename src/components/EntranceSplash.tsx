"use client";

import { useEffect, useRef, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";

const SESSION_KEY = "yukilog-entrance-seen";

interface FrostBranch {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
  order: number;
  width: number;
}

interface PawStamp {
  x: number;
  y: number;
  angle: number;
  bornAt: number;
  tint: "ice" | "sakura";
}

interface SnowStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  thickness: number;
}

interface SakuraPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  swayPhase: number;
  alpha: number;
  tint: "pink" | "blush" | "ice";
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  tint: "ice" | "sakura" | "white";
}

interface MeltShard {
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
  kind: "diamond" | "star" | "petal";
}

interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tint: "ice" | "sakura" | "white";
}

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Deterministic corner dendritic frost fern generator.
 */
function buildCornerFrost(width: number, height: number): FrostBranch[] {
  const branches: FrostBranch[] = [];
  const baseLen = Math.min(width, height) * 0.25;

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const grow = (
    x: number,
    y: number,
    angle: number,
    len: number,
    depth: number,
    maxDepth: number,
    orderStart: number
  ) => {
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    const orderEnd = Math.min(1, orderStart + 0.14 + depth * 0.05);

    branches.push({
      x1: x,
      y1: y,
      x2,
      y2,
      depth,
      order: orderStart,
      width: Math.max(0.7, (maxDepth - depth + 1) * 0.65),
    });

    if (depth >= maxDepth || len < 14) return;

    const spread = 0.56 + (rand() - 0.5) * 0.14;
    for (const frac of [0.42, 0.72]) {
      const mx = x + (x2 - x) * frac;
      const my = y + (y2 - y) * frac;
      const subLen = len * (0.48 - frac * 0.14) * (0.85 + rand() * 0.28);
      grow(mx, my, angle + spread, subLen, depth + 1, maxDepth, orderStart + frac * 0.2);
      grow(mx, my, angle - spread, subLen, depth + 1, maxDepth, orderStart + frac * 0.2);
    }

    grow(
      x2,
      y2,
      angle + (rand() - 0.5) * 0.18,
      len * 0.62,
      depth + 1,
      maxDepth,
      orderEnd * 0.85
    );
  };

  const corners: Array<{ x: number; y: number; angles: number[] }> = [
    { x: -6, y: -6, angles: [0.42, 0.92, 0.14] },
    { x: width + 6, y: -6, angles: [Math.PI - 0.42, Math.PI - 0.92, Math.PI - 0.14] },
    { x: -6, y: height + 6, angles: [-0.42, -0.92, -0.14] },
    { x: width + 6, y: height + 6, angles: [-Math.PI + 0.42, -Math.PI + 0.92, -Math.PI + 0.14] },
  ];

  corners.forEach((corner) => {
    corner.angles.forEach((ang, idx) => {
      const len = baseLen * (idx === 0 ? 1.0 : idx === 1 ? 0.78 : 0.62);
      grow(corner.x, corner.y, ang, len, 0, idx === 0 ? 3 : 2, idx * 0.08);
    });
  });

  return branches;
}

/**
 * Evaluate intertwined twin shooting-star comet S-arcs sweeping across the frosted window.
 */
function sampleCometArc(t: number, w: number, h: number, lane: "ice" | "sakura") {
  const x = w * (0.04 + t * 0.92);
  const arch = Math.sin(t * Math.PI);
  const braid =
    lane === "ice"
      ? Math.sin(t * Math.PI * 2.4) * h * 0.055
      : -Math.sin(t * Math.PI * 2.4) * h * 0.055;
  const y = h * (lane === "ice" ? 0.56 - arch * 0.16 : 0.36 + arch * 0.16) + braid;

  const t2 = Math.min(1, t + 0.015);
  const x2 = w * (0.04 + t2 * 0.92);
  const arch2 = Math.sin(t2 * Math.PI);
  const braid2 =
    lane === "ice"
      ? Math.sin(t2 * Math.PI * 2.4) * h * 0.055
      : -Math.sin(t2 * Math.PI * 2.4) * h * 0.055;
  const y2 = h * (lane === "ice" ? 0.56 - arch2 * 0.16 : 0.36 + arch2 * 0.16) + braid2;

  return { x, y, angle: Math.atan2(y2 - y, x2 - x) };
}

function drawFourPointStar(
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
  ctx.moveTo(0, -size * 1.65);
  ctx.quadraticCurveTo(0, 0, size * 1.65, 0);
  ctx.quadraticCurveTo(0, 0, 0, size * 1.65);
  ctx.quadraticCurveTo(0, 0, -size * 1.65, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size * 1.65);
  ctx.fill();
  ctx.restore();
}

function drawSakuraPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  alpha: number,
  tint: "pink" | "blush" | "ice"
) {
  const fill =
    tint === "pink"
      ? `rgba(249, 168, 212, ${alpha.toFixed(3)})`
      : tint === "blush"
        ? `rgba(252, 231, 243, ${alpha.toFixed(3)})`
        : `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.9);
  ctx.bezierCurveTo(-size * 0.95, size * 0.25, -size * 0.85, -size * 0.8, 0, -size * 0.55);
  ctx.bezierCurveTo(size * 0.85, -size * 0.8, size * 0.95, size * 0.25, 0, size * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKittyPaw(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  alpha: number,
  tint: "ice" | "sakura",
  isDark: boolean
) {
  const rgb =
    tint === "sakura"
      ? isDark
        ? "249, 168, 212"
        : "244, 114, 182"
      : isDark
        ? "186, 230, 253"
        : "56, 189, 248";
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI * 0.5);
  ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
  ctx.shadowColor = `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`;
  ctx.shadowBlur = 8;

  ctx.beginPath();
  ctx.ellipse(0, 2.5, 4.4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes: Array<[number, number, number]> = [
    [-4.4, -2.1, 1.7],
    [0, -3.9, 1.85],
    [4.4, -2.1, 1.7],
  ];
  for (const [tx, ty, tr] of toes) {
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Rotating Japanese anime celestial snow-crystal magic halo centered behind chibi Maki.
 */
function drawCelestialMagicHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  timeSec: number,
  growth: number,
  alpha: number,
  isDark: boolean
) {
  if (alpha <= 0.02 || radius < 12) return;
  const r = radius * (0.62 + 0.38 * easeOutCubic(growth));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  const iceStroke = isDark
    ? "rgba(186, 230, 253, 0.68)"
    : "rgba(56, 189, 248, 0.55)";
  const sakuraStroke = isDark
    ? "rgba(249, 168, 212, 0.62)"
    : "rgba(244, 114, 182, 0.5)";
  const softFill = isDark
    ? "rgba(56, 189, 248, 0.08)"
    : "rgba(255, 255, 255, 0.34)";

  // Soft radiant core halo behind chibi Maki
  const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
  glow.addColorStop(0, isDark ? "rgba(125, 211, 252, 0.24)" : "rgba(255, 255, 255, 0.72)");
  glow.addColorStop(0.55, isDark ? "rgba(244, 114, 182, 0.12)" : "rgba(249, 168, 212, 0.16)");
  glow.addColorStop(1, "rgba(125, 211, 252, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed celestial orbit + 36 degree ticks (clockwise)
  ctx.save();
  ctx.rotate(timeSec * 0.28);
  ctx.strokeStyle = iceStroke;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 9]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const tick = i % 3 === 0 ? 10 : 4.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * (r - tick - 5), Math.sin(ang) * (r - tick - 5));
    ctx.lineTo(Math.cos(ang) * (r - 5), Math.sin(ang) * (r - 5));
    ctx.stroke();
  }
  ctx.restore();

  // Middle sakura orbit ring + 4 orbiting 4-point starlight nodes (counter-clockwise)
  ctx.save();
  ctx.rotate(-timeSec * 0.42);
  ctx.strokeStyle = sakuraStroke;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle inscribed 6-point snow-crystal hexagram
  ctx.fillStyle = softFill;
  ctx.strokeStyle = iceStroke;
  ctx.lineWidth = 1.05;
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + (tri * Math.PI) / 3;
      const vx = Math.cos(ang) * (r * 0.78);
      const vy = Math.sin(ang) * (r * 0.78);
      if (k === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();
  }

  for (let n = 0; n < 4; n++) {
    const ang = (n / 4) * Math.PI * 2;
    const nx = Math.cos(ang) * (r * 0.84);
    const ny = Math.sin(ang) * (r * 0.84);
    drawFourPointStar(
      ctx,
      nx,
      ny,
      n % 2 === 0 ? 5.2 : 3.8,
      n % 2 === 0
        ? isDark
          ? "rgba(249, 168, 212, 0.95)"
          : "rgba(244, 114, 182, 0.85)"
        : isDark
          ? "rgba(186, 230, 253, 0.95)"
          : "rgba(56, 189, 248, 0.85)"
    );
  }
  ctx.restore();

  // Inner solid crystal ring
  ctx.strokeStyle = isDark ? "rgba(224, 247, 255, 0.35)" : "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function EntranceSplash() {
  const { theme } = useYukiTheme();
  const isDark = theme === "dark";
  const isDarkRef = useRef(isDark);

  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<"loading" | "melt">("loading");
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);

  const frostLayerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayUiRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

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

  // Replay anytime from Navbar or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      setProgress(0);
      setStage("loading");
      setVisible(true);
      setRunId((n) => n + 1);
    };
    window.addEventListener("yukilog:replay-entrance", onReplay);
    return () => window.removeEventListener("yukilog:replay-entrance", onReplay);
  }, []);

  // Lock page scroll only while visible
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
    setVisible(false);
  };

  // Unified 60fps Frosted Window + Frost Ferns + Magic Halo + Twin Comets + Sakura Petals + Melt Wave
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    const frostEl = frostLayerRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let frostBranches = buildCornerFrost(width, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frostBranches = buildCornerFrost(width, height);
    };
    resize();
    window.addEventListener("resize", resize);

    if (frostEl) {
      frostEl.style.maskImage = "none";
      frostEl.style.webkitMaskImage = "none";
      frostEl.style.opacity = "1";
    }
    if (overlayUiRef.current) {
      overlayUiRef.current.style.opacity = "1";
    }

    const streaks: SnowStreak[] = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 28 + Math.random() * 48,
      speed: 2.0 + Math.random() * 3.0,
      alpha: 0.14 + Math.random() * 0.24,
      thickness: 0.9 + Math.random() * 1.0,
    }));

    const petals: SakuraPetal[] = Array.from({ length: 20 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: -0.6 - Math.random() * 1.1,
      vy: 0.8 + Math.random() * 1.4,
      size: 4.8 + Math.random() * 5.2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.045,
      swayPhase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.4,
      tint: i % 5 === 0 ? "ice" : i % 2 === 0 ? "pink" : "blush",
    }));

    const orbs: BokehOrb[] = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 5 + Math.random() * 13,
      vy: -(0.2 + Math.random() * 0.35),
      phase: Math.random() * Math.PI * 2,
      tint: i % 3 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    const pawStamps: PawStamp[] = [];
    const trailSparks: TrailSpark[] = [];
    const meltShards: MeltShard[] = [];
    const iceTrail: Array<{ x: number; y: number }> = [];
    const sakuraTrail: Array<{ x: number; y: number }> = [];
    let lastPawX = -999;

    const LOAD_DURATION = 1950;
    const MELT_DURATION = 860;
    const startTime = performance.now();
    let meltStartedAt: number | null = null;
    let fontsReady = false;
    let maxWaitExpired = false;
    let lastPct = -1;
    let rafId = 0;

    if (document.fonts && typeof document.fonts.ready?.then === "function") {
      document.fonts.ready.then(() => {
        fontsReady = true;
      });
    } else {
      fontsReady = true;
    }
    const fontTimeout = window.setTimeout(() => {
      maxWaitExpired = true;
    }, LOAD_DURATION + 350);

    const haloCx = () => width * 0.5;
    const haloCy = () => height * 0.43;

    const spawnMeltShards = (cx: number, cy: number) => {
      const tints: Array<"ice" | "sakura" | "white"> = ["ice", "sakura", "white"];
      const kinds: Array<"diamond" | "star" | "petal"> = ["diamond", "star", "petal"];
      for (let i = 0; i < 64; i++) {
        const ang = (i / 64) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
        const speed = 4.2 + Math.random() * 9.5;
        meltShards.push({
          x: cx + Math.cos(ang) * (12 + Math.random() * 28),
          y: cy + Math.sin(ang) * (12 + Math.random() * 28),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 1.2,
          size: 3.6 + Math.random() * 6.8,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.14,
          life: 0,
          maxLife: 38 + Math.random() * 26,
          tint: tints[i % tints.length],
          kind: kinds[i % kinds.length],
        });
      }
    };

    const drawFrame = (now: number) => {
      const dark = isDarkRef.current;
      const elapsed = now - startTime;
      const timeSec = elapsed * 0.001;
      const rawLoadT = Math.min(1, elapsed / LOAD_DURATION);
      const easedLoad = easeInOutCubic(rawLoadT);

      const displayPct =
        meltStartedAt !== null
          ? 100
          : Math.min(fontsReady || maxWaitExpired ? 100 : 96, Math.round(easedLoad * 100));

      if (displayPct !== lastPct) {
        lastPct = displayPct;
        setProgress(displayPct);
      }

      if (meltStartedAt === null && rawLoadT >= 1 && (fontsReady || maxWaitExpired)) {
        meltStartedAt = now;
        markSessionSeen();
        setStage("melt");
        spawnMeltShards(haloCx(), haloCy());
      }

      const meltRaw =
        meltStartedAt !== null ? Math.min(1, (now - meltStartedAt) / MELT_DURATION) : 0;
      const meltP = easeOutCubic(meltRaw);
      const cx = haloCx();
      const cy = haloCy();
      const maxR = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) + 90;
      const meltRadius = meltP * maxR;

      if (frostEl && meltStartedAt !== null) {
        const inner = Math.max(0, meltRadius - 48);
        const outer = meltRadius + 56;
        const mask = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, transparent ${inner.toFixed(1)}px, black ${outer.toFixed(1)}px)`;
        frostEl.style.maskImage = mask;
        frostEl.style.webkitMaskImage = mask;
        if (meltRaw > 0.72) {
          const tail = 1 - (meltRaw - 0.72) / 0.28;
          frostEl.style.opacity = Math.max(0, tail).toFixed(3);
        }
      }
      if (overlayUiRef.current && meltStartedAt !== null) {
        const fade = Math.max(0, 1 - meltRaw * 2.5);
        overlayUiRef.current.style.opacity = fade.toFixed(3);
      }

      ctx.clearRect(0, 0, width, height);

      // 1) Soft floating bokeh orbs
      const ambientFade = meltStartedAt !== null ? Math.max(0, 1 - meltRaw * 1.45) : 1;
      for (const orb of orbs) {
        orb.y += orb.vy;
        if (orb.y < -20) {
          orb.y = height + 20;
          orb.x = Math.random() * width;
        }
        const ox = orb.x + Math.sin(timeSec + orb.phase) * 14;
        const pulse = 0.45 + 0.55 * Math.sin(timeSec * 2 + orb.phase);
        const a = pulse * (dark ? 0.28 : 0.42) * ambientFade;
        const rgb =
          orb.tint === "sakura"
            ? "249, 168, 212"
            : orb.tint === "ice"
              ? "125, 211, 252"
              : "255, 255, 255";
        const g = ctx.createRadialGradient(ox, orb.y, 0, ox, orb.y, orb.r);
        g.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2) Diagonal drifting snowlight streaks
      ctx.save();
      ctx.lineCap = "round";
      for (const st of streaks) {
        st.x -= st.speed * 0.65;
        st.y += st.speed;
        if (st.y > height + st.len || st.x < -st.len) {
          st.x = Math.random() * (width + 180);
          st.y = -st.len - Math.random() * 60;
        }
        ctx.strokeStyle = dark
          ? `rgba(224, 247, 255, ${(st.alpha * ambientFade).toFixed(3)})`
          : `rgba(255, 255, 255, ${(st.alpha * 1.35 * ambientFade).toFixed(3)})`;
        ctx.lineWidth = st.thickness;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x + st.len * 0.34, st.y - st.len * 0.52);
        ctx.stroke();
      }
      ctx.restore();

      // 3) Corner Fractal Ice-Frost Ferns
      const frostGrowth = Math.min(1, elapsed / (LOAD_DURATION * 0.58));
      ctx.save();
      ctx.lineCap = "round";
      for (const b of frostBranches) {
        const localT = Math.max(0, Math.min(1, (frostGrowth - b.order) / 0.28));
        if (localT <= 0.01) continue;

        let alpha = (b.depth === 0 ? 0.72 : b.depth === 1 ? 0.55 : 0.4) * localT;
        if (meltStartedAt !== null) {
          const midDist = Math.hypot((b.x1 + b.x2) * 0.5 - cx, (b.y1 + b.y2) * 0.5 - cy);
          if (midDist < meltRadius - 12) continue;
          const edgeFade = Math.min(1, (midDist - (meltRadius - 12)) / 110);
          alpha *= edgeFade * (1 - meltRaw * 0.4);
        }
        if (alpha <= 0.02) continue;

        const ex = b.x1 + (b.x2 - b.x1) * easeOutCubic(localT);
        const ey = b.y1 + (b.y2 - b.y1) * easeOutCubic(localT);

        ctx.strokeStyle = dark
          ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
          : `rgba(255, 255, 255, ${(alpha * 1.15).toFixed(3)})`;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        if (!dark && b.depth <= 1) {
          ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.28).toFixed(3)})`;
          ctx.lineWidth = b.width + 0.6;
          ctx.stroke();
        }

        if (b.depth <= 1 && localT > 0.2 && localT < 0.98) {
          drawFourPointStar(
            ctx,
            ex,
            ey,
            3.2,
            dark ? "rgba(224, 247, 255, 0.85)" : "rgba(56, 189, 248, 0.72)"
          );
        }
      }
      ctx.restore();

      // 4) Rotating Celestial Snow-Crystal Magic Halo behind chibi Maki
      const haloRadius = Math.min(width, height) * (width < 640 ? 0.24 : 0.175);
      const haloAlpha = meltStartedAt !== null ? Math.max(0, 1 - meltRaw * 2.1) : Math.min(1, elapsed / 450);
      drawCelestialMagicHalo(
        ctx,
        cx,
        cy,
        haloRadius,
        timeSec,
        Math.min(1, elapsed / 650),
        haloAlpha,
        dark
      );

      // 5) Twin Shooting-Star Comets (ice-cyan & sakura-pink) + Delicate Kitty Paw Trail
      const cometStart = 0.08;
      const cometEnd = 0.96;
      const cometT = Math.max(0, Math.min(1, (rawLoadT - cometStart) / (cometEnd - cometStart)));

      if (cometT > 0 && meltRaw < 0.5) {
        const pIce = sampleCometArc(cometT, width, height, "ice");
        const pSakura = sampleCometArc(cometT, width, height, "sakura");
        iceTrail.push({ x: pIce.x, y: pIce.y });
        sakuraTrail.push({ x: pSakura.x, y: pSakura.y });
        while (iceTrail.length > 34) iceTrail.shift();
        while (sakuraTrail.length > 34) sakuraTrail.shift();

        // Stamp subtle glowing kitty paw prints along the ice comet path
        if (Math.abs(pIce.x - lastPawX) > Math.max(78, width * 0.085) && cometT < 0.92) {
          lastPawX = pIce.x;
          pawStamps.push({
            x: pIce.x,
            y: pIce.y + 8,
            angle: pIce.angle,
            bornAt: now,
            tint: pawStamps.length % 2 === 0 ? "ice" : "sakura",
          });
          for (let k = 0; k < 3; k++) {
            trailSparks.push({
              x: pIce.x + (Math.random() - 0.5) * 14,
              y: pIce.y + (Math.random() - 0.5) * 12,
              vx: -1.1 - Math.random() * 1.4,
              vy: (Math.random() - 0.5) * 1.4,
              size: 2.2 + Math.random() * 2.4,
              life: 0,
              maxLife: 28 + Math.random() * 14,
              tint: k % 2 === 0 ? "ice" : "sakura",
            });
          }
        }
      }

      const drawCometRibbon = (
        trail: Array<{ x: number; y: number }>,
        rgb: string,
        headColor: string
      ) => {
        if (trail.length < 2) return;
        const ribbonFade = meltStartedAt !== null ? Math.max(0, 1 - meltRaw * 2.2) : 1;
        ctx.save();
        ctx.lineCap = "round";
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const u = i / trail.length;
          const a = u * u * 0.68 * ribbonFade;
          if (a <= 0.01) continue;
          ctx.strokeStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
          ctx.lineWidth = u * 4.8;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        // Bright 4-point star comet head
        if (meltStartedAt === null && cometT < 1) {
          const head = trail[trail.length - 1];
          const headFade = cometT > 0.9 ? (1 - cometT) / 0.1 : 1;
          ctx.shadowColor = `rgba(${rgb}, 0.95)`;
          ctx.shadowBlur = 16;
          drawFourPointStar(ctx, head.x, head.y, 7.5 * headFade, headColor);
        }
        ctx.restore();
      };

      drawCometRibbon(
        iceTrail,
        dark ? "125, 211, 252" : "56, 189, 248",
        "rgba(255, 255, 255, 0.98)"
      );
      drawCometRibbon(
        sakuraTrail,
        "249, 168, 212",
        "rgba(255, 245, 250, 0.98)"
      );

      // Draw fading glowing kitty paw prints
      for (const paw of pawStamps) {
        const age = (now - paw.bornAt) / 1450;
        let a = Math.max(0, 0.72 * (1 - age * 0.55));
        if (meltStartedAt !== null) a *= Math.max(0, 1 - meltRaw * 1.9);
        if (a <= 0.02) continue;
        drawKittyPaw(ctx, paw.x, paw.y, paw.angle, a, paw.tint, dark);
      }

      // 6) Fluttering Anime Sakura Petals
      for (const pt of petals) {
        pt.x += pt.vx + Math.sin(timeSec * 1.8 + pt.swayPhase) * 0.75;
        pt.y += pt.vy;
        pt.angle += pt.spin;
        if (pt.y > height + 20 || pt.x < -20) {
          pt.x = Math.random() * (width + 120);
          pt.y = -18;
        }
        drawSakuraPetal(ctx, pt.x, pt.y, pt.size, pt.angle, pt.alpha * ambientFade, pt.tint);
      }

      // Trail sparkles
      for (let i = trailSparks.length - 1; i >= 0; i--) {
        const sp = trailSparks[i];
        sp.life += 1;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.03;
        const remain = 1 - sp.life / sp.maxLife;
        if (remain <= 0) {
          trailSparks.splice(i, 1);
          continue;
        }
        const rgb =
          sp.tint === "sakura"
            ? "249, 168, 212"
            : sp.tint === "ice"
              ? "125, 211, 252"
              : "255, 255, 255";
        drawFourPointStar(
          ctx,
          sp.x,
          sp.y,
          sp.size * remain,
          `rgba(${rgb}, ${(remain * 0.9).toFixed(3)})`
        );
      }

      // 7) Act 3: Dual-Layer Organic Liquid Snow-Melt Wave & Frost/Sakura Burst
      if (meltStartedAt !== null) {
        const env = Math.sin(meltRaw * Math.PI);
        const segs = 28;
        const drawLiquidRing = (
          rBase: number,
          amp: number,
          phase: number,
          stroke: string,
          lw: number
        ) => {
          ctx.save();
          ctx.beginPath();
          const pts: Array<{ x: number; y: number }> = [];
          for (let i = 0; i < segs; i++) {
            const ang = (i / segs) * Math.PI * 2;
            const r =
              rBase +
              Math.sin(ang * 5 + phase) * amp +
              Math.cos(ang * 3 - phase * 1.4) * (amp * 0.55);
            pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
          }
          const midStartX = (pts[segs - 1].x + pts[0].x) * 0.5;
          const midStartY = (pts[segs - 1].y + pts[0].y) * 0.5;
          ctx.moveTo(midStartX, midStartY);
          for (let i = 0; i < segs; i++) {
            const c = pts[i];
            const n = pts[(i + 1) % segs];
            ctx.quadraticCurveTo(c.x, c.y, (c.x + n.x) * 0.5, (c.y + n.y) * 0.5);
          }
          ctx.closePath();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.stroke();
          ctx.restore();
        };

        if (env > 0.02) {
          drawLiquidRing(
            meltRadius + 16,
            18 * env,
            meltRaw * 5.2,
            `rgba(249, 168, 212, ${(env * 0.65).toFixed(3)})`,
            14 * env + 3
          );
          drawLiquidRing(
            meltRadius,
            24 * env,
            -meltRaw * 4.4,
            `rgba(125, 211, 252, ${(env * 0.78).toFixed(3)})`,
            26 * env + 5
          );
          drawLiquidRing(
            Math.max(0, meltRadius - 10),
            16 * env,
            meltRaw * 6.0,
            dark
              ? `rgba(224, 247, 255, ${(env * 0.88).toFixed(3)})`
              : `rgba(255, 255, 255, ${(env * 0.96).toFixed(3)})`,
            12 * env + 2
          );
        }

        for (let i = meltShards.length - 1; i >= 0; i--) {
          const sh = meltShards[i];
          sh.life += 1;
          sh.x += sh.vx;
          sh.y += sh.vy;
          sh.vx *= 0.975;
          sh.vy = sh.vy * 0.975 + 0.09;
          sh.angle += sh.spin;
          const remain = 1 - sh.life / sh.maxLife;
          if (remain <= 0) {
            meltShards.splice(i, 1);
            continue;
          }
          const rgb =
            sh.tint === "sakura"
              ? "249, 168, 212"
              : sh.tint === "ice"
                ? "125, 211, 252"
                : "255, 255, 255";
          const fill = `rgba(${rgb}, ${(remain * 0.92).toFixed(3)})`;
          if (sh.kind === "star") {
            drawFourPointStar(ctx, sh.x, sh.y, sh.size * 0.75 * remain, fill);
          } else if (sh.kind === "petal") {
            drawSakuraPetal(
              ctx,
              sh.x,
              sh.y,
              sh.size * 0.85 * remain,
              sh.angle,
              remain * 0.9,
              sh.tint === "ice" ? "ice" : sh.tint === "sakura" ? "pink" : "blush"
            );
          } else {
            ctx.save();
            ctx.translate(sh.x, sh.y);
            ctx.rotate(sh.angle);
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.moveTo(0, -sh.size * remain);
            ctx.lineTo(sh.size * 0.55 * remain, 0);
            ctx.lineTo(0, sh.size * remain);
            ctx.lineTo(-sh.size * 0.55 * remain, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }

      if (meltStartedAt === null || meltRaw < 1) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        setVisible(false);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(fontTimeout);
      window.removeEventListener("resize", resize);
    };
  }, [visible, runId]);

  if (!visible) return null;

  const isMelt = stage === "melt";
  const paddedPct = String(progress).padStart(2, "0");

  return (
    <div
      role="status"
      aria-label="Maki Cat 霜窗二次元开场动画"
      className="fixed inset-0 z-[100] select-none overflow-hidden"
    >
      {/* Translucent Frosted Winter Window (reveals real shimmering homepage behind blur & melts radially!) */}
      <div
        ref={frostLayerRef}
        aria-hidden="true"
        className="absolute inset-0 backdrop-blur-[22px] backdrop-saturate-[150%]"
        style={{
          background: isDark
            ? "radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.16), transparent 48%), radial-gradient(circle at 82% 78%, rgba(244, 114, 182, 0.14), transparent 45%), rgba(7, 17, 40, 0.78)"
            : "radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.78), transparent 46%), radial-gradient(circle at 84% 78%, rgba(249, 168, 212, 0.22), transparent 48%), rgba(232, 246, 255, 0.72)",
        }}
      />

      {/* Full-Screen 60fps Frost Ferns + Magic Halo + Twin Comets + Sakura Petals + Melt Wave Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* Anime Centerpiece Overlay */}
      <div
        ref={overlayUiRef}
        className="relative z-20 flex h-full w-full flex-col justify-between px-6 py-6 sm:px-10 sm:py-8"
      >
        {/* Top Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.24em] text-sky-800/80 dark:text-sky-200/80">
            <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
            <span>MAKI CAT // WINTER WINDOW</span>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="pointer-events-auto rounded-full border border-white/75 bg-white/60 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-sky-800 shadow-sm backdrop-blur-md transition hover:bg-white/90 active:scale-95 dark:border-sky-200/25 dark:bg-slate-900/55 dark:text-sky-100 dark:hover:bg-slate-800/80"
          >
            跳过 ›
          </button>
        </div>

        {/* Center Chibi Maki Artwork + Poetic Title Lockup */}
        <div className="pointer-events-none mx-auto flex max-w-md flex-col items-center text-center">
          {/* Real Transparent-Background Chibi Maki floating inside the celestial halo */}
          <div
            className="relative -mt-6 mb-3 flex h-32 w-32 items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-40 sm:w-40"
            style={{
              opacity: isMelt ? 0 : Math.min(1, progress / 18),
              transform: isMelt
                ? "translateY(-10px) scale(1.12)"
                : `translateY(${Math.sin((progress / 100) * Math.PI * 2) * -6}px) scale(${0.86 + Math.min(1, progress / 35) * 0.14})`,
            }}
          >
            <img
              src="/images/maki-dragon-happy.png"
              alt="Maki"
              decoding="async"
              fetchPriority="high"
              className="h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(56,189,248,0.45)] dark:drop-shadow-[0_12px_32px_rgba(125,211,252,0.52)]"
            />
          </div>

          <p
            className="font-mono text-[10px] font-bold tracking-[0.26em] text-sky-700/80 transition-opacity duration-500 dark:text-cyan-300/85"
            style={{ opacity: isMelt ? 0 : Math.min(1, Math.max(0, (progress - 6) / 24)) }}
          >
            マキ・キャット // SNOWFIELD OPENING
          </p>

          <h2
            className="mt-1.5 bg-gradient-to-r from-sky-900 via-sky-600 to-pink-500 bg-clip-text text-3xl font-black tracking-[-0.02em] text-transparent drop-shadow-[0_2px_16px_rgba(255,255,255,0.65)] transition-all duration-700 sm:text-5xl dark:from-white dark:via-sky-200 dark:to-pink-300"
            style={{
              opacity: isMelt ? 0 : Math.min(1, progress / 26),
              transform: `translateY(${Math.max(0, (1 - Math.min(1, progress / 32)) * 10)}px)`,
            }}
          >
            Maki Cat の小破站
          </h2>

          <p
            className="mt-2 text-xs font-medium tracking-[0.24em] text-sky-900/75 transition-opacity duration-500 sm:text-sm dark:text-sky-100/80"
            style={{ opacity: isMelt ? 0 : Math.min(1, Math.max(0, (progress - 12) / 28)) }}
          >
            初雪の窓辺、ようこそ雪境へ。
          </p>

          {/* Ultra-thin 2.5px Ice-to-Sakura Glowing Progress Thread */}
          <div className="mt-6 w-48 sm:w-60">
            <div className="relative h-[2.5px] w-full overflow-visible rounded-full bg-sky-900/12 dark:bg-sky-200/18">
              <div
                style={{ width: `${progress}%` }}
                className="relative h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400 transition-[width] duration-75"
              >
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_3px_rgba(56,189,248,0.95)]"
                />
              </div>
            </div>
            <p className="mt-2 font-mono text-[11px] font-bold tracking-[0.22em] text-sky-700/85 dark:text-cyan-200/85">
              {paddedPct}%
            </p>
          </div>
        </div>

        {/* Bottom Subtle Poetic Whisper */}
        <div className="flex items-center justify-center">
          <p className="font-mono text-[10px] tracking-[0.2em] text-sky-800/55 dark:text-sky-200/50">
            {isMelt ? "MELTING INTO SNOWFIELD" : "SNOWFIELD · AWAKENING MAKI"}
          </p>
        </div>
      </div>
    </div>
  );
}
