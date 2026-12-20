import type { ReactNode } from "react";

interface CinemaSceneDividerProps {
  cut: string;
  title: string;
  meta?: string;
  /** Optional Japanese artbook chapter heading */
  heading?: string;
  /** Optional restrained subtitle shown softly beside the chapter heading */
  subtitle?: string;
  /** Optional right-aligned ghost links/actions */
  action?: ReactNode;
}

/**
 * Quiet Japanese Artbook Folio Header & 1px Hairline Divider
 */
export function CinemaSceneDivider({
  cut,
  title,
  meta,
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
        <span className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.18em] text-sky-800/80 dark:text-sky-200/80">
          <span>{cut}</span>
          <span className="opacity-40">·</span>
          <span className="text-[var(--fg-secondary)]">{title}</span>
        </span>

        <span className="h-[1px] flex-1 bg-slate-900/12 dark:bg-sky-200/18" />

        {meta && (
          <span className="hidden font-mono text-xs tracking-[0.12em] text-[var(--fg-muted)] sm:inline">
            {meta}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 px-0.5">
      {/* Top Quiet Folio Line */}
      <div
        aria-hidden="true"
        className="flex select-none items-center gap-3 opacity-90"
      >
        <span className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.18em] text-sky-800/80 dark:text-sky-200/80">
          <span>{cut}</span>
          <span className="opacity-40">·</span>
          <span>{title}</span>
        </span>
        <span className="h-[1px] flex-1 bg-slate-900/12 dark:bg-sky-200/18" />
        {meta && (
          <span className="hidden font-mono text-xs tracking-[0.12em] text-[var(--fg-muted)] sm:inline">
            {meta}
          </span>
        )}
      </div>

      {/* Main Editorial Chapter Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-[var(--fg-primary)] sm:text-2xl">
            {heading}
          </h2>
          {subtitle && (
            <span className="text-sm font-normal text-[var(--fg-secondary)] opacity-85">
              {subtitle}
            </span>
          )}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}
