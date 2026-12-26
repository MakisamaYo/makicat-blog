"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_MAGIC_QUOTE_SETTINGS,
  normalizeMagicQuoteSettings,
  type MagicQuoteSettings,
} from "@/lib/site-customization";

interface StardustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  color: string;
  kind: "star" | "dot";
}

interface SpellBurst {
  id: number;
  x: number;
  y: number;
}

const MAGIC_COLORS = [
  "#38bdf8", // ice cyan
  "#7dd3fc", // frost blue
  "#a78bfa", // starlight violet
  "#f9a8d4", // sakura fairy pink
  "#fcd34d", // warm starlight gold
];

/**
 * Astral Snow-Magic Grimoire Quote Card (星霜魔法阵 + 魔杖星尘拖尾)
 * - Anime-fantasy ice & starlight magic aesthetic native to Maki Cat's winter theme
 * - Dual counter-rotating celestial magic circle SVG with subtle 2.5D mouse parallax
 * - Idle-sleeping high-DPI Canvas wand stardust trail on hover (0% CPU when idle)
 * - Clicking anywhere casts a glowing mini hexagram spell ring + radiating 4-point stars
 */
export function ScrollTaglineReveal({
  config = DEFAULT_MAGIC_QUOTE_SETTINGS,
}: {
  config?: MagicQuoteSettings;
}) {
  const [quoteCfg, setQuoteCfg] = useState<MagicQuoteSettings>(() =>
    normalizeMagicQuoteSettings(config)
  );

  useEffect(() => {
    setQuoteCfg(normalizeMagicQuoteSettings(config));
  }, [config]);

  useEffect(() => {
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ magicQuote?: MagicQuoteSettings }>)
        .detail;
      if (detail?.magicQuote) {
        setQuoteCfg(normalizeMagicQuoteSettings(detail.magicQuote));
      }
    };
    window.addEventListener("yukilog:site-settings-updated", onUpdated);
    return () => {
      window.removeEventListener("yukilog:site-settings-updated", onUpdated);
    };
  }, []);

  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const circleRef = useRef<SVGSVGElement | null>(null);

  const particlesRef = useRef<StardustParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastEmitRef = useRef(0);
  const burstIdRef = useRef(0);
  const reducedMotionRef = useRef(false);

  const [revealed, setRevealed] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [bursts, setBursts] = useState<SpellBurst[]>([]);

  // Scroll entrance observer
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotionRef.current || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Sync high-DPI canvas dimensions cleanly with ResizeObserver
  useEffect(() => {
    const card = cardRef.current;
    const canvas = canvasRef.current;
    if (!card || !canvas) return;

    const resize = () => {
      const rect = card.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(card);

    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const drawFourPointStar = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    rot: number,
    color: string,
    alpha: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = r * 1.4;
    ctx.beginPath();
    const inner = r * 0.24;
    for (let i = 0; i < 8; i++) {
      const radius = i % 2 === 0 ? r : inner;
      const angle = (i * Math.PI) / 4;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const ensureLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const step = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) {
        rafRef.current = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 - 0.012; // gentle magical upward float
        p.rotation += p.vRot;

        const progress = p.life / p.maxLife;
        // Smooth fade-in then twinkle-out
        const alpha =
          progress < 0.18
            ? progress / 0.18
            : Math.pow(1 - (progress - 0.18) / 0.82, 1.35);

        if (p.kind === "star") {
          const pulse = 0.85 + 0.25 * Math.sin(p.life * 0.35);
          drawFourPointStar(
            ctx,
            p.x,
            p.y,
            p.size * pulse,
            p.rotation,
            p.color,
            alpha * 0.92
          );
        } else {
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (list.length > 0) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, []);

  // Gentle ambient entrance burst of stardust when card enters viewport
  useEffect(() => {
    if (!revealed || reducedMotionRef.current) return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const cx = rect.width * 0.82;
    const cy = rect.height * 0.5;

    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
      const speed = 0.5 + Math.random() * 1.1;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 32,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.2,
        size: i % 2 === 0 ? 4.5 + Math.random() * 3.5 : 1.6 + Math.random() * 1.4,
        life: 0,
        maxLife: 48 + Math.random() * 34,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.06,
        color: MAGIC_COLORS[i % MAGIC_COLORS.length],
        kind: i % 2 === 0 ? "star" : "dot",
      });
    }
    ensureLoop();
  }, [revealed, ensureLoop]);

  const spawnWandParticles = (x: number, y: number, count: number, burst = false) => {
    if (reducedMotionRef.current) return;
    const list = particlesRef.current;

    for (let i = 0; i < count; i++) {
      if (list.length > 90) list.shift();
      const angle = burst
        ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28
        : Math.random() * Math.PI * 2;
      const speed = burst
        ? 1.1 + Math.random() * 1.65
        : 0.25 + Math.random() * 0.65;
      const isStar = burst ? i % 3 !== 0 : Math.random() > 0.42;

      list.push({
        x: x + (Math.random() - 0.5) * (burst ? 6 : 12),
        y: y + (Math.random() - 0.5) * (burst ? 6 : 12),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst ? 0.15 : 0.25),
        size: isStar
          ? (burst ? 5.2 : 3.8) + Math.random() * 3.4
          : 1.4 + Math.random() * 1.4,
        life: 0,
        maxLife: (burst ? 44 : 34) + Math.random() * 24,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.08,
        color: MAGIC_COLORS[Math.floor(Math.random() * MAGIC_COLORS.length)],
        kind: isStar ? "star" : "dot",
      });
    }
    ensureLoop();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = x / Math.max(rect.width, 1) - 0.5;
    const ny = y / Math.max(rect.height, 1) - 0.5;

    card.style.setProperty("--mx", `${x.toFixed(1)}px`);
    card.style.setProperty("--my", `${y.toFixed(1)}px`);
    card.style.setProperty("--aura", "1");

    if (circleRef.current) {
      circleRef.current.style.transform = `translate3d(${(nx * -16).toFixed(1)}px, ${(ny * -10).toFixed(1)}px, 0) scale(1.03)`;
    }

    const now = performance.now();
    if (now - lastEmitRef.current > 38) {
      lastEmitRef.current = now;
      spawnWandParticles(x, y, 2, false);
    }
  };

  const handleMouseEnter = () => {
    setHovering(true);
  };

  const handleMouseLeave = () => {
    setHovering(false);
    const card = cardRef.current;
    if (card) card.style.setProperty("--aura", "0");
    if (circleRef.current) {
      circleRef.current.style.transform = "translate3d(0, 0, 0) scale(1)";
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    spawnWandParticles(x, y, 12, true);

    const id = ++burstIdRef.current;
    setBursts((prev) => [...prev.slice(-3), { id, x, y }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 950);
  };

  if (!quoteCfg.enabled) return null;

  const hasPunchline = Boolean(
    quoteCfg.punchlinePrefix || quoteCfg.punchlineHighlight
  );

  return (
    <section
      ref={sectionRef}
      aria-label="冬日小记"
      data-testid="home-magic-quote"
      className="relative flex w-full flex-col items-center py-4 sm:py-6"
    >
      <div
        ref={cardRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleCardClick}
        className="ice-glass-whisper relative w-full cursor-pointer overflow-hidden rounded-3xl px-6 py-8 sm:px-11 sm:py-10"
      >
        {/* Top Starlight-Ice-Violet Spell Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-sky-400/65 via-50% to-transparent dark:via-violet-300/55"
        />

        {/* Delicate Grimoire Corner Filigree (4 corners) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 rounded-tl-lg border-l border-t border-sky-400/40 dark:border-violet-300/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 rounded-tr-lg border-r border-t border-violet-400/40 dark:border-sky-300/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 left-3.5 h-4 w-4 rounded-bl-lg border-b border-l border-violet-400/35 dark:border-sky-300/30"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 right-3.5 h-4 w-4 rounded-br-lg border-b border-r border-sky-400/40 dark:border-violet-300/35"
        />

        {/* Cursor-Tracking Wand Starlight Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: "var(--aura, 0)",
            background:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(125, 211, 252, 0.22), rgba(167, 139, 250, 0.14) 42%, rgba(253, 224, 71, 0.06) 62%, transparent 76%)",
          }}
        />

        {/* Dual Counter-Rotating Celestial Ice-Magic Circle (Right Illumination) */}
        <svg
          ref={circleRef}
          aria-hidden="true"
          viewBox="0 0 240 240"
          className={`pointer-events-none absolute -right-10 top-1/2 -mt-[126px] h-[252px] w-[252px] transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:-right-6 ${
            hovering
              ? "opacity-85 dark:opacity-75"
              : "opacity-45 dark:opacity-40"
          }`}
        >
          <defs>
            <linearGradient id="magicRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="52%" stopColor="#a78bfa" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.6" />
            </linearGradient>
            <linearGradient id="magicCoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Outer Clockwise Arcane Ring + 6-Point Star Sigil */}
          <g className="magic-circle-cw" style={{ transformOrigin: "120px 120px" }}>
            <circle
              cx="120"
              cy="120"
              r="106"
              fill="none"
              stroke="url(#magicRingGrad)"
              strokeWidth="1.1"
            />
            <circle
              cx="120"
              cy="120"
              r="98"
              fill="none"
              stroke="url(#magicRingGrad)"
              strokeWidth="0.75"
              strokeDasharray="3 6"
            />
            {/* Hexagram (Two Interlaced Triangles) */}
            <polygon
              points="120,24 203,168 37,168"
              fill="none"
              stroke="url(#magicRingGrad)"
              strokeWidth="0.95"
              strokeOpacity="0.72"
            />
            <polygon
              points="120,216 37,72 203,72"
              fill="none"
              stroke="url(#magicRingGrad)"
              strokeWidth="0.95"
              strokeOpacity="0.72"
            />
            {/* 6 Cardinal Star Nodes (pure integer SVG transforms for 0 hydration drift) */}
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <circle
                key={deg}
                cx="120"
                cy="18"
                r="2.4"
                transform={`rotate(${deg} 120 120)`}
                fill={deg % 120 === 0 ? "#38bdf8" : "#a78bfa"}
              />
            ))}
          </g>

          {/* Inner Counter-Clockwise Celestial Moon & Diamond Ring */}
          <g className="magic-circle-ccw" style={{ transformOrigin: "120px 120px" }}>
            <circle
              cx="120"
              cy="120"
              r="62"
              fill="url(#magicCoreGrad)"
              fillOpacity="0.18"
              stroke="url(#magicRingGrad)"
              strokeWidth="1"
              strokeDasharray="10 5 2 5"
            />
            <polygon
              points="120,66 174,120 120,174 66,120"
              fill="none"
              stroke="url(#magicRingGrad)"
              strokeWidth="0.85"
              strokeOpacity="0.65"
            />
            {/* Orbiting Crescent Moon */}
            <path
              d="M120 53 A7 7 0 1 0 126 64 A5.2 5.2 0 1 1 120 53 Z"
              fill="#f59e0b"
              fillOpacity="0.78"
            />
          </g>

          {/* Center Breathing 4-Point Astral Star */}
          <path
            d="M120 96 L124.5 115.5 L144 120 L124.5 124.5 L120 144 L115.5 124.5 L96 120 L115.5 115.5 Z"
            fill="url(#magicRingGrad)"
            className="magic-star-breathe"
            style={{ transformOrigin: "120px 120px" }}
          />
        </svg>

        {/* Idle-Sleeping Interactive Wand Stardust Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />

        {/* Click-Cast Miniature Hexagram Spell Bursts */}
        {bursts.map((b) => (
          <svg
            key={b.id}
            aria-hidden="true"
            viewBox="0 0 80 80"
            style={{ left: b.x, top: b.y }}
            className="magic-spell-burst pointer-events-none absolute z-20 h-24 w-24"
          >
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <polygon
              points="40,8 68,56 12,56"
              fill="none"
              stroke="#a78bfa"
              strokeWidth="1.1"
            />
            <polygon
              points="40,72 12,24 68,24"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.1"
            />
            <path
              d="M40 24 L43 37 L56 40 L43 43 L40 56 L37 43 L24 40 L37 37 Z"
              fill="#fcd34d"
              fillOpacity="0.88"
            />
          </svg>
        ))}

        {/* One-Shot Enchanted Spell Ribbon Sweep on Entrance */}
        {revealed && (
          <div
            aria-hidden="true"
            className="magic-veil-unseal pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-transparent via-sky-200/45 via-50% to-transparent dark:via-violet-300/20"
          />
        )}

        {/* Content: Astral Crest Amulet + 3-Line Quote */}
        <div className="relative z-10 flex items-start gap-4 sm:gap-5">
          {/* Glowing 4-Point Astral Star Crest */}
          <span
            aria-hidden="true"
            className="relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-300/50 bg-gradient-to-br from-white/85 via-sky-50/75 to-violet-50/75 text-sky-500 shadow-[0_4px_18px_-4px_rgba(56,189,248,0.45)] dark:border-violet-300/30 dark:from-slate-900/80 dark:via-sky-950/60 dark:to-violet-950/60 dark:text-sky-300"
          >
            <svg viewBox="0 0 32 32" className="h-5 w-5">
              <circle
                cx="16"
                cy="16"
                r="12"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeDasharray="2.5 3"
                className="magic-circle-cw opacity-60"
                style={{ transformOrigin: "16px 16px" }}
              />
              <path
                d="M16 5.5 L18.2 13.8 L26.5 16 L18.2 18.2 L16 26.5 L13.8 18.2 L5.5 16 L13.8 13.8 Z"
                fill="currentColor"
                className="magic-star-breathe"
                style={{ transformOrigin: "16px 16px" }}
              />
            </svg>
          </span>

          <div className="max-w-[660px] space-y-2.5">
            {quoteCfg.line1 && (
              <p
                className={`text-pretty text-sm font-medium leading-relaxed text-[var(--fg-secondary)] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-base ${
                  revealed
                    ? "translate-y-0 opacity-100"
                    : "translate-y-2 opacity-0"
                }`}
              >
                {quoteCfg.line1}
              </p>
            )}

            {quoteCfg.line2 && (
              <p
                style={{ transitionDelay: revealed ? "180ms" : "0ms" }}
                className={`text-pretty text-sm font-medium leading-relaxed text-[var(--fg-secondary)] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-base ${
                  revealed
                    ? "translate-y-0 opacity-100"
                    : "translate-y-2 opacity-0"
                }`}
              >
                {quoteCfg.line2}
              </p>
            )}

            {hasPunchline && (
              <p
                style={{ transitionDelay: revealed ? "360ms" : "0ms" }}
                className={`relative inline-flex flex-wrap items-baseline gap-x-0.5 overflow-hidden rounded-lg pt-1 text-pretty text-base font-semibold leading-snug tracking-tight text-slate-900 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-xl dark:text-white ${
                  revealed
                    ? "translate-y-0 opacity-100"
                    : "translate-y-2 opacity-0"
                }`}
              >
                {quoteCfg.punchlinePrefix && (
                  <span>{quoteCfg.punchlinePrefix}</span>
                )}
                {quoteCfg.punchlineHighlight && (
                  <span className="bg-gradient-to-r from-sky-600 via-indigo-500 to-sky-500 bg-clip-text text-transparent dark:from-sky-300 dark:via-violet-300 dark:to-cyan-200">
                    {quoteCfg.punchlineHighlight}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="magic-star-breathe ml-1 inline-block text-sm text-amber-400/90 dark:text-amber-300/90"
                >
                  ✦
                </span>

                {/* One-Shot Enchanted Wand Shimmer Passing Over Punchline */}
                {revealed && (
                  <span
                    aria-hidden="true"
                    className="magic-glint-pass pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/85 to-transparent dark:via-violet-200/45"
                  />
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
