"use client";

import React, { useRef, useState } from "react";

/**
 * 3D Holographic Ice-Crystal Tilt Card
 * Subtle pointer-tracked perspective tilt + prismatic ice-rainbow glare sweep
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
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    setStyle({
      transform: `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(
        2
      )}deg) translateZ(0)`,
      transition: "transform 0.14s ease-out",
    });
    setGlare({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    setStyle({
      transform: "perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0)",
      transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
    });
    setGlare((g) => ({ ...g, active: false }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={style}
      className={`relative will-change-transform ${className}`}
    >
      {children}

      {/* Prismatic Holographic Ice Glare Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: glare.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.34), rgba(125,211,252,0.16) 35%, rgba(165,180,252,0.08) 60%, transparent 78%)`,
          mixBlendMode: "overlay",
        }}
      />
    </div>
  );
}
