"use client";

import { useEffect, useRef, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";

type DayPhase = "dawn" | "day" | "dusk" | "evening";

interface BokehMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  depth: number;
  phase: number;
  tint: "ice" | "pearl" | "sakura";
}

interface TwinkleStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
  tint: "ice" | "sakura" | "white";
}

interface ShootingStar {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  tint: "ice" | "sakura";
}

interface CausticSpark {
  x: number;
  yRatio: number;
  rx: number;
  ry: number;
  phase: number;
  speed: number;
}

function getLocalDayPhase(): DayPhase {
  const h = new Date().getHours();
  if (h >= 5 && h < 9) return "dawn";
  if (h >= 9 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "evening";
}

const DAY_PHASE_VEIL: Record<DayPhase, string> = {
  dawn: "from-sky-200/18 via-indigo-100/8 to-cyan-200/18",
  day: "from-sky-100/12 via-transparent to-blue-200/18",
  dusk: "from-pink-200/18 via-sky-100/8 to-indigo-200/20",
  evening: "from-sky-900/14 via-blue-950/6 to-indigo-950/20",
};

export function AmbientBackdrop() {
  const { theme } = useYukiTheme();
  const isDark = theme === "dark";

  const [dayPhase, setDayPhase] = useState<DayPhase>("day");
  const isDarkRef = useRef(isDark);
  const bgmPlayingRef = useRef(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftOrbRef = useRef<HTMLDivElement | null>(null);
  const rightOrbRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  // SSR-safe local Galgame time-of-day atmosphere glaze
  useEffect(() => {
    setDayPhase(getLocalDayPhase());
    const id = window.setInterval(() => {
      setDayPhase(getLocalDayPhase());
    }, 60_000 * 5);
    return () => window.clearInterval(id);
  }, []);

  // Listen to global BGM playback status for acoustic resonance
  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<{ playing?: boolean }>).detail;
      if (detail && typeof detail.playing === "boolean") {
        bgmPlayingRef.current = detail.playing;
      }
    };
    window.addEventListener("yukilog:bgm-state", onState);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onState);
  }, []);

  // Unified Living ACG Engine: 2.5D Parallax + Pool Caustics / God Rays + Night Aurora & Shooting Stars + BGM Glow
  useEffect(() => {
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
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Depth-of-field bokeh motes (shared Day water-light & Night starlight)
    const motes: BokehMote[] = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 3 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -(0.12 + Math.random() * 0.28),
      depth: 0.4 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      tint: i % 5 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "pearl",
    }));

    // Daytime pool water caustic sparkles across lower pool region
    const caustics: CausticSpark[] = Array.from({ length: 16 }, () => ({
      x: Math.random() * width,
      yRatio: 0.62 + Math.random() * 0.35,
      rx: 28 + Math.random() * 64,
      ry: 5 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      speed: 0.45 + Math.random() * 0.65,
    }));

    // Nighttime 4-point anime sparkle stars
    const stars: TwinkleStar[] = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.55,
      size: 2.2 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.4,
      tint: i % 4 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    const meteor: ShootingStar = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      length: 120,
      life: 0,
      maxLife: 1,
      tint: "ice",
    };
    let nextMeteorAt = performance.now() + 2600 + Math.random() * 3200;

    // Smooth mouse parallax targets
    let targetMx = 0;
    let targetMy = 0;
    let currMx = 0;
    let currMy = 0;

    const onMouseMove = (e: MouseEvent) => {
      targetMx = (e.clientX / Math.max(width, 1) - 0.5) * 2; // -1..1
      targetMy = (e.clientY / Math.max(height, 1) - 0.5) * 2; // -1..1
    };

    const onMouseLeave = () => {
      targetMx = 0;
      targetMy = 0;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);

    const freqData = new Uint8Array(48);
    let smoothEnergy = 0;
    let rafId = 0;

    const drawFourPointStar = (
      x: number,
      y: number,
      size: number,
      alpha: number,
      tint: "ice" | "sakura" | "white"
    ) => {
      const color =
        tint === "sakura"
          ? `rgba(251, 207, 232, ${alpha})`
          : tint === "ice"
            ? `rgba(186, 230, 253, ${alpha})`
            : `rgba(255, 255, 255, ${alpha})`;

      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.6);
      ctx.quadraticCurveTo(0, 0, size * 1.6, 0);
      ctx.quadraticCurveTo(0, 0, 0, size * 1.6);
      ctx.quadraticCurveTo(0, 0, -size * 1.6, 0);
      ctx.quadraticCurveTo(0, 0, 0, -size * 1.6);
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const t = now * 0.001;
      const dark = isDarkRef.current;

      // 1) Read real BGM Web Audio energy smoothly (zero React re-renders)
      let rawEnergy = 0;
      if (bgmPlayingRef.current) {
        const analyser = window.__yukilogAudio?.getAnalyser?.() || null;
        if (analyser) {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          for (let i = 1; i <= 18; i++) sum += freqData[i];
          rawEnergy = Math.min(1, sum / (18 * 195));
        }
        // Fallback subtle gentle pulse for synth tracks when analyser has low energy
        if (rawEnergy < 0.05) {
          rawEnergy = 0.16 + 0.1 * Math.sin(t * 2.1);
        }
      }
      smoothEnergy += (rawEnergy - smoothEnergy) * 0.08;

      // 2) Smooth 2.5D Ken Burns Cinema Breathing + Damped Mouse Parallax
      currMx += (targetMx - currMx) * 0.045;
      currMy += (targetMy - currMy) * 0.045;

      const stage = stageRef.current;
      if (stage) {
        const breathScale =
          1.055 + Math.sin(t * 0.22) * 0.016 + smoothEnergy * 0.012;
        const driftX = -currMx * 13 + Math.sin(t * 0.17) * 3.5;
        const driftY = -currMy * 8.5 + Math.cos(t * 0.15) * 2.5;
        stage.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${breathScale.toFixed(4)})`;
      }

      // 3) Modulate luminous glassmorphism edge orbs with BGM energy
      if (leftOrbRef.current) {
        const leftScale = 1 + smoothEnergy * 0.22 + Math.sin(t * 0.35) * 0.04;
        const leftAlpha = (dark ? 0.55 : 0.45) + smoothEnergy * 0.42;
        leftOrbRef.current.style.transform = `translate3d(${(-currMx * 18).toFixed(1)}px, ${(-currMy * 12).toFixed(1)}px, 0) scale(${leftScale.toFixed(3)})`;
        leftOrbRef.current.style.opacity = leftAlpha.toFixed(3);
      }
      if (rightOrbRef.current) {
        const rightScale = 1 + smoothEnergy * 0.25 + Math.cos(t * 0.31) * 0.04;
        const rightAlpha = (dark ? 0.52 : 0.42) + smoothEnergy * 0.44;
        rightOrbRef.current.style.transform = `translate3d(${(currMx * 16).toFixed(1)}px, ${(currMy * 10).toFixed(1)}px, 0) scale(${rightScale.toFixed(3)})`;
        rightOrbRef.current.style.opacity = rightAlpha.toFixed(3);
      }

      // 4) Draw Living ACG Atmospheric Canvas
      ctx.clearRect(0, 0, width, height);

      if (!dark) {
        // ===== DAYTIME: Kyoto Animation Pool Caustics + Sunlit Window God Rays =====

        // A. Sunlit Pool Window Volumetric God Rays (slanting from upper-right windows)
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const rays = [
          { xRatio: 0.62, topW: 85, botW: 260, phase: 0.0 },
          { xRatio: 0.77, topW: 115, botW: 310, phase: 1.7 },
          { xRatio: 0.91, topW: 95, botW: 250, phase: 3.1 },
          { xRatio: 0.46, topW: 65, botW: 200, phase: 4.5 },
        ];
        for (const ray of rays) {
          const sway = Math.sin(t * 0.42 + ray.phase) * 28;
          const xTop = width * ray.xRatio + sway - currMx * 16;
          const xBot = xTop - height * 0.46;
          const rayAlpha =
            0.055 +
            0.032 * Math.sin(t * 0.65 + ray.phase) +
            smoothEnergy * 0.065;

          const grad = ctx.createLinearGradient(xTop, 0, xBot, height * 0.92);
          grad.addColorStop(0, `rgba(232, 249, 255, ${rayAlpha.toFixed(3)})`);
          grad.addColorStop(
            0.45,
            `rgba(186, 234, 255, ${(rayAlpha * 0.72).toFixed(3)})`
          );
          grad.addColorStop(1, "rgba(186, 234, 255, 0)");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(xTop - ray.topW * 0.5, -20);
          ctx.lineTo(xTop + ray.topW * 0.5, -20);
          ctx.lineTo(xBot + ray.botW * 0.5, height * 0.95);
          ctx.lineTo(xBot - ray.botW * 0.5, height * 0.95);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // B. Undulating Pool Water Caustics (lower 42% matching pool surface)
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const waterTop = height * 0.58;
        const speedBoost = 1 + smoothEnergy * 0.85;

        // Soft undulating caustic ribbons
        for (let w = 0; w < 5; w++) {
          const baseY = waterTop + (height - waterTop) * (0.14 + w * 0.19);
          const ribbonAlpha =
            (0.055 + w * 0.012 + smoothEnergy * 0.05) *
            (0.8 + 0.2 * Math.sin(t * 0.9 + w));
          ctx.strokeStyle = `rgba(204, 244, 255, ${ribbonAlpha.toFixed(3)})`;
          ctx.lineWidth = 1.6 + w * 0.45;
          ctx.beginPath();
          for (let x = -20; x <= width + 20; x += 36) {
            const wave =
              Math.sin(x * 0.0075 + t * 0.95 * speedBoost + w * 1.4) * 9 +
              Math.cos(x * 0.014 - t * 0.7 * speedBoost + w) * 5;
            const y = baseY + wave;
            if (x === -20) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Shimmering water-light caustic ellipses
        for (const c of caustics) {
          const pulse = 0.5 + 0.5 * Math.sin(t * c.speed * speedBoost + c.phase);
          const cx =
            ((c.x + Math.sin(t * 0.35 + c.phase) * 34 - currMx * 20) %
              (width + 120) +
              (width + 120)) %
              (width + 120) -
            60;
          const cy = height * c.yRatio + Math.cos(t * 0.6 + c.phase) * 6;
          const rx = c.rx * (0.85 + pulse * 0.3);
          const ry = c.ry * (0.85 + pulse * 0.25);
          const alpha = (0.045 + pulse * 0.075 + smoothEnergy * 0.055) * 0.95;

          const cg = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
          cg.addColorStop(0, `rgba(230, 250, 255, ${alpha.toFixed(3)})`);
          cg.addColorStop(0.55, `rgba(125, 211, 252, ${(alpha * 0.45).toFixed(3)})`);
          cg.addColorStop(1, "rgba(125, 211, 252, 0)");

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(1, ry / rx);
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else {
        // ===== NIGHTTIME: Flowing Aurora Silk + Anime Twinkle Stars + Shooting Stars =====

        // A. Flowing Glacial & Sakura Aurora Silk Ribbons
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const curtains = [
          {
            baseY: height * 0.22,
            amp: 42,
            h: 170,
            c1: "56, 189, 248",
            c2: "129, 140, 248",
            phase: 0,
          },
          {
            baseY: height * 0.32,
            amp: 34,
            h: 140,
            c1: "244, 114, 182",
            c2: "96, 165, 250",
            phase: 2.3,
          },
        ];

        for (const cur of curtains) {
          const alpha = 0.075 + smoothEnergy * 0.095;
          const grad = ctx.createLinearGradient(
            0,
            cur.baseY - cur.h * 0.6,
            width,
            cur.baseY + cur.h * 0.7
          );
          grad.addColorStop(0, `rgba(${cur.c1}, 0)`);
          grad.addColorStop(0.32, `rgba(${cur.c1}, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.68, `rgba(${cur.c2}, ${(alpha * 0.9).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${cur.c2}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, cur.baseY);
          for (let x = 0; x <= width; x += 48) {
            const y =
              cur.baseY +
              Math.sin(x * 0.0038 + t * 0.42 + cur.phase) * cur.amp +
              Math.cos(x * 0.008 - t * 0.28 + cur.phase) * 16 -
              currMy * 10;
            ctx.lineTo(x, y);
          }
          for (let x = width; x >= 0; x -= 48) {
            const y =
              cur.baseY +
              cur.h +
              Math.sin(x * 0.0034 + t * 0.36 + cur.phase + 1) * (cur.amp * 0.75) -
              currMy * 6;
            ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // B. Anime 4-Point Sparkle Stars
        for (const s of stars) {
          const twinkle =
            0.22 +
            0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2);
          const alpha = twinkle * (0.55 + smoothEnergy * 0.35);
          drawFourPointStar(
            s.x - currMx * 8,
            s.y - currMy * 5,
            s.size * (0.85 + smoothEnergy * 0.25),
            alpha,
            s.tint
          );
        }

        // C. Occasional Shooting Star (ice-blue / sakura-pink streak)
        if (!meteor.active && now >= nextMeteorAt) {
          meteor.active = true;
          meteor.x = width * (0.28 + Math.random() * 0.68);
          meteor.y = height * (0.04 + Math.random() * 0.22);
          const speed = 11 + Math.random() * 5;
          meteor.vx = -speed * 1.15;
          meteor.vy = speed * 0.55;
          meteor.length = 110 + Math.random() * 75;
          meteor.life = 0;
          meteor.maxLife = 34 + Math.random() * 18;
          meteor.tint = Math.random() > 0.38 ? "ice" : "sakura";
        }

        if (meteor.active) {
          meteor.x += meteor.vx;
          meteor.y += meteor.vy;
          meteor.life += 1;

          const p = meteor.life / meteor.maxLife;
          const alpha = Math.sin(p * Math.PI) * 0.85;
          const norm = Math.hypot(meteor.vx, meteor.vy) || 1;
          const tailX = meteor.x - (meteor.vx / norm) * meteor.length;
          const tailY = meteor.y - (meteor.vy / norm) * meteor.length;

          const mg = ctx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
          if (meteor.tint === "sakura") {
            mg.addColorStop(0, `rgba(255, 240, 248, ${alpha.toFixed(3)})`);
            mg.addColorStop(0.35, `rgba(244, 114, 182, ${(alpha * 0.65).toFixed(3)})`);
            mg.addColorStop(1, "rgba(244, 114, 182, 0)");
          } else {
            mg.addColorStop(0, `rgba(240, 250, 255, ${alpha.toFixed(3)})`);
            mg.addColorStop(0.35, `rgba(125, 211, 252, ${(alpha * 0.65).toFixed(3)})`);
            mg.addColorStop(1, "rgba(56, 189, 248, 0)");
          }

          ctx.save();
          ctx.strokeStyle = mg;
          ctx.lineWidth = 2.1;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          drawFourPointStar(meteor.x, meteor.y, 3.2, alpha, meteor.tint);
          ctx.restore();

          if (meteor.life >= meteor.maxLife) {
            meteor.active = false;
            const interval = bgmPlayingRef.current
              ? 2800 + Math.random() * 2600
              : 4200 + Math.random() * 3800;
            nextMeteorAt = now + interval;
          }
        }
      }

      // 5) Shared Depth-of-Field Floating Bokeh Light Motes (adds dreamy ACG depth)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const m of motes) {
        m.x += m.vx + Math.sin(t * 0.55 + m.phase) * 0.14;
        m.y += m.vy * (1 + smoothEnergy * 0.7);
        if (m.y < -30) {
          m.y = height + 30;
          m.x = Math.random() * width;
        }
        if (m.x < -30) m.x = width + 30;
        if (m.x > width + 30) m.x = -30;

        const px = m.x - currMx * 26 * m.depth;
        const py = m.y - currMy * 18 * m.depth;
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.15 + m.phase);
        const radius = m.r * (0.9 + smoothEnergy * 0.35);
        const baseAlpha = (dark ? 0.22 : 0.28) * pulse + smoothEnergy * 0.16;

        const rgb =
          m.tint === "sakura"
            ? "249, 168, 212"
            : m.tint === "ice"
              ? "125, 211, 252"
              : "240, 249, 255";

        const bg = ctx.createRadialGradient(px, py, 0, px, py, radius);
        bg.addColorStop(0, `rgba(${rgb}, ${Math.min(0.65, baseAlpha).toFixed(3)})`);
        bg.addColorStop(
          0.45,
          `rgba(${rgb}, ${(Math.min(0.65, baseAlpha) * 0.36).toFixed(3)})`
        );
        bg.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700"
    >
      {/* 2.5D Ken Burns Breathing & Mouse Parallax Artwork Stage */}
      <div
        ref={stageRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: "scale(1.055)" }}
      >
        {/* Ice Crystal Water Day (冰晶水昼) Full-bleed Anime Artwork */}
        <img
          src="/images/ice-water-day.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_28%] transition-opacity duration-700"
          style={{ opacity: isDark ? 0 : 1 }}
        />

        {/* Aurora Night (极光雪夜) Artwork */}
        <img
          src="/images/maki-bg-night.svg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
          style={{ opacity: isDark ? 0.98 : 0 }}
        />
      </div>

      {/* Real-Time Living ACG Canvas (Pool Caustics + God Rays + Night Aurora & Shooting Stars + Bokeh) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
      />

      {/* BGM-Resonant Luminous Prismatic Orbs */}
      <div
        ref={leftOrbRef}
        className="absolute -left-24 -top-24 h-[34rem] w-[34rem] rounded-full bg-sky-300/24 blur-[115px] transition-colors duration-700 will-change-transform dark:bg-indigo-500/28"
      />
      <div
        ref={rightOrbRef}
        className="absolute -right-20 top-1/4 h-[30rem] w-[30rem] rounded-full bg-pink-300/18 blur-[125px] transition-colors duration-700 will-change-transform dark:bg-sky-400/24"
      />

      {/* Galgame Time-of-Day Glaze (Day) / Tranquil Starlit Depth Veil (Night) */}
      <div
        className={`absolute inset-0 bg-gradient-to-b transition-all duration-1000 ${
          isDark
            ? "from-slate-950/28 via-slate-950/38 to-slate-950/70"
            : DAY_PHASE_VEIL[dayPhase]
        }`}
      />
    </div>
  );
}
