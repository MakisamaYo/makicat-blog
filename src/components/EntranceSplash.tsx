"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { useBackground } from "./BackgroundProvider";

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
  tint: "ice" | "sakura" | "lavender";
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tint: "ice" | "sakura" | "white";
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  tint: "ice" | "sakura" | "white";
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

// Nested inner 3D Octahedron core (6 vertices, 12 edges)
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
  const cy = Math.cos(ax);
  const sy = Math.sin(ax);
  const y1 = y * cy - z * sy;
  const z1 = y * sy + z * cy;
  y = y1;
  z = z1;

  const cx = Math.cos(ay);
  const sx = Math.sin(ay);
  const x2 = x * cx + z * sx;
  const z2 = -x * sx + z * cx;
  x = x2;
  z = z2;

  const cz = Math.cos(az);
  const sz = Math.sin(az);
  const x3 = x * cz - y * sz;
  const y3 = x * sz + y * cz;
  return [x3, y3, z];
}

function drawFourPointGlint(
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
  ctx.moveTo(0, -size * 1.6);
  ctx.quadraticCurveTo(0, 0, size * 1.6, 0);
  ctx.quadraticCurveTo(0, 0, 0, size * 1.6);
  ctx.quadraticCurveTo(0, 0, -size * 1.6, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size * 1.6);
  ctx.fill();
  ctx.restore();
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
      tag: "INITIALIZING ICE PRISM CORE",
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
  const { activeRenderUrl } = useBackground();
  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<"loading" | "impact" | "shutter">("loading");
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const stageRef = useRef<"loading" | "impact" | "shutter">("loading");
  const shatterRef = useRef<ShatterFacet[]>([]);
  const sparksRef = useRef<BurstSpark[]>([]);
  const pointerRef = useRef({ nx: 0, ny: 0 });
  const rotRef = useRef({ ax: 0.4, ay: 0.2, az: 0 });

  // Auto-play once per browser session on first visit (respect reduced motion)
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

  // Replay anytime from Navbar Explore menu or Ctrl+K Command Palette
  useEffect(() => {
    const onReplay = () => {
      progressRef.current = 0;
      stageRef.current = "loading";
      shatterRef.current = [];
      sparksRef.current = [];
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
  // 0->100% Iridescent 3D Crystal + Active-Scene Aperture -> 160ms Impact Frame + 20-Facet Shatter & Spark Burst -> 5-Column Studio Shutter Lift
  useEffect(() => {
    if (!visible) return;

    progressRef.current = 0;
    stageRef.current = "loading";
    shatterRef.current = [];
    sparksRef.current = [];
    setStage("loading");
    setProgress(0);

    const startTime = performance.now();
    const loadDurationMs = 1900;
    let rafId = 0;
    let shutterTimer = 0;
    let hideTimer = 0;
    let completed = false;

    const trigger3DFacetShatter = () => {
      const { ax, ay, az } = rotRef.current;
      const tints: Array<"ice" | "sakura" | "lavender"> = [
        "ice",
        "sakura",
        "lavender",
      ];
      shatterRef.current = ICO_FACES.map(([i0, i1, i2], idx) => {
        const v0 = rotatePoint(RAW_VERTS[i0], ax, ay, az);
        const v1 = rotatePoint(RAW_VERTS[i1], ax, ay, az);
        const v2 = rotatePoint(RAW_VERTS[i2], ax, ay, az);
        const cx = (v0[0] + v1[0] + v2[0]) / 3;
        const cy = (v0[1] + v1[1] + v2[1]) / 3;
        const cz = (v0[2] + v1[2] + v2[2]) / 3;
        const len = Math.hypot(cx, cy, cz) || 1;
        const burstSpeed = 0.068 + Math.random() * 0.09;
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
            (cz / len) * burstSpeed - 0.038,
          ],
          rotAxis: [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5],
          rotSpeed: 0.08 + Math.random() * 0.14,
          angle: 0,
          alpha: 1,
          shade: 0.5 + Math.random() * 0.5,
          tint: tints[idx % tints.length],
        };
      });

      // Spawn 32 radiating micro-crystal burst sparks
      const w = window.innerWidth;
      const h = window.innerHeight;
      const sparkTints: Array<"ice" | "sakura" | "white"> = [
        "ice",
        "sakura",
        "white",
      ];
      sparksRef.current = Array.from({ length: 32 }, (_, i) => {
        const ang = (i / 32) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
        const spd = 4.2 + Math.random() * 8.5;
        return {
          x: w * 0.5,
          y: h * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 2.6 + Math.random() * 4.4,
          life: 0,
          maxLife: 28 + Math.random() * 20,
          tint: sparkTints[i % sparkTints.length],
        };
      });
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / loadDurationMs);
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

        shutterTimer = window.setTimeout(() => {
          stageRef.current = "shutter";
          setStage("shutter");
        }, 160);

        hideTimer = window.setTimeout(() => {
          setVisible(false);
        }, 980);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(shutterTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, runId]);

  // 60fps True 3D Iridescent Ice-to-Sakura Icosahedron + Pointer Tilt + Ambient Snow Motes + Shatter Renderer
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

    const onPointerMove = (e: MouseEvent) => {
      pointerRef.current.nx = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      pointerRef.current.ny = (e.clientY / Math.max(height, 1) - 0.5) * 2;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onPointerMove, { passive: true });

    const motes: AmbientMote[] = Array.from({ length: 22 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 0.28,
      vy: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      tint: i % 4 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    const project = (v: Vec3, scalePx: number, camDist: number) => {
      const z = v[2] + camDist;
      const factor = scalePx / Math.max(0.35, z);
      return {
        x: width / 2 + v[0] * factor + pointerRef.current.nx * 10,
        y: height / 2 + v[1] * factor + pointerRef.current.ny * 8,
        z,
      };
    };

    let rafId = 0;

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const currentStage = stageRef.current;
      const pNorm = progressRef.current / 100;
      const isImpact = currentStage === "impact";
      const timeSec = now * 0.001;

      const baseScale = Math.min(width, height) * 0.62;
      const camDist = 3.15 - pNorm * 0.42;

      // Torque accelerates smoothly toward 100%, gently influenced by cursor tilt
      const torque = 0.011 + Math.pow(pNorm, 2.2) * 0.055;
      rotRef.current.ax += torque * 0.68 + pointerRef.current.ny * 0.006;
      rotRef.current.ay += torque * 1.12 + pointerRef.current.nx * 0.008;
      rotRef.current.az += torque * 0.35;

      const { ax, ay, az } = rotRef.current;

      // Subtle slow-drifting snowlight motes across the studio backdrop
      if (currentStage === "loading") {
        for (const m of motes) {
          m.x += m.vx + Math.sin(timeSec + m.phase) * 0.22;
          m.y += m.vy;
          if (m.y > height + 10) {
            m.y = -10;
            m.x = Math.random() * width;
          }
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;
          const shimmer = 0.35 + 0.65 * Math.sin(timeSec * 1.8 + m.phase);
          const fill =
            m.tint === "sakura"
              ? `rgba(244, 114, 182, ${(shimmer * (isDark ? 0.42 : 0.38)).toFixed(3)})`
              : m.tint === "ice"
                ? `rgba(56, 189, 248, ${(shimmer * (isDark ? 0.48 : 0.4)).toFixed(3)})`
                : `rgba(${isDark ? "224, 247, 255" : "255, 255, 255"}, ${(shimmer * 0.72).toFixed(3)})`;
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (currentStage === "loading") {
        const ringR = Math.min(width, height) * (0.28 + pNorm * 0.04);
        const cx = width / 2 + pointerRef.current.nx * 6;
        const cy = height / 2 + pointerRef.current.ny * 4;

        // Luminous soft radial prism core behind the inner octahedron
        const coreGrad = ctx.createRadialGradient(
          cx,
          cy,
          6,
          cx,
          cy,
          ringR * 0.62
        );
        coreGrad.addColorStop(
          0,
          isDark ? "rgba(186, 230, 253, 0.22)" : "rgba(255, 255, 255, 0.68)"
        );
        coreGrad.addColorStop(
          0.45,
          isDark ? "rgba(244, 114, 182, 0.14)" : "rgba(125, 211, 252, 0.2)"
        );
        coreGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR * 0.62, 0, Math.PI * 2);
        ctx.fill();

        // Thin architectural compass ring + gradient progress arc
        ctx.save();
        ctx.strokeStyle = isDark
          ? "rgba(226, 232, 240, 0.14)"
          : "rgba(15, 23, 42, 0.09)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        const arcGrad = ctx.createLinearGradient(
          cx - ringR,
          cy - ringR,
          cx + ringR,
          cy + ringR
        );
        arcGrad.addColorStop(0, isDark ? "#7dd3fc" : "#0ea5e9");
        arcGrad.addColorStop(0.55, isDark ? "#a5f3fc" : "#38bdf8");
        arcGrad.addColorStop(1, "#f472b6");

        ctx.strokeStyle = arcGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pNorm);
        ctx.stroke();

        // 4 subtle crosshair ticks
        const tickLen = 9;
        ctx.strokeStyle = isDark
          ? "rgba(186, 230, 253, 0.36)"
          : "rgba(14, 116, 198, 0.28)";
        ctx.lineWidth = 1;
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(
            cx + Math.cos(ang) * (ringR - tickLen),
            cy + Math.sin(ang) * (ringR - tickLen)
          );
          ctx.lineTo(
            cx + Math.cos(ang) * (ringR + tickLen),
            cy + Math.sin(ang) * (ringR + tickLen)
          );
          ctx.stroke();
        }
        ctx.restore();

        // 1) Nested Counter-Rotating Inner 3D Octahedron Prism Core
        const innerVerts = OCT_VERTS.map((v) =>
          rotatePoint([v[0] * 0.46, v[1] * 0.46, v[2] * 0.46], -ax * 1.4, -ay * 1.6, az)
        );
        const innerProj = innerVerts.map((v) => project(v, baseScale, camDist));
        ctx.save();
        ctx.strokeStyle = isDark
          ? "rgba(249, 168, 212, 0.58)"
          : "rgba(2, 132, 199, 0.5)";
        ctx.lineWidth = 1.15;
        for (const [a, b] of OCT_EDGES) {
          ctx.beginPath();
          ctx.moveTo(innerProj[a].x, innerProj[a].y);
          ctx.lineTo(innerProj[b].x, innerProj[b].y);
          ctx.stroke();
        }
        ctx.restore();

        // 2) Compute & Painter-Sort all 20 Real 3D Triangular Iridescent Crystal Facets
        const transformed = RAW_VERTS.map((v) => rotatePoint(v, ax, ay, az));
        const lightDir: Vec3 = [0.45, -0.62, -0.64];

        const faceList = ICO_FACES.map(([i0, i1, i2], idx) => {
          const v0 = transformed[i0];
          const v1 = transformed[i1];
          const v2 = transformed[i2];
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
        }).sort((a, b) => b.avgZ - a.avgZ);

        const projected = transformed.map((v) => project(v, baseScale, camDist));

        for (const f of faceList) {
          const p0 = projected[f.i0];
          const p1 = projected[f.i1];
          const p2 = projected[f.i2];
          const lit = Math.max(0, Math.min(1, f.dot * 0.55 + 0.5));
          const iridescence = 0.5 + 0.5 * Math.sin(f.idx * 0.9 + timeSec * 1.4 + lit * 2.2);

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();

          if (f.front) {
            const alpha = (isDark ? 0.1 : 0.14) + lit * 0.28;
            if (lit > 0.74) {
              // Pearl-white highlight facet
              ctx.fillStyle = isDark
                ? `rgba(224, 247, 255, ${(alpha + 0.12).toFixed(3)})`
                : `rgba(255, 255, 255, ${(alpha + 0.24).toFixed(3)})`;
            } else if (iridescence > 0.64) {
              // Soft sakura-pink iridescent sheen
              ctx.fillStyle = `rgba(249, 168, 212, ${(alpha * 0.9).toFixed(3)})`;
            } else if (iridescence > 0.34) {
              // Glacial sky-cyan crystal facet
              ctx.fillStyle = `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
            } else {
              // Cool lavender-frost facet
              ctx.fillStyle = `rgba(196, 181, 253, ${(alpha * 0.85).toFixed(3)})`;
            }
            ctx.strokeStyle = isDark
              ? `rgba(224, 247, 255, ${(0.38 + lit * 0.48).toFixed(3)})`
              : `rgba(14, 116, 198, ${(0.22 + lit * 0.34).toFixed(3)})`;
            ctx.lineWidth = 1.2;
          } else {
            ctx.fillStyle = "rgba(56, 189, 248, 0.03)";
            ctx.strokeStyle = isDark
              ? "rgba(186, 230, 253, 0.1)"
              : "rgba(14, 116, 198, 0.09)";
            ctx.lineWidth = 0.75;
          }
          ctx.fill();
          ctx.stroke();
        }

        // Delicate glowing 4-point crystal glints on the brightest front vertices
        const frontVertIndices = transformed
          .map((v, i) => ({ i, z: v[2] }))
          .sort((a, b) => a.z - b.z)
          .slice(0, 4);

        frontVertIndices.forEach(({ i }, k) => {
          const pt = projected[i];
          const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 3.8 + k * 1.7);
          const color =
            k % 2 === 0
              ? isDark
                ? `rgba(224, 247, 255, ${twinkle.toFixed(3)})`
                : `rgba(255, 255, 255, ${twinkle.toFixed(3)})`
              : `rgba(249, 168, 212, ${(twinkle * 0.92).toFixed(3)})`;
          ctx.save();
          ctx.shadowColor = k % 2 === 0 ? "rgba(56, 189, 248, 0.9)" : "rgba(244, 114, 182, 0.85)";
          ctx.shadowBlur = 10;
          drawFourPointGlint(ctx, pt.x, pt.y, (k === 0 ? 5.2 : 3.6) * (0.7 + twinkle * 0.35), color);
          ctx.restore();
        });
      } else {
        // IMPACT & SHUTTER: Prismatic 20-Facet 3D Crystal Shatter + 32 Radiating Micro-Sparks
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
            ctx.fillStyle = `rgba(255, 255, 255, ${(f.alpha * 0.88).toFixed(3)})`;
            ctx.strokeStyle =
              f.tint === "sakura"
                ? `rgba(244, 114, 182, ${f.alpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${f.alpha.toFixed(3)})`;
          } else {
            const fillRgb =
              f.tint === "sakura"
                ? "249, 168, 212"
                : f.tint === "lavender"
                  ? "196, 181, 253"
                  : "186, 230, 253";
            ctx.fillStyle = `rgba(${fillRgb}, ${(f.alpha * 0.5 * f.shade).toFixed(3)})`;
            ctx.strokeStyle = isDark
              ? `rgba(224, 242, 254, ${(f.alpha * 0.88).toFixed(3)})`
              : `rgba(14, 116, 198, ${(f.alpha * 0.55).toFixed(3)})`;
          }
          ctx.lineWidth = 1.35;
          ctx.fill();
          ctx.stroke();
        }

        // Radiating micro-crystal burst sparks
        for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const sp = sparksRef.current[i];
          sp.life += 1;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.96;
          sp.vy *= 0.96;
          const remain = 1 - sp.life / sp.maxLife;
          if (remain <= 0) {
            sparksRef.current.splice(i, 1);
            continue;
          }
          const color =
            sp.tint === "sakura"
              ? `rgba(249, 168, 212, ${remain.toFixed(3)})`
              : sp.tint === "ice"
                ? `rgba(125, 211, 252, ${remain.toFixed(3)})`
                : `rgba(255, 255, 255, ${remain.toFixed(3)})`;
          drawFourPointGlint(ctx, sp.x, sp.y, sp.size * remain, color);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onPointerMove);
    };
  }, [visible]);

  if (!visible) return null;

  const cut = getEditorialCut(progress);
  const isImpact = stage === "impact";
  const isShutter = stage === "shutter";
  const apertureOpen = progress >= 24;
  const paddedPct = String(progress).padStart(3, "0");
  const apertureImage = activeRenderUrl || "/images/ice-water-day.jpg";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`正在进入 ${siteConfig.name}，当前进度 ${progress}%`}
      className={`fixed inset-0 z-[100] select-none overflow-hidden ${
        isShutter ? "pointer-events-none" : ""
      }`}
    >
      {/* ===== 5-COLUMN ARCHITECTURAL STUDIO SHUTTER BACKDROP (with glowing bottom blade rim) ===== */}
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5">
        {[0, 1, 2, 3, 4].map((col) => (
          <div
            key={col}
            style={{
              transitionDelay: isShutter ? `${col * 56}ms` : "0ms",
            }}
            className={`relative h-full w-full border-r border-slate-900/[0.06] transition-transform duration-[680ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform last:border-r-0 dark:border-sky-100/[0.07] ${
              isImpact
                ? "bg-slate-950 dark:bg-white"
                : "bg-[#f5f8fc] dark:bg-[#090d16]"
            } ${isShutter ? "-translate-y-full" : "translate-y-0"}`}
          >
            {/* Razor-thin glowing cyan-to-sakura blade edge along rising shutter bottom */}
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-sky-400/75 via-cyan-300/75 to-pink-400/75" />
          </div>
        ))}
      </div>

      {/* ===== EDITORIAL ARCHITECTURAL REGISTRATION GRID + ACTIVE-WALLPAPER APERTURE ===== */}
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
                isImpact
                  ? "bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.9)]"
                  : "bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
              }`}
            />
            <span className={isImpact ? "text-white dark:text-slate-950" : ""}>
              MAKI CAT // CONCEPT PV.03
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
                  : "border-slate-900/15 bg-white/75 text-slate-700 hover:border-sky-400/60 hover:bg-white dark:border-sky-200/20 dark:bg-slate-900/65 dark:text-sky-200"
              }`}
            >
              SKIP ›
            </button>
          </div>
        </div>

        {/* Center Widescreen 2.4:1 Cinema Aperture Strip (Synced to active winter wallpaper!) */}
        <div className="pointer-events-none relative mx-auto flex w-full max-w-4xl flex-col items-center justify-center">
          <div
            className={`relative w-full overflow-hidden border-y transition-all duration-[720ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isImpact
                ? "border-white/70 opacity-20"
                : "border-sky-400/35 dark:border-sky-200/25"
            } ${
              apertureOpen
                ? "h-[168px] opacity-100 sm:h-[228px]"
                : "h-0 opacity-0"
            }`}
          >
            {/* Subtle sky-to-sakura hairline accents along top & bottom edges */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[1px] bg-gradient-to-r from-sky-400/70 via-cyan-300/60 to-pink-400/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[1px] bg-gradient-to-r from-pink-400/70 via-cyan-300/60 to-sky-400/70"
            />

            <img
              src={apertureImage}
              alt=""
              className={`h-full w-full object-cover object-[50%_30%] transition-transform duration-[1600ms] ease-out ${
                apertureOpen ? "scale-100" : "scale-115"
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#f5f8fc]/72 via-sky-100/20 to-[#f5f8fc]/72 dark:from-[#090d16]/78 dark:via-slate-950/28 dark:to-[#090d16]/78" />
          </div>

          {/* Masked Kinetic Editorial Brand Lockup */}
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
                <span className="bg-gradient-to-r from-sky-500 to-pink-500 bg-clip-text font-semibold text-transparent dark:from-sky-300 dark:to-pink-300">
                  の小破站
                </span>
              </h2>
            </div>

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

        {/* Bottom Architectural Index Bar + Gradient Precision Rail + Monumental Counter */}
        <div className="flex items-end justify-between gap-6">
          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-slate-500 dark:text-slate-400">
              <span>ICE PRISM // 20 FACETS</span>
              <span>60 FPS</span>
            </div>
            <div className="relative h-[2.5px] w-full overflow-visible rounded-full bg-slate-900/12 dark:bg-sky-200/16">
              <div
                style={{ width: `${progress}%` }}
                className={`relative h-full rounded-full transition-[width] duration-75 ${
                  isImpact
                    ? "bg-white dark:bg-slate-950"
                    : "bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400"
                }`}
              >
                {!isImpact && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_2px_rgba(56,189,248,0.95)]"
                  />
                )}
              </div>
            </div>
          </div>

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
              className={`ml-1 bg-gradient-to-b from-sky-500 to-pink-500 bg-clip-text text-sm font-bold text-transparent sm:text-base ${
                isImpact ? "opacity-80" : ""
              }`}
            >
              %
            </span>
          </div>
        </div>
      </div>

      {/* ===== TRUE 3D IRIDESCENT ICE-TO-SAKURA ICOSAHEDRON CANVAS LAYER ===== */}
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
