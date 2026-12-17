"use client";

import { useRef } from "react";
import { Pause, Play } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/media";

interface CrystalSnowDiscProps {
  cover: string;
  title: string;
  playing: boolean;
  size?: "lg" | "sm";
  onToggle?: () => void;
}

/**
 * Refined Crystal-Glass Snowflake Record (冰晶琉璃雪花光碟 · 正立高清封面版)
 * - Outer faceted sapphire-ice crystal CD ring with etched snowflakes & holographic prism sheen
 *   rotates smoothly during playback, while the inner cover medallion ALWAYS stays upright
 *   so anime portraits & album artwork never turn upside down.
 * - High contrast deep-ice crystal rim pops clearly against bright frosted glass backgrounds.
 */
export function CrystalSnowDisc({
  cover,
  title,
  playing,
  size = "lg",
  onToggle,
}: CrystalSnowDiscProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isLarge = size === "lg";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isLarge) return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = x / Math.max(rect.width, 1) - 0.5;
    const ny = y / Math.max(rect.height, 1) - 0.5;
    el.style.transform = `perspective(900px) rotateY(${(nx * 12).toFixed(1)}deg) rotateX(${(-ny * 10).toFixed(1)}deg)`;
    el.style.setProperty(
      "--gx",
      `${((x / Math.max(rect.width, 1)) * 100).toFixed(1)}%`
    );
    el.style.setProperty(
      "--gy",
      `${((y / Math.max(rect.height, 1)) * 100).toFixed(1)}%`
    );
    el.style.setProperty("--glint", "1");
  };

  const handleMouseLeave = () => {
    if (!isLarge) return;
    const el = stageRef.current;
    if (!el) return;
    el.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
    el.style.setProperty("--glint", "0");
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onToggle}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle?.();
        }
      }}
      aria-label={playing ? `暂停播放 ${title}` : `开始播放 ${title}`}
      title={
        isLarge
          ? "点击冰晶光碟切换播放 / 暂停"
          : playing
            ? "暂停当前曲目"
            : "立即播放当前曲目"
      }
      className={`group/disc relative flex shrink-0 cursor-pointer items-center justify-center select-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none ${
        isLarge
          ? "h-[280px] w-[280px] sm:h-[304px] sm:w-[304px]"
          : "h-28 w-28 sm:h-32 sm:w-32"
      }`}
    >
      {/* Grounded Deep-Ice Ambient Halo (Provides crisp separation on light & dark cards) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-3 rounded-full bg-sky-500/25 blur-2xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-sky-400/25 ${
          playing ? "scale-105 opacity-95" : "scale-95 opacity-60"
        }`}
      />

      {/* Delicate Orbiting Outer Star & Diamond Prisms (Stay outside the cover — never cut across the face) */}
      {isLarge && (
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="pointer-events-none absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] overflow-visible"
        >
          {/* Crisp Outer Frosted Halo Hairline */}
          <circle
            cx="160"
            cy="160"
            r="146"
            fill="none"
            stroke="#0284c7"
            strokeOpacity="0.24"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          {/* Top-Right 4-Point Crystal Star Glint */}
          <g transform="translate(268, 56)">
            <path
              d="M0 -18 L2.6 -2.6 L18 0 L2.6 2.6 L0 18 L-2.6 2.6 L-18 0 L-2.6 -2.6 Z"
              fill="#ffffff"
              stroke="#7dd3fc"
              strokeWidth="0.8"
              className="magic-star-breathe"
              style={{ filter: "drop-shadow(0 0 8px rgba(56,189,248,0.85))" }}
            />
          </g>
          {/* Bottom-Left Small Ice Prism Shard */}
          <polygon
            points="44,262 52,250 59,264 51,275"
            fill="#e0f2fe"
            fillOpacity="0.85"
            stroke="#38bdf8"
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
          {/* Top-Left Tiny Star Speckle */}
          <g transform="translate(52, 62)">
            <path
              d="M0 -8 L1.4 -1.4 L8 0 L1.4 1.4 L0 8 L-1.4 1.4 L-8 0 L-1.4 -1.4 Z"
              fill="#bae6fd"
            />
          </g>
        </svg>
      )}

      {/* Outer Translucent Sapphire-Ice Crystal Disc Shell */}
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-full border-2 border-white/95 shadow-[0_24px_54px_-14px_rgba(3,105,161,0.48),0_0_0_1px_rgba(56,189,248,0.35),inset_0_0_24px_rgba(255,255,255,0.75)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/disc:scale-[1.02] dark:border-sky-200/75 dark:shadow-[0_24px_58px_-14px_rgba(56,189,248,0.42)] ${
          isLarge
            ? "h-[256px] w-[256px] sm:h-[276px] sm:w-[276px]"
            : "h-[104px] w-[104px] sm:h-[116px] sm:w-[116px]"
        }`}
      >
        {/* ROTATING LAYER: Translucent Crystal-Glass Outer CD Ring + Etched Snowflakes + Holographic Beams */}
        <div
          style={{
            animationPlayState: playing ? "running" : "paused",
          }}
          className="animate-spin-slow absolute inset-0 rounded-full"
        >
          {/* Deep Sapphire-Ice Glass Substrate (Makes white etched snowflakes & rainbow CD beams pop!) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,#0f172a_54%,#0c4a6e_72%,#38bdf8_88%,#bae6fd_100%)]"
          />

          {/* Iridescent Rainbow-Ice CD Optical Prism Beams on the Crystal Rim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full opacity-85 mix-blend-screen bg-[conic-gradient(from_20deg,transparent_0deg,rgba(255,255,255,0.72)_16deg,rgba(125,211,252,0.65)_32deg,rgba(196,181,253,0.55)_48deg,rgba(244,114,182,0.48)_60deg,transparent_85deg,transparent_180deg,rgba(255,255,255,0.68)_198deg,rgba(56,189,248,0.62)_218deg,rgba(244,114,182,0.45)_238deg,transparent_268deg)]"
          />

          {/* Fine Optical CD Groove Concentric Hairlines */}
          <div
            aria-hidden="true"
            className="absolute inset-[4%] rounded-full border border-white/60"
          />
          <div
            aria-hidden="true"
            className="absolute inset-[8.5%] rounded-full border border-sky-100/35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-[13%] rounded-full border border-white/25"
          />

          {/* Etched Frosted 6-Branch Snowflakes Around the Crystal Rim */}
          <svg
            aria-hidden="true"
            viewBox="0 0 276 276"
            className="absolute inset-0 h-full w-full drop-shadow-[0_0_5px_rgba(255,255,255,0.9)]"
          >
            <defs>
              <g id="rimFlake">
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-14"
                      stroke="#ffffff"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-3.5 -6.5 L0 -10 L3.5 -6.5"
                      fill="none"
                      stroke="#e0f2fe"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
                <circle cx="0" cy="0" r="1.8" fill="#ffffff" />
              </g>
            </defs>

            {/* 4 Balanced Crystalline Snowflakes + 4 Diamond Glints Along the Outer Rim */}
            <use
              href="#rimFlake"
              transform="translate(138, 22) scale(1.05)"
              opacity="0.95"
            />
            <use
              href="#rimFlake"
              transform="translate(254, 138) scale(0.95) rotate(18)"
              opacity="0.9"
            />
            <use
              href="#rimFlake"
              transform="translate(138, 254) scale(1.05) rotate(10)"
              opacity="0.95"
            />
            <use
              href="#rimFlake"
              transform="translate(22, 138) scale(0.95) rotate(-14)"
              opacity="0.9"
            />

            {/* Diagonal Mini Sparkle Points */}
            <circle cx="56" cy="56" r="2.2" fill="#ffffff" opacity="0.92" />
            <circle cx="220" cy="56" r="2.2" fill="#e0f2fe" opacity="0.92" />
            <circle cx="220" cy="220" r="2.2" fill="#ffffff" opacity="0.92" />
            <circle cx="56" cy="220" r="2.2" fill="#fbcfe8" opacity="0.92" />
          </svg>
        </div>

        {/* STATIONARY UPRIGHT LAYER: Crisp Unobstructed Album Cover Medallion (NEVER turns upside down!) */}
        <div
          className={`relative z-10 overflow-hidden rounded-full border-[3px] border-white/95 bg-slate-900 shadow-[0_10px_30px_-6px_rgba(12,74,110,0.55),0_0_0_1px_rgba(186,230,253,0.65)] ${
            isLarge
              ? "h-[184px] w-[184px] sm:h-[198px] sm:w-[198px]"
              : "h-[74px] w-[74px] sm:h-[82px] sm:w-[82px]"
          }`}
        >
          <img
            src={getOptimizedImageUrl(cover, isLarge ? 640 : 320, 82)}
            alt={title}
            decoding="async"
            draggable={false}
            className={`h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              playing
                ? "scale-[1.04]"
                : "scale-100 group-hover/disc:scale-[1.03]"
            }`}
          />

          {/* Subtle Diagonal Crystal-Lens Glaze (Keeps portrait bright & vivid) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[linear-gradient(135deg,rgba(255,255,255,0.26)_0%,rgba(255,255,255,0.04)_36%,transparent_58%,rgba(125,211,252,0.14)_100%)]"
          />

          {/* Hover Play/Pause Translucent Glass Button */}
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/24 opacity-0 backdrop-blur-[1px] transition duration-300 group-hover/disc:opacity-100">
            <span
              className={`flex items-center justify-center rounded-full border border-white/85 bg-white/25 text-white shadow-lg backdrop-blur-md ${
                isLarge ? "h-12 w-12" : "h-8 w-8"
              }`}
            >
              {playing ? (
                <Pause
                  className={
                    isLarge ? "h-5 w-5 fill-white" : "h-3.5 w-3.5 fill-white"
                  }
                />
              ) : (
                <Play
                  className={
                    isLarge
                      ? "ml-0.5 h-5 w-5 fill-white"
                      : "ml-0.5 h-3.5 w-3.5 fill-white"
                  }
                />
              )}
            </span>
          </span>
        </div>

        {/* Cursor-Following Specular Crystal Glint Over Full Disc */}
        {isLarge && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-full transition-opacity duration-300"
            style={{
              opacity: "var(--glint, 0)",
              background:
                "radial-gradient(150px circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.42), rgba(125,211,252,0.18) 48%, transparent 78%)",
            }}
          />
        )}
      </div>
    </div>
  );
}
