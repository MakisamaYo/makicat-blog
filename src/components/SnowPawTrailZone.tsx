"use client";

import { useEffect, useRef } from "react";
import { useYukiTheme } from "./ThemeProvider";

interface PawPrint {
  x: number;
  y: number;
  angle: number; // radians, pointing along travel direction
  scale: number;
  bornAt: number;
  holdMs: number;
  fadeMs: number;
  tint: "ice" | "sakura";
}

interface PowderPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  kind: "spark" | "powder";
  tint: "white" | "ice" | "sakura";
}

interface MeowWhisper {
  x: number;
  y: number;
  vy: number;
  text: string;
  alpha: number;
}

const MEOW_NOTES = ["喵~", "踩雪 ❄", "🐾", "噗簌~", "软乎乎"];

/**
 * 「雪地猫猫爪印过渡带」 (Snow Drift Cat-Paw Trail)
 * - Not a line or bordered box: a feather-edged invisible snowdrift breathing zone
 * - Gliding the cursor stamps alternating left/right 3D snow-pressed kitten paw prints
 *   aligned to the movement vector, kicking up micro snow powder that slowly melts away
 * - Clicking dispatches a playful invisible snow-cat dashing in a gentle arc with rapid paws
 * - Auto-sleeps at 0% CPU when all prints have melted
 */
export function SnowPawTrailZone() {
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

    const paws: PawPrint[] = [];
    const puffs: PowderPuff[] = [];
    const whispers: MeowWhisper[] = [];
    const scheduledTimeouts = new Set<number>();

    let width = container.clientWidth || 960;
    const height = 84;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let lastPawX: number | null = null;
    let lastPawY: number | null = null;
    let stepParity = 1;
    let stepCount = 0;

    let rafId = 0;
    let running = false;

    const resize = () => {
      width = container.clientWidth || 960;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) drawDormantTrail();
    };

    const drawSinglePaw = (
      x: number,
      y: number,
      angle: number,
      scale: number,
      alpha: number,
      tint: "ice" | "sakura",
      dark: boolean
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(x, y);
      // Paw geometry points upward (-Y), so rotate by angle + PI/2
      ctx.rotate(angle + Math.PI / 2);
      ctx.scale(scale, scale);

      const drawShapes = () => {
        // Central rounded-heart metacarpal pad
        ctx.beginPath();
        ctx.ellipse(0, 3.2, 4.4, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // 4 delicate toe beans in a natural kitten arc
        const toes = [
          { tx: -5.4, ty: -1.8, rx: 1.75, ry: 2.3, rot: -0.35 },
          { tx: -2.0, ty: -4.4, rx: 1.85, ry: 2.5, rot: -0.12 },
          { tx: 2.0, ty: -4.4, rx: 1.85, ry: 2.5, rot: 0.12 },
          { tx: 5.4, ty: -1.8, rx: 1.75, ry: 2.3, rot: 0.35 },
        ];
        for (const t of toes) {
          ctx.beginPath();
          ctx.ellipse(t.tx, t.ty, t.rx, t.ry, t.rot, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // 1) Crisp snow-white raised outer rim (lower-right light catch)
      ctx.save();
      ctx.translate(0.9, 1.1);
      ctx.fillStyle = dark
        ? `rgba(224, 242, 254, ${(alpha * 0.55).toFixed(3)})`
        : `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`;
      drawShapes();
      ctx.restore();

      // 2) Recessed frost-blue / soft sakura snow indentation
      ctx.fillStyle =
        tint === "sakura"
          ? dark
            ? `rgba(249, 168, 212, ${(alpha * 0.62).toFixed(3)})`
            : `rgba(244, 114, 182, ${(alpha * 0.42).toFixed(3)})`
          : dark
            ? `rgba(56, 189, 248, ${(alpha * 0.58).toFixed(3)})`
            : `rgba(14, 116, 198, ${(alpha * 0.34).toFixed(3)})`;
      drawShapes();

      // 3) Subtle crisp frosted core glint
      ctx.save();
      ctx.translate(-0.4, -0.5);
      ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * (dark ? 0.35 : 0.45)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 3.0, 2.3, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    const drawFourPointSpark = (
      x: number,
      y: number,
      size: number,
      color: string
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.5);
      ctx.quadraticCurveTo(0, 0, size * 1.5, 0);
      ctx.quadraticCurveTo(0, 0, 0, size * 1.5);
      ctx.quadraticCurveTo(0, 0, -size * 1.5, 0);
      ctx.quadraticCurveTo(0, 0, 0, -size * 1.5);
      ctx.fill();
      ctx.restore();
    };

    /**
     * Subtle, charming resting hint: 4 faint fading snow-paw prints gently curving near the left,
     * inviting discovery without any lines, borders, or text clutter.
     */
    const drawDormantTrail = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDarkRef.current;
      const baseX = Math.max(48, width * 0.42);
      const samples = [
        { dx: -48, dy: 6, ang: -0.1, a: 0.22 },
        { dx: -16, dy: -5, ang: -0.05, a: 0.32 },
        { dx: 16, dy: 5, ang: 0.02, a: 0.42 },
        { dx: 48, dy: -4, ang: -0.06, a: 0.5 },
      ];
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        drawSinglePaw(
          baseX + s.dx,
          height / 2 + s.dy,
          s.ang,
          0.95,
          s.a,
          i === 3 ? "sakura" : "ice",
          dark
        );
      }
    };

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDarkRef.current;

      // Render active melting paw prints
      for (let i = paws.length - 1; i >= 0; i--) {
        const p = paws[i];
        const age = now - p.bornAt;
        const total = p.holdMs + p.fadeMs;
        if (age >= total) {
          paws.splice(i, 1);
          continue;
        }
        // Soft stamp-in (120ms) -> hold -> gradual melt
        const enter = Math.min(1, age / 120);
        const exit =
          age > p.holdMs ? 1 - (age - p.holdMs) / p.fadeMs : 1;
        const alpha = enter * exit * 0.92;
        const popScale = p.scale * (0.86 + 0.14 * enter);
        drawSinglePaw(p.x, p.y, p.angle, popScale, alpha, p.tint, dark);
      }

      // Render kicked-up powder snow & crystal sparkles
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        pf.x += pf.vx;
        pf.y += pf.vy;
        pf.vx *= 0.96;
        pf.vy += 0.025;
        pf.alpha *= 0.935;
        if (pf.alpha < 0.03) {
          puffs.splice(i, 1);
          continue;
        }
        const color =
          pf.tint === "sakura"
            ? `rgba(249, 168, 212, ${pf.alpha.toFixed(3)})`
            : pf.tint === "ice"
              ? `rgba(125, 211, 252, ${pf.alpha.toFixed(3)})`
              : `rgba(255, 255, 255, ${pf.alpha.toFixed(3)})`;

        if (pf.kind === "spark") {
          drawFourPointSpark(pf.x, pf.y, pf.size, color);
        } else {
          ctx.beginPath();
          ctx.arc(pf.x, pf.y, pf.size, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }

      // Render gentle floating meow whispers on click
      for (let i = whispers.length - 1; i >= 0; i--) {
        const w = whispers[i];
        w.y += w.vy;
        w.alpha *= 0.962;
        if (w.alpha < 0.04) {
          whispers.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.font = "600 11px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = dark
          ? `rgba(224, 242, 254, ${w.alpha.toFixed(3)})`
          : `rgba(14, 116, 198, ${w.alpha.toFixed(3)})`;
        ctx.fillText(w.text, w.x, w.y);
        ctx.restore();
      }

      if (paws.length > 0 || puffs.length > 0 || whispers.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        running = false;
        drawDormantTrail();
      }
    };

    const wake = () => {
      if (prefersReduced || running) return;
      running = true;
      rafId = window.requestAnimationFrame(render);
    };

    const stampPaw = (
      x: number,
      y: number,
      angle: number,
      tint: "ice" | "sakura",
      scale = 1
    ) => {
      // Offset alternating left & right perpendicular to travel angle like a real cat gait
      const perp = angle + Math.PI / 2;
      const strideOffset = stepParity * 6.5;
      stepParity = -stepParity;
      stepCount += 1;

      const px = Math.max(16, Math.min(width - 16, x + Math.cos(perp) * strideOffset));
      const py = Math.max(14, Math.min(height - 14, y + Math.sin(perp) * strideOffset));

      if (paws.length > 52) paws.shift();
      paws.push({
        x: px,
        y: py,
        angle,
        scale,
        bornAt: performance.now(),
        holdMs: 2400,
        fadeMs: 2200,
        tint,
      });

      // Kick up 3 weightless powder-snow crystals
      for (let k = 0; k < 3; k++) {
        if (puffs.length > 64) puffs.shift();
        const backAng = angle + Math.PI + (Math.random() - 0.5) * 1.4;
        const speed = 0.5 + Math.random() * 1.3;
        puffs.push({
          x: px + (Math.random() - 0.5) * 6,
          y: py + (Math.random() - 0.5) * 6,
          vx: Math.cos(backAng) * speed,
          vy: Math.sin(backAng) * speed - 0.45,
          size: 1.6 + Math.random() * 2.1,
          alpha: 0.9,
          kind: k === 0 ? "spark" : "powder",
          tint: tint === "sakura" && k === 0 ? "sakura" : k === 1 ? "ice" : "white",
        });
      }

      wake();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (lastPawX === null || lastPawY === null) {
        lastPawX = x;
        lastPawY = y;
        stampPaw(x, y, 0, "ice", 0.98);
        return;
      }

      const dx = x - lastPawX;
      const dy = y - lastPawY;
      const dist = Math.hypot(dx, dy);
      if (dist >= 28) {
        const angle = Math.atan2(dy, dx);
        lastPawX = x;
        lastPawY = y;
        const isSakura = stepCount % 5 === 4;
        stampPaw(x, y, angle, isSakura ? "sakura" : "ice", 0.96 + Math.random() * 0.12);
      }
    };

    const onPointerLeave = () => {
      lastPawX = null;
      lastPawY = null;
    };

    // Click easter egg: an invisible playful snow-cat dashes in a gentle curving sprint!
    const onPointerDown = (e: PointerEvent) => {
      if (prefersReduced) return;
      const rect = container.getBoundingClientRect();
      const startX = e.clientX - rect.left;
      const startY = Math.max(20, Math.min(height - 20, e.clientY - rect.top));
      const dir = startX > width * 0.62 ? -1 : 1;

      whispers.push({
        x: startX,
        y: Math.max(18, startY - 12),
        vy: -0.55,
        text: MEOW_NOTES[Math.floor(Math.random() * MEOW_NOTES.length)],
        alpha: 0.95,
      });
      wake();

      const totalSteps = 8;
      for (let i = 0; i < totalSteps; i++) {
        const tid = window.setTimeout(() => {
          scheduledTimeouts.delete(tid);
          const progress = i / (totalSteps - 1);
          const cx = startX + dir * i * 32;
          if (cx < 14 || cx > width - 14) return;
          const cy =
            startY + Math.sin(progress * Math.PI * 1.4) * (dir > 0 ? -12 : 12);
          const slope = Math.cos(progress * Math.PI * 1.4) * 0.28;
          const angle = dir > 0 ? slope : Math.PI - slope;
          stampPaw(
            cx,
            cy,
            angle,
            i % 3 === 0 ? "sakura" : "ice",
            0.94 + Math.random() * 0.14
          );
        }, i * 75);
        scheduledTimeouts.add(tid);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave);
    container.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      scheduledTimeouts.forEach((tid) => window.clearTimeout(tid));
      scheduledTimeouts.clear();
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
      aria-label="雪地猫猫爪印互动区"
      title="划过踩出一串会慢慢融化的雪地猫爪印 · 点击召唤小雪猫跑过"
      className="group relative -my-8 flex h-[84px] w-full cursor-pointer select-none items-center justify-center overflow-hidden rounded-full"
      style={{
        background:
          "radial-gradient(ellipse 68% 72% at 50% 50%, rgba(255, 255, 255, 0.26) 0%, rgba(186, 230, 253, 0.1) 52%, transparent 80%)",
      }}
    >
      <canvas ref={canvasRef} className="h-[84px] w-full" />
      <span className="pointer-events-none absolute bottom-1 rounded-full bg-white/65 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-sky-700/90 opacity-0 backdrop-blur-md transition-opacity duration-500 group-hover:opacity-100 dark:bg-slate-900/65 dark:text-sky-200/90">
        🐾 划过踩雪留印 · 点击召唤小雪猫跑过
      </span>
    </div>
  );
}
