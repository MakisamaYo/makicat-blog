"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const RADIUS = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const total =
        document.documentElement.scrollHeight - window.innerHeight;
      setVisible(y > 240);
      setProgress(total > 0 ? Math.min(1, Math.max(0, y / total)) : 0);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div
      className={`fixed bottom-[138px] right-4 z-40 transition-all duration-300 sm:bottom-[142px] sm:right-6 ${
        visible
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none translate-y-4 scale-75 opacity-0"
      }`}
    >
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="返回页面顶部"
        title="返回顶部"
        className="ice-glass-strong group flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-110 hover:border-sky-400/75"
      >
        {/* Circular Ice-Blue Scroll Progress Ring */}
        <svg
          viewBox="0 0 44 44"
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="yukiTopRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
          </defs>
          <circle
            cx="22"
            cy="22"
            r={RADIUS}
            fill="none"
            stroke="rgba(125, 211, 252, 0.25)"
            strokeWidth="2.5"
          />
          <circle
            cx="22"
            cy="22"
            r={RADIUS}
            fill="none"
            stroke="url(#yukiTopRing)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-150"
          />
        </svg>

        <ArrowUp className="relative h-4 w-4 text-sky-600 transition-transform duration-300 group-hover:-translate-y-0.5 dark:text-sky-300" />
      </button>
    </div>
  );
}
