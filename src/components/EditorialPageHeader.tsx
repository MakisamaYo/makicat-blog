"use client";

import { useEffect, useState } from "react";

export interface EditorialHeaderMetric {
  value: string | number;
  label: string;
}

interface EditorialPageHeaderProps {
  chapter: string;
  enTag: string;
  ghostWord: string;
  title: string;
  accentSuffix?: string;
  description: string;
  jpVertical: string;
  metrics?: EditorialHeaderMetric[];
}

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·";

/**
 * Borderless Japanese Anime Official-Site Editorial Page Header
 * - Matches HomeTheaterHero's exact borderless floating poster aesthetic (zero heavy card slab)
 * - Soft feathered readability mist guarantees razor-sharp contrast over every wallpaper
 * - Includes monospace chapter folio bar, subtle ghost typography, numeric ledger & vertical poem
 */
export function EditorialPageHeader({
  chapter,
  enTag,
  ghostWord,
  title,
  accentSuffix,
  description,
  jpVertical,
  metrics = [],
}: EditorialPageHeaderProps) {
  const [decodedTag, setDecodedTag] = useState(enTag);

  // Subtle one-shot anime terminal cipher decode on page mount
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDecodedTag(enTag);
      return;
    }
    let frame = 0;
    const total = enTag.length + 8;
    const id = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / total) * enTag.length);
      let out = "";
      for (let i = 0; i < enTag.length; i++) {
        const ch = enTag[i];
        if (ch === " " || ch === "/" || ch === "&") {
          out += ch;
        } else if (i < revealed) {
          out += ch;
        } else {
          out +=
            SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      setDecodedTag(out);
      if (frame >= total) {
        setDecodedTag(enTag);
        window.clearInterval(id);
      }
    }, 22);
    return () => window.clearInterval(id);
  }, [enTag]);

  return (
    <header className="relative px-0.5 pb-6 pt-2 sm:pb-7 sm:pt-3">
      {/* Whisper-soft borderless readability veil (zero rectangular box or edge) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-8 -inset-y-6 -z-10 rounded-full bg-white/44 blur-3xl dark:bg-slate-950/58"
      />

      {/* Subtle Hollow Wireframe Ghost Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-2 -z-10 select-none overflow-hidden opacity-[0.09] dark:opacity-[0.08]"
      >
        <span className="hero-ghost-wireframe block whitespace-nowrap font-black uppercase tracking-[0.16em] text-[64px] leading-none sm:text-[96px]">
          {ghostWord}
        </span>
      </div>

      {/* Top Architectural Film Hairline Strip */}
      <div className="relative z-10 mb-4 flex items-center gap-3">
        <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.22em] text-sky-800 drop-shadow-[0_1px_8px_rgba(255,255,255,0.9)] dark:text-cyan-300 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.9)]">
          <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
          <span>CH.{chapter}</span>
        </span>
        <span
          aria-hidden="true"
          className="h-[1px] flex-1 bg-gradient-to-r from-sky-500/45 via-slate-900/15 to-transparent dark:from-sky-300/40 dark:via-sky-200/12"
        />
        <span className="hidden font-mono text-[10px] font-semibold tracking-[0.18em] text-slate-700/85 drop-shadow-[0_1px_8px_rgba(255,255,255,0.88)] sm:inline dark:text-sky-200/78 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.9)]">
          {decodedTag}
        </span>
      </div>

      {/* Main Borderless Editorial Lockup + Metrics + Vertical Chinese Epigraph */}
      <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <div className="overflow-hidden">
            <h1 className="pv-mask-rise text-3xl font-black tracking-[-0.03em] text-slate-900 drop-shadow-[0_2px_16px_rgba(255,255,255,0.92)] sm:text-4xl dark:text-white dark:drop-shadow-[0_4px_20px_rgba(2,8,23,0.92)]">
              <span>{title}</span>
              {accentSuffix && (
                <span className="ml-2 text-xl font-semibold text-sky-700 sm:text-2xl dark:text-sky-300">
                  {accentSuffix}
                </span>
              )}
            </h1>
          </div>
          <p className="mt-2.5 max-w-2xl text-pretty text-sm font-medium leading-relaxed text-slate-800/95 drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)] dark:text-sky-50/90 dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.9)]">
            {description}
          </p>
        </div>

        {/* Right Side: Precision Monospace Metrics + Vertical Poetic Epigraph */}
        <div className="flex shrink-0 items-end gap-5">
          {metrics.length > 0 && (
            <div className="flex items-center gap-4">
              {metrics.map((m) => (
                <div
                  key={m.label}
                  className="border-l border-slate-900/15 pl-3.5 dark:border-sky-200/20"
                >
                  <div className="font-mono text-2xl font-black leading-none tracking-tight text-slate-900 drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)] dark:text-white dark:drop-shadow-[0_2px_14px_rgba(2,8,23,0.9)]">
                    {typeof m.value === "number"
                      ? String(m.value).padStart(2, "0")
                      : m.value}
                  </div>
                  <div className="mt-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-700/85 drop-shadow-[0_1px_8px_rgba(255,255,255,0.88)] dark:text-sky-200/75 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.88)]">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div
            aria-hidden="true"
            className="hidden border-l border-sky-500/35 pl-3 sm:block dark:border-sky-300/28"
          >
            <span
              style={{ writingMode: "vertical-rl" }}
              className="block whitespace-nowrap text-[11.5px] font-semibold tracking-[0.26em] text-slate-800/85 drop-shadow-[0_1px_10px_rgba(255,255,255,0.92)] dark:text-sky-100/85 dark:drop-shadow-[0_2px_12px_rgba(2,8,23,0.9)]"
            >
              {jpVertical}
            </span>
          </div>
        </div>
      </div>

      {/* Whisper-Thin Bottom Editorial Rule */}
      <div
        aria-hidden="true"
        className="mt-6 h-[1px] w-full bg-gradient-to-r from-sky-500/35 via-slate-900/10 to-transparent dark:from-sky-300/30 dark:via-sky-200/10"
      />
    </header>
  );
}
