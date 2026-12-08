"use client";

import { useYukiTheme } from "./ThemeProvider";

export function AmbientBackdrop() {
  const { theme } = useYukiTheme();
  const isDark = theme === "dark";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700"
    >
      {/* Ice Crystal Water Day (冰晶水昼) Full-bleed Anime Artwork */}
      <img
        src="/images/ice-water-day.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[50%_28%] transition-opacity duration-700"
        style={{ opacity: isDark ? 0 : 1 }}
      />

      {/* Aurora Night (极光雪夜) Artwork */}
      <img
        src="/images/maki-bg-night.svg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
        style={{ opacity: isDark ? 0.98 : 0 }}
      />

      {/* Luminous Glacial Orbs for soft prismatic glassmorphism refraction */}
      <div className="animate-aurora absolute -left-24 -top-24 h-[32rem] w-[32rem] rounded-full bg-sky-300/18 blur-[110px] dark:bg-indigo-500/22" />
      <div className="animate-aurora absolute -right-20 top-1/4 h-[28rem] w-[28rem] rounded-full bg-blue-300/18 blur-[120px] dark:bg-sky-400/20" />

      {/* Delicate luminous frost veil so artwork stays vivid while glass cards pop */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-100/14 via-transparent to-blue-200/20 dark:from-slate-950/32 dark:via-slate-950/42 dark:to-slate-950/72" />
    </div>
  );
}
