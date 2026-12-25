"use client";

import { useEffect, useRef, useState } from "react";
import { useYukiTheme } from "./ThemeProvider";

interface SparkBurst {
  id: number;
  x: number;
  y: number;
  glyph: string;
  color: string;
}

const GLYPHS = ["❄", "🐾", "✦", "♡", "喵~", "❄ +1", "✨"];
const COLORS = [
  "text-sky-400",
  "text-cyan-300",
  "text-indigo-400",
  "text-sky-300",
  "text-blue-400",
];

export function ClickSparkleLayer() {
  const { clickFx, pureMode } = useYukiTheme();
  const [bursts, setBursts] = useState<SparkBurst[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    if (!clickFx || pureMode) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // Skip form inputs, media players, and full-screen modals/splash
      if (
        target.closest(
          "input, textarea, select, video, audio, [role='dialog'], [aria-label*='进入']"
        )
      ) {
        return;
      }

      const id = ++idRef.current;
      const glyph = GLYPHS[id % GLYPHS.length];
      const color = COLORS[id % COLORS.length];

      setBursts((prev) => [...prev.slice(-14), { id, x: e.clientX, y: e.clientY, glyph, color }]);

      window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 820);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [clickFx, pureMode]);

  if (!clickFx || pureMode || bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[65] overflow-hidden"
    >
      {bursts.map((b) => (
        <div
          key={b.id}
          className="fixed"
          style={{ left: b.x, top: b.y }}
        >
          {/* Delicate ice ripple ring */}
          <span className="click-ripple absolute -left-3 -top-3 h-6 w-6 rounded-full border border-sky-300/85 shadow-[0_0_12px_rgba(56,189,248,0.65)]" />
          {/* Floating cute anime glyph */}
          <span
            className={`click-float-glyph absolute -left-3 -top-4 whitespace-nowrap text-xs font-bold drop-shadow-[0_2px_6px_rgba(14,165,233,0.45)] ${b.color}`}
          >
            {b.glyph}
          </span>
        </div>
      ))}
    </div>
  );
}
