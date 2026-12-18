"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useYukiTheme } from "./ThemeProvider";

/**
 * Waaark-Inspired Two-Layer Liquid Wave Route Transition
 * - On route navigation, sweeps a fast (~560ms) asymmetric glacier-blue +
 *   pure snow-white organic Bezier liquid curtain across the viewport
 * - Dispatches `yukilog:fluid-wave` so the Navbar brand droplets hop in sync
 * - Zero overhead at rest (canvas unmounted/hidden when idle)
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme } = useYukiTheme();
  const isDarkRef = useRef(theme === "dark");
  const prevPathRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    isDarkRef.current = theme === "dark";
  }, [theme]);

  useEffect(() => {
    // Skip initial mount so first page paint is instant
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    window.dispatchEvent(new Event("yukilog:fluid-wave"));

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.style.opacity = "1";

    const DURATION = 580;
    const start = performance.now();
    let rafId = 0;

    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    const drawWaveBand = (
      progress: number,
      bandHeight: number,
      amp: number,
      phase: number,
      fill: string | CanvasGradient
    ) => {
      const baseY = -bandHeight - amp + progress * (vh + bandHeight * 2 + amp * 2);
      const segs = 16;
      const step = vw / segs;

      ctx.beginPath();
      // Top organic wave edge
      for (let i = 0; i <= segs; i++) {
        const x = i * step;
        const nx = i / segs;
        const y =
          baseY +
          Math.sin(nx * Math.PI * 2.1 + phase) * amp * Math.sin(progress * Math.PI) +
          Math.cos(nx * Math.PI * 3.4 - phase * 0.7) * (amp * 0.35) * Math.sin(progress * Math.PI);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // Bottom organic wave edge (returning right -> left)
      for (let i = segs; i >= 0; i--) {
        const x = i * step;
        const nx = i / segs;
        const y =
          baseY +
          bandHeight +
          Math.sin(nx * Math.PI * 1.9 + phase + 0.9) * (amp * 0.85) * Math.sin(progress * Math.PI);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const render = (now: number) => {
      const raw = Math.min(1, (now - start) / DURATION);
      const p = easeOutQuart(raw);
      const dark = isDarkRef.current;

      ctx.clearRect(0, 0, vw, vh);

      // Layer 1: Leading Waaark Glacier-Blue / Indigo Liquid Wave
      const grad1 = ctx.createLinearGradient(0, 0, vw, 0);
      if (dark) {
        grad1.addColorStop(0, "rgba(14, 116, 144, 0.78)");
        grad1.addColorStop(0.5, "rgba(56, 189, 248, 0.72)");
        grad1.addColorStop(1, "rgba(99, 102, 241, 0.78)");
      } else {
        grad1.addColorStop(0, "rgba(186, 230, 253, 0.88)");
        grad1.addColorStop(0.55, "rgba(125, 211, 252, 0.84)");
        grad1.addColorStop(1, "rgba(251, 207, 232, 0.78)");
      }
      drawWaveBand(Math.min(1, p * 1.08), 165, 58, p * 3.4, grad1);

      // Layer 2: Trailing Crisp Pure Snow-White Liquid Foam Crest (Waaark signature!)
      drawWaveBand(
        Math.max(0, p * 1.04 - 0.06),
        86,
        46,
        p * 3.8 + 1.1,
        dark ? "rgba(224, 242, 254, 0.88)" : "rgba(255, 255, 255, 0.95)"
      );

      if (raw < 1) {
        rafId = window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, vw, vh);
        canvas.style.opacity = "0";
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, vw, vh);
      canvas.style.opacity = "0";
    };
  }, [pathname]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[85] h-full w-full opacity-0"
      />
      <div key={pathname} className="page-crystal-enter">
        {children}
      </div>
    </>
  );
}
