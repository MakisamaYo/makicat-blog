"use client";

import { useEffect, useRef, useState } from "react";

interface TrailPoint {
  x: number;
  y: number;
  s: number;
  age: number;
  maxAge: number;
}

interface SparkleMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  maxAge: number;
  rot: number;
  vRot: number;
  kind: "diamond" | "dot";
  tint: "ice" | "cyan" | "pink";
}

interface CaughtWhisper {
  id: number;
  x: number;
  y: number;
  text: string;
}

const SNOW_LETTERS = [
  "折一架蓝调纸飞机，飞向下一站星光 ✦",
  "愿今夜的初雪，替你捎去温柔好心情 ❄",
  "捕捉到一封冬日来信 · 今日幸运值 +1",
  "风起时，记得抬头看看雪境的天空 ✧",
  "Maki Cat 的秘密纸条：今天也要开心喵~",
  "把此刻的微光折进纸翼，寄给明天的自己",
];

const FLIGHT_DURATIONS_MS = [10400, 9200, 8800];
const REST_INTERVAL_MS = 10500;
const INITIAL_DELAY_MS = 1200;

/**
 * Sample 3 distinct C-infinity smooth left-to-right anime flight trajectories
 * across the open upper-middle sky of the Hero stage (y stays in ~12%..44% of H).
 */
function sampleFlightPoint(
  variant: number,
  u: number,
  w: number,
  h: number
): { x: number; y: number } {
  const mode = ((variant % 3) + 3) % 3;

  if (mode === 0) {
    // Variant 0: "雪空回环" — Smooth anime OP aerial loop-de-loop in open sky
    const baseX = -68 + (w + 136) * u;
    const baseY = h * (0.40 - 0.11 * u) - Math.sin(u * Math.PI) * h * 0.04;

    const u0 = 0.50;
    const s = (u - u0) / 0.112;
    const env = Math.exp(-0.5 * s * s);
    const theta = Math.PI * Math.tanh(s * 1.18);

    const loopRx = Math.max(46, Math.min(w * 0.072, 108));
    const loopRy = Math.max(54, Math.min(h * 0.21, 128));

    const dxLoop = -loopRx * Math.sin(theta) * env;
    const dyLoop = -0.5 * (1 + Math.cos(theta)) * loopRy * env;

    return {
      x: baseX + dxLoop,
      y: baseY + dyLoop,
    };
  }

  if (mode === 1) {
    // Variant 1: "乘风滑翔" — Buoyant updraft arc & gentle wave glide
    const x = -68 + (w + 136) * u;
    const y =
      h * (0.34 - 0.08 * u) -
      Math.sin(u * Math.PI * 2.1 - 0.25) * h * 0.095 -
      Math.sin(u * Math.PI) * h * 0.03;
    return { x, y };
  }

  // Variant 2: "蓝调掠风" — High entry swoop with rising exit toward vertical poem
  const x = -68 + (w + 136) * u;
  const y =
    h * (0.20 + 0.04 * u) +
    Math.sin(u * Math.PI * 1.25) * h * 0.155 -
    Math.pow(u, 2.2) * h * 0.085;
  return { x, y };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  const inner = r * 0.3;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function HeroPaperPlane() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const planeRef = useRef<HTMLButtonElement | null>(null);
  const [whisper, setWhisper] = useState<CaughtWhisper | null>(null);

  const catchSignalRef = useRef<{
    triggerSpin: () => { x: number; y: number } | null;
  }>({ triggerSpin: () => null });
  const whisperIdRef = useRef(0);
  const whisperTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const planeEl = planeRef.current;
    if (!stage || !canvas || !planeEl) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 1280;
    let height = 560;
    let dpr = 1;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(260, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let rafId = 0;
    let restTimer: number | null = null;
    let isHeroVisible = true;
    let isDark = document.documentElement.classList.contains("dark");

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const io = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries.some((e) => e.isIntersecting);
        if (isHeroVisible && !document.hidden && (flightActive || sparkles.length > 0 || trail.length > 0)) {
          startLoop();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(stage);

    // Flight state
    let variant = 0;
    let flightActive = false;
    let flightElapsed = 0;
    let flightDuration = FLIGHT_DURATIONS_MS[0];
    let lastTs = 0;
    let lastTrailX = -9999;
    let lastTrailY = -9999;
    let totalArcLen = 0;
    let sparkleAcc = 0;
    let lastAngle = 0;
    let currentX = -100;
    let currentY = 200;
    let catchSpinProgress = 1; // 0..1 while spinning after user click

    const trail: TrailPoint[] = [];
    const sparkles: SparkleMote[] = [];

    const spawnMote = (x: number, y: number, burst = false) => {
      if (sparkles.length > 72) return;
      const tints: SparkleMote["tint"][] = ["ice", "cyan", "pink"];
      const angle = burst
        ? Math.random() * Math.PI * 2
        : Math.PI + (Math.random() - 0.5) * 1.1;
      const speed = burst ? 26 + Math.random() * 72 : 10 + Math.random() * 22;
      sparkles.push({
        x: x + (Math.random() - 0.5) * (burst ? 8 : 6),
        y: y + (Math.random() - 0.5) * (burst ? 8 : 6),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + (burst ? -8 : 8),
        size: burst ? 2.8 + Math.random() * 3.8 : 1.8 + Math.random() * 2.6,
        age: 0,
        maxAge: burst ? 0.75 + Math.random() * 0.65 : 0.9 + Math.random() * 0.75,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 3.2,
        kind: Math.random() < (burst ? 0.68 : 0.45) ? "diamond" : "dot",
        tint: tints[Math.floor(Math.random() * tints.length)],
      });
    };

    const clearRestTimer = () => {
      if (restTimer !== null) {
        window.clearTimeout(restTimer);
        restTimer = null;
      }
    };

    const hidePlane = () => {
      planeEl.style.opacity = "0";
      planeEl.style.pointerEvents = "none";
      planeEl.style.transform = "translate3d(-160px, -160px, 0)";
    };

    const launchFlight = (forcedVariant?: number) => {
      clearRestTimer();
      if (typeof forcedVariant === "number") {
        variant = forcedVariant;
      }
      flightActive = true;
      flightElapsed = 0;
      flightDuration = FLIGHT_DURATIONS_MS[variant % FLIGHT_DURATIONS_MS.length];
      lastTs = 0;
      lastTrailX = -9999;
      lastTrailY = -9999;
      totalArcLen = 0;
      sparkleAcc = 0;
      catchSpinProgress = 1;
      trail.length = 0;
      startLoop();
    };

    const scheduleNextFlight = (delayMs: number) => {
      clearRestTimer();
      restTimer = window.setTimeout(() => {
        restTimer = null;
        if (document.hidden || !isHeroVisible) {
          scheduleNextFlight(4000);
          return;
        }
        variant = (variant + 1) % 3;
        launchFlight();
      }, delayMs);
    };

    catchSignalRef.current.triggerSpin = () => {
      if (!flightActive) return null;
      catchSpinProgress = 0;
      for (let i = 0; i < 16; i++) {
        spawnMote(currentX, currentY, true);
      }
      startLoop();
      return { x: currentX, y: currentY };
    };

    const renderFrame = (ts: number) => {
      rafId = 0;
      if (document.hidden || !isHeroVisible) {
        lastTs = 0;
        return;
      }

      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, width, height);

      if (flightActive) {
        flightElapsed += dt * 1000;
        const u = Math.min(1, flightElapsed / flightDuration);

        const pt = sampleFlightPoint(variant, u, width, height);
        const eps = 0.003;
        const ptPrev = sampleFlightPoint(variant, Math.max(0, u - eps), width, height);
        const ptNext = sampleFlightPoint(variant, Math.min(1, u + eps), width, height);

        const dx = ptNext.x - ptPrev.x;
        const dy = ptNext.y - ptPrev.y;
        const angle = Math.atan2(dy, dx);
        const angleDelta = Math.atan2(
          Math.sin(angle - lastAngle),
          Math.cos(angle - lastAngle)
        );
        lastAngle = angle;

        currentX = pt.x;
        currentY = pt.y;

        // Subtle aerodynamic banking + click barrel-roll flutter
        let bankScaleY = 1 - Math.min(0.18, Math.abs(angleDelta) * 2.4);
        let extraScale = 1;
        if (catchSpinProgress < 1) {
          catchSpinProgress = Math.min(1, catchSpinProgress + dt / 0.65);
          bankScaleY = Math.cos(catchSpinProgress * Math.PI * 2);
          extraScale = 1 + Math.sin(catchSpinProgress * Math.PI) * 0.22;
        }

        // Smooth edge fade-in / fade-out
        const edgeFade =
          u < 0.06 ? u / 0.06 : u > 0.92 ? Math.max(0, (1 - u) / 0.08) : 1;

        // Tail anchor point (behind plane center along -heading)
        const tailX = pt.x - Math.cos(angle) * 18;
        const tailY = pt.y - Math.sin(angle) * 18;

        const distFromLast = Math.hypot(tailX - lastTrailX, tailY - lastTrailY);
        if (lastTrailX === -9999) {
          totalArcLen = 0;
          trail.push({
            x: tailX,
            y: tailY,
            s: 0,
            age: 0,
            maxAge: 2.5,
          });
          lastTrailX = tailX;
          lastTrailY = tailY;
        } else if (distFromLast >= 4.5) {
          totalArcLen += distFromLast;
          trail.push({
            x: tailX,
            y: tailY,
            s: totalArcLen,
            age: 0,
            maxAge: 2.5,
          });
          if (trail.length > 150) {
            trail.shift();
          }
          lastTrailX = tailX;
          lastTrailY = tailY;
        }

        sparkleAcc += dt;
        if (sparkleAcc >= 0.075 && edgeFade > 0.3) {
          sparkleAcc = 0;
          spawnMote(tailX, tailY, false);
        }

        const deg = (angle * 180) / Math.PI;
        planeEl.style.opacity = edgeFade.toFixed(3);
        planeEl.style.pointerEvents = edgeFade > 0.25 ? "auto" : "none";
        planeEl.style.transform = `translate3d(${pt.x.toFixed(2)}px, ${pt.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(2)}deg) scale(${extraScale.toFixed(3)}, ${(bankScaleY * extraScale).toFixed(3)})`;

        if (u >= 1) {
          flightActive = false;
          hidePlane();
          scheduleNextFlight(REST_INTERVAL_MS);
        }
      }

      // Age & prune trail
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age >= trail[i].maxAge) {
          trail.splice(i, 1);
        }
      }

      // Draw luminous ribbon + poetic hand-drawn dashed wind contrail
      if (trail.length >= 2) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // 1) Whisper-soft translucent wind ribbon
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const life = Math.max(0, 1 - p1.age / p1.maxAge);
          const alpha = life * life * (isDark ? 0.34 : 0.42);
          if (alpha <= 0.008) continue;

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = 1.2 + life * 2.8;
          ctx.strokeStyle = isDark
            ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
            : `rgba(255, 255, 255, ${(alpha * 1.15).toFixed(3)})`;
          ctx.stroke();
        }

        // 2) World-locked hand-drawn dashed snow-letter contrail
        const dashOn = 8;
        const dashOff = 9;
        const dashPeriod = dashOn + dashOff;
        ctx.setLineDash([dashOn, dashOff]);
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const life = Math.max(0, 1 - p1.age / p1.maxAge);
          const alpha = life * (isDark ? 0.72 : 0.68);
          if (alpha <= 0.015) continue;

          ctx.lineDashOffset = p0.s % dashPeriod;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = isDark
            ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
            : `rgba(2, 132, 199, ${alpha.toFixed(3)})`;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Age, move & draw frost sparkle motes
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const m = sparkles[i];
        m.age += dt;
        if (m.age >= m.maxAge) {
          sparkles.splice(i, 1);
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vx *= 0.982;
        m.vy += 12 * dt;
        m.rot += m.vRot * dt;

        const life = 1 - m.age / m.maxAge;
        const alpha = Math.sin(life * Math.PI) * (isDark ? 0.92 : 0.85);
        if (alpha <= 0.01) continue;

        if (m.tint === "ice") {
          ctx.fillStyle = isDark
            ? `rgba(240, 249, 255, ${alpha.toFixed(3)})`
            : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        } else if (m.tint === "cyan") {
          ctx.fillStyle = isDark
            ? `rgba(103, 232, 249, ${alpha.toFixed(3)})`
            : `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = isDark
            ? `rgba(249, 168, 212, ${alpha.toFixed(3)})`
            : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        }

        if (m.kind === "diamond") {
          drawFourPointStar(ctx, m.x, m.y, m.size * (0.65 + life * 0.45), m.rot);
        } else {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (flightActive || trail.length > 0 || sparkles.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      if (!rafId && !document.hidden && isHeroVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTs = 0;
      } else if (isHeroVisible && (flightActive || trail.length > 0 || sparkles.length > 0)) {
        startLoop();
      }
    };

    const onBackdropSwitched = () => {
      if (flightActive || document.hidden || !isHeroVisible) return;
      clearRestTimer();
      restTimer = window.setTimeout(() => {
        restTimer = null;
        if (!flightActive && !document.hidden && isHeroVisible) {
          variant = (variant + 1) % 3;
          launchFlight();
        }
      }, 650);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("yukilog:backdrop-switched", onBackdropSwitched);

    hidePlane();
    restTimer = window.setTimeout(() => {
      restTimer = null;
      if (!document.hidden && isHeroVisible) {
        launchFlight(0);
      } else {
        scheduleNextFlight(3000);
      }
    }, INITIAL_DELAY_MS);

    return () => {
      clearRestTimer();
      if (rafId) window.cancelAnimationFrame(rafId);
      if (whisperTimerRef.current !== null) {
        window.clearTimeout(whisperTimerRef.current);
      }
      ro.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("yukilog:backdrop-switched", onBackdropSwitched);
    };
  }, []);

  const handleCatchPlane = () => {
    const pos = catchSignalRef.current.triggerSpin();
    if (!pos) return;
    const text =
      SNOW_LETTERS[whisperIdRef.current % SNOW_LETTERS.length];
    const nextId = ++whisperIdRef.current;

    // Keep whisper comfortably inside horizontal viewport
    const stageWidth = stageRef.current?.clientWidth || 1200;
    const clampedX = Math.max(150, Math.min(stageWidth - 150, pos.x));
    const clampedY = Math.max(46, pos.y - 26);

    setWhisper({ id: nextId, x: clampedX, y: clampedY, text });
    window.dispatchEvent(
      new CustomEvent("yukilog:paper-plane-caught", { detail: { text } })
    );

    if (whisperTimerRef.current !== null) {
      window.clearTimeout(whisperTimerRef.current);
    }
    whisperTimerRef.current = window.setTimeout(() => {
      setWhisper((curr) => (curr?.id === nextId ? null : curr));
      whisperTimerRef.current = null;
    }, 3200);
  };

  return (
    <div
      ref={stageRef}
      data-testid="hero-paper-plane-stage"
      aria-hidden="false"
      className="pointer-events-none absolute inset-y-0 left-1/2 z-[15] w-screen -translate-x-1/2 overflow-hidden"
    >
      {/* Lightweight Canvas for Dual-Layer Luminous Dashed Contrail & Frost Sparkles */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Bespoke Multi-Faceted Origami Crystal Paper Plane */}
      <button
        ref={planeRef}
        type="button"
        onClick={handleCatchPlane}
        data-testid="hero-paper-plane"
        aria-label="接住飞过的雪境纸飞机，拆开一封冬日小纸条"
        title="点我接住雪境纸飞机 ✦"
        style={{ opacity: 0, transform: "translate3d(-160px, -160px, 0)" }}
        className="group pointer-events-none absolute left-0 top-0 flex h-14 w-16 cursor-pointer items-center justify-center rounded-full will-change-transform focus:outline-none"
      >
        {/* Subtle luminous aura behind the paper wings */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full bg-sky-300/35 blur-md transition-opacity duration-300 group-hover:bg-cyan-300/60 dark:bg-cyan-300/40"
        />

        <svg
          viewBox="0 0 56 36"
          className="relative h-10 w-[54px] overflow-visible drop-shadow-[0_4px_14px_rgba(2,132,199,0.48)] transition-transform duration-300 group-hover:scale-110 dark:drop-shadow-[0_0_16px_rgba(125,211,252,0.8)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="origamiUpperWing" x1="4" y1="6" x2="52" y2="17" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="65%" stopColor="#f0f9ff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="origamiValleyFold" x1="11" y1="22" x2="52" y2="17" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="origamiKeelShadow" x1="15" y1="28" x2="29" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.52" />
            </linearGradient>
            <linearGradient id="origamiNearWing" x1="8" y1="26" x2="52" y2="17" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.94" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* Far / Upper Folded Wing */}
          <path
            d="M4.5 7.5 L52 16.8 L15.2 19.6 Z"
            fill="url(#origamiUpperWing)"
            stroke="rgba(14,165,233,0.42)"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />

          {/* Inner Valley Fold Crease */}
          <path
            d="M15.2 19.6 L52 16.8 L17.8 29.8 Z"
            fill="url(#origamiValleyFold)"
            stroke="rgba(56,189,248,0.52)"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />

          {/* Underbelly Folded Flap */}
          <path
            d="M17.8 29.8 L26.2 22.8 L21.4 20.6 Z"
            fill="url(#origamiKeelShadow)"
          />

          {/* Near / Sunlit Lower Wing */}
          <path
            d="M15.2 19.6 L52 16.8 L29.2 27.6 Z"
            fill="url(#origamiNearWing)"
            stroke="rgba(14,165,233,0.38)"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />

          {/* Crisp Specular Spine Highlight */}
          <path
            d="M16 19.4 L51.2 16.8"
            stroke="#ffffff"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.92"
          />

          {/* Tiny Crystal Glint at the Paper Nose */}
          <circle cx="52" cy="16.8" r="1.6" fill="#ffffff" opacity="0.95" />
          <path
            d="M52 13.4 L52.55 16.25 L55.4 16.8 L52.55 17.35 L52 20.2 L51.45 17.35 L48.6 16.8 L51.45 16.25 Z"
            fill="#e0f2fe"
            opacity="0.92"
          />
        </svg>
      </button>

      {/* Floating Frosted Snow-Letter Whisper when the User Catches the Plane */}
      {whisper && (
        <div
          key={whisper.id}
          data-testid="paper-plane-whisper"
          style={{
            left: `${whisper.x}px`,
            top: `${whisper.y}px`,
          }}
          className="paper-plane-whisper-float pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-white/75 bg-white/78 px-3.5 py-1.5 text-xs font-semibold text-sky-950 shadow-[0_10px_28px_-10px_rgba(14,165,233,0.55)] backdrop-blur-md dark:border-cyan-200/30 dark:bg-slate-900/78 dark:text-sky-100"
        >
          {whisper.text}
        </div>
      )}
    </div>
  );
}
