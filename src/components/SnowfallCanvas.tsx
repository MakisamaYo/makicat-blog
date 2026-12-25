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

interface PowderPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  tint: "white" | "ice" | "pink";
}

interface SnowPawTrack {
  x: number;
  y: number;
  angle: number;
  alpha: number;
}

export function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { snowLevel, theme, pureMode } = useYukiTheme();
  const pointerWindRef = useRef(0);

  useEffect(() => {
    if (snowLevel === "off" || pureMode) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const isDark = theme === "dark";

    const BINS = 96;
    const snowHeight = new Float32Array(BINS);
    const backDrift = new Float32Array(BINS);

    // Pre-render offscreen snowflake sprites ONCE (eliminates 6,000+ createRadialGradient allocations/sec!)
    const orbSprite = document.createElement("canvas");
    orbSprite.width = 24;
    orbSprite.height = 24;
    const octx = orbSprite.getContext("2d");
    if (octx) {
      const rgb = isDark ? "224, 247, 255" : "255, 255, 255";
      const g = octx.createRadialGradient(12, 12, 0, 12, 12, 12);
      g.addColorStop(0, `rgba(${rgb}, 1)`);
      g.addColorStop(0.55, `rgba(${rgb}, 0.5)`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      octx.fillStyle = g;
      octx.fillRect(0, 0, 24, 24);
    }

    const crystalSprite = document.createElement("canvas");
    crystalSprite.width = 32;
    crystalSprite.height = 32;
    const cctx = crystalSprite.getContext("2d");
    if (cctx) {
      const crystalRgb = isDark ? "186, 230, 253" : "56, 189, 248";
      cctx.translate(16, 16);
      cctx.strokeStyle = `rgba(${crystalRgb}, 0.9)`;
      cctx.lineWidth = 1.6;
      cctx.lineCap = "round";
      const arm = 12;
      for (let k = 0; k < 3; k++) {
        cctx.rotate(Math.PI / 3);
        cctx.beginPath();
        cctx.moveTo(-arm, 0);
        cctx.lineTo(arm, 0);
        cctx.stroke();
        const br = arm * 0.34;
        cctx.beginPath();
        cctx.moveTo(arm * 0.55, 0);
        cctx.lineTo(arm * 0.55 + br * 0.6, -br * 0.6);
        cctx.moveTo(arm * 0.55, 0);
        cctx.lineTo(arm * 0.55 + br * 0.6, br * 0.6);
        cctx.moveTo(-arm * 0.55, 0);
        cctx.lineTo(-arm * 0.55 - br * 0.6, -br * 0.6);
        cctx.moveTo(-arm * 0.55, 0);
        cctx.lineTo(-arm * 0.55 - br * 0.6, br * 0.6);
        cctx.stroke();
      }
    }

    let rearGrad: CanvasGradient | string = "rgba(186, 230, 253, 0.48)";
    let frontGrad: CanvasGradient | string = "rgba(255, 255, 255, 0.88)";

    const rebuildSnowGradients = () => {
      const rg = ctx.createLinearGradient(0, height - 44, 0, height);
      if (isDark) {
        rg.addColorStop(0, "rgba(125, 211, 252, 0.34)");
        rg.addColorStop(1, "rgba(30, 58, 138, 0.52)");
      } else {
        rg.addColorStop(0, "rgba(147, 213, 253, 0.52)");
        rg.addColorStop(1, "rgba(186, 230, 253, 0.78)");
      }
      rearGrad = rg;

      const fg = ctx.createLinearGradient(0, height - 38, 0, height);
      if (isDark) {
        fg.addColorStop(0, "rgba(224, 247, 255, 0.58)");
        fg.addColorStop(1, "rgba(125, 211, 252, 0.34)");
      } else {
        fg.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        fg.addColorStop(1, "rgba(224, 242, 254, 0.98)");
      }
      frontGrad = fg;
    };

    const seedDrift = () => {
      for (let i = 0; i < BINS; i++) {
        const u = i / (BINS - 1);
        const edgeLift = Math.pow(Math.abs(u - 0.5) * 2, 1.8) * 10;
        const undulation =
          Math.sin(u * Math.PI * 5.5) * 3.6 + Math.cos(u * Math.PI * 11) * 1.9;
        snowHeight[i] = Math.max(7, 12 + edgeLift + undulation);
        backDrift[i] = Math.max(11, 18 + edgeLift * 1.25 + Math.cos(u * Math.PI * 4.2) * 4.5);
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      // 1x CSS pixel buffer cuts HiDPI fill-rate by ~36% with identical soft snow rendering
      canvas.width = Math.floor(width);
      canvas.height = Math.floor(height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      rebuildSnowGradients();
    };

    seedDrift();
    resize();

    const count = snowLevel === "blizzard" ? 78 : 44;
    const flakes: Flake[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: i % 5 === 0 ? 3.2 + Math.random() * 4.5 : 1.4 + Math.random() * 2.8,
      speedY:
        (snowLevel === "blizzard" ? 1.15 : 0.52) + Math.random() * 1.15,
      speedX: (Math.random() - 0.5) * 0.4,
      opacity: 0.35 + Math.random() * 0.55,
      crystal: i % 5 === 0,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.015,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.25 + Math.random() * 0.55,
    }));

    const puffs: PowderPuff[] = [];
    const pawTracks: SnowPawTrack[] = [];
    let lastPawX = -999;

    const spawnPuff = (
      x: number,
      y: number,
      n: number,
      speedScale = 1
    ) => {
      const tints: Array<"white" | "ice" | "pink"> = ["white", "ice", "pink"];
      for (let k = 0; k < n; k++) {
        if (puffs.length > 90) puffs.shift();
        const ang = -Math.PI * (0.12 + Math.random() * 0.76);
        const spd = (0.7 + Math.random() * 2.2) * speedScale;
        puffs.push({
          x: x + (Math.random() - 0.5) * 8,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.35,
          r: 1.2 + Math.random() * 2.2,
          life: 0,
          maxLife: 24 + Math.random() * 20,
          tint: tints[k % tints.length],
        });
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const normalized = (e.clientX / Math.max(width, 1) - 0.5) * 1.4;
      pointerWindRef.current = normalized;

      // Interactive Snow-Brush / Plow & Kitty Paw Stamps near bottom snowdrift!
      if (e.clientY > height - 92) {
        const bin = Math.max(
          0,
          Math.min(BINS - 1, Math.floor((e.clientX / Math.max(width, 1)) * BINS))
        );
        // Carve center furrow and displace snow onto side shoulders for visible plowing
        let displaced = 0;
        for (let offset = -3; offset <= 3; offset++) {
          const b = bin + offset;
          if (b < 0 || b >= BINS) continue;
          const falloff = 1 - Math.abs(offset) / 4;
          const prev = snowHeight[b];
          const next = Math.max(4, prev - 3.2 * falloff);
          displaced += prev - next;
          snowHeight[b] = next;
        }
        const pushPerShoulder = displaced * 0.16;
        for (const offset of [-5, -4, 4, 5]) {
          const b = bin + offset;
          if (b < 0 || b >= BINS) continue;
          snowHeight[b] = Math.min(38, snowHeight[b] + pushPerShoulder);
        }
        // Kick up sparkling powder snow!
        spawnPuff(e.clientX, height - snowHeight[bin] - 2, 5, 1.55);

        // Stamp delicate fading snow-kitty paw print along the snowbank
        if (Math.abs(e.clientX - lastPawX) > 64) {
          lastPawX = e.clientX;
          if (pawTracks.length > 10) pawTracks.shift();
          pawTracks.push({
            x: e.clientX,
            y: height - Math.max(5, snowHeight[bin] * 0.55),
            angle: (Math.random() - 0.5) * 0.45,
            alpha: 0.78,
          });
        }
      }
    };

    let scrollingUntil = 0;
    let routeBusyUntil = 0;
    const onScroll = () => {
      scrollingUntil = performance.now() + 140;
    };
    const onRouteBusy = () => {
      routeBusyUntil = performance.now() + 360;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("yukilog:route-busy", onRouteBusy);

    let animId = 0;
    let lastFrameAt = 0;

    const drawMiniPaw = (x: number, y: number, angle: number, alpha: number, darkMode: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = darkMode
        ? `rgba(125, 211, 252, ${(alpha * 0.7).toFixed(3)})`
        : `rgba(56, 189, 248, ${(alpha * 0.68).toFixed(3)})`;
      // Main pad
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 3.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      // 3 tiny toe beans
      const toes = [
        [-3.2, -2.0],
        [0, -3.2],
        [3.2, -2.0],
      ];
      for (const [tx, ty] of toes) {
        ctx.beginPath();
        ctx.arc(tx, ty, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawSnowCurve = (
      heights: Float32Array,
      fillStyle: CanvasGradient | string,
      strokeStyle: string,
      haloStyle?: string
    ) => {
      const stepX = width / (BINS - 1);
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height - heights[0]);

      for (let i = 0; i < BINS - 1; i++) {
        const x0 = i * stepX;
        const y0 = height - heights[i];
        const x1 = (i + 1) * stepX;
        const y1 = height - heights[i + 1];
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        ctx.quadraticCurveTo(x0, y0, mx, my);
      }

      ctx.lineTo(width, height - heights[BINS - 1]);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();

      // Subtle ice-blue outer rim halo for contrast over white wallpaper areas
      const traceCrest = () => {
        ctx.beginPath();
        ctx.moveTo(0, height - heights[0]);
        for (let i = 0; i < BINS - 1; i++) {
          const x0 = i * stepX;
          const y0 = height - heights[i];
          const x1 = (i + 1) * stepX;
          const y1 = height - heights[i + 1];
          ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
        }
      };

      if (haloStyle) {
        traceCrest();
        ctx.strokeStyle = haloStyle;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Luminous top frost rim
      traceCrest();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = haloStyle ? 1.6 : 1.25;
      ctx.stroke();
    };

    const render = (now: number) => {
      if (document.hidden) {
        animId = 0;
        return;
      }

      // Yield main-thread & GPU budget during route transition mount/paint
      if (now < routeBusyUntil) {
        lastFrameAt = now;
        animId = requestAnimationFrame(render);
        return;
      }

      // Smooth ~35fps pacing; yields briefly to ~18fps during active wheel scroll so page scroll stays 60fps
      const minInterval = now < scrollingUntil ? 55 : 28;
      const elapsed = now - lastFrameAt;
      if (elapsed < minInterval) {
        animId = requestAnimationFrame(render);
        return;
      }
      const dt = Math.min(2.6, elapsed / 16.67);
      lastFrameAt = now;

      ctx.clearRect(0, 0, width, height);

      // 1) Update & draw falling snowflakes via pre-rendered offscreen sprites
      for (const f of flakes) {
        f.swayPhase += 0.014 * dt;
        f.y += f.speedY * dt;
        f.x +=
          (f.speedX +
            Math.sin(f.swayPhase) * f.swayAmp +
            pointerWindRef.current * (f.r * 0.14)) *
          dt;
        f.angle += f.spin * dt;

        if (f.x > width + 16) f.x = -16;
        if (f.x < -16) f.x = width + 16;

        const bin = Math.max(
          0,
          Math.min(BINS - 1, Math.floor((f.x / Math.max(width, 1)) * BINS))
        );
        const groundY = height - snowHeight[bin];

        // Snowflake physically lands on the bottom snowdrift!
        if (f.y >= groundY) {
          const deposit = f.crystal ? 1.25 : 0.5;
          snowHeight[bin] = Math.min(38, snowHeight[bin] + deposit);
          if (bin > 0) snowHeight[bin - 1] = Math.min(38, snowHeight[bin - 1] + deposit * 0.45);
          if (bin < BINS - 1) snowHeight[bin + 1] = Math.min(38, snowHeight[bin + 1] + deposit * 0.45);

          if (f.crystal) {
            spawnPuff(f.x, groundY, 2, 0.85);
          }

          f.y = -14;
          f.x = Math.random() * width;
          continue;
        }

        if (f.crystal) {
          const sz = f.r * 3.1;
          ctx.save();
          ctx.globalAlpha = f.opacity * 0.88;
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.drawImage(crystalSprite, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        } else {
          const d = f.r * 2.8;
          ctx.globalAlpha = f.opacity;
          ctx.drawImage(orbSprite, f.x - d * 0.5, f.y - d * 0.5, d, d);
        }
      }
      ctx.globalAlpha = 1;

      // 2) Smooth snowdrift diffusion + gentle equilibrium melt
      for (let i = 1; i < BINS - 1; i++) {
        const avg = (snowHeight[i - 1] + snowHeight[i] * 6 + snowHeight[i + 1]) / 8;
        snowHeight[i] = Math.max(8, avg - 0.003 * dt);
      }

      // 3) Render Dual-Layer Translucent Winter Snowdrift Horizon using cached gradients
      drawSnowCurve(
        backDrift,
        rearGrad,
        isDark ? "rgba(186, 230, 253, 0.38)" : "rgba(255, 255, 255, 0.72)"
      );
      drawSnowCurve(
        snowHeight,
        frontGrad,
        isDark ? "rgba(224, 247, 255, 0.82)" : "rgba(255, 255, 255, 0.99)",
        isDark ? "rgba(56, 189, 248, 0.36)" : "rgba(125, 211, 252, 0.58)"
      );

      // 4) Draw Fading Snow-Kitty Paw Tracks along the snowbank
      for (let i = pawTracks.length - 1; i >= 0; i--) {
        const pt = pawTracks[i];
        pt.alpha -= 0.0045;
        if (pt.alpha <= 0.02) {
          pawTracks.splice(i, 1);
          continue;
        }
        drawMiniPaw(pt.x, pt.y, pt.angle, pt.alpha, isDark);
      }

      // 5) Draw Sparkling Powder-Snow Puffs (landing & mouse snow-brush!)
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065; // soft snow gravity
        p.vx *= 0.97;
        const remain = 1 - p.life / p.maxLife;
        if (remain <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        const rgb =
          p.tint === "pink"
            ? "249, 168, 212"
            : p.tint === "ice"
              ? "125, 211, 252"
              : "255, 255, 255";
        ctx.fillStyle = `rgba(${rgb}, ${(remain * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * remain, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    const onVisibility = () => {
      if (!document.hidden && !animId) {
        lastFrameAt = performance.now();
        animId = requestAnimationFrame(render);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    animId = requestAnimationFrame(render);
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("yukilog:route-busy", onRouteBusy);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [snowLevel, theme, pureMode]);

  if (snowLevel === "off" || pureMode) return null;

  return (
    <canvas
      ref={canvasRef}
      data-snowfall-layer="true"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full transition-opacity duration-500"
    />
  );
}
