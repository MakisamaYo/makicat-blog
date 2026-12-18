"use client";

import { useEffect, useRef } from "react";
import { useYukiTheme } from "./ThemeProvider";

interface WaveNode {
  y: number;
  vy: number;
}

interface SplashDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  tint: "white" | "cyan" | "sakura";
}

/**
 * Waaark-Inspired Elastic Liquid Meniscus Seam Divider
 * - Calm 1.5px crystal hairline at rest (rAF auto-sleeps at 0% CPU)
 * - Sweeping the cursor across pulls a viscous Bezier liquid wave with
 *   lateral wave propagation, dual-layer glacier/white foam ribbon,
 *   micro splash droplets, and damped spring-overshoot rebound.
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

    const NODE_COUNT = 25;
    const nodes: WaveNode[] = Array.from({ length: NODE_COUNT }, () => ({
      y: 0,
      vy: 0,
    }));
    const trailNodes: WaveNode[] = Array.from({ length: NODE_COUNT }, () => ({
      y: 0,
      vy: 0,
    }));
    const droplets: SplashDroplet[] = [];

    let width = container.clientWidth || 960;
    const height = 76;
    const midY = height / 2;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || 960;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStatic();
    };

    const drawRibbon = (
      pts: WaveNode[],
      fillStyle: string,
      strokeStyle: string,
      lineWidth: number,
      thicknessScale: number
    ) => {
      const step = width / (NODE_COUNT - 1);
      ctx.beginPath();
      ctx.moveTo(0, midY);
      for (let i = 0; i < NODE_COUNT - 1; i++) {
        const x1 = i * step;
        const y1 = midY + pts[i].y * thicknessScale;
        const x2 = (i + 1) * step;
        const y2 = midY + pts[i + 1].y * thicknessScale;
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        ctx.quadraticCurveTo(x1, y1, cx, cy);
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

      // Crisp resting meniscus hairline
      const grad = ctx.createLinearGradient(0, midY, width, midY);
      if (dark) {
        grad.addColorStop(0, "rgba(125, 211, 252, 0)");
        grad.addColorStop(0.18, "rgba(125, 211, 252, 0.35)");
        grad.addColorStop(0.5, "rgba(255, 255, 255, 0.65)");
        grad.addColorStop(0.82, "rgba(249, 168, 212, 0.35)");
        grad.addColorStop(1, "rgba(249, 168, 212, 0)");
      } else {
        grad.addColorStop(0, "rgba(14, 165, 233, 0)");
        grad.addColorStop(0.18, "rgba(56, 189, 248, 0.42)");
        grad.addColorStop(0.5, "rgba(255, 255, 255, 0.92)");
        grad.addColorStop(0.82, "rgba(244, 114, 182, 0.38)");
        grad.addColorStop(1, "rgba(244, 114, 182, 0)");
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // Tiny central diamond crest
      ctx.save();
      ctx.translate(width / 2, midY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = dark
        ? "rgba(186, 230, 253, 0.78)"
        : "rgba(255, 255, 255, 0.95)";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    };

    let rafId = 0;
    let running = false;

    const tick = () => {
      let maxEnergy = 0;
      const stiffness = 0.095;
      const damping = 0.85;
      const spread = 0.22;

      // Primary snow-white liquid wave spring update
      for (let i = 1; i < NODE_COUNT - 1; i++) {
        const force = -stiffness * nodes[i].y;
        nodes[i].vy = (nodes[i].vy + force) * damping;
        nodes[i].y += nodes[i].vy;
      }

      // Lateral wave propagation (2 passes for crisp liquid tension)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < NODE_COUNT - 1; i++) {
          const leftDelta = spread * (nodes[i].y - nodes[i - 1].y);
          const rightDelta = spread * (nodes[i].y - nodes[i + 1].y);
          nodes[i - 1].vy += leftDelta;
          nodes[i + 1].vy += rightDelta;
        }
      }
      nodes[0].y = 0;
      nodes[0].vy = 0;
      nodes[NODE_COUNT - 1].y = 0;
      nodes[NODE_COUNT - 1].vy = 0;

      // Secondary trailing glacier-blue wave (slightly slower viscous lag like waaark!)
      for (let i = 1; i < NODE_COUNT - 1; i++) {
        const target = nodes[i].y * 0.78;
        trailNodes[i].vy = (trailNodes[i].vy + (target - trailNodes[i].y) * 0.14) * 0.82;
        trailNodes[i].y += trailNodes[i].vy;
        maxEnergy = Math.max(
          maxEnergy,
          Math.abs(nodes[i].y) + Math.abs(nodes[i].vy),
          Math.abs(trailNodes[i].y) + Math.abs(trailNodes[i].vy)
        );
      }

      ctx.clearRect(0, 0, width, height);
      const dark = isDarkRef.current;

      // Layer 1: Trailing translucent glacier-cyan liquid body
      drawRibbon(
        trailNodes,
        dark ? "rgba(56, 189, 248, 0.22)" : "rgba(56, 189, 248, 0.24)",
        dark ? "rgba(125, 211, 252, 0.55)" : "rgba(14, 165, 233, 0.55)",
        2,
        1.12
      );

      // Layer 2: Leading crisp snow-white liquid foam crest (Waaark signature!)
      drawRibbon(
        nodes,
        dark ? "rgba(224, 242, 254, 0.16)" : "rgba(255, 255, 255, 0.45)",
        dark ? "rgba(240, 249, 255, 0.92)" : "rgba(255, 255, 255, 0.98)",
        2.2,
        1
      );

      // Layer 3: Micro flying liquid droplets off fast wave peaks
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.12;
        d.alpha *= 0.92;
        if (d.alpha < 0.04) {
          droplets.splice(i, 1);
          continue;
        }
        maxEnergy = Math.max(maxEnergy, 1);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle =
          d.tint === "sakura"
            ? `rgba(249, 168, 212, ${d.alpha.toFixed(3)})`
            : d.tint === "cyan"
              ? `rgba(125, 211, 252, ${d.alpha.toFixed(3)})`
              : `rgba(255, 255, 255, ${d.alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (maxEnergy > 0.06 || droplets.length > 0) {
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
    const impulseAt = (clientX: number, clientY: number, multiplier = 1) => {
      if (prefersReduced) return;
      const rect = container.getBoundingClientRect();
      const relX = Math.max(0, Math.min(width, clientX - rect.left));
      const relY = clientY - rect.top;
      const deltaY = lastY === null ? 6 : relY - lastY;
      lastY = relY;

      const idx = Math.round((relX / Math.max(width, 1)) * (NODE_COUNT - 1));
      const clampedVel = Math.max(-24, Math.min(24, deltaY * 1.15 * multiplier));

      for (let offset = -2; offset <= 2; offset++) {
        const k = idx + offset;
        if (k <= 0 || k >= NODE_COUNT - 1) continue;
        const falloff = 1 - Math.abs(offset) * 0.28;
        nodes[k].vy += clampedVel * falloff;
      }

      // Spawn 2–3 tiny liquid snow droplets on energetic crossings
      if (Math.abs(clampedVel) > 6 && droplets.length < 18) {
        const count = Math.abs(clampedVel) > 14 ? 3 : 2;
        for (let n = 0; n < count; n++) {
          droplets.push({
            x: relX + (Math.random() - 0.5) * 18,
            y: midY + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 2.2,
            vy: (clampedVel > 0 ? 1 : -1) * (1.2 + Math.random() * 2.4),
            r: 1.8 + Math.random() * 2.2,
            alpha: 0.92,
            tint: n === 0 ? "white" : n === 1 ? "cyan" : "sakura",
          });
        }
      }

      wake();
    };

    const onPointerMove = (e: PointerEvent) => {
      impulseAt(e.clientX, e.clientY, 1);
    };
    const onPointerLeave = () => {
      lastY = null;
    };
    const onPointerDown = (e: PointerEvent) => {
      impulseAt(e.clientX, e.clientY, 1.8);
    };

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
      aria-hidden="true"
      className="group relative -my-6 flex h-[76px] w-full cursor-ns-resize select-none items-center justify-center overflow-visible"
      title={label || "划过触发液态张力波纹"}
    >
      <canvas ref={canvasRef} className="h-[76px] w-full" />
      {label && (
        <span className="pointer-events-none absolute rounded-full bg-white/75 px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.22em] text-sky-700/80 opacity-0 shadow-sm backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100 dark:bg-slate-900/75 dark:text-cyan-300/85">
          {label}
        </span>
      )}
    </div>
  );
}
