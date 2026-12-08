"use client";

import { useEffect, useRef } from "react";
import { useYukiTheme } from "./ThemeProvider";

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  opacity: number;
  crystal: boolean;
  angle: number;
  spin: number;
  swayPhase: number;
  swayAmp: number;
}

export function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { snowLevel, theme } = useYukiTheme();
  const pointerWindRef = useRef(0);

  useEffect(() => {
    if (snowLevel === "off") return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = snowLevel === "blizzard" ? 115 : 52;
    const flakes: Flake[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: i % 5 === 0 ? 3.2 + Math.random() * 4.5 : 1.4 + Math.random() * 2.8,
      speedY:
        (snowLevel === "blizzard" ? 1.1 : 0.48) + Math.random() * 1.15,
      speedX: (Math.random() - 0.5) * 0.4,
      opacity: 0.35 + Math.random() * 0.55,
      crystal: i % 5 === 0,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.015,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.25 + Math.random() * 0.55,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onMouseMove = (e: MouseEvent) => {
      const normalized = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 1.4;
      pointerWindRef.current = normalized;
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let animId = 0;

    const drawCrystal = (f: Flake, strokeColor: string) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.15;
      ctx.lineCap = "round";
      const arm = f.r * 1.35;
      for (let k = 0; k < 3; k++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-arm, 0);
        ctx.lineTo(arm, 0);
        ctx.stroke();
        // tiny branch ticks
        const branch = arm * 0.32;
        ctx.beginPath();
        ctx.moveTo(arm * 0.55, 0);
        ctx.lineTo(arm * 0.55 + branch * 0.6, -branch * 0.6);
        ctx.moveTo(arm * 0.55, 0);
        ctx.lineTo(arm * 0.55 + branch * 0.6, branch * 0.6);
        ctx.moveTo(-arm * 0.55, 0);
        ctx.lineTo(-arm * 0.55 - branch * 0.6, -branch * 0.6);
        ctx.moveTo(-arm * 0.55, 0);
        ctx.lineTo(-arm * 0.55 - branch * 0.6, branch * 0.6);
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = theme === "dark";

      for (const f of flakes) {
        f.swayPhase += 0.014;
        f.y += f.speedY;
        f.x +=
          f.speedX +
          Math.sin(f.swayPhase) * f.swayAmp +
          pointerWindRef.current * (f.r * 0.14);
        f.angle += f.spin;

        if (f.y > height + 16) {
          f.y = -16;
          f.x = Math.random() * width;
        }
        if (f.x > width + 16) f.x = -16;
        if (f.x < -16) f.x = width + 16;

        const baseRgb = isDark ? "224, 247, 255" : "255, 255, 255";
        const crystalRgb = isDark ? "186, 230, 253" : "56, 189, 248";

        if (f.crystal) {
          drawCrystal(f, `rgba(${crystalRgb}, ${f.opacity * 0.85})`);
        } else {
          ctx.beginPath();
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.4);
          grad.addColorStop(0, `rgba(${baseRgb}, ${f.opacity})`);
          grad.addColorStop(1, `rgba(${baseRgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.arc(f.x, f.y, f.r * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [snowLevel, theme]);

  if (snowLevel === "off") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
