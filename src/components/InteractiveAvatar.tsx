"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Snowflake } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { getOptimizedImageUrl } from "@/lib/media";

const SPARKLE_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

export function InteractiveAvatar({
  size = "lg",
  showTooltip = true,
}: {
  size?: "sm" | "lg";
  showTooltip?: boolean;
}) {
  const router = useRouter();
  const [bursting, setBursting] = useState(false);

  const handleClick = () => {
    if (bursting) return;
    setBursting(true);
    window.setTimeout(() => {
      router.push("/about");
    }, 320);
    window.setTimeout(() => {
      setBursting(false);
    }, 900);
  };

  const dims =
    size === "lg"
      ? "h-24 w-24 sm:h-28 sm:w-28 rounded-[1.75rem]"
      : "h-12 w-12 rounded-2xl";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`前往关于 ${siteConfig.author.name} 页面`}
      title={`点击查看关于 ${siteConfig.author.name}`}
      className="group relative shrink-0 cursor-pointer focus:outline-none"
    >
      {/* Rotating prismatic ice-crystal halo on hover / burst */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-1.5 rounded-[1.75rem] bg-[conic-gradient(from_0deg,#38bdf8,#a5b4fc,#e0f7ff,#22d3ee,#38bdf8)] opacity-0 blur-[3px] transition-opacity duration-300 group-hover:opacity-85 ${
          bursting ? "!opacity-100 animate-spin" : "animate-spin-slow"
        } ${size === "sm" ? "rounded-[1.15rem]" : ""}`}
      />

      {/* Expanding ice-crystal shockwave ring on click */}
      {bursting && (
        <>
          <span
            aria-hidden="true"
            className="avatar-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.9)]"
          />
          <span
            aria-hidden="true"
            className="avatar-ripple pointer-events-none absolute inset-0 rounded-full border border-white/90"
            style={{ animationDelay: "90ms" }}
          />
        </>
      )}

      {/* Radial snowflake / crystal sparkle particles on click */}
      {bursting &&
        SPARKLE_ANGLES.map((deg, idx) => (
          <span
            key={deg}
            aria-hidden="true"
            className="avatar-sparkle pointer-events-none absolute left-1/2 top-1/2 flex h-3 w-3 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-sky-200 drop-shadow-[0_0_8px_rgba(56,189,248,0.95)]"
            style={
              {
                "--angle": `${deg}deg`,
                "--dist": `${size === "lg" ? 54 + (idx % 3) * 12 : 34 + (idx % 2) * 8}px`,
              } as React.CSSProperties
            }
          >
            {idx % 2 === 0 ? "❄" : "✦"}
          </span>
        ))}

      {/* Avatar Frame */}
      <div
        className={`relative overflow-hidden border-2 border-white/85 shadow-lg shadow-sky-400/35 transition-all duration-300 ease-out dark:border-sky-300/60 ${dims} ${
          bursting
            ? "scale-90 ring-4 ring-sky-300/80 brightness-110"
            : "animate-float-slow group-hover:scale-105 group-hover:rotate-2 group-hover:border-sky-200 group-hover:shadow-sky-400/60"
        }`}
      >
        <img
          src={getOptimizedImageUrl(siteConfig.author.avatar, 320, 84)}
          alt={siteConfig.author.name}
          decoding="async"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
        />

        {/* Subtle luminous hover overlay */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-sky-900/25 opacity-0 backdrop-blur-[1px] transition-opacity duration-300 group-hover:opacity-100">
          <Snowflake
            className={`${
              size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5"
            } animate-spin-slow text-white drop-shadow-[0_0_8px_rgba(125,211,252,1)]`}
          />
        </div>
      </div>

      {/* Floating Frosted Tooltip Pill on Hover */}
      {showTooltip && size === "lg" && (
        <span className="pointer-events-none absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-full border border-white/75 bg-sky-500/85 px-2.5 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-md backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          ❄ 关于我 →
        </span>
      )}
    </button>
  );
}
