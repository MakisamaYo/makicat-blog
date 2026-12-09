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

// True 3D extruded acrylic-crystal depth slices (from back to front)
const EXTRUSION_SLICES = [
  { z: -7, y: 6.5, color: "rgba(99, 102, 241, 0.58)" },
  { z: -5.6, y: 5.2, color: "rgba(56, 189, 248, 0.72)" },
  { z: -4.2, y: 3.9, color: "rgba(125, 211, 252, 0.82)" },
  { z: -2.8, y: 2.6, color: "rgba(186, 230, 253, 0.9)" },
  { z: -1.4, y: 1.3, color: "rgba(244, 249, 255, 0.96)" },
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
    <h1 className="mt-5 select-none text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.24]">
      {/* Row 1: Automatic 3D Rotating "欢迎来到" + Auto-Cycling Kitty Kaomoji */}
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

      {/* Row 2: True Multi-Layer 3D Extruded Acrylic-Crystal "Maki Catの小破站" */}
      <span
        className="relative mt-3 block pb-3 sm:mt-3.5"
        style={{ perspective: "920px" }}
      >
        <span
          className="hero-brand-3d-stage relative inline-block sm:whitespace-nowrap"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Floating Floor Shadow underneath the 3D crystal block */}
          <span
            aria-hidden="true"
            style={{
              transform: "translate3d(2px, 11px, -16px)",
            }}
            className="hero-brand-3d-shadow pointer-events-none absolute inset-0 select-none"
          >
            {BRAND_TEXT}
          </span>

          {/* Stacked 3D Extrusion Depth Sidewalls (Acrylic Standee Crystal Thickness) */}
          {EXTRUSION_SLICES.map((slice, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              style={{
                transform: `translate3d(0px, ${slice.y}px, ${slice.z}px)`,
                color: slice.color,
                WebkitTextStroke: `4px ${slice.color}`,
              }}
              className="pointer-events-none absolute inset-0 select-none"
            >
              {BRAND_TEXT}
            </span>
          ))}

          {/* Crisp White Anime Outer Bevel Rim */}
          <span
            aria-hidden="true"
            style={{ transform: "translateZ(0px)" }}
            className="hero-brand-stroke pointer-events-none absolute inset-0 select-none"
          >
            {BRAND_TEXT}
          </span>

          {/* Front Holographic Ice-to-Sakura Crystal Gloss Face */}
          <span
            style={{ transform: "translateZ(1.5px)" }}
            className="hero-brand-fill relative z-10 inline-block"
          >
            {BRAND_TEXT}
          </span>

          {/* Floating 3D Specular Reflection Glint sweeping across front face */}
          <span
            aria-hidden="true"
            style={{ transform: "translateZ(2.5px)" }}
            className="hero-brand-3d-glint pointer-events-none absolute inset-0 z-20 select-none"
          >
            {BRAND_TEXT}
          </span>
        </span>

        {/* Sleek Auto-Shimmering Prism Light Line underneath */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-full max-w-[430px] overflow-hidden rounded-full bg-sky-300/25"
        >
          <span className="hero-brand-underline block h-full w-full rounded-full" />
        </span>
      </span>
    </h1>
  );
}
