"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * 3D Holographic Ice-Crystal Tilt Card
 * Subtle pointer-tracked perspective tilt + prismatic ice-rainbow glare sweep
 * Clears inline 3D transform completely once idle so Chromium never leaves
 * a persistent compositor RenderSurface / rectangular backdrop-filter box.
 */
export function HolographicCard({
  children,
  className = "",
  maxTilt = 4.5,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    setStyle({
      transform: `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
        2
      )}deg)`,
      transition: "transform 0.14s ease-out",
    });
    setGlare({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    setStyle({
      transform: "perspective(1100px) rotateX(0deg) rotateY(0deg)",
      transition: "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)",
    });
    setGlare((g) => ({ ...g, active: false }));

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setStyle({});
      resetTimerRef.current = null;
    }, 450);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={style}
      className={`relative ${className}`}
    >
      {children}

      {/* Soft Prismatic Ice Glare Overlay (clipped strictly to rounded corners, no blend-mode layer) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: glare.active ? 1 : 0,
          background: `radial-gradient(340px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.22), rgba(125,211,252,0.11) 36%, rgba(165,180,252,0.05) 60%, transparent 78%)`,
        }}
      />
    </div>
  );
}
