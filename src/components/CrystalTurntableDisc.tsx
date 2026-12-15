"use client";

interface CrystalTurntableDiscProps {
  playing: boolean;
  title: string;
  onToggle: () => void;
}

/**
 * Pure Translucent Ice-Crystal Snowflake Compact Disc + Faceted Crystal Tonearm
 * Directly inspired by the frosted sapphire-ice glass turntable reference:
 * - Recessed beveled crystal platter well
 * - Rotating iridescent silver-blue & sapphire CD prism beams + etched frosted snowflakes
 * - Crystalline ice shard clusters glinting along the lower rim
 * - Translucent center hub with glowing 6-branch snowflake emblem
 * - Faceted diamond-pivot crystal tonearm that swings smoothly onto the disc on play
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
        className="group/cd relative flex h-[242px] w-[242px] -translate-x-2 cursor-pointer items-center justify-center rounded-full border-2 border-white/75 bg-sky-950/35 p-2 shadow-[0_0_38px_rgba(125,211,252,0.42),inset_0_0_28px_rgba(186,230,253,0.45)] backdrop-blur-md transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] focus:outline-none sm:h-[276px] sm:w-[276px]"
      >
        {/* Inner Precision Bevel Ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-full border border-white/45"
        />

        {/* Rotating Pure Crystal-Glass Snowflake CD */}
        <div
          style={{ animationPlayState: playing ? "running" : "paused" }}
          className="animate-spin-slow relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white/85 bg-[radial-gradient(circle_at_50%_50%,rgba(15,23,42,0.58)_0%,rgba(30,58,138,0.55)_34%,rgba(56,189,248,0.36)_66%,rgba(224,242,254,0.72)_96%,rgba(255,255,255,0.9)_100%)] shadow-[inset_0_0_30px_rgba(255,255,255,0.6)]"
        >
          {/* Luminous Silver-Ice & Iridescent Optical CD Light Beams (Exact Reference Feel!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_18deg,rgba(255,255,255,0.06)_0deg,rgba(255,255,255,0.88)_24deg,rgba(186,230,253,0.78)_44deg,rgba(196,181,253,0.45)_62deg,rgba(255,255,255,0.08)_92deg,rgba(255,255,255,0.08)_176deg,rgba(255,255,255,0.84)_206deg,rgba(125,211,252,0.72)_228deg,rgba(244,114,182,0.34)_248deg,rgba(255,255,255,0.06)_280deg)] mix-blend-screen"
          />

          {/* Fine Optical CD Concentric Grooves */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[7%] rounded-full border border-white/45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[14%] rounded-full border border-sky-100/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[21%] rounded-full border border-white/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[28%] rounded-full border border-sky-100/20"
          />

          {/* Etched Frosted Snowflakes & Lower Ice-Crystal Rim Clusters SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 260"
            className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_0_6px_rgba(255,255,255,0.92)]"
          >
            <defs>
              <g id="turntableFlake">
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
                      strokeWidth="1.15"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
                <circle cx="0" cy="0" r="2.2" fill="#ffffff" />
              </g>
            </defs>

            {/* Left-Mid & Right-Lower Ornate Etched Snowflakes */}
            <use
              href="#turntableFlake"
              transform="translate(56, 114) scale(1.18) rotate(-12)"
              opacity="0.92"
            />
            <use
              href="#turntableFlake"
              transform="translate(206, 154) scale(1.06) rotate(16)"
              opacity="0.9"
            />
            <use
              href="#turntableFlake"
              transform="translate(94, 52) scale(0.56) rotate(22)"
              opacity="0.72"
            />
            <use
              href="#turntableFlake"
              transform="translate(152, 214) scale(0.68) rotate(-8)"
              opacity="0.82"
            />

            {/* Lower-Rim Faceted Ice Crystal Shards */}
            <polygon
              points="54,198 76,184 92,210 66,222"
              fill="#e0f2fe"
              fillOpacity="0.45"
              stroke="#ffffff"
              strokeWidth="1"
            />
            <polygon
              points="164,216 190,194 208,214 182,232"
              fill="#bae6fd"
              fillOpacity="0.48"
              stroke="#ffffff"
              strokeWidth="1"
            />
            <polygon
              points="108,224 128,212 142,232 118,238"
              fill="#ffffff"
              fillOpacity="0.35"
              stroke="#e0f2fe"
              strokeWidth="0.9"
            />

            {/* Micro Frost Sparkles */}
            <circle cx="64" cy="72" r="1.8" fill="#ffffff" opacity="0.9" />
            <circle cx="192" cy="84" r="1.5" fill="#e0f2fe" opacity="0.88" />
            <circle cx="176" cy="186" r="2" fill="#ffffff" opacity="0.9" />
            <circle cx="88" cy="176" r="1.6" fill="#bae6fd" opacity="0.88" />
          </svg>

          {/* Translucent Frosted Crystal Center Hub + Glowing Snowflake Core */}
          <div className="relative z-10 flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-white/80 bg-white/20 shadow-[0_0_22px_rgba(255,255,255,0.55),inset_0_0_12px_rgba(255,255,255,0.65)] backdrop-blur-md sm:h-[86px] sm:w-[86px]">
            <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border border-white/75 bg-slate-900/65 shadow-inner sm:h-[64px] sm:w-[64px]">
              <svg
                viewBox="0 0 40 40"
                className="h-9 w-9 text-white drop-shadow-[0_0_8px_rgba(186,230,253,0.95)]"
              >
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <g key={deg} transform={`translate(20 20) rotate(${deg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-3.5 -6.2 L0 -9.5 L3.5 -6.2 M-2.5 -10.5 L0 -13 L2.5 -10.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
                <circle cx="20" cy="20" r="1.8" fill="currentColor" />
              </svg>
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
          className="drop-shadow-[0_6px_16px_rgba(125,211,252,0.65)]"
        >
          <defs>
            <linearGradient id="crystalArmRod" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#e0e7ff" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="crystalFacetGem" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#7dd3fc" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#a5b4fc" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Faceted Crystal Pivot Gem */}
          <polygon
            points="26,6 42,16 42,36 26,46 10,36 10,16"
            fill="url(#crystalFacetGem)"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <polygon
            points="26,12 36,19 36,33 26,40 16,33 16,19"
            fill="#ffffff"
            fillOpacity="0.32"
            stroke="#e0f2fe"
            strokeWidth="0.9"
          />

          {/* Slender Glass Tonearm Shaft */}
          <path
            d="M26 44 L22 118 L14 134"
            stroke="url(#crystalArmRod)"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M26 44 L22 118 L14 134"
            stroke="#ffffff"
            strokeOpacity="0.75"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Diamond Crystal Stylus Head */}
          <polygon
            points="16,124 27,138 14,158 3,142"
            fill="url(#crystalFacetGem)"
            stroke="#ffffff"
            strokeWidth="1.4"
          />
          <line
            x1="16"
            y1="124"
            x2="14"
            y2="158"
            stroke="#ffffff"
            strokeOpacity="0.8"
            strokeWidth="1"
          />
        </svg>
      </div>
    </div>
  );
}
