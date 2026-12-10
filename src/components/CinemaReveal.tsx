"use client";

import { useEffect, useRef, useState } from "react";

interface CinemaRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Ultra-lightweight one-shot GPU transform/opacity cinema cut entrance.
 * Disconnects observer immediately after reveal -> zero ongoing runtime cost.
 */
export function CinemaReveal({
  children,
  className = "",
  delayMs = 0,
}: CinemaRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: shown ? `${delayMs}ms` : "0ms",
        transform: shown
          ? "translate3d(0, 0, 0) scale(1)"
          : "translate3d(0, 20px, 0) scale(0.992)",
        opacity: shown ? 1 : 0,
      }}
      className={`transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {children}
    </div>
  );
}
