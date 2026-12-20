export interface EditorialHeaderMetric {
  value: string | number;
  label: string;
}

interface EditorialPageHeaderProps {
  chapter: string;
  enTag: string;
  ghostWord?: string;
  title: string;
  accentSuffix?: string;
  description: string;
  jpVertical: string;
  metrics?: EditorialHeaderMetric[];
}

export function EditorialPageHeader({
  chapter,
  enTag,
  title,
  accentSuffix,
  description,
  jpVertical,
  metrics = [],
}: EditorialPageHeaderProps) {
  return (
    <header className="ice-glass relative overflow-hidden rounded-[2rem] p-7 sm:p-9">
      {/* Quiet Monograph Top Folio Bar */}
      <div className="mb-4 flex items-center gap-3">
        <span className="font-mono text-xs font-medium tracking-[0.18em] text-sky-800/80 dark:text-sky-200/80">
          NO.{chapter}
        </span>
        <span
          aria-hidden="true"
          className="h-[1px] flex-1 bg-slate-900/12 dark:bg-sky-200/18"
        />
        <span className="hidden font-mono text-xs tracking-[0.14em] text-[var(--fg-muted)] sm:inline">
          {enTag}
        </span>
      </div>

      {/* Main Editorial Lockup + Metrics + Vertical Japanese Epigraph */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            <span>{title}</span>
            {accentSuffix && (
              <span className="ml-2 text-xl font-normal text-sky-700 sm:text-2xl dark:text-sky-300">
                {accentSuffix}
              </span>
            )}
          </h1>
          <p className="mt-2.5 max-w-2xl text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
            {description}
          </p>
        </div>

        {/* Right Side: Precision Monospace Metrics + Japanese Vertical Epigraph */}
        <div className="flex shrink-0 items-end gap-5">
          {metrics.length > 0 && (
            <div className="flex items-center gap-4">
              {metrics.map((m) => (
                <div
                  key={m.label}
                  className="border-l border-slate-900/12 pl-3.5 dark:border-sky-200/20"
                >
                  <div className="font-mono text-2xl font-semibold leading-none tracking-tight text-slate-900 dark:text-white">
                    {typeof m.value === "number"
                      ? String(m.value).padStart(2, "0")
                      : m.value}
                  </div>
                  <div className="mt-1 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--fg-muted)]">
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
              className="block whitespace-nowrap text-xs font-medium tracking-[0.22em] text-slate-600/80 dark:text-sky-200/70"
            >
              {jpVertical}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
