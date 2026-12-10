interface CinemaSceneDividerProps {
  cut: string;
  title: string;
  meta?: string;
}

/**
 * Pure zero-JS 1px Japanese Anime Movie Slate Divider
 * Adds theatrical editorial rhythm between homepage scenes.
 */
export function CinemaSceneDivider({
  cut,
  title,
  meta = "24FPS · 50MM F/1.4",
}: CinemaSceneDividerProps) {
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
