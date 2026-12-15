"use client";

import { useRef } from "react";
import { Pause, Play } from "lucide-react";

interface CrystalSnowDiscProps {
  cover: string;
  title: string;
  playing: boolean;
  size?: "lg" | "sm";
  onToggle?: () => void;
}

/**
 * Translucent Crystal-Glass Snowflake Compact Disc (冰晶琉璃雪花光碟)
 * - Keeps the song's real album cover clearly visible beneath crystal-clear iridescent glass
 * - Layered with rainbow-ice holographic CD prism beams, etched 6-branch frosted snowflakes,
 *   frosted polycarbonate center hub with glowing snowflake core, floating ice shards,
 *   and a tilted translucent orbital ice ribbon wrapping around the disc.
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
    el.style.transform = `perspective(900px) rotateY(${(nx * 14).toFixed(1)}deg) rotateX(${(-ny * 12).toFixed(1)}deg)`;
    el.style.setProperty("--gx", `${((x / Math.max(rect.width, 1)) * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((y / Math.max(rect.height, 1)) * 100).toFixed(1)}%`);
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
      title={isLarge ? "点击冰晶雪花光碟切换播放 / 暂停" : playing ? "暂停当前曲目" : "立即播放当前曲目"}
      className={`group/disc relative flex shrink-0 cursor-pointer items-center justify-center select-none transition-transform duration-300 ease-out focus:outline-none ${
        isLarge
          ? "h-[288px] w-[288px] sm:h-[312px] sm:w-[312px]"
          : "h-28 w-28 sm:h-32 sm:w-32"
      }`}
    >
      {/* Ambient Frosted Starlight Aura Behind Disc */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full bg-gradient-to-br from-sky-300/45 via-indigo-200/35 to-cyan-200/45 blur-2xl transition-all duration-700 dark:from-sky-400/30 dark:via-violet-400/25 dark:to-cyan-300/30 ${
          playing ? "scale-105 opacity-95" : "scale-95 opacity-55"
        }`}
      />

      {/* Back-Half Tilted Orbital Ice Ribbon + Floating Ice Prisms */}
      {isLarge && (
        <svg
          aria-hidden="true"
          viewBox="0 0 340 340"
          className="pointer-events-none absolute -inset-4 h-[calc(100%+2rem)] w-[calc(100%+2rem)] overflow-visible"
        >
          <defs>
            <linearGradient id="iceRibbonBack" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.18" />
              <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id="shardFacet" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          {/* Back Orbital Arc */}
          <path
            d="M 28 214 A 158 58 -22 0 1 312 126"
            fill="none"
            stroke="url(#iceRibbonBack)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Floating Faceted Ice Shards Around Perimeter */}
          <g className="mascot-live-breathe">
            <polygon
              points="52,44 62,32 69,48 58,60"
              fill="url(#shardFacet)"
              stroke="#ffffff"
              strokeWidth="0.9"
              opacity="0.88"
            />
            <polygon
              points="286,278 298,266 302,282 290,294"
              fill="url(#shardFacet)"
              stroke="#ffffff"
              strokeWidth="0.9"
              opacity="0.82"
            />
            <polygon
              points="28,264 38,256 42,270 31,276"
              fill="url(#shardFacet)"
              stroke="#ffffff"
              strokeWidth="0.8"
              opacity="0.72"
            />
          </g>
        </svg>
      )}

      {/* Main Crystal-Clear Glass Compact Disc Body */}
      <div
        className={`relative overflow-hidden rounded-full border-2 border-white/90 bg-sky-100/40 shadow-[0_22px_58px_-14px_rgba(14,165,233,0.48),0_0_28px_rgba(186,230,253,0.55),inset_0_0_22px_rgba(255,255,255,0.88)] transition-transform duration-500 group-hover/disc:scale-[1.02] dark:border-sky-200/70 dark:shadow-[0_22px_58px_-14px_rgba(56,189,248,0.42),0_0_28px_rgba(125,211,252,0.3)] ${
          isLarge
            ? "h-[248px] w-[248px] sm:h-[268px] sm:w-[268px]"
            : "h-[98px] w-[98px] sm:h-[112px] sm:w-[112px]"
        }`}
      >
        {/* Rotating Disc Content (Album Cover + Holographic Prism + Etched Snowflakes) */}
        <div
          style={{
            animationPlayState: playing ? "running" : "paused",
          }}
          className="animate-spin-slow relative h-full w-full rounded-full"
        >
          {/* 1) Song's Real Album Cover Shining Through the Clear Crystal CD */}
          <img
            src={cover}
            alt={title}
            draggable={false}
            className="h-full w-full scale-[1.03] rounded-full object-cover brightness-[1.04] saturate-[1.08]"
          />

          {/* 2) Translucent Ice-Glass Mist Veil (Unifies any cover into luminous crystal CD glass) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.42)_0%,rgba(186,230,253,0.22)_46%,rgba(147,197,253,0.28)_78%,rgba(255,255,255,0.55)_100%)]"
          />

          {/* 3) Holographic Iridescent Rainbow-Ice CD Optical Beams */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-75 mix-blend-screen bg-[conic-gradient(from_18deg,transparent_0deg,rgba(255,255,255,0.68)_18deg,rgba(125,211,252,0.58)_34deg,rgba(244,114,182,0.44)_48deg,rgba(253,224,71,0.32)_58deg,transparent_82deg,transparent_172deg,rgba(255,255,255,0.62)_196deg,rgba(167,139,250,0.48)_214deg,rgba(103,232,249,0.55)_232deg,transparent_262deg)]"
          />

          {/* 4) Precision Concentric Optical CD Micro-Rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6%] rounded-full border border-white/55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[14%] rounded-full border border-white/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[24%] rounded-full border border-sky-100/30"
          />

          {/* 5) Etched Frosted Crystalline Snowflakes & Ice Prisms SVG Overlay */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 260"
            className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_0_6px_rgba(255,255,255,0.85)]"
          >
            <defs>
              {/* Reusable Intricate 6-Branch Crystalline Snowflake */}
              <g id="crystalFlake">
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-24"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-5 -10 L0 -15 L5 -10 M-4 -17 L0 -21 L4 -17"
                      fill="none"
                      stroke="#e0f2fe"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
                <circle cx="0" cy="0" r="2.6" fill="#ffffff" />
              </g>
            </defs>

            {/* Large Ornate Snowflake along Top-Left Rim (Signature Reference Placement) */}
            <use
              href="#crystalFlake"
              transform="translate(64, 68) scale(1.65) rotate(14)"
              opacity="0.88"
            />
            {/* Secondary Medium Snowflake on Left Arc */}
            <use
              href="#crystalFlake"
              transform="translate(46, 146) scale(0.92) rotate(-18)"
              opacity="0.78"
            />
            {/* Delicate Snowflake Near Top-Center */}
            <use
              href="#crystalFlake"
              transform="translate(132, 42) scale(0.62) rotate(25)"
              opacity="0.74"
            />
            {/* Ornate Snowflake on Bottom-Right Arc */}
            <use
              href="#crystalFlake"
              transform="translate(204, 188) scale(1.18) rotate(8)"
              opacity="0.85"
            />
            {/* Small Snowflake Near Bottom */}
            <use
              href="#crystalFlake"
              transform="translate(116, 222) scale(0.58) rotate(-10)"
              opacity="0.72"
            />

            {/* Crystalline Ice Cluster Accents on Lower-Left & Lower-Right Rim */}
            <polygon
              points="36,192 56,174 72,202 48,214"
              fill="#ffffff"
              fillOpacity="0.28"
              stroke="#ffffff"
              strokeOpacity="0.75"
              strokeWidth="1"
            />
            <polygon
              points="182,218 206,204 218,224 192,232"
              fill="#e0f2fe"
              fillOpacity="0.32"
              stroke="#ffffff"
              strokeOpacity="0.75"
              strokeWidth="1"
            />

            {/* Twinkling Snow-Dust Micro Speckles */}
            <circle cx="96" cy="54" r="1.8" fill="#ffffff" opacity="0.9" />
            <circle cx="176" cy="64" r="1.5" fill="#e0f2fe" opacity="0.85" />
            <circle cx="212" cy="118" r="2" fill="#ffffff" opacity="0.88" />
            <circle cx="78" cy="192" r="1.6" fill="#ffffff" opacity="0.85" />
            <circle cx="152" cy="216" r="1.4" fill="#bae6fd" opacity="0.85" />
          </svg>
        </div>

        {/* Stationary Glossy Glass Rim Specular + Cursor Holographic Glint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_2px_10px_rgba(255,255,255,0.92),inset_0_-6px_16px_rgba(14,165,233,0.28)]"
        />
        {isLarge && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300"
            style={{
              opacity: "var(--glint, 0)",
              background:
                "radial-gradient(150px circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.48), rgba(186,230,253,0.22) 45%, transparent 78%)",
            }}
          />
        )}

        {/* Frosted Translucent Polycarbonate CD Center Clamping Hub + Glowing Snowflake Core */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/85 bg-white/35 shadow-[0_0_18px_rgba(255,255,255,0.65),inset_0_0_12px_rgba(255,255,255,0.8)] backdrop-blur-md ${
            isLarge ? "h-[82px] w-[82px]" : "h-[36px] w-[36px]"
          }`}
        >
          {/* Inner Optical Clamping Ring */}
          <div
            className={`flex items-center justify-center rounded-full border border-white/80 bg-sky-100/35 ${
              isLarge ? "h-[64px] w-[64px]" : "h-[28px] w-[28px]"
            }`}
          >
            {/* Dark Translucent Crystal Center Spindle With Glowing Snowflake */}
            <div
              className={`flex items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-slate-800/85 via-indigo-950/88 to-sky-950/90 shadow-inner ${
                isLarge ? "h-[44px] w-[44px]" : "h-[18px] w-[18px]"
              }`}
            >
              <svg
                viewBox="0 0 32 32"
                className={
                  isLarge
                    ? "h-6 w-6 text-white drop-shadow-[0_0_6px_rgba(186,230,253,0.95)]"
                    : "h-3 w-3 text-white"
                }
              >
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`translate(16 16) rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-11"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-2.8 -5.2 L0 -8 L2.8 -5.2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
                <circle cx="16" cy="16" r="1.5" fill="currentColor" />
              </svg>
            </div>
          </div>
        </div>

        {/* Hover Play/Pause Glass Overlay (Subtle on Large, Clear on Mini) */}
        <span
          className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/18 opacity-0 backdrop-blur-[1px] transition duration-300 group-hover/disc:opacity-100`}
        >
          <span
            className={`flex items-center justify-center rounded-full border border-white/80 bg-white/25 text-white shadow-lg backdrop-blur-md ${
              isLarge ? "h-12 w-12" : "h-8 w-8"
            }`}
          >
            {playing ? (
              <Pause className={isLarge ? "h-5 w-5 fill-white" : "h-3.5 w-3.5 fill-white"} />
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

      {/* Front-Half Glowing Translucent Orbital Ice Ribbon + Top-Right Starlight Flare */}
      {isLarge && (
        <svg
          aria-hidden="true"
          viewBox="0 0 340 340"
          className="pointer-events-none absolute -inset-4 z-10 h-[calc(100%+2rem)] w-[calc(100%+2rem)] overflow-visible"
        >
          <defs>
            <linearGradient id="iceRibbonFront" x1="0%" y1="60%" x2="100%" y2="20%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="35%" stopColor="#bae6fd" stopOpacity="0.82" />
              <stop offset="72%" stopColor="#e0f2fe" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Front Translucent Ice Orbital Arc */}
          <path
            d="M 28 214 A 158 58 -22 0 0 312 126"
            fill="none"
            stroke="url(#iceRibbonFront)"
            strokeWidth="4.2"
            strokeLinecap="round"
            style={{ filter: "drop-shadow(0 0 8px rgba(186,230,253,0.85))" }}
          />
          <path
            d="M 32 212 A 154 54 -22 0 0 308 128"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Sparkling 4-Point Astral Star Flare at Upper-Right Rim (Signature Reference Accent!) */}
          <g transform="translate(262, 66)">
            <path
              d="M0 -24 L3.2 -3.2 L24 0 L3.2 3.2 L0 24 L-3.2 3.2 L-24 0 L-3.2 -3.2 Z"
              fill="#ffffff"
              className="magic-star-breathe"
              style={{
                filter: "drop-shadow(0 0 10px rgba(186,230,253,0.95))",
              }}
            />
            <circle cx="0" cy="0" r="3.5" fill="#ffffff" />
          </g>
          {/* Secondary Smaller Star Glint */}
          <g transform="translate(284, 96)">
            <path
              d="M0 -11 L1.8 -1.8 L11 0 L1.8 1.8 L0 11 L-1.8 1.8 L-11 0 L-1.8 -1.8 Z"
              fill="#e0f2fe"
              opacity="0.9"
            />
          </g>
        </svg>
      )}
    </div>
  );
}
