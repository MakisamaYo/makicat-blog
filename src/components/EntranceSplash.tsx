"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";

type Vec3 = [number, number, number];

interface ShatterFacet {
  verts: [Vec3, Vec3, Vec3];
  center: Vec3;
  vel: Vec3;
  rotAxis: Vec3;
  rotSpeed: number;
  angle: number;
  alpha: number;
  shade: number;
}

const SESSION_KEY = "yukilog-entrance-seen";
const PHI = (1 + Math.sqrt(5)) / 2;

// True mathematical 12-vertex, 20-face regular 3D Icosahedron (normalized)
const RAW_VERTS: Vec3[] = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len] as Vec3;
});

const ICO_FACES: [number, number, number][] = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
];

// Nested inner 3D Octahedron core (6 vertices, 8 faces)
const OCT_VERTS: Vec3[] = [
  [0, 1, 0],
  [0, -1, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const OCT_EDGES: [number, number][] = [
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [1, 2],
  [1, 3],
  [1, 4],
  [1, 5],
  [2, 4],
  [4, 3],
  [3, 5],
  [5, 2],
];

function rotatePoint(p: Vec3, ax: number, ay: number, az: number): Vec3 {
  let [x, y, z] = p;
  // Rotate X
  const cy = Math.cos(ax);
  const sy = Math.sin(ax);
  const y1 = y * cy - z * sy;
  const z1 = y * sy + z * cy;
  y = y1;
  z = z1;
  // Rotate Y
  const cx = Math.cos(ay);
  const sx = Math.sin(ay);
  const x2 = x * cx + z * sx;
  const z2 = -x * sx + z * cx;
  x = x2;
  z = z2;
  // Rotate Z
  const cz = Math.cos(az);
  const sz = Math.sin(az);
  const x3 = x * cz - y * sz;
  const y3 = x * sz + y * cz;
  return [x3, y3, z];
}

function markSessionSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

function getEditorialCut(progress: number) {
  if (progress < 42) {
    return {
      scene: "CUT 01",
      tag: "INITIALIZING 3D CRYSTAL GEOMETRY",
      jp: "雪の降る、青い時間。",
    };
  }
  if (progress < 84) {
    return {
      scene: "CUT 02",
      tag: "OPENING BLUE HOUR APERTURE",
      jp: "氷晶の記憶を、ここに。",
    };
  }
  return {
    scene: "CUT 03",
    tag: "RESONANCE COMPLETE // ENTER",
    jp: "さあ、小破站へ。",
  };
}

export function EntranceSplash() {
  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<"loading" | "impact" | "shutter">("loading");
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const stageRef = useRef<"loading" | "impact" | "shutter">("loading");
  const shatterRef = useRef<ShatterFacet[]>([]);
  const rotRef = useRef({ ax: 0.4, ay: 0.2, az: 0 });

  // Auto-play once per browser session on first visit
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Replay anytime from Navbar sparkle icon or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      progressRef.current = 0;
      stageRef.current = "loading";
      shatterRef.current = [];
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
    stageRef.current = "shutter";
    setStage("shutter");
    window.setTimeout(() => setVisible(false), 620);
  };

  // Automatic 3-Stage Japanese Concept PV Timeline:
  // 0->100% 3D Crystal Acceleration + Cinema Aperture -> 140ms Monochrome Impact Frame + 20-Facet 3D Shatter -> 5-Column Architectural Shutter Reveal
  useEffect(() => {
    if (!visible) return;

    progressRef.current = 0;
    stageRef.current = "loading";
    shatterRef.current = [];
    setStage("loading");
    setProgress(0);

    const startTime = performance.now();
    const loadDurationMs = 1300;
    let rafId = 0;
    let shutterTimer = 0;
    let hideTimer = 0;
    let completed = false;

    const trigger3DFacetShatter = () => {
      const { ax, ay, az } = rotRef.current;
      const facets: ShatterFacet[] = ICO_FACES.map(([i0, i1, i2]) => {
        const v0 = rotatePoint(RAW_VERTS[i0], ax, ay, az);
        const v1 = rotatePoint(RAW_VERTS[i1], ax, ay, az);
        const v2 = rotatePoint(RAW_VERTS[i2], ax, ay, az);
        const cx = (v0[0] + v1[0] + v2[0]) / 3;
        const cy = (v0[1] + v1[1] + v2[1]) / 3;
        const cz = (v0[2] + v1[2] + v2[2]) / 3;
        const len = Math.hypot(cx, cy, cz) || 1;
        const burstSpeed = 0.065 + Math.random() * 0.085;
        return {
          verts: [
            [v0[0] - cx, v0[1] - cy, v0[2] - cz],
            [v1[0] - cx, v1[1] - cy, v1[2] - cz],
            [v2[0] - cx, v2[1] - cy, v2[2] - cz],
          ],
          center: [cx, cy, cz],
          vel: [
            (cx / len) * burstSpeed,
            (cy / len) * burstSpeed,
            (cz / len) * burstSpeed - 0.035,
          ],
          rotAxis: [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5],
          rotSpeed: 0.08 + Math.random() * 0.14,
          angle: 0,
          alpha: 1,
          shade: 0.45 + Math.random() * 0.55,
        };
      });
      shatterRef.current = facets;
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / loadDurationMs);
      // Monumental ease-in-out acceleration into sharp 100% lock
      const eased =
        t < 0.5
          ? 2 * t * t * 0.92
          : 0.46 + (1 - Math.pow(1 - (t - 0.5) * 2, 2.4)) * 0.54;
      const pct = Math.min(100, Math.round(eased * 100));
      progressRef.current = pct;
      setProgress(pct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        markSessionSeen();
        stageRef.current = "impact";
        setStage("impact");
        trigger3DFacetShatter();

        // Crisp 160ms Signature Anime PV Impact Freeze-Cut, then 5-column Architectural Shutter Lift!
        shutterTimer = window.setTimeout(() => {
          stageRef.current = "shutter";
          setStage("shutter");
        }, 160);

        hideTimer = window.setTimeout(() => {
          setVisible(false);
        }, 840);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(shutterTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, runId]);

  // 60fps True 3D Vector-Math Shaded Glass Icosahedron + 20-Facet 3D Shatter Renderer
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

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
    };
    resize();
    window.addEventListener("resize", resize);

    const project = (v: Vec3, scalePx: number, camDist: number) => {
      const z = v[2] + camDist;
      const factor = scalePx / Math.max(0.35, z);
      return {
        x: width / 2 + v[0] * factor,
        y: height / 2 + v[1] * factor,
        z,
      };
    };

    let rafId = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const currentStage = stageRef.current;
      const pNorm = progressRef.current / 100;
      const isImpact = currentStage === "impact";

      const baseScale = Math.min(width, height) * 0.62;
      const camDist = 3.15 - pNorm * 0.42;

      // Torque accelerates smoothly as progress charges toward 100%
      const torque = 0.011 + Math.pow(pNorm, 2.2) * 0.055;
      rotRef.current.ax += torque * 0.68;
      rotRef.current.ay += torque * 1.12;
      rotRef.current.az += torque * 0.35;

      const { ax, ay, az } = rotRef.current;

      // Subtle architectural geometric orbit compass ring (razor-thin 1px drafting line, NO neon blur!)
      if (currentStage === "loading") {
        const ringR = Math.min(width, height) * (0.28 + pNorm * 0.04);
        ctx.save();
        ctx.strokeStyle = isDark
          ? "rgba(226, 232, 240, 0.14)"
          : "rgba(15, 23, 42, 0.1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp progress arc traced along the architectural compass
        ctx.strokeStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
          width / 2,
          height / 2,
          ringR,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * pNorm
        );
        ctx.stroke();

        // 4 drafting crosshair ticks
        const tickLen = 10;
        ctx.strokeStyle = isDark
          ? "rgba(186, 230, 253, 0.35)"
          : "rgba(15, 23, 42, 0.28)";
        ctx.lineWidth = 1;
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(
            width / 2 + Math.cos(ang) * (ringR - tickLen),
            height / 2 + Math.sin(ang) * (ringR - tickLen)
          );
          ctx.lineTo(
            width / 2 + Math.cos(ang) * (ringR + tickLen),
            height / 2 + Math.sin(ang) * (ringR + tickLen)
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      if (currentStage === "loading") {
        // 1) Draw Nested Counter-Rotating Inner 3D Octahedron Wireframe Core
        const innerVerts = OCT_VERTS.map((v) =>
          rotatePoint([v[0] * 0.46, v[1] * 0.46, v[2] * 0.46], -ax * 1.4, -ay * 1.6, az)
        );
        const innerProj = innerVerts.map((v) => project(v, baseScale, camDist));
        ctx.save();
        ctx.strokeStyle = isDark
          ? "rgba(56, 189, 248, 0.55)"
          : "rgba(2, 132, 199, 0.55)";
        ctx.lineWidth = 1.1;
        for (const [a, b] of OCT_EDGES) {
          ctx.beginPath();
          ctx.moveTo(innerProj[a].x, innerProj[a].y);
          ctx.lineTo(innerProj[b].x, innerProj[b].y);
          ctx.stroke();
        }
        ctx.restore();

        // 2) Compute & Painter-Sort all 20 Real 3D Triangular Crystal Facets
        const transformed = RAW_VERTS.map((v) => rotatePoint(v, ax, ay, az));
        const lightDir: Vec3 = [0.45, -0.62, -0.64];

        const faceList = ICO_FACES.map(([i0, i1, i2], idx) => {
          const v0 = transformed[i0];
          const v1 = transformed[i1];
          const v2 = transformed[i2];
          // Surface normal via cross product
          const ux = v1[0] - v0[0];
          const uy = v1[1] - v0[1];
          const uz = v1[2] - v0[2];
          const vx = v2[0] - v0[0];
          const vy = v2[1] - v0[1];
          const vz = v2[2] - v0[2];
          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const dot =
            (nx / nLen) * lightDir[0] +
            (ny / nLen) * lightDir[1] +
            (nz / nLen) * lightDir[2];
          const avgZ = (v0[2] + v1[2] + v2[2]) / 3;
          return { i0, i1, i2, avgZ, dot, front: nz < 0, idx };
        }).sort((a, b) => b.avgZ - a.avgZ); // Back-to-front painter's algorithm

        const projected = transformed.map((v) => project(v, baseScale, camDist));

        for (const f of faceList) {
          const p0 = projected[f.i0];
          const p1 = projected[f.i1];
          const p2 = projected[f.i2];
          const lit = Math.max(0, Math.min(1, f.dot * 0.55 + 0.5));

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();

          if (f.front) {
            // Translucent faceted ice-crystal glass shading
            if (isDark) {
              const alpha = 0.08 + lit * 0.24;
              ctx.fillStyle =
                lit > 0.72
                  ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
                  : `rgba(56, 189, 248, ${(alpha * 0.85).toFixed(3)})`;
              ctx.strokeStyle = `rgba(224, 242, 254, ${(0.35 + lit * 0.5).toFixed(3)})`;
            } else {
              const alpha = 0.08 + lit * 0.22;
              ctx.fillStyle =
                lit > 0.72
                  ? `rgba(255, 255, 255, ${(alpha + 0.22).toFixed(3)})`
                  : `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
              ctx.strokeStyle = `rgba(15, 23, 42, ${(0.22 + lit * 0.45).toFixed(3)})`;
            }
            ctx.lineWidth = 1.25;
            ctx.fill();
            ctx.stroke();
          } else {
            // Crisp architectural rear wireframe depth
            ctx.strokeStyle = isDark
              ? "rgba(125, 211, 252, 0.14)"
              : "rgba(15, 23, 42, 0.08)";
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }

        // Crisp 3D Vertex Registration Dots + Technical Index Tags on frontmost vertices
        ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
        for (let i = 0; i < projected.length; i++) {
          const pt = projected[i];
          if (transformed[i][2] < -0.15) {
            ctx.fillStyle = isDark ? "#e0f2fe" : "#0f172a";
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
            if (i % 3 === 0) {
              ctx.fillStyle = isDark
                ? "rgba(186, 230, 253, 0.72)"
                : "rgba(15, 23, 42, 0.55)";
              ctx.fillText(`V.${String(i + 1).padStart(2, "0")}`, pt.x + 6, pt.y - 4);
            }
          }
        }
      } else {
        // IMPACT & SHUTTER: Real 3D 20-Facet Crystal Shatter Explosion flying past the camera!
        for (const f of shatterRef.current) {
          f.center[0] += f.vel[0];
          f.center[1] += f.vel[1];
          f.center[2] += f.vel[2];
          f.angle += f.rotSpeed;
          f.alpha *= 0.935;
          if (f.alpha < 0.02) continue;

          const worldVerts = f.verts.map((lv) => {
            const rv = rotatePoint(
              lv,
              f.angle * f.rotAxis[0],
              f.angle * f.rotAxis[1],
              f.angle * f.rotAxis[2]
            );
            return [
              rv[0] + f.center[0],
              rv[1] + f.center[1],
              rv[2] + f.center[2],
            ] as Vec3;
          });

          const pts = worldVerts.map((wv) => project(wv, baseScale, camDist));
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.lineTo(pts[2].x, pts[2].y);
          ctx.closePath();

          if (isImpact) {
            // High-contrast Monochrome Anime Impact Frame styling!
            ctx.fillStyle = `rgba(255, 255, 255, ${(f.alpha * 0.85).toFixed(3)})`;
            ctx.strokeStyle = `rgba(14, 165, 233, ${f.alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(186, 230, 253, ${(f.alpha * 0.45 * f.shade).toFixed(3)})`;
            ctx.strokeStyle = isDark
              ? `rgba(224, 242, 254, ${(f.alpha * 0.85).toFixed(3)})`
              : `rgba(15, 23, 42, ${(f.alpha * 0.65).toFixed(3)})`;
          }
          ctx.lineWidth = 1.4;
          ctx.fill();
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [visible]);

  if (!visible) return null;

  const cut = getEditorialCut(progress);
  const isImpact = stage === "impact";
  const isShutter = stage === "shutter";
  const apertureOpen = progress >= 34;
  const paddedPct = String(progress).padStart(3, "0");

  return (
    <div
      role="status"
      data-entrance-splash="true"
      data-replaying={runId > 0 ? "true" : "false"}
      aria-live="polite"
      aria-label={`正在进入 ${siteConfig.name}，当前进度 ${progress}%`}
      className={`fixed inset-0 z-[100] overflow-hidden select-none ${
        isShutter ? "pointer-events-none" : ""
      }`}
    >
      {/* ===== 5-COLUMN ARCHITECTURAL STUDIO SHUTTER BACKDROP (Porcelain Snow-White Day / Graphite Obsidian Dark) ===== */}
      <div aria-hidden="true" className="absolute inset-0">
        {/* Seamless solid backing while loading/impact so fractional DPI scaling can NEVER bleed a 1px gap */}
        {!isShutter && (
          <div
            className={`absolute inset-0 ${
              isImpact
                ? "bg-slate-950 dark:bg-white"
                : "bg-[#f5f8fc] dark:bg-[#090d16]"
            }`}
          />
        )}
        {[0, 1, 2, 3, 4].map((col) => (
          <div
            key={col}
            style={{
              left: `${col * 20}%`,
              width: col < 4 ? "calc(20% + 2px)" : "20%",
              transitionDelay: isShutter ? `${col * 58}ms` : "0ms",
            }}
            className={`absolute inset-y-0 transition-transform duration-[680ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
              col > 0
                ? "border-l border-slate-900/[0.06] dark:border-sky-100/[0.07]"
                : ""
            } ${
              isImpact
                ? "bg-slate-950 dark:bg-white"
                : "bg-[#f5f8fc] dark:bg-[#090d16]"
            } ${
              isShutter
                ? "will-change-transform -translate-y-full"
                : "translate-y-0"
            }`}
          />
        ))}
      </div>

      {/* ===== EDITORIAL ARCHITECTURAL REGISTRATION GRID + FILM APERTURE SNEAK-PEEK ===== */}
      <div
        className={`relative z-10 flex h-full w-full flex-col justify-between p-6 transition-opacity duration-300 sm:p-10 ${
          isShutter ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Top Architectural Drafting Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 font-mono text-[10px] font-bold tracking-[0.24em] text-slate-900/75 dark:text-sky-100/75">
            <span
              className={`inline-block h-2 w-2 rounded-full transition-colors ${
                isImpact ? "bg-sky-400" : "bg-sky-500"
              }`}
            />
            <span className={isImpact ? "text-white dark:text-slate-950" : ""}>
              MAKI CAT // CONCEPT PV.02
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span
              className={`hidden font-mono text-[10px] tracking-[0.2em] sm:inline ${
                isImpact
                  ? "text-sky-300 dark:text-slate-700"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              35°41&apos;N · SNOWFIELD ARCHIVE
            </span>
            <button
              type="button"
              onClick={handleSkip}
              className={`pointer-events-auto rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-[0.2em] transition ${
                isImpact
                  ? "border-white/30 text-white"
                  : "border-slate-900/15 bg-white/70 text-slate-700 hover:border-slate-900/40 hover:bg-white dark:border-sky-200/20 dark:bg-slate-900/60 dark:text-sky-200"
              }`}
            >
              SKIP ›
            </button>
          </div>
        </div>

        {/* Center Widescreen 2.4:1 Cinema Aperture Strip (Opens dynamically at 34% to preview artwork!) */}
        <div className="pointer-events-none relative mx-auto flex w-full max-w-4xl flex-col items-center justify-center">
          {/* Widescreen Film Slice revealing crisp anime artwork behind the 3D crystal */}
          <div
            className={`relative w-full overflow-hidden border-y transition-all duration-[720ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isImpact
                ? "border-white/70 opacity-20"
                : "border-slate-900/15 dark:border-sky-200/20"
            } ${
              apertureOpen
                ? "h-[168px] opacity-100 sm:h-[228px]"
                : "h-0 opacity-0"
            }`}
          >
            <img
              src="/images/wallpapers/wp-00-ice-water.webp"
              alt=""
              className={`h-full w-full object-cover object-[50%_24%] transition-transform duration-[1600ms] ease-out ${
                apertureOpen ? "scale-100" : "scale-115"
              }`}
            />
            {/* Crisp editorial film wash so foreground 3D crystal & black typography pop cleanly */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#f5f8fc]/72 via-sky-100/22 to-[#f5f8fc]/72 dark:from-[#090d16]/78 dark:via-slate-950/32 dark:to-[#090d16]/78" />
          </div>

          {/* Masked Kinetic Editorial Brand Lockup centered cleanly below/over aperture */}
          <div className="mt-5 flex w-full items-end justify-between gap-4 px-1">
            <div className="overflow-hidden">
              <p
                className={`font-mono text-[10px] font-bold tracking-[0.26em] ${
                  isImpact
                    ? "text-sky-300 dark:text-slate-700"
                    : "text-sky-600 dark:text-sky-300"
                }`}
              >
                {cut.scene} // {cut.tag}
              </p>
              <h2
                className={`pv-mask-rise mt-1 text-2xl font-black tracking-[-0.03em] sm:text-4xl ${
                  isImpact
                    ? "text-white dark:text-slate-950"
                    : "text-slate-900 dark:text-white"
                }`}
              >
                Maki Cat{" "}
                <span className="font-light text-sky-600 dark:text-sky-300">
                  の小破站
                </span>
              </h2>
            </div>

            {/* Japanese Vertical/Editorial Poetic Subtitle */}
            <p
              className={`hidden text-xs font-medium tracking-[0.28em] sm:block ${
                isImpact
                  ? "text-white/80 dark:text-slate-800"
                  : "text-slate-600 dark:text-sky-200/75"
              }`}
            >
              {cut.jp}
            </p>
          </div>
        </div>

        {/* Bottom Architectural Index Bar + Monumental Sharp Counter */}
        <div className="flex items-end justify-between gap-6">
          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-slate-500 dark:text-slate-400">
              <span>POLYHEDRON // 20 FACETS</span>
              <span>60 FPS</span>
            </div>
            {/* Ultra-thin 2px precision hairline rail */}
            <div className="h-[2px] w-full overflow-hidden bg-slate-900/12 dark:bg-sky-200/15">
              <div
                style={{ width: `${progress}%` }}
                className={`h-full transition-[width] duration-75 ${
                  isImpact
                    ? "bg-white dark:bg-slate-950"
                    : "bg-slate-900 dark:bg-sky-300"
                }`}
              />
            </div>
          </div>

          {/* Monumental Editorial Numeral Counter (000 -> 100) */}
          <div className="flex items-baseline font-mono leading-none">
            <span
              className={`text-5xl font-black tracking-[-0.06em] sm:text-7xl ${
                isImpact
                  ? "text-white dark:text-slate-950"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {paddedPct}
            </span>
            <span
              className={`ml-1 text-sm font-bold sm:text-base ${
                isImpact
                  ? "text-sky-300 dark:text-slate-700"
                  : "text-sky-600 dark:text-sky-300"
              }`}
            >
              %
            </span>
          </div>
        </div>
      </div>

      {/* ===== TRUE 3D MATH SHADED GLASS ICOSAHEDRON CANVAS LAYER (Sits cleanly above film aperture) ===== */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* Crisp Corner Architectural Registration Marks (+) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-300 ${
          isShutter ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="absolute left-6 top-16 font-mono text-xs text-slate-900/25 dark:text-sky-200/25">
          +
        </span>
        <span className="absolute right-6 top-16 font-mono text-xs text-slate-900/25 dark:text-sky-200/25">
          +
        </span>
        <span className="absolute bottom-16 left-6 font-mono text-xs text-slate-900/25 dark:text-sky-200/25">
          +
        </span>
        <span className="absolute bottom-16 right-6 font-mono text-xs text-slate-900/25 dark:text-sky-200/25">
          +
        </span>
      </div>
    </div>
  );
}
