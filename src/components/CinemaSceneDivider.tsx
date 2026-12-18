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
        className="flex select-none items-center gap-3 px-1 py-1 opacity-85"
      >
        <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-sky-700/90 dark:text-cyan-300/90">
          <span className="inline-block h-1.5 w-1.5 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
          <span>{cut}</span>
          <span className="text-[var(--fg-muted)]">{"//"}</span>
          <span className="text-[var(--fg-secondary)]">{title}</span>
        </span>

        <span className="h-[1px] flex-1 bg-gradient-to-r from-sky-400/45 via-slate-400/20 to-pink-300/35 dark:from-sky-300/35 dark:via-sky-200/12 dark:to-pink-300/25" />

        <span className="hidden font-mono text-[9px] font-medium tracking-[0.18em] text-[var(--fg-muted)] sm:inline">
          {meta}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2 px-0.5">
      {/* Top Micro Folio Line */}
      <div
        aria-hidden="true"
        className="flex select-none items-center gap-3 opacity-85"
      >
        <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-sky-800/85 dark:text-cyan-300/85">
          <span className="inline-block h-1.5 w-1.5 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
          <span>{cut}</span>
          <span className="opacity-45">{"//"}</span>
          <span>{title}</span>
        </span>
        <span className="h-[1px] flex-1 bg-gradient-to-r from-sky-500/35 via-sky-900/12 to-transparent dark:from-sky-300/30 dark:via-sky-200/10" />
        <span className="hidden font-mono text-[9px] font-medium tracking-[0.2em] text-[var(--fg-muted)] sm:inline">
          {meta}
        </span>
      </div>

      {/* Main Editorial Chapter Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[var(--fg-primary)] drop-shadow-[0_1px_10px_rgba(255,255,255,0.65)] sm:text-[23px] dark:drop-shadow-[0_2px_12px_rgba(2,8,23,0.75)]">
            {heading}
          </h2>
          {subtitle && (
            <span className="text-xs font-medium text-[var(--fg-secondary)] opacity-85">
              {subtitle}
            </span>
          )}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}
