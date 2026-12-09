"use client";

import { useEffect, useState } from "react";

const WELCOME_CHARS = ["欢", "迎", "来", "到"];
const BRAND_TEXT = "Maki Catの小破站";

const KITTY_KAOMOJIS = [
  "(=^･ω･^=)",
  "(ฅ'ω'ฅ)",
  "(ﾐⓛᆽⓛﾐ)",
  "✧(=✪ ᆺ ✪=)✧",
];

export function HeroKittyTitle() {
  const [kaomojiIdx, setKaomojiIdx] = useState(0);

  // Gently cycle cute anime kitty kaomoji automatically (no touch needed)
  useEffect(() => {
    const id = window.setInterval(() => {
      setKaomojiIdx((prev) => (prev + 1) % KITTY_KAOMOJIS.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <h1 className="mt-5 select-none text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.22]">
      {/* Row 1: Automatic 3D Rotating "欢迎来到" + Subtle Auto-Cycling Kitty Kaomoji */}
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className="inline-flex items-baseline text-[var(--fg-primary)]"
          style={{ perspective: "680px" }}
        >
          {WELCOME_CHARS.map((ch, idx) => (
            <span
              key={idx}
              style={{
                animationDelay: `${idx * 0.24}s`,
                transformStyle: "preserve-3d",
              }}
              className="welcome-char-spin inline-block"
            >
              {ch}
            </span>
          ))}
        </span>

        <span
          aria-hidden="true"
          className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/45 bg-white/60 px-3 py-1 font-mono text-[11px] font-semibold tracking-normal text-pink-500 shadow-sm shadow-sky-400/15 backdrop-blur-md dark:border-sky-400/30 dark:bg-slate-900/55 dark:text-pink-300"
        >
          <span>{KITTY_KAOMOJIS[kaomojiIdx]}</span>
        </span>
      </span>

      {/* Row 2: Always-On Outlined Crystal Gradient "Maki Catの小破站" (Dual-layer crisp anime stroke + shimmer fill) */}
      <span className="relative mt-2.5 inline-block pb-2 sm:mt-3 sm:whitespace-nowrap">
        {/* Crisp Outside Stroke Underlay (never eats into thin Chinese strokes!) */}
        <span
          aria-hidden="true"
          className="hero-brand-stroke pointer-events-none absolute inset-0 select-none"
        >
          {BRAND_TEXT}
        </span>

        {/* Always-Visible Flowing Ice-Blue -> Cyan -> Sakura-Pink Crystal Fill */}
        <span className="hero-brand-fill relative z-10 inline-block">
          {BRAND_TEXT}
        </span>

        {/* Sleek Auto-Shimmering Prism Light Line underneath */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2.5px] overflow-hidden rounded-full bg-sky-300/25"
        >
          <span className="hero-brand-underline block h-full w-full rounded-full" />
        </span>
      </span>
    </h1>
  );
}
