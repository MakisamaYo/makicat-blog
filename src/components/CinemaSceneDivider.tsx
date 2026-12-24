import type { ReactNode } from "react";

interface CinemaSceneDividerProps {
  cut: string;
  title: string;
  meta?: string;
  /** Optional Japanese artbook chapter heading (replaces redundant pill badges) */
  heading?: string;
  /** Optional restrained subtitle shown softly beside the chapter heading */
  subtitle?: string;
  /** Optional right-aligned ghost links/actions */
  action?: ReactNode;
}

/**
 * Japanese Artbook Monograph Chapter Header & 1px Slate Divider
 * Unifies the cinematic cut folio with an airy editorial title so sections
 * breathe cleanly without stacked double-headers or heavy pill clutter.
 */
export function CinemaSceneDivider({
  cut,
  title,
  meta = "24FPS · 50MM F/1.4",
  heading,
  subtitle,
  action,
}: CinemaSceneDividerProps) {
  if (!heading) {
    return (
      <div
        aria-hidden="true"
        className="flex select-none items-center gap-3 px-0.5 py-1"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/55 px-3 py-1 font-mono text-xs font-bold tracking-[0.2em] text-sky-800 shadow-sm backdrop-blur-md dark:border-sky-300/20 dark:bg-slate-950/55 dark:text-cyan-300">
          <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
          <span>{cut}</span>
          <span className="text-[var(--fg-muted)]">{"//"}</span>
          <span className="text-[var(--fg-secondary)]">{title}</span>
        </span>

        <span className="h-[1px] flex-1 bg-gradient-to-r from-sky-400/50 via-slate-400/25 to-pink-300/40 dark:from-sky-300/35 dark:via-sky-200/15 dark:to-pink-300/25" />

        <span className="hidden rounded-full border border-white/60 bg-white/55 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--fg-secondary)] shadow-sm backdrop-blur-md sm:inline dark:border-sky-300/20 dark:bg-slate-950/55">
          {meta}
        </span>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/60 bg-white/58 px-4 py-3 shadow-[0_8px_24px_-14px_rgba(14,165,233,0.22)] backdrop-blur-md sm:px-5 sm:py-3.5 dark:border-sky-300/20 dark:bg-slate-950/58">
      {/* Left vertical ice-to-sakura accent bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-sky-400 via-cyan-300 to-pink-300"
      />
      {/* Top specular hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/85 to-transparent dark:via-sky-200/30"
      />

      <div className="space-y-1.5">
        {/* Top Micro Folio Line */}
        <div
          aria-hidden="true"
          className="flex select-none items-center gap-3 opacity-95"
        >
          <span className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.2em] text-sky-800 dark:text-cyan-300">
            <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
            <span>{cut}</span>
            <span className="opacity-45">{"//"}</span>
            <span>{title}</span>
          </span>
          <span className="h-[1px] flex-1 bg-gradient-to-r from-sky-500/35 via-sky-900/12 to-transparent dark:from-sky-300/30 dark:via-sky-200/10" />
          <span className="hidden font-mono text-[11px] font-medium tracking-[0.18em] text-[var(--fg-muted)] sm:inline">
            {meta}
          </span>
        </div>

        {/* Main Editorial Chapter Row */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--fg-primary)] sm:text-[26px]">
              {heading}
            </h2>
            {subtitle && (
              <span className="text-[13px] font-medium text-[var(--fg-secondary)]">
                {subtitle}
              </span>
            )}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}
