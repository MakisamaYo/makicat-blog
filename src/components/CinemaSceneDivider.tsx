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
 * Fully transparent floating editorial typography with subtle text halo
 * so section dividers blend effortlessly over every wallpaper.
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
        className="flex select-none items-center gap-3 px-1 py-1 opacity-90"
      >
        <span className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.2em] text-sky-800 drop-shadow-[0_1px_6px_rgba(255,255,255,0.65)] dark:text-cyan-300 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.75)]">
          <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
          <span>{cut}</span>
          <span className="text-[var(--fg-muted)]">{"//"}</span>
          <span className="text-[var(--fg-secondary)]">{title}</span>
        </span>

        <span className="h-[1px] flex-1 bg-gradient-to-r from-sky-400/50 via-slate-400/20 to-pink-300/35 dark:from-sky-300/35 dark:via-sky-200/12 dark:to-pink-300/25" />

        <span className="hidden font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--fg-secondary)] drop-shadow-[0_1px_6px_rgba(255,255,255,0.6)] sm:inline dark:text-[var(--fg-muted)] dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.75)]">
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
        className="flex select-none items-center gap-3 opacity-95"
      >
        <span className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.2em] text-sky-800 drop-shadow-[0_1px_6px_rgba(255,255,255,0.65)] dark:text-cyan-300 dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.75)]">
          <span className="inline-block h-2 w-2 rotate-45 bg-gradient-to-br from-sky-400 to-pink-400" />
          <span>{cut}</span>
          <span className="opacity-45">{"//"}</span>
          <span>{title}</span>
        </span>
        <span className="h-[1px] flex-1 bg-gradient-to-r from-sky-500/40 via-sky-900/15 to-transparent dark:from-sky-300/35 dark:via-sky-200/10" />
        <span className="hidden font-mono text-[11px] font-medium tracking-[0.18em] text-[var(--fg-secondary)] drop-shadow-[0_1px_6px_rgba(255,255,255,0.6)] sm:inline dark:text-[var(--fg-muted)] dark:drop-shadow-[0_1px_8px_rgba(2,8,23,0.75)]">
          {meta}
        </span>
      </div>

      {/* Main Editorial Chapter Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--fg-primary)] drop-shadow-[0_1px_10px_rgba(255,255,255,0.7)] sm:text-[26px] dark:drop-shadow-[0_2px_12px_rgba(2,8,23,0.8)]">
            {heading}
          </h2>
          {subtitle && (
            <span className="text-[13px] font-medium text-[var(--fg-secondary)] drop-shadow-[0_1px_8px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_2px_10px_rgba(2,8,23,0.8)]">
              {subtitle}
            </span>
          )}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}
