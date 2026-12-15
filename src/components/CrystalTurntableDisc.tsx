"use client";

interface CrystalTurntableDiscProps {
  playing: boolean;
  title: string;
  onToggle: () => void;
}

/**
 * Pure Translucent Ice-Crystal Snowflake Compact Disc + Faceted Crystal Tonearm
 * - Uses the real 3D faceted diamond snowflake asset (/images/crystal-snowflake.png)
 * - Theme-adaptive: crystal-clear sapphire-ice sheen pops vividly on both light
 *   porcelain-ice glass and dark aurora snow-night themes.
 */
export function CrystalTurntableDisc({
  playing,
  title,
  onToggle,
}: CrystalTurntableDiscProps) {
  return (
    <div className="relative flex h-[256px] w-[276px] shrink-0 items-center justify-center select-none sm:h-[292px] sm:w-[316px]">
      {/* Recessed Translucent Crystal Platter Well */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={playing ? `暂停播放 ${title}` : `开始播放 ${title}`}
        title={playing ? "点击冰晶光碟暂停播放" : "点击冰晶光碟开始播放"}
        className="group/cd relative flex h-[242px] w-[242px] -translate-x-2 cursor-pointer items-center justify-center rounded-full border-2 border-white/90 bg-sky-200/35 p-2 shadow-[0_22px_50px_-14px_rgba(14,165,233,0.42),inset_0_0_24px_rgba(255,255,255,0.85)] backdrop-blur-md transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] focus:outline-none sm:h-[276px] sm:w-[276px] dark:border-sky-200/65 dark:bg-sky-950/40 dark:shadow-[0_0_38px_rgba(125,211,252,0.42),inset_0_0_28px_rgba(186,230,253,0.45)]"
      >
        {/* Inner Precision Bevel Ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-full border border-sky-400/35 dark:border-white/45"
        />

        {/* Rotating Pure Crystal-Glass Snowflake CD */}
        <div
          style={{ animationPlayState: playing ? "running" : "paused" }}
          className="animate-spin-slow relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white/95 bg-[radial-gradient(circle_at_50%_50%,rgba(224,242,254,0.92)_0%,rgba(125,211,252,0.58)_34%,rgba(99,102,241,0.28)_66%,rgba(224,242,254,0.85)_95%,rgba(255,255,255,0.96)_100%)] shadow-[inset_0_0_28px_rgba(255,255,255,0.85)] dark:bg-[radial-gradient(circle_at_50%_50%,rgba(15,23,42,0.58)_0%,rgba(30,58,138,0.55)_34%,rgba(56,189,248,0.36)_66%,rgba(224,242,254,0.72)_96%,rgba(255,255,255,0.9)_100%)]"
        >
          {/* Luminous Silver-Ice & Iridescent Optical CD Light Beams */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_18deg,rgba(255,255,255,0.08)_0deg,rgba(255,255,255,0.9)_24deg,rgba(125,211,252,0.72)_44deg,rgba(167,139,250,0.48)_62deg,rgba(255,255,255,0.1)_92deg,rgba(255,255,255,0.1)_176deg,rgba(255,255,255,0.88)_206deg,rgba(56,189,248,0.68)_228deg,rgba(244,114,182,0.38)_248deg,rgba(255,255,255,0.08)_280deg)] mix-blend-screen"
          />

          {/* Fine Optical CD Concentric Grooves */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[7%] rounded-full border border-white/70 dark:border-white/45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[14%] rounded-full border border-sky-400/25 dark:border-sky-100/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[21%] rounded-full border border-white/45 dark:border-white/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[28%] rounded-full border border-indigo-400/20 dark:border-sky-100/20"
          />

          {/* Real 3D Faceted Crystal Snowflakes Etched Across the Disc Rim */}
          <img
            src="/images/crystal-snowflake.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute left-4 top-[36%] h-14 w-14 -rotate-12 object-contain opacity-88 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)] sm:h-16 sm:w-16"
          />
          <img
            src="/images/crystal-snowflake.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute bottom-7 right-4 h-12 w-12 rotate-12 object-contain opacity-85 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)] sm:h-14 sm:w-14"
          />
          <img
            src="/images/crystal-snowflake.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute left-[34%] top-4 h-8 w-8 rotate-45 object-contain opacity-68 drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]"
          />

          {/* Lower-Rim Faceted Ice Shards Overlay */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 260"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <polygon
              points="54,198 76,184 92,210 66,222"
              fill="#ffffff"
              fillOpacity="0.48"
              stroke="#7dd3fc"
              strokeWidth="1"
            />
            <polygon
              points="164,216 190,194 208,214 182,232"
              fill="#e0f2fe"
              fillOpacity="0.52"
              stroke="#ffffff"
              strokeWidth="1"
            />
            <circle cx="64" cy="72" r="2" fill="#ffffff" opacity="0.95" />
            <circle cx="192" cy="84" r="1.8" fill="#ffffff" opacity="0.92" />
            <circle cx="176" cy="186" r="2" fill="#ffffff" opacity="0.92" />
          </svg>

          {/* Translucent Frosted Crystal Center Hub + Real 3D Snowflake Jewel Core */}
          <div className="relative z-10 flex h-[80px] w-[80px] items-center justify-center rounded-full border-2 border-white/95 bg-white/55 shadow-[0_0_24px_rgba(56,189,248,0.45),inset_0_0_12px_rgba(255,255,255,0.9)] backdrop-blur-md sm:h-[90px] sm:w-[90px] dark:border-white/80 dark:bg-white/20">
            <div className="flex h-[62px] w-[62px] items-center justify-center rounded-full border border-sky-200/80 bg-gradient-to-br from-sky-100/90 via-white/90 to-indigo-100/85 p-1.5 shadow-inner sm:h-[68px] sm:w-[68px] dark:border-white/75 dark:from-slate-900/75 dark:via-indigo-950/75 dark:to-sky-950/80">
              <img
                src="/images/crystal-snowflake.png"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full object-contain drop-shadow-[0_0_8px_rgba(56,189,248,0.65)]"
              />
            </div>
          </div>
        </div>
      </button>

      {/* Right-Edge Faceted Diamond-Crystal Tonearm (Swings Smoothly Onto Disc When Playing!) */}
      <div
        aria-hidden="true"
        style={{
          transform: playing ? "rotate(13deg)" : "rotate(-8deg)",
        }}
        className="pointer-events-none absolute right-0 top-6 z-20 origin-[26px_26px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:right-1 sm:top-7"
      >
        <svg
          width="58"
          height="168"
          viewBox="0 0 58 168"
          fill="none"
          className="drop-shadow-[0_6px_14px_rgba(14,165,233,0.42)]"
        >
          <defs>
            <linearGradient id="crystalArmRod" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="crystalFacetGem" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="48%" stopColor="#7dd3fc" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          {/* Faceted Crystal Pivot Gem */}
          <polygon
            points="26,6 42,16 42,36 26,46 10,36 10,16"
            fill="url(#crystalFacetGem)"
            stroke="#ffffff"
            strokeWidth="1.6"
          />
          <polygon
            points="26,12 36,19 36,33 26,40 16,33 16,19"
            fill="#ffffff"
            fillOpacity="0.38"
            stroke="#e0f2fe"
            strokeWidth="0.9"
          />

          {/* Slender Glass Tonearm Shaft */}
          <path
            d="M26 44 L22 118 L14 134"
            stroke="url(#crystalArmRod)"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M26 44 L22 118 L14 134"
            stroke="#ffffff"
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Diamond Crystal Stylus Head */}
          <polygon
            points="16,124 27,138 14,158 3,142"
            fill="url(#crystalFacetGem)"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <line
            x1="16"
            y1="124"
            x2="14"
            y2="158"
            stroke="#ffffff"
            strokeOpacity="0.88"
            strokeWidth="1.1"
          />
        </svg>
      </div>
    </div>
  );
}
