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
    <header className="ice-glass relative overflow-hidden rounded-[2rem] p-7 sm:p-9">
      {/* Subtle 1px Architectural Registration Crosshairs */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-3 font-mono text-[10px] text-slate-900/20 dark:text-sky-200/20"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-3 font-mono text-[10px] text-slate-900/20 dark:text-sky-200/20"
      >
        +
      </span>

      {/* Oversized Hollow Wireframe Ghost Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-3 select-none overflow-hidden opacity-[0.11] dark:opacity-[0.09]"
      >
        <span className="hero-ghost-wireframe block whitespace-nowrap font-black uppercase tracking-[0.16em] text-[72px] leading-none sm:text-[108px]">
          {ghostWord}
        </span>
      </div>

      {/* Top Architectural Film Hairline Strip */}
      <div className="relative z-10 mb-4 flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.22em] text-sky-700/90 dark:text-sky-300/90">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.85)] dark:bg-sky-300" />
          <span>CHAPTER.{chapter}</span>
        </span>
        <span
          aria-hidden="true"
          className="h-[1px] flex-1 bg-gradient-to-r from-slate-900/20 via-sky-400/25 to-transparent dark:from-sky-200/25"
        />
        <span className="hidden font-mono text-[10px] font-medium tracking-[0.18em] text-[var(--fg-muted)] sm:inline">
          {decodedTag}
        </span>
      </div>

      {/* Main Editorial Lockup + Metrics + Vertical Poetic Epigraph */}
      <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <div className="overflow-hidden">
            <h1 className="pv-mask-rise text-3xl font-black tracking-[-0.03em] text-slate-900 sm:text-4xl dark:text-white">
              <span>{title}</span>
              {accentSuffix && (
                <span className="ml-2 text-xl font-light text-sky-600 sm:text-2xl dark:text-sky-300">
                  {accentSuffix}
                </span>
              )}
            </h1>
          </div>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--fg-secondary)]">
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
                  className="border-l border-slate-900/12 pl-3.5 dark:border-sky-200/20"
                >
                  <div className="font-mono text-2xl font-black leading-none tracking-tight text-slate-900 dark:text-white">
                    {typeof m.value === "number"
                      ? String(m.value).padStart(2, "0")
                      : m.value}
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--fg-muted)]">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div
            aria-hidden="true"
            className="hidden border-l border-slate-900/15 pl-3 sm:block dark:border-sky-200/20"
          >
            <span
              style={{ writingMode: "vertical-rl" }}
              className="block whitespace-nowrap text-[11px] font-medium tracking-[0.22em] text-slate-600/80 dark:text-sky-200/70"
            >
              {jpVertical}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
