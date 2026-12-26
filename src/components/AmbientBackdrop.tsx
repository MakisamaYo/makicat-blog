"use client";

import { useEffect, useRef, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";
import { useBackground } from "./BackgroundProvider";
import {
  DEFAULT_BACKDROP_SETTINGS,
  normalizeBackdropSettings,
  type SiteBackdropSettings,
} from "@/lib/site-customization";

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

interface WaterRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  tint: "ice" | "sakura" | "white";
  lineWidth: number;
}

interface CursorSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tint: "ice" | "sakura" | "white";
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

interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyph: string;
  size: number;
  phase: number;
  alpha: number;
  life: number;
  maxLife: number;
  tint: "ice" | "sakura" | "cyan";
}

interface BeatRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  tint: "ice" | "sakura";
}

interface PrismDiamond {
  x: number;
  y: number;
  size: number;
  vy: number;
  phase: number;
  spin: number;
  tint: "ice" | "sakura" | "white";
}

function getLocalDayPhase(): DayPhase {
  const h = new Date().getHours();
  if (h >= 5 && h < 9) return "dawn";
  if (h >= 9 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "evening";
}

const DAY_PHASE_VEIL: Record<DayPhase, string> = {
  dawn: "from-sky-200/8 via-transparent to-cyan-200/8",
  day: "from-sky-100/5 via-transparent to-blue-200/8",
  dusk: "from-amber-100/8 via-transparent to-indigo-200/10",
  evening: "from-sky-900/10 via-transparent to-indigo-950/14",
};

const NOTE_GLYPHS = ["♪", "♫", "♬", "✦", "♩"];

export function AmbientBackdrop({
  initialBackdrop = DEFAULT_BACKDROP_SETTINGS,
}: {
  initialBackdrop?: SiteBackdropSettings;
}) {
  const { theme, pureMode } = useYukiTheme();
  const { activeScene, activeRenderUrl, userPinned, transition } =
    useBackground();
  const isDark = theme === "dark";
  const [backdropCfg, setBackdropCfg] = useState<SiteBackdropSettings>(() =>
    normalizeBackdropSettings(initialBackdrop)
  );

  useEffect(() => {
    setBackdropCfg(normalizeBackdropSettings(initialBackdrop));
  }, [initialBackdrop]);

  useEffect(() => {
    const onSettingsUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ backdrop?: SiteBackdropSettings }>)
        .detail;
      if (detail?.backdrop) {
        setBackdropCfg(normalizeBackdropSettings(detail.backdrop));
      }
    };
    window.addEventListener("yukilog:site-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener(
        "yukilog:site-settings-updated",
        onSettingsUpdated
      );
    };
  }, []);

  const [dayPhase, setDayPhase] = useState<DayPhase>("day");
  const isDarkRef = useRef(isDark);
  const bgmPlayingRef = useRef(false);
  const magicCirclesRef = useRef(backdropCfg.magicCircles);

  useEffect(() => {
    magicCirclesRef.current = backdropCfg.magicCircles;
  }, [backdropCfg.magicCircles]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const incomingLayerRef = useRef<HTMLDivElement | null>(null);
  const leftOrbRef = useRef<HTMLDivElement | null>(null);
  const rightOrbRef = useRef<HTMLDivElement | null>(null);
  const playRimRef = useRef<HTMLDivElement | null>(null);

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

  // Listen to global BGM playback status for dramatic Static vs Playing transformation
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

  const isSolidMode = backdropCfg.mode === "solid";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (pureMode || isSolidMode) {
      if (canvas) {
        const clearCtx = canvas.getContext("2d");
        clearCtx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      if (stageRef.current) {
        stageRef.current.style.transform = "scale(1.04)";
      }
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      // 1x CSS pixel resolution for soft ambient backdrop canvas slashes GPU fill-rate by ~56%
      canvas.width = Math.floor(width);
      canvas.height = Math.floor(height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };
    resize();

    // Pre-render 3 offscreen soft bokeh sprites ONCE (eliminates 26 createRadialGradient calls/frame!)
    const makeBokehSprite = (rgb: string) => {
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 48;
      const gctx = c.getContext("2d");
      if (gctx) {
        const g = gctx.createRadialGradient(24, 24, 0, 24, 24, 24);
        g.addColorStop(0, `rgba(${rgb}, 1)`);
        g.addColorStop(0.45, `rgba(${rgb}, 0.42)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, 48, 48);
      }
      return c;
    };
    const bokehSprites: Record<"ice" | "sakura" | "pearl", HTMLCanvasElement> = {
      ice: makeBokehSprite("125, 211, 252"),
      sakura: makeBokehSprite("249, 168, 212"),
      pearl: makeBokehSprite("240, 249, 255"),
    };

    // Shared floating depth-of-field bokeh
    const motes: BokehMote[] = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 4 + Math.random() * 15,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -(0.16 + Math.random() * 0.34),
      depth: 0.45 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      tint: i % 4 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "pearl",
    }));

    // Floating crystalline prism diamonds (clear, eye-catching anime sparkle)
    const diamonds: PrismDiamond[] = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 5 + Math.random() * 9,
      vy: -(0.18 + Math.random() * 0.28),
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.9,
      tint: i % 3 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    // Nighttime 4-point anime sparkle stars
    const stars: TwinkleStar[] = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.62,
      size: 2.5 + Math.random() * 5.2,
      phase: Math.random() * Math.PI * 2,
      speed: 0.9 + Math.random() * 1.6,
      tint: i % 4 === 0 ? "sakura" : i % 2 === 0 ? "ice" : "white",
    }));

    // Interactive cursor ripples & starlight dust
    const ripples: WaterRipple[] = [];
    const cursorSparks: CursorSpark[] = [];
    const notes: FloatingNote[] = [];
    const beatRings: BeatRing[] = [];

    const meteor: ShootingStar = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      length: 145,
      life: 0,
      maxLife: 1,
      tint: "ice",
    };
    let nextMeteorAt = performance.now() + 1800 + Math.random() * 2400;
    let lastAmbientRippleAt = performance.now();
    let lastNoteSpawnAt = 0;
    let lastBeatAt = 0;

    let targetMx = 0;
    let targetMy = 0;
    let currMx = 0;
    let currMy = 0;
    let lastPointerX = -999;
    let lastPointerY = -999;

    const spawnRipple = (
      x: number,
      y: number,
      maxR: number,
      tint: "ice" | "sakura" | "white",
      lineWidth = 1.6
    ) => {
      if (ripples.length > 26) ripples.shift();
      ripples.push({ x, y, r: 5, maxR, alpha: 0.68, tint, lineWidth });
    };

    const onMouseMove = (e: MouseEvent) => {
      targetMx = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      targetMy = (e.clientY / Math.max(height, 1) - 0.5) * 2;

      const dist = Math.hypot(e.clientX - lastPointerX, e.clientY - lastPointerY);
      if (dist > 34) {
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        spawnRipple(
          e.clientX,
          e.clientY,
          44 + Math.random() * 28,
          Math.random() > 0.7 ? "sakura" : "ice",
          1.45
        );
        for (let k = 0; k < 2; k++) {
          if (cursorSparks.length > 36) cursorSparks.shift();
          cursorSparks.push({
            x: e.clientX + (Math.random() - 0.5) * 14,
            y: e.clientY + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -(0.35 + Math.random() * 0.85),
            size: 2.8 + Math.random() * 3.8,
            life: 0,
            maxLife: 34 + Math.random() * 20,
            tint: Math.random() > 0.65 ? "sakura" : "ice",
          });
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      spawnRipple(e.clientX, e.clientY, 105, "ice", 2.0);
      spawnRipple(e.clientX, e.clientY, 68, "sakura", 1.4);
    };

    const onBackdropRipple = (e: Event) => {
      const detail = (e as CustomEvent<{ x?: number; y?: number }>).detail;
      const rx = typeof detail?.x === "number" ? detail.x : width * 0.78;
      const ry = typeof detail?.y === "number" ? detail.y : height * 0.34;
      spawnRipple(rx, ry, 240, "ice", 2.6);
      spawnRipple(rx, ry, 165, "white", 1.8);
      spawnRipple(rx, ry, 110, "sakura", 1.6);
      for (let k = 0; k < 14; k++) {
        const ang = (k / 14) * Math.PI * 2 + Math.random() * 0.25;
        const speed = 1.6 + Math.random() * 2.6;
        if (cursorSparks.length > 48) cursorSparks.shift();
        cursorSparks.push({
          x: rx,
          y: ry,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          size: 3.4 + Math.random() * 4.2,
          life: 0,
          maxLife: 42 + Math.random() * 20,
          tint: k % 3 === 0 ? "sakura" : k % 2 === 0 ? "ice" : "white",
        });
      }
    };

    const onMouseLeave = () => {
      targetMx = 0;
      targetMy = 0;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onClick, { passive: true });
    window.addEventListener("yukilog:backdrop-ripple", onBackdropRipple);
    document.addEventListener("mouseleave", onMouseLeave);

    const freqData = new Uint8Array(64);
    const smoothedBins = new Float32Array(48);
    let smoothEnergy = 0;
    let prevBass = 0;
    let playBlend = 0; // 0 = Static Art Mode, 1 = Live Music MV Stage
    let rafId = 0;
    let lastFrameAt = 0;

    const drawFourPointStar = (
      x: number,
      y: number,
      size: number,
      alpha: number,
      tint: "ice" | "sakura" | "white"
    ) => {
      const color =
        tint === "sakura"
          ? `rgba(251, 207, 232, ${alpha.toFixed(3)})`
          : tint === "ice"
            ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
            : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;

      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.7);
      ctx.quadraticCurveTo(0, 0, size * 1.7, 0);
      ctx.quadraticCurveTo(0, 0, 0, size * 1.7);
      ctx.quadraticCurveTo(0, 0, -size * 1.7, 0);
      ctx.quadraticCurveTo(0, 0, 0, -size * 1.7);
      ctx.fill();
      ctx.restore();
    };

    /**
     * Signature Anime Celestial Astrolabe / Snow-Constellation Magic Ring
     * - Static mode: serene slow counter-rotating crystal star-chart geometry
     * - Playing mode: charges up into a vivid 360° real-time audio spectrum halo!
     */
    const drawAstrolabe = (
      cx: number,
      cy: number,
      radius: number,
      t: number,
      dark: boolean,
      energy: number,
      pBlend: number,
      mcOpacity: number,
      mcSpeed: number,
      mcStyle: "hexagram" | "octagram" | "ring"
    ) => {
      ctx.save();
      ctx.translate(cx, cy);

      const baseAlpha = Math.min(
        0.92,
        ((dark ? 0.34 : 0.38) + pBlend * 0.24) * mcOpacity
      );
      const strokeIce = dark
        ? `rgba(125, 211, 252, ${baseAlpha.toFixed(3)})`
        : `rgba(255, 255, 255, ${Math.min(0.96, baseAlpha + 0.14 * mcOpacity).toFixed(3)})`;
      const strokeSakura = `rgba(249, 168, 212, ${Math.min(0.92, baseAlpha * (0.65 + pBlend * 0.55)).toFixed(3)})`;

      // Outer celestial ring with subtle scale pulse on music
      const rScale = 1 + energy * 0.06 * pBlend;
      ctx.scale(rScale, rScale);

      // Ring 1: Outer solid + tick marks (slow clockwise)
      ctx.save();
      ctx.rotate(t * mcSpeed * (0.08 + pBlend * 0.14));
      ctx.strokeStyle = strokeIce;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 36 celestial degree ticks
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2;
        const len = i % 3 === 0 ? 11 : 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (radius - len), Math.sin(ang) * (radius - len));
        ctx.lineTo(Math.cos(ang) * radius, Math.sin(ang) * radius);
        ctx.stroke();
      }
      ctx.restore();

      // Ring 2: Counter-rotating dashed orbit + orbiting glowing nodes
      ctx.save();
      ctx.rotate(-t * mcSpeed * (0.11 + pBlend * 0.22));
      ctx.strokeStyle = strokeSakura;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.79, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (mcStyle === "hexagram") {
        // 6-pointed inscribed snow-crystal hexagram
        ctx.strokeStyle = strokeIce;
        ctx.lineWidth = 0.85;
        for (let tri = 0; tri < 2; tri++) {
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const ang = (k / 3) * Math.PI * 2 + (tri * Math.PI) / 3;
            const x = Math.cos(ang) * (radius * 0.72);
            const y = Math.sin(ang) * (radius * 0.72);
            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }
      } else if (mcStyle === "octagram") {
        // 8-pointed ornate dual-square octagram + inner compass ring
        ctx.strokeStyle = strokeIce;
        ctx.lineWidth = 0.9;
        for (let sq = 0; sq < 2; sq++) {
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2 + (sq * Math.PI) / 4;
            const x = Math.cos(ang) * (radius * 0.74);
            const y = Math.sin(ang) * (radius * 0.74);
            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Minimalist double orbital star-ring
        ctx.strokeStyle = strokeIce;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Orbiting starlight nodes
      const nodeCount = mcStyle === "octagram" ? 4 : 3;
      for (let n = 0; n < nodeCount; n++) {
        const ang = (n / nodeCount) * Math.PI * 2;
        const nx = Math.cos(ang) * (radius * 0.79);
        const ny = Math.sin(ang) * (radius * 0.79);
        drawFourPointStar(
          nx,
          ny,
          3.6 + pBlend * 2.2,
          Math.min(1, 0.85 * mcOpacity),
          n % 2 === 0 ? "sakura" : "ice"
        );
      }
      ctx.restore();

      // Ring 3 (PLAYING MODE AWAKENING): Dual Silky 360° Liquid Audio Wave Halos (No spiky lines!)
      if (pBlend > 0.02) {
        const waveLayers = [
          {
            rot: t * 0.18,
            baseOffset: 8,
            amp: 34,
            freqMul: 6,
            phase: t * 2.4,
            fillRgb: "56, 189, 248",
            strokeRgb: "125, 211, 252",
            lineWidth: 2.0,
            fillAlpha: 0.14,
            strokeAlpha: 0.74,
          },
          {
            rot: -t * 0.14,
            baseOffset: 5,
            amp: 26,
            freqMul: 5,
            phase: -t * 1.9 + 1.4,
            fillRgb: "244, 114, 182",
            strokeRgb: "249, 168, 212",
            lineWidth: 1.6,
            fillAlpha: 0.12,
            strokeAlpha: 0.68,
          },
        ];

        const segs = 48;
        for (const layer of waveLayers) {
          ctx.save();
          ctx.rotate(layer.rot);
          const pts: Array<{ x: number; y: number }> = [];
          for (let i = 0; i < segs; i++) {
            const ang = (i / segs) * Math.PI * 2;
            // Symmetric mirror sampling so the closed wave loop joins seamlessly at 0/2π
            const sym = i < segs / 2 ? i : segs - 1 - i;
            const binIdx = Math.min(smoothedBins.length - 1, Math.floor((sym / (segs / 2)) * 28));
            const v = smoothedBins[binIdx] || 0;
            const ripple =
              Math.sin(ang * layer.freqMul + layer.phase) * (5 + energy * 10) +
              Math.cos(ang * (layer.freqMul - 2) - layer.phase * 0.8) * 3.5;
            const r = radius + layer.baseOffset + (Math.max(0, ripple + v * layer.amp)) * pBlend;
            pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
          }

          ctx.beginPath();
          const firstMidX = (pts[segs - 1].x + pts[0].x) / 2;
          const firstMidY = (pts[segs - 1].y + pts[0].y) / 2;
          ctx.moveTo(firstMidX, firstMidY);
          for (let i = 0; i < segs; i++) {
            const curr = pts[i];
            const next = pts[(i + 1) % segs];
            const midX = (curr.x + next.x) / 2;
            const midY = (curr.y + next.y) / 2;
            ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
          }
          ctx.closePath();

          const wg = ctx.createRadialGradient(
            0,
            0,
            radius * 0.86,
            0,
            0,
            radius + layer.baseOffset + layer.amp + 14
          );
          wg.addColorStop(0, `rgba(${layer.fillRgb}, 0)`);
          wg.addColorStop(
            0.55,
            `rgba(${layer.fillRgb}, ${(layer.fillAlpha * pBlend).toFixed(3)})`
          );
          wg.addColorStop(1, `rgba(${layer.fillRgb}, 0)`);
          ctx.fillStyle = wg;
          ctx.fill();

          ctx.strokeStyle = `rgba(${layer.strokeRgb}, ${(layer.strokeAlpha * pBlend).toFixed(3)})`;
          ctx.lineWidth = layer.lineWidth;
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
    };

    /**
     * Static Creative Layer: Subtle Anime Cinema Viewfinder Brackets at Viewport Corners
     */
    const drawAnimeViewfinder = (dark: boolean, pBlend: number) => {
      const pad = 22;
      const len = 24;
      const alpha = (dark ? 0.34 : 0.44) * (1 - pBlend * 0.35);
      if (alpha <= 0.03) return;

      ctx.save();
      ctx.strokeStyle = dark
        ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
        : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";

      // 4 L-shaped corners
      const corners = [
        [pad, pad, 1, 1],
        [width - pad, pad, -1, 1],
        [pad, height - pad, 1, -1],
        [width - pad, height - pad, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x + dx * len, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * len);
        ctx.stroke();
      }

      // Tiny poetic status caption at bottom-left corner
      ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = dark
        ? `rgba(186, 230, 253, ${(alpha * 0.9).toFixed(3)})`
        : `rgba(255, 255, 255, ${(alpha * 1.15).toFixed(3)})`;
      ctx.fillText(
        pBlend > 0.35 ? "REC ● ACOUSTIC STAGE · LIVE" : "SNOWFIELD · 2.5D FRAME",
        pad + 8,
        height - pad - 8
      );
      ctx.restore();
    };

    let scrollingUntil = 0;
    let routeBusyUntil = 0;
    const onScroll = () => {
      scrollingUntil = performance.now() + 140;
    };
    const onRouteBusy = () => {
      routeBusyUntil = performance.now() + 360;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("yukilog:route-busy", onRouteBusy);

    const render = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      // Yield 100% CPU/GPU priority while Next.js mounts and paints an incoming route
      if (now < routeBusyUntil) {
        lastFrameAt = now;
        rafId = window.requestAnimationFrame(render);
        return;
      }

      // Adaptive frame pacing: ~24fps serene ambient, ~40fps active music/ripples, yields during active scroll for 60fps scrolling
      const activeMotion =
        bgmPlayingRef.current ||
        playBlend > 0.03 ||
        ripples.length > 0 ||
        cursorSparks.length > 0 ||
        meteor.active;
      const targetInterval =
        now < scrollingUntil ? 70 : activeMotion ? 25 : 42;
      const elapsed = now - lastFrameAt;
      if (elapsed < targetInterval) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      const dt = Math.min(2.8, elapsed / 16.67);
      lastFrameAt = now;

      const t = now * 0.001;
      const dark = isDarkRef.current;
      const isPlaying = bgmPlayingRef.current;

      // Smoothly transition between Static Art Mode (0) and Live Music Stage (1)
      const targetBlend = isPlaying ? 1 : 0;
      playBlend += (targetBlend - playBlend) * 0.05;

      // 1) Read Real Web Audio Spectrum (or musical wave synthesis when synth BGM plays)
      let rawEnergy = 0;
      let bassAvg = 0;
      const analyser = isPlaying ? window.__yukilogAudio?.getAnalyser?.() || null : null;
      let hasRealSignal = false;

      if (analyser) {
        analyser.getByteFrequencyData(freqData);
        for (let k = 1; k < 28; k++) {
          if (freqData[k] > 4) {
            hasRealSignal = true;
            break;
          }
        }
      }

      if (isPlaying) {
        for (let i = 0; i < smoothedBins.length; i++) {
          let targetVal = 0;
          if (hasRealSignal) {
            const idx = Math.min(56, Math.floor(i * 1.1) + 1);
            targetVal = Math.pow(freqData[idx] / 255, 0.85);
          } else {
            // Musical harmonic wave for built-in Web Audio synth tracks
            targetVal =
              0.24 +
              0.24 * Math.abs(Math.sin(t * 2.6 + i * 0.24)) +
              0.16 * Math.abs(Math.cos(t * 4.1 - i * 0.17));
          }
          smoothedBins[i] += (targetVal - smoothedBins[i]) * 0.22;
        }
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += smoothedBins[i];
        rawEnergy = Math.min(1, sum / 11);
        bassAvg = (smoothedBins[0] + smoothedBins[1] + smoothedBins[2] + smoothedBins[3]) / 4;

        // Beat detection -> trigger expanding sonic crystal halo ring!
        const bassDelta = bassAvg - prevBass;
        if (
          (bassDelta > 0.095 || (bassAvg > 0.56 && now - lastBeatAt > 680)) &&
          now - lastBeatAt > 420
        ) {
          lastBeatAt = now;
          if (beatRings.length > 8) beatRings.shift();
          beatRings.push({
            x: width * (0.2 + Math.random() * 0.6),
            y: height * (0.28 + Math.random() * 0.44),
            r: 22,
            maxR: Math.min(width, height) * (0.34 + Math.random() * 0.2),
            alpha: 0.56,
            tint: Math.random() > 0.45 ? "sakura" : "ice",
          });
        }
        prevBass = bassAvg;

        // Spawn glowing musical notes drifting up from the bottom soundwave curtain
        const noteInterval = Math.max(240, 620 - rawEnergy * 340);
        if (now - lastNoteSpawnAt > noteInterval && notes.length < 22) {
          lastNoteSpawnAt = now;
          notes.push({
            x: width * (0.06 + Math.random() * 0.88),
            y: height - 18,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -(0.95 + Math.random() * 1.15 + rawEnergy * 0.7),
            glyph: NOTE_GLYPHS[Math.floor(Math.random() * NOTE_GLYPHS.length)],
            size: 16 + Math.random() * 14,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.85,
            life: 0,
            maxLife: 170 + Math.random() * 90,
            tint:
              Math.random() > 0.5
                ? "sakura"
                : Math.random() > 0.5
                  ? "cyan"
                  : "ice",
          });
        }
      } else {
        for (let i = 0; i < smoothedBins.length; i++) {
          smoothedBins[i] *= 0.88;
        }
        prevBass *= 0.9;
      }

      smoothEnergy += (rawEnergy - smoothEnergy) * 0.1;

      // 2) Smooth 2.5D Mouse Parallax + Cinematic Slow-Breathing Drift (safe on true 2K 2560px art!)
      currMx += (targetMx - currMx) * 0.055;
      currMy += (targetMy - currMy) * 0.055;

      if (stageRef.current) {
        const driftX = Math.sin(t * 0.24) * 7.5 - currMx * 15;
        const driftY = Math.cos(t * 0.19) * 5.0 - currMy * 9;
        const breathScale =
          1.04 + Math.sin(t * 0.21) * 0.012 + smoothEnergy * 0.014 * playBlend;
        stageRef.current.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${breathScale.toFixed(4)})`;
      }

      // 3) Modulate Luminous Edge Orbs & Music MV Perimeter Backlight
      if (leftOrbRef.current) {
        const sc = 1 + smoothEnergy * 0.34 * playBlend + Math.sin(t * 0.4) * 0.05;
        const op = (dark ? 0.36 : 0.22) + playBlend * (0.28 + smoothEnergy * 0.25);
        leftOrbRef.current.style.transform = `translate3d(${(-currMx * 22).toFixed(1)}px, ${(-currMy * 14).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
        leftOrbRef.current.style.opacity = Math.min(1, op).toFixed(3);
      }
      if (rightOrbRef.current) {
        const sc = 1 + smoothEnergy * 0.38 * playBlend + Math.cos(t * 0.36) * 0.05;
        const op = (dark ? 0.34 : 0.2) + playBlend * (0.3 + smoothEnergy * 0.25);
        rightOrbRef.current.style.transform = `translate3d(${(currMx * 20).toFixed(1)}px, ${(currMy * 12).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
        rightOrbRef.current.style.opacity = Math.min(1, op).toFixed(3);
      }
      if (playRimRef.current) {
        playRimRef.current.style.opacity = (
          playBlend * (0.55 + smoothEnergy * 0.45)
        ).toFixed(3);
      }

      // 4) Draw Unified Creative Canvas
      ctx.clearRect(0, 0, width, height);

      // ===== A. DAY vs NIGHT SCENE ATMOSPHERE =====
      if (!dark) {
        // Subtle Sunlit Window God Rays (lightly glazed so 2K artwork stays razor-sharp!)
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const rays = [
          { xRatio: 0.58, topW: 95, botW: 290, phase: 0.0 },
          { xRatio: 0.74, topW: 130, botW: 340, phase: 1.6 },
          { xRatio: 0.9, topW: 110, botW: 280, phase: 3.2 },
          { xRatio: 0.38, topW: 75, botW: 220, phase: 4.7 },
        ];
        for (const ray of rays) {
          const sway = Math.sin(t * 0.45 + ray.phase) * 32;
          const xTop = width * ray.xRatio + sway - currMx * 20;
          const xBot = xTop - height * 0.48;
          const rayAlpha =
            0.048 +
            0.028 * Math.sin(t * 0.72 + ray.phase) +
            smoothEnergy * 0.08 * playBlend;

          const grad = ctx.createLinearGradient(xTop, 0, xBot, height * 0.95);
          grad.addColorStop(0, `rgba(240, 251, 255, ${rayAlpha.toFixed(3)})`);
          grad.addColorStop(
            0.5,
            `rgba(186, 234, 255, ${(rayAlpha * 0.75).toFixed(3)})`
          );
          grad.addColorStop(1, "rgba(186, 234, 255, 0)");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(xTop - ray.topW * 0.5, -20);
          ctx.lineTo(xTop + ray.topW * 0.5, -20);
          ctx.lineTo(xBot + ray.botW * 0.5, height);
          ctx.lineTo(xBot - ray.botW * 0.5, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Occasional organic water-drop ripple in the pool area even while idle!
        if (now - lastAmbientRippleAt > 2400 && !isPlaying) {
          lastAmbientRippleAt = now;
          spawnRipple(
            width * (0.12 + Math.random() * 0.76),
            height * (0.68 + Math.random() * 0.26),
            76 + Math.random() * 44,
            "white",
            1.4
          );
        }
      } else {
        // NIGHT: Vivid Flowing Glacial-Cyan & Sakura Aurora Silk Ribbons
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const curtains = [
          {
            baseY: height * 0.18,
            amp: 48,
            h: 195,
            c1: "56, 189, 248",
            c2: "129, 140, 248",
            phase: 0,
          },
          {
            baseY: height * 0.29,
            amp: 38,
            h: 165,
            c1: "244, 114, 182",
            c2: "56, 189, 248",
            phase: 2.1,
          },
        ];

        for (const cur of curtains) {
          const alpha = 0.14 + smoothEnergy * 0.16 * playBlend;
          const grad = ctx.createLinearGradient(
            0,
            cur.baseY - cur.h * 0.5,
            width,
            cur.baseY + cur.h * 0.7
          );
          grad.addColorStop(0, `rgba(${cur.c1}, 0)`);
          grad.addColorStop(0.3, `rgba(${cur.c1}, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.7, `rgba(${cur.c2}, ${(alpha * 0.92).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${cur.c2}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, cur.baseY);
          for (let x = 0; x <= width; x += 42) {
            const y =
              cur.baseY +
              Math.sin(x * 0.004 + t * 0.52 + cur.phase) * cur.amp +
              Math.cos(x * 0.0085 - t * 0.34 + cur.phase) * 18 -
              currMy * 12;
            ctx.lineTo(x, y);
          }
          for (let x = width; x >= 0; x -= 42) {
            const y =
              cur.baseY +
              cur.h +
              Math.sin(x * 0.0036 + t * 0.44 + cur.phase + 1) * (cur.amp * 0.75) -
              currMy * 7;
            ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Crisp Twinkling Anime 4-Point Stars
        for (const s of stars) {
          const twinkle =
            0.25 +
            0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2);
          const alpha = twinkle * (0.72 + smoothEnergy * 0.28 * playBlend);
          drawFourPointStar(
            s.x - currMx * 10,
            s.y - currMy * 6,
            s.size * (0.9 + smoothEnergy * 0.3 * playBlend),
            alpha,
            s.tint
          );
        }

        // Bright Shooting Stars (ice-blue / sakura-pink)
        if (!meteor.active && now >= nextMeteorAt) {
          meteor.active = true;
          meteor.x = width * (0.28 + Math.random() * 0.68);
          meteor.y = height * (0.04 + Math.random() * 0.24);
          const speed = 13 + Math.random() * 5;
          meteor.vx = -speed * 1.15;
          meteor.vy = speed * 0.55;
          meteor.length = 140 + Math.random() * 90;
          meteor.life = 0;
          meteor.maxLife = 34 + Math.random() * 18;
          meteor.tint = Math.random() > 0.42 ? "ice" : "sakura";
        }

        if (meteor.active) {
          meteor.x += meteor.vx;
          meteor.y += meteor.vy;
          meteor.life += 1;

          const p = meteor.life / meteor.maxLife;
          const alpha = Math.sin(p * Math.PI) * 0.95;
          const norm = Math.hypot(meteor.vx, meteor.vy) || 1;
          const tailX = meteor.x - (meteor.vx / norm) * meteor.length;
          const tailY = meteor.y - (meteor.vy / norm) * meteor.length;

          const mg = ctx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
          if (meteor.tint === "sakura") {
            mg.addColorStop(0, `rgba(255, 245, 250, ${alpha.toFixed(3)})`);
            mg.addColorStop(0.35, `rgba(244, 114, 182, ${(alpha * 0.8).toFixed(3)})`);
            mg.addColorStop(1, "rgba(244, 114, 182, 0)");
          } else {
            mg.addColorStop(0, `rgba(245, 252, 255, ${alpha.toFixed(3)})`);
            mg.addColorStop(0.35, `rgba(125, 211, 252, ${(alpha * 0.8).toFixed(3)})`);
            mg.addColorStop(1, "rgba(56, 189, 248, 0)");
          }

          ctx.save();
          ctx.strokeStyle = mg;
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          drawFourPointStar(meteor.x, meteor.y, 4.4, alpha, meteor.tint);
          ctx.restore();

          if (meteor.life >= meteor.maxLife) {
            meteor.active = false;
            nextMeteorAt =
              now +
              (isPlaying
                ? 2200 + Math.random() * 2000
                : 3400 + Math.random() * 3200);
          }
        }
      }

      // ===== B. SIGNATURE ANIME CELESTIAL ASTROLABES (Admin Configurable!) =====
      const mc = magicCirclesRef.current;
      if (mc?.enabled !== false) {
        const mainR = Math.min(width, height) * 0.21 * (mc?.scale ?? 1);
        const mcOpacity = mc?.opacity ?? 1;
        const mcSpeed = mc?.speed ?? 1;
        const mcStyle = mc?.style ?? "hexagram";
        if (mc?.showTopRight !== false) {
          drawAstrolabe(
            width * 0.86 - currMx * 24,
            height * 0.24 - currMy * 16,
            mainR,
            t,
            dark,
            smoothEnergy,
            playBlend,
            mcOpacity,
            mcSpeed,
            mcStyle
          );
        }
        if (mc?.showBottomLeft !== false) {
          drawAstrolabe(
            width * 0.11 - currMx * 18,
            height * 0.78 - currMy * 12,
            mainR * 0.68,
            -t * 0.85,
            dark,
            smoothEnergy,
            playBlend,
            mcOpacity,
            mcSpeed,
            mcStyle
          );
        }
      }

      // ===== C. FLOATING CRYSTALLINE PRISM DIAMONDS (Always clearly visible) =====
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const d of diamonds) {
        d.y += d.vy * (1 + smoothEnergy * 1.1 * playBlend);
        d.phase += 0.025;
        if (d.y < -25) {
          d.y = height + 25;
          d.x = Math.random() * width;
        }
        const px = d.x + Math.sin(t * 0.7 + d.phase) * 14 - currMx * 20;
        const py = d.y - currMy * 14;
        const shimmer = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + d.phase));
        const alpha = (dark ? 0.45 : 0.55) * shimmer + smoothEnergy * 0.25 * playBlend;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * d.spin + d.phase);
        ctx.fillStyle =
          d.tint === "sakura"
            ? `rgba(249, 168, 212, ${alpha.toFixed(3)})`
            : d.tint === "ice"
              ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
              : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -d.size);
        ctx.lineTo(d.size * 0.58, 0);
        ctx.lineTo(0, d.size);
        ctx.lineTo(-d.size * 0.58, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // ===== D. PLAYING MODE EXCLUSIVE: GENTLE BEAT HALO RINGS + FLOATING MUSICAL NOTES =====
      if (playBlend > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";

        // 1) Beat-Triggered Soft Sonic Crystal Halo Rings
        for (let i = beatRings.length - 1; i >= 0; i--) {
          const br = beatRings[i];
          br.r += 3.4 + smoothEnergy * 2.4;
          br.alpha *= 0.962;
          if (br.r >= br.maxR || br.alpha < 0.02) {
            beatRings.splice(i, 1);
            continue;
          }
          const rgb = br.tint === "sakura" ? "244, 114, 182" : "56, 189, 248";
          ctx.strokeStyle = `rgba(${rgb}, ${(br.alpha * 0.72 * playBlend).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${(br.alpha * 0.42 * playBlend).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(br.x, br.y, br.r * 0.88, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 2) Glowing Floating Musical Notes (♪ ♫ ♬ ✦) rising gracefully
        for (let i = notes.length - 1; i >= 0; i--) {
          const n = notes[i];
          n.life += 1;
          n.y += n.vy;
          n.x += n.vx + Math.sin(t * 2.2 + n.phase) * 0.85;
          if (n.life >= n.maxLife || n.y < -40) {
            notes.splice(i, 1);
            continue;
          }
          const env = Math.sin((n.life / n.maxLife) * Math.PI);
          const a = env * n.alpha * playBlend;
          const color =
            n.tint === "sakura"
              ? `rgba(251, 207, 232, ${a.toFixed(3)})`
              : n.tint === "cyan"
                ? `rgba(165, 243, 252, ${a.toFixed(3)})`
                : `rgba(186, 230, 253, ${a.toFixed(3)})`;

          ctx.save();
          ctx.font = `700 ${(n.size * (0.95 + smoothEnergy * 0.25)).toFixed(1)}px system-ui, sans-serif`;
          ctx.fillStyle = color;
          ctx.fillText(n.glyph, n.x, n.y);
          ctx.restore();
        }

        ctx.restore();
      }

      // ===== E. INTERACTIVE CURSOR WATER RIPPLES & 4-POINT STARLIGHT TRAIL =====
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.65;
        rp.alpha *= 0.952;
        if (rp.r >= rp.maxR || rp.alpha < 0.02) {
          ripples.splice(i, 1);
          continue;
        }
        const rgb =
          rp.tint === "sakura"
            ? "249, 168, 212"
            : rp.tint === "white"
              ? "255, 255, 255"
              : "125, 211, 252";
        ctx.save();
        ctx.strokeStyle = `rgba(${rgb}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = rp.lineWidth;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = cursorSparks.length - 1; i >= 0; i--) {
        const sp = cursorSparks[i];
        sp.life += 1;
        sp.x += sp.vx;
        sp.y += sp.vy;
        if (sp.life >= sp.maxLife) {
          cursorSparks.splice(i, 1);
          continue;
        }
        const a = (1 - sp.life / sp.maxLife) * 0.88;
        drawFourPointStar(sp.x, sp.y, sp.size, a, sp.tint);
      }

      // ===== F. SHARED DEPTH-OF-FIELD BOKEH ORBS (Zero per-frame gradient allocations) =====
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const m of motes) {
        m.x += (m.vx + Math.sin(t * 0.6 + m.phase) * 0.18) * dt;
        m.y += m.vy * (1 + smoothEnergy * 0.9 * playBlend) * dt;
        if (m.y < -30) {
          m.y = height + 30;
          m.x = Math.random() * width;
        }
        if (m.x < -30) m.x = width + 30;
        if (m.x > width + 30) m.x = -30;

        const px = m.x - currMx * 28 * m.depth;
        const py = m.y - currMy * 18 * m.depth;
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.2 + m.phase);
        const radius = m.r * (0.95 + smoothEnergy * 0.45 * playBlend);
        const baseAlpha = Math.min(
          0.75,
          (dark ? 0.3 : 0.36) * pulse + smoothEnergy * 0.22 * playBlend
        );

        ctx.globalAlpha = baseAlpha;
        ctx.drawImage(
          bokehSprites[m.tint],
          px - radius,
          py - radius,
          radius * 2,
          radius * 2
        );
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // ===== G. ANIME VIEWFINDER FRAME BRACKETS =====
      drawAnimeViewfinder(dark, playBlend);

      rafId = window.requestAnimationFrame(render);
    };

    const onVisibility = () => {
      if (!document.hidden && !rafId) {
        lastFrameAt = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("yukilog:route-busy", onRouteBusy);
      window.removeEventListener("yukilog:backdrop-ripple", onBackdropRipple);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pureMode, isSolidMode]);

  // 4-Style Creative Fluid Backdrop Transition Engine (0% CPU when idle)
  // Styles: liquid-wave | frost-prism | ink-bloom | aurora-curtain
  useEffect(() => {
    if (!transition) return;
    const waveCanvas = waveCanvasRef.current;
    const incomingEl = incomingLayerRef.current;
    if (!waveCanvas || !incomingEl) return;
    const ctx = waveCanvas.getContext("2d");
    if (!ctx) return;

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    waveCanvas.width = Math.floor(vw * dpr);
    waveCanvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const DURATION = 940;
    const start = performance.now();
    const style = transition.style;
    let rafId = 0;

    const crestDrops = Array.from({ length: 14 }, (_, i) => ({
      nx: (i + 0.5) / 14 + (Math.random() - 0.5) * 0.04,
      ang: (i / 14) * Math.PI * 2 + Math.random() * 0.2,
      lag: 16 + Math.random() * 42,
      r: 2.2 + Math.random() * 3.2,
      tint: i % 3 === 0 ? "sakura" : i % 2 === 0 ? "cyan" : "white",
    }));

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    const computeWaveY = (
      nx: number,
      baseY: number,
      amp: number,
      phase: number
    ) =>
      baseY +
      Math.sin(nx * Math.PI * 1.9 + phase) * amp +
      Math.cos(nx * Math.PI * 3.3 - phase * 0.75) * (amp * 0.34);

    const renderFrame = (now: number) => {
      const raw = Math.min(1, (now - start) / DURATION);
      const dark = isDarkRef.current;
      ctx.clearRect(0, 0, vw, vh);

      // ========== STYLE 1: Waaark Dual-Layer Glacier Liquid Crest Wave ==========
      if (style === "liquid-wave") {
        const p = easeInOutCubic(raw);
        const env = Math.sin(p * Math.PI);
        const amp = 118 * env;
        const phase = p * 3.4;
        const baseY = -140 + p * (vh + 280);
        const SEGS = 20;

        const polyPts: string[] = ["0% 0%", "100% 0%"];
        for (let i = SEGS; i >= 0; i--) {
          const nx = i / SEGS;
          const yPct = Math.max(
            0,
            Math.min(100, (computeWaveY(nx, baseY, amp, phase) / vh) * 100)
          );
          polyPts.push(`${(nx * 100).toFixed(1)}% ${yPct.toFixed(2)}%`);
        }
        incomingEl.style.clipPath = `polygon(${polyPts.join(",")})`;

        if (env > 0.015) {
          const leadH = 70 * env + 18;
          const foamH = 36 * env + 10;

          const grad = ctx.createLinearGradient(0, 0, vw, 0);
          if (dark) {
            grad.addColorStop(0, "rgba(14, 116, 144, 0.88)");
            grad.addColorStop(0.5, "rgba(56, 189, 248, 0.84)");
            grad.addColorStop(1, "rgba(129, 140, 248, 0.88)");
          } else {
            grad.addColorStop(0, "rgba(56, 189, 248, 0.86)");
            grad.addColorStop(0.55, "rgba(125, 211, 252, 0.88)");
            grad.addColorStop(1, "rgba(249, 168, 212, 0.78)");
          }

          ctx.beginPath();
          for (let i = 0; i <= SEGS; i++) {
            const nx = i / SEGS;
            const y = computeWaveY(nx, baseY, amp, phase) - foamH * 0.25;
            if (i === 0) ctx.moveTo(nx * vw, y);
            else ctx.lineTo(nx * vw, y);
          }
          for (let i = SEGS; i >= 0; i--) {
            const nx = i / SEGS;
            ctx.lineTo(
              nx * vw,
              computeWaveY(nx, baseY + leadH, amp * 1.08, phase + 0.55)
            );
          }
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.beginPath();
          for (let i = 0; i <= SEGS; i++) {
            const nx = i / SEGS;
            const y = computeWaveY(
              nx,
              baseY - foamH * 0.45,
              amp * 0.94,
              phase - 0.22
            );
            if (i === 0) ctx.moveTo(nx * vw, y);
            else ctx.lineTo(nx * vw, y);
          }
          for (let i = SEGS; i >= 0; i--) {
            const nx = i / SEGS;
            ctx.lineTo(
              nx * vw,
              computeWaveY(nx, baseY + foamH * 0.55, amp * 1.02, phase + 0.15)
            );
          }
          ctx.closePath();
          ctx.fillStyle = dark
            ? "rgba(224, 242, 254, 0.92)"
            : "rgba(255, 255, 255, 0.96)";
          ctx.fill();

          for (const d of crestDrops) {
            const dy = computeWaveY(d.nx, baseY, amp, phase) - d.lag * env - 8;
            if (dy < -20 || dy > vh + 20) continue;
            ctx.beginPath();
            ctx.arc(d.nx * vw, dy, d.r * (0.65 + 0.5 * env), 0, Math.PI * 2);
            ctx.fillStyle =
              d.tint === "sakura"
                ? `rgba(249, 168, 212, ${(0.88 * env).toFixed(3)})`
                : d.tint === "cyan"
                  ? `rgba(125, 211, 252, ${(0.92 * env).toFixed(3)})`
                  : `rgba(255, 255, 255, ${(0.96 * env).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      // ========== STYLE 2: Diagonal Crystal Prism Louver Blades ==========
      else if (style === "frost-prism") {
        const p = easeOutQuart(raw);
        // Diagonal crystal sweep from top-right to bottom-left with crisp glass louver facets
        const diagLead = -25 + p * 165; // -25% -> 140%
        const topX = Math.max(0, Math.min(100, 100 - diagLead + 24));
        const botX = Math.max(0, Math.min(100, 100 - diagLead - 14));
        incomingEl.style.clipPath = `polygon(${topX.toFixed(1)}% 0%, 100% 0%, 100% 100%, ${botX.toFixed(1)}% 100%)`;

        // Paint 8 staggered diagonal ice-crystal refractive louver blades surfing the diagonal sweep
        const BLADES = 8;
        const slant = vw * 0.16;
        for (let b = 0; b < BLADES; b++) {
          const delay = b * 0.055;
          const local = Math.max(0, Math.min(1, (raw - delay) / (1 - delay * 0.7)));
          const env = Math.sin(local * Math.PI);
          if (env < 0.02) continue;

          const xCenter = vw * (1.12 - easeInOutCubic(local) * 1.28);
          const bladeW = (42 + (b % 3) * 26) * env;
          const isWhite = b % 2 === 0;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(xCenter + slant - bladeW * 0.5, 0);
          ctx.lineTo(xCenter + slant + bladeW * 0.5, 0);
          ctx.lineTo(xCenter - slant + bladeW * 0.5, vh);
          ctx.lineTo(xCenter - slant - bladeW * 0.5, vh);
          ctx.closePath();

          const g = ctx.createLinearGradient(
            xCenter - bladeW,
            0,
            xCenter + bladeW,
            vh
          );
          if (isWhite) {
            g.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * env).toFixed(3)})`);
            g.addColorStop(0.5, `rgba(224, 242, 254, ${(0.72 * env).toFixed(3)})`);
            g.addColorStop(1, `rgba(255, 255, 255, ${(0.82 * env).toFixed(3)})`);
          } else {
            g.addColorStop(
              0,
              dark
                ? `rgba(56, 189, 248, ${(0.62 * env).toFixed(3)})`
                : `rgba(125, 211, 252, ${(0.68 * env).toFixed(3)})`
            );
            g.addColorStop(0.5, `rgba(249, 168, 212, ${(0.52 * env).toFixed(3)})`);
            g.addColorStop(1, `rgba(56, 189, 248, ${(0.65 * env).toFixed(3)})`);
          }
          ctx.fillStyle = g;
          ctx.fill();

          // Specular crystalline bevel edge
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.92 * env).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
      }

      // ========== STYLE 3: Organic Liquid Snow-Ink Metaball Bloom ==========
      else if (style === "ink-bloom") {
        const p = easeOutQuart(raw);
        const env = Math.sin(raw * Math.PI);
        const ox = transition.originX;
        const oy = transition.originY;
        const baseR = p * transition.maxRadius;
        const wobbleAmp = Math.min(82, baseR * 0.14) * env;
        const phase = raw * 5.2;
        const SEGS = 36;

        const polyPts: string[] = [];
        const rimPts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < SEGS; i++) {
          const ang = (i / SEGS) * Math.PI * 2;
          const r =
            baseR +
            Math.sin(ang * 3 + phase) * wobbleAmp +
            Math.cos(ang * 5 - phase * 0.8) * (wobbleAmp * 0.45);
          const x = ox + Math.cos(ang) * r;
          const y = oy + Math.sin(ang) * r;
          rimPts.push({ x, y });
          polyPts.push(
            `${((x / vw) * 100).toFixed(2)}% ${((y / vh) * 100).toFixed(2)}%`
          );
        }
        incomingEl.style.clipPath = `polygon(${polyPts.join(",")})`;

        if (env > 0.02) {
          // Outer glacier-cyan liquid meniscus halo
          ctx.save();
          ctx.beginPath();
          rimPts.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.closePath();
          ctx.strokeStyle = dark
            ? `rgba(56, 189, 248, ${(0.82 * env).toFixed(3)})`
            : `rgba(56, 189, 248, ${(0.78 * env).toFixed(3)})`;
          ctx.lineWidth = 26 * env + 6;
          ctx.stroke();

          // Inner pure snow-white foam crest ring
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.95 * env).toFixed(3)})`;
          ctx.lineWidth = 10 * env + 2.5;
          ctx.stroke();

          // Flying droplets radiating off the wobbling ink-snow rim
          for (const d of crestDrops) {
            const r = baseR + d.lag * env + 14;
            const dx = ox + Math.cos(d.ang + raw * 0.4) * r;
            const dy = oy + Math.sin(d.ang + raw * 0.4) * r;
            ctx.beginPath();
            ctx.arc(dx, dy, d.r * (0.7 + 0.5 * env), 0, Math.PI * 2);
            ctx.fillStyle =
              d.tint === "sakura"
                ? `rgba(249, 168, 212, ${(0.9 * env).toFixed(3)})`
                : `rgba(255, 255, 255, ${(0.95 * env).toFixed(3)})`;
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // ========== STYLE 4: Waaark Center-Outward Liquid Aurora Curtains ==========
      else {
        const p = easeInOutCubic(raw);
        const env = Math.sin(p * Math.PI);
        const halfOpen = p * 54; // 0% -> 54% from center outward
        const ampX = 54 * env;
        const phase = p * 3.8;
        const SEGS = 18;

        const leftPts: string[] = [];
        const rightPts: string[] = [];
        const leftEdgePx: Array<{ x: number; y: number }> = [];
        const rightEdgePx: Array<{ x: number; y: number }> = [];

        for (let i = 0; i <= SEGS; i++) {
          const ny = i / SEGS;
          const wave =
            Math.sin(ny * Math.PI * 2.2 + phase) * ampX +
            Math.cos(ny * Math.PI * 3.6 - phase * 0.7) * (ampX * 0.35);
          const lx = Math.max(0, (0.5 - halfOpen / 100) * vw + wave);
          const rx = Math.min(vw, (0.5 + halfOpen / 100) * vw - wave);
          leftEdgePx.push({ x: lx, y: ny * vh });
          rightEdgePx.push({ x: rx, y: ny * vh });
          leftPts.push(`${((lx / vw) * 100).toFixed(2)}% ${(ny * 100).toFixed(1)}%`);
          rightPts.unshift(
            `${((rx / vw) * 100).toFixed(2)}% ${(ny * 100).toFixed(1)}%`
          );
        }
        incomingEl.style.clipPath = `polygon(${[...leftPts, ...rightPts].join(",")})`;

        if (env > 0.015) {
          const drawVerticalCurtainEdge = (
            edge: Array<{ x: number; y: number }>,
            dir: -1 | 1
          ) => {
            const cyanW = (58 * env + 14) * dir;
            const whiteW = (28 * env + 7) * dir;

            // Translucent cyan-sakura liquid ribbon
            ctx.beginPath();
            edge.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            for (let i = edge.length - 1; i >= 0; i--) {
              ctx.lineTo(edge[i].x + cyanW, edge[i].y);
            }
            ctx.closePath();
            const g = ctx.createLinearGradient(0, 0, 0, vh);
            g.addColorStop(0, "rgba(56, 189, 248, 0.85)");
            g.addColorStop(0.5, "rgba(125, 211, 252, 0.82)");
            g.addColorStop(1, "rgba(249, 168, 212, 0.78)");
            ctx.fillStyle = g;
            ctx.fill();

            // Crisp pure white leading crest ribbon
            ctx.beginPath();
            edge.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(pt.x - whiteW * 0.2, pt.y);
              else ctx.lineTo(pt.x - whiteW * 0.2, pt.y);
            });
            for (let i = edge.length - 1; i >= 0; i--) {
              ctx.lineTo(edge[i].x + whiteW * 0.8, edge[i].y);
            }
            ctx.closePath();
            ctx.fillStyle = dark
              ? "rgba(224, 242, 254, 0.92)"
              : "rgba(255, 255, 255, 0.96)";
            ctx.fill();
          };

          drawVerticalCurtainEdge(leftEdgePx, -1);
          drawVerticalCurtainEdge(rightEdgePx, 1);
        }
      }

      if (raw < 1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        incomingEl.style.clipPath = "none";
        ctx.clearRect(0, 0, vw, vh);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, vw, vh);
    };
  }, [transition]);

  const baseScene = transition ? transition.fromScene : activeScene;
  const baseBackdropUrl = activeRenderUrl;
  const incomingBackdropUrl = transition ? transition.toRenderUrl : null;
  const showNightSvg = !baseBackdropUrl && isDark && !userPinned && !transition;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700"
    >
      {/* True 2K 2.5D Living Artwork Stage (Smooth Breathing + Mouse Parallax) */}
      <div
        ref={stageRef}
        className="absolute inset-0 will-change-transform transition-opacity duration-500"
        style={{
          transform: "scale(1.04)",
          opacity: backdropCfg.mode === "solid" ? 0 : 1,
        }}
      >
        {/* Active Scene Artwork — 2K 4x-AnimeSharp Native Crisp Rendering */}
        <img
          src={baseBackdropUrl}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover transition-[opacity,filter] duration-700"
          style={{
            objectPosition: baseScene.focalPoint || "50% 34%",
            opacity: showNightSvg ? 0 : 1,
            filter: isDark
              ? "brightness(0.62) saturate(1.08) contrast(1.06)"
              : "contrast(1.03) saturate(1.04)",
          }}
        />

        {/* Fallback Night SVG only if no wallpaper URL exists */}
        <img
          src="/images/maki-bg-night.svg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
          style={{ opacity: showNightSvg ? 0.98 : 0 }}
        />

        {/* Incoming Wallpaper Uncovered Directly Behind the Waaark Liquid Crest Wave */}
        {transition && incomingBackdropUrl && (
          <div
            key={transition.key}
            ref={incomingLayerRef}
            className="absolute inset-0"
            style={{ clipPath: "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)" }}
          >
            <img
              src={incomingBackdropUrl}
              alt=""
              decoding="async"
              className="h-full w-full object-cover"
              style={{
                objectPosition: transition.toScene.focalPoint || "50% 34%",
                filter: isDark
                  ? "brightness(0.62) saturate(1.08) contrast(1.06)"
                  : "contrast(1.03) saturate(1.04)",
              }}
            />
          </div>
        )}
      </div>

      {/* Waaark Two-Layer Organic Liquid Crest Wave Canvas (0% CPU when idle) */}
      <canvas
        ref={waveCanvasRef}
        className="pointer-events-none fixed inset-0 z-[2] h-full w-full"
      />

      {/* Creative Living ACG Canvas: Static Astrolabe + Water Ripples -> Playing Soundwave Curtain + Notes + Beat Halos */}
      <canvas
        ref={canvasRef}
        data-backdrop-fx="true"
        data-pure-fx="true"
        className="absolute inset-0 h-full w-full transition-opacity duration-500"
      />

      {/* Luminous Prismatic Orbs (Pure GPU Radial Gradients — zero expensive CSS blur-[120px] filter!) */}
      <div
        ref={leftOrbRef}
        data-backdrop-fx="true"
        data-pure-fx="true"
        className="absolute -left-32 -top-32 h-[42rem] w-[42rem] rounded-full transition-opacity duration-500 will-change-transform"
        style={{
          background: isDark
            ? "radial-gradient(circle, rgba(99, 102, 241, 0.34) 0%, rgba(56, 189, 248, 0.12) 44%, transparent 72%)"
            : "radial-gradient(circle, rgba(125, 211, 252, 0.32) 0%, rgba(186, 230, 253, 0.12) 44%, transparent 72%)",
        }}
      />
      <div
        ref={rightOrbRef}
        data-backdrop-fx="true"
        data-pure-fx="true"
        className="absolute -right-28 top-[18%] h-[38rem] w-[38rem] rounded-full transition-opacity duration-500 will-change-transform"
        style={{
          background: isDark
            ? "radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(244, 114, 182, 0.1) 46%, transparent 72%)"
            : "radial-gradient(circle, rgba(249, 168, 212, 0.26) 0%, rgba(125, 211, 252, 0.1) 46%, transparent 72%)",
        }}
      />

      {/* Playing-Mode Exclusive MV Edge Aura Frame (fades in smoothly when music starts) */}
      <div
        ref={playRimRef}
        data-backdrop-fx="true"
        data-pure-fx="true"
        style={{
          opacity: 0,
          boxShadow:
            "inset 0 0 90px rgba(56, 189, 248, 0.34), inset 0 0 150px rgba(244, 114, 182, 0.24)",
        }}
        className="absolute inset-0 transition-opacity duration-300"
      />

      {/* Solid-Color Site Backdrop Layer (Active when Admin selects Solid Mode) */}
      <div
        aria-hidden="true"
        data-testid="site-solid-backdrop"
        className="pointer-events-none absolute inset-0 transition-[opacity,background-color] duration-500"
        style={{
          backgroundColor: backdropCfg.solidColor,
          opacity: backdropCfg.mode === "solid" ? 1 : 0,
        }}
      />

      {/* Galgame Time-of-Day Glaze (Day) / Tranquil Starlit Depth Veil (Night) */}
      <div
        data-backdrop-fx="true"
        className={`absolute inset-0 bg-gradient-to-b transition-all duration-1000 ${
          isDark
            ? "from-slate-950/24 via-slate-950/36 to-slate-950/68"
            : DAY_PHASE_VEIL[dayPhase]
        }`}
      />
    </div>
  );
}
