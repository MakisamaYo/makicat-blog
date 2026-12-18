"use client";

import { useEffect, useRef } from "react";
import { useYukiTheme } from "./ThemeProvider";

interface WaveNode {
  y: number;
  vy: number;
}

interface FrostShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  kind: "flake" | "diamond" | "drop";
  tint: "white" | "cyan" | "sakura";
}

interface PulseRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  tint: "cyan" | "sakura";
}

interface LightWave {
  originX: number;
  dist: number;
  maxDist: number;
  alpha: number;
}

interface CrystalChimeNode {
  ratio: number; // 0..1 horizontal placement
  glyph: string;
  freq: number; // Winter pentatonic celesta pitch (Hz)
  glow: number; // 0..1 bloom intensity
  scale: number; // animated scale spring
  lastPluckAt: number;
}

const PENTATONIC_NODES: Array<{ ratio: number; glyph: string; freq: number }> = [
  { ratio: 0.14, glyph: "❄", freq: 523.25 }, // C5
  { ratio: 0.32, glyph: "✦", freq: 587.33 }, // D5
  { ratio: 0.5, glyph: "◈", freq: 659.25 },  // E5
  { ratio: 0.68, glyph: "✧", freq: 783.99 }, // G5
  { ratio: 0.86, glyph: "❄", freq: 880.0 },  // A5
];

let sharedChimeCtx: AudioContext | null = null;

/**
 * Whisper-soft pure Web Audio Winter Celesta Chime (no external files, triggered only on click!)
 */
function playCrystalChime(freq: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedChimeCtx) sharedChimeCtx = new AudioCtx();
    if (sharedChimeCtx.state === "suspended") {
      void sharedChimeCtx.resume();
    }
    const now = sharedChimeCtx.currentTime;

    const osc1 = sharedChimeCtx.createOscillator();
    const osc2 = sharedChimeCtx.createOscillator();
    const gain = sharedChimeCtx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    const osc2Gain = sharedChimeCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.22, now);

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(sharedChimeCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.0);
    osc2.stop(now + 1.0);
  } catch {
    // ignore audio policy restrictions
  }
}

/**
 * 「冰河星琴 · 浮晶液带」 (Glacial Meltwater Harp & Floating Ice-Crystal Conduit)
 * - Sculptural winter ice-crystal river seam with 5 floating faceted crystal nodes
 * - Hovering warps a 3-layer iridescent aurora liquid ribbon (cyan / sakura / snow-white)
 *   and ignites each crystal prism with 6-point snowflake shard bursts
 * - Clicking anywhere sends a dual-direction domino crystalline light-wave racing to both
 *   edges while playing a whisper-soft Web Audio winter celesta harmonic note
 */
export function FluidWaveDivider({ label }: { label?: string }) {
  const { theme } = useYukiTheme();
  const isDarkRef = useRef(theme === "dark");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    isDarkRef.current = theme === "dark";
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const NODE_COUNT = 29;
    const nodes: WaveNode[] = Array.from({ length: NODE_COUNT }, () => ({
      y: 0,
      vy: 0,
    }));
    const trailNodes: WaveNode[] = Array.from({ length: NODE_COUNT }, () => ({
      y: 0,
      vy: 0,
    }));
    const sakuraNodes: WaveNode[] = Array.from({ length: NODE_COUNT }, () => ({
      y: 0,
      vy: 0,
    }));

    const crystals: CrystalChimeNode[] = PENTATONIC_NODES.map((p) => ({
      ...p,
      glow: 0,
      scale: 1,
      lastPluckAt: 0,
    }));

    const shards: FrostShard[] = [];
    const rings: PulseRing[] = [];
    const lightWaves: LightWave[] = [];

    let width = container.clientWidth || 960;
    const height = 88;
    const midY = height / 2;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const drawSnowflakeShard = (
      x: number,
      y: number,
      size: number,
      rot: number,
      color: string
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3;
        const dx = Math.cos(ang) * size;
        const dy = Math.sin(ang) * size;
        ctx.beginPath();
        ctx.moveTo(-dx, -dy);
        ctx.lineTo(dx, dy);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawCrystalGem = (
      cx: number,
      cy: number,
      gem: CrystalChimeNode,
      dark: boolean
    ) => {
      const r = (6.2 + gem.glow * 3.8) * gem.scale;

      // Soft ambient prismatic halo behind each crystal
      const haloR = r * (2.2 + gem.glow * 1.4);
      const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
      hg.addColorStop(
        0,
        gem.glow > 0.2
          ? `rgba(249, 168, 212, ${(0.45 * gem.glow + 0.12).toFixed(3)})`
          : `rgba(125, 211, 252, ${dark ? "0.26" : "0.32"})`
      );
      hg.addColorStop(
        0.5,
        `rgba(56, 189, 248, ${(0.18 + gem.glow * 0.28).toFixed(3)})`
      );
      hg.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Faceted hexagonal ice diamond body
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();

      const fg = ctx.createLinearGradient(0, -r, 0, r);
      if (gem.glow > 0.25) {
        fg.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        fg.addColorStop(0.5, "rgba(186, 230, 253, 0.92)");
        fg.addColorStop(1, "rgba(249, 168, 212, 0.88)");
      } else if (dark) {
        fg.addColorStop(0, "rgba(224, 242, 254, 0.92)");
        fg.addColorStop(1, "rgba(56, 189, 248, 0.72)");
      } else {
        fg.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        fg.addColorStop(1, "rgba(125, 211, 252, 0.82)");
      }
      ctx.fillStyle = fg;
      ctx.fill();

      ctx.strokeStyle =
        gem.glow > 0.2
          ? "rgba(255, 255, 255, 0.98)"
          : dark
            ? "rgba(186, 230, 253, 0.65)"
            : "rgba(14, 165, 233, 0.52)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Inner specular facet cross
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.55 + gem.glow * 0.4).toFixed(3)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(0, r * 0.7);
      ctx.moveTo(-r * 0.45, 0);
      ctx.lineTo(r * 0.45, 0);
      ctx.stroke();
      ctx.restore();
    };

    const drawRibbon = (
      pts: WaveNode[],
      fillStyle: string,
      strokeStyle: string,
      lineWidth: number,
      scaleY = 1
    ) => {
      const step = width / (NODE_COUNT - 1);
      ctx.beginPath();
      ctx.moveTo(0, midY);
      for (let i = 0; i < NODE_COUNT - 1; i++) {
        const x1 = i * step;
        const y1 = midY + pts[i].y * scaleY;
        const x2 = (i + 1) * step;
        const y2 = midY + pts[i + 1].y * scaleY;
        ctx.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2);
      }
      ctx.lineTo(width, midY);

      if (fillStyle !== "none") {
        ctx.lineTo(width, midY);
        ctx.lineTo(0, midY);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.stroke();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDarkRef.current;

      // Translucent ice-crystal river conduit hairline
      const grad = ctx.createLinearGradient(0, midY, width, midY);
      if (dark) {
        grad.addColorStop(0, "rgba(125, 211, 252, 0)");
        grad.addColorStop(0.12, "rgba(125, 211, 252, 0.36)");
        grad.addColorStop(0.5, "rgba(255, 255, 255, 0.72)");
        grad.addColorStop(0.88, "rgba(249, 168, 212, 0.38)");
        grad.addColorStop(1, "rgba(249, 168, 212, 0)");
      } else {
        grad.addColorStop(0, "rgba(56, 189, 248, 0)");
        grad.addColorStop(0.12, "rgba(56, 189, 248, 0.42)");
        grad.addColorStop(0.5, "rgba(255, 255, 255, 0.94)");
        grad.addColorStop(0.88, "rgba(244, 114, 182, 0.38)");
        grad.addColorStop(1, "rgba(244, 114, 182, 0)");
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // Secondary gossamer frost reflection 4px below
      ctx.strokeStyle = dark
        ? "rgba(56, 189, 248, 0.14)"
        : "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(width * 0.08, midY + 4);
      ctx.lineTo(width * 0.92, midY + 4);
      ctx.stroke();

      // Render 5 floating ice-crystal harp prisms along the river
      for (const gem of crystals) {
        drawCrystalGem(gem.ratio * width, midY, gem, dark);
      }
    };

    const resize = () => {
      width = container.clientWidth || 960;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStatic();
    };

    const spawnCrystalBurst = (
      x: number,
      y: number,
      count: number,
      withRing: boolean
    ) => {
      if (withRing && rings.length < 14) {
        rings.push({
          x,
          y,
          r: 4,
          maxR: 34 + Math.random() * 14,
          alpha: 0.82,
          tint: Math.random() > 0.45 ? "cyan" : "sakura",
        });
      }
      for (let i = 0; i < count; i++) {
        if (shards.length > 42) shards.shift();
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 0.9 + Math.random() * 2.4;
        shards.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 0.5,
          size: 2.5 + Math.random() * 3.2,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.14,
          alpha: 0.95,
          kind: i % 3 === 0 ? "flake" : i % 2 === 0 ? "diamond" : "drop",
          tint: i % 3 === 0 ? "sakura" : i % 2 === 0 ? "cyan" : "white",
        });
      }
    };

    const sampleWaveYAt = (x: number): number => {
      const f = (x / Math.max(width, 1)) * (NODE_COUNT - 1);
      const i0 = Math.max(0, Math.min(NODE_COUNT - 1, Math.floor(f)));
      const i1 = Math.min(NODE_COUNT - 1, i0 + 1);
      const t = f - i0;
      return midY + nodes[i0].y * (1 - t) + nodes[i1].y * t;
    };

    let rafId = 0;
    let running = false;

    const tick = () => {
      let maxEnergy = 0;
      const stiffness = 0.09;
      const damping = 0.855;
      const spread = 0.24;

      // Primary spring nodes
      for (let i = 1; i < NODE_COUNT - 1; i++) {
        nodes[i].vy = (nodes[i].vy - stiffness * nodes[i].y) * damping;
        nodes[i].y += nodes[i].vy;
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < NODE_COUNT - 1; i++) {
          const dL = spread * (nodes[i].y - nodes[i - 1].y);
          const dR = spread * (nodes[i].y - nodes[i + 1].y);
          nodes[i - 1].vy += dL;
          nodes[i + 1].vy += dR;
        }
      }
      nodes[0].y = nodes[0].vy = nodes[NODE_COUNT - 1].y = nodes[NODE_COUNT - 1].vy = 0;

      // Trailing glacier-cyan & sakura-mist ribbons (staggered viscous inertia!)
      for (let i = 1; i < NODE_COUNT - 1; i++) {
        trailNodes[i].vy =
          (trailNodes[i].vy + (nodes[i].y * 0.82 - trailNodes[i].y) * 0.14) *
          0.83;
        trailNodes[i].y += trailNodes[i].vy;

        sakuraNodes[i].vy =
          (sakuraNodes[i].vy + (trailNodes[i].y * 0.72 - sakuraNodes[i].y) * 0.12) *
          0.82;
        sakuraNodes[i].y += sakuraNodes[i].vy;

        maxEnergy = Math.max(
          maxEnergy,
          Math.abs(nodes[i].y) + Math.abs(nodes[i].vy),
          Math.abs(trailNodes[i].y) + Math.abs(trailNodes[i].vy)
        );
      }

      ctx.clearRect(0, 0, width, height);
      const dark = isDarkRef.current;

      // 1) 3-Layer Iridescent Aurora Liquid Ribbons
      drawRibbon(
        sakuraNodes,
        dark ? "rgba(244, 114, 182, 0.16)" : "rgba(249, 168, 212, 0.24)",
        "rgba(249, 168, 212, 0.58)",
        1.5,
        1.22
      );
      drawRibbon(
        trailNodes,
        dark ? "rgba(56, 189, 248, 0.2)" : "rgba(56, 189, 248, 0.26)",
        dark ? "rgba(125, 211, 252, 0.65)" : "rgba(14, 165, 233, 0.6)",
        2.0,
        1.08
      );
      drawRibbon(
        nodes,
        dark ? "rgba(224, 242, 254, 0.14)" : "rgba(255, 255, 255, 0.42)",
        dark ? "rgba(240, 249, 255, 0.94)" : "rgba(255, 255, 255, 0.98)",
        2.2,
        1
      );

      // 2) Dual-Direction Domino Crystal Light Pulses (launched on click!)
      for (let i = lightWaves.length - 1; i >= 0; i--) {
        const lw = lightWaves[i];
        lw.dist += 18;
        lw.alpha *= 0.96;
        if (lw.dist > lw.maxDist || lw.alpha < 0.03) {
          lightWaves.splice(i, 1);
          continue;
        }
        maxEnergy = Math.max(maxEnergy, 1);

        for (const dir of [-1, 1] as const) {
          const px = lw.originX + dir * lw.dist;
          if (px < 0 || px > width) continue;
          const py = sampleWaveYAt(px);

          // Trigger domino crystal bloom when the light pulse passes a crystal!
          for (const gem of crystals) {
            const gx = gem.ratio * width;
            if (Math.abs(px - gx) < 14 && gem.glow < 0.7) {
              gem.glow = 1;
              gem.scale = 1.38;
              spawnCrystalBurst(gx, py, 5, true);
            }
          }

          const pg = ctx.createRadialGradient(px, py, 0, px, py, 24);
          pg.addColorStop(0, `rgba(255, 255, 255, ${lw.alpha.toFixed(3)})`);
          pg.addColorStop(0.4, `rgba(125, 211, 252, ${(lw.alpha * 0.7).toFixed(3)})`);
          pg.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, 24, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3) 5 Floating Ice-Crystal Harp Nodes surfing on the live wave
      for (const gem of crystals) {
        gem.glow *= 0.93;
        gem.scale += (1 - gem.scale) * 0.14;
        if (gem.glow > 0.02 || Math.abs(gem.scale - 1) > 0.01) {
          maxEnergy = Math.max(maxEnergy, 0.5);
        }
        const gx = gem.ratio * width;
        const gy = sampleWaveYAt(gx);
        drawCrystalGem(gx, gy, gem, dark);
      }

      // 4) Expanding Frost Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += 1.5;
        rg.alpha *= 0.92;
        if (rg.r >= rg.maxR || rg.alpha < 0.03) {
          rings.splice(i, 1);
          continue;
        }
        maxEnergy = Math.max(maxEnergy, 1);
        ctx.strokeStyle =
          rg.tint === "sakura"
            ? `rgba(249, 168, 212, ${rg.alpha.toFixed(3)})`
            : `rgba(125, 211, 252, ${rg.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5) Snowflake Shards, Diamonds & Liquid Droplets
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.055;
        s.rot += s.vrot;
        s.alpha *= 0.935;
        if (s.alpha < 0.04) {
          shards.splice(i, 1);
          continue;
        }
        maxEnergy = Math.max(maxEnergy, 1);
        const col =
          s.tint === "sakura"
            ? `rgba(249, 168, 212, ${s.alpha.toFixed(3)})`
            : s.tint === "cyan"
              ? `rgba(125, 211, 252, ${s.alpha.toFixed(3)})`
              : `rgba(255, 255, 255, ${s.alpha.toFixed(3)})`;

        if (s.kind === "flake") {
          drawSnowflakeShard(s.x, s.y, s.size, s.rot, col);
        } else if (s.kind === "diamond") {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(0, -s.size);
          ctx.lineTo(s.size * 0.6, 0);
          ctx.lineTo(0, s.size);
          ctx.lineTo(-s.size * 0.6, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
        }
      }

      if (
        maxEnergy > 0.06 ||
        shards.length > 0 ||
        rings.length > 0 ||
        lightWaves.length > 0
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        running = false;
        drawStatic();
      }
    };

    const wake = () => {
      if (prefersReduced || running) return;
      running = true;
      rafId = window.requestAnimationFrame(tick);
    };

    let lastY: number | null = null;
    const pluckAt = (
      clientX: number,
      clientY: number,
      isClick: boolean
    ) => {
      if (prefersReduced) return;
      const rect = container.getBoundingClientRect();
      const relX = Math.max(0, Math.min(width, clientX - rect.left));
      const relY = clientY - rect.top;
      const deltaY = isClick
        ? 18
        : lastY === null
          ? 7
          : relY - lastY;
      lastY = relY;

      const idx = Math.round((relX / Math.max(width, 1)) * (NODE_COUNT - 1));
      const clampedVel = Math.max(-24, Math.min(24, deltaY * 1.15));

      for (let offset = -3; offset <= 3; offset++) {
        const k = idx + offset;
        if (k <= 0 || k >= NODE_COUNT - 1) continue;
        const falloff = 1 - Math.abs(offset) * 0.24;
        nodes[k].vy += clampedVel * falloff;
      }

      const now = performance.now();
      let nearestGem = crystals[2];
      let nearestDist = Infinity;

      // Ignite nearby floating crystal prisms as cursor sweeps across them
      for (const gem of crystals) {
        const gx = gem.ratio * width;
        const d = Math.abs(relX - gx);
        if (d < nearestDist) {
          nearestDist = d;
          nearestGem = gem;
        }
        if (d < 46 && now - gem.lastPluckAt > 260) {
          gem.lastPluckAt = now;
          gem.glow = 1;
          gem.scale = 1.42;
          spawnCrystalBurst(gx, sampleWaveYAt(gx), 6, true);
        }
      }

      if (isClick) {
        // Launch dual-direction domino light-wave + gentle winter celesta chord!
        lightWaves.push({
          originX: relX,
          dist: 0,
          maxDist: width,
          alpha: 0.96,
        });
        spawnCrystalBurst(relX, sampleWaveYAt(relX), 10, true);
        playCrystalChime(nearestGem.freq);
      } else if (Math.abs(clampedVel) > 6) {
        spawnCrystalBurst(relX, sampleWaveYAt(relX), 2, false);
      }

      wake();
    };

    const onPointerMove = (e: PointerEvent) => pluckAt(e.clientX, e.clientY, false);
    const onPointerLeave = () => {
      lastY = null;
    };
    const onPointerDown = (e: PointerEvent) => pluckAt(e.clientX, e.clientY, true);

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave);
    container.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="presentation"
      className="group relative -my-7 flex h-[88px] w-full cursor-pointer select-none items-center justify-center overflow-visible"
      title={label || "划过拨动冰晶流光 · 点击奏响雪境星琴"}
    >
      <canvas ref={canvasRef} className="h-[88px] w-full" />
      <span className="pointer-events-none absolute -bottom-0.5 rounded-full border border-white/65 bg-white/75 px-3 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-sky-700 opacity-0 shadow-sm backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100 dark:border-sky-300/25 dark:bg-slate-900/75 dark:text-cyan-200">
        {label || "❄ 冰河星琴 · 划过激起极光涟漪 / 点击拨响晶音"}
      </span>
    </div>
  );
}
