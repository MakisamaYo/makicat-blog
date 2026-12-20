export function HeroKittyTitle() {
  return (
    <div className="relative mt-5 select-none">
      {/* Main Japanese Editorial Title Lockup + Vertical Poetry Strip */}
      <div className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 flex-1">
          {/* Row 1: Calm Editorial Lead-in */}
          <span className="flex items-center gap-2.5 text-xs font-medium tracking-[0.26em] text-slate-600 sm:text-sm dark:text-sky-200/80">
            <span
              aria-hidden="true"
              className="inline-block h-[1px] w-6 bg-slate-500/50 dark:bg-sky-300/50"
            />
            <span>欢迎来到</span>
            <span className="font-mono text-xs tracking-normal text-pink-500/80 dark:text-pink-300/80">
              (=^･ω･^=)
            </span>
          </span>

          {/* Row 2: Crisp Handcrafted Brand Wordmark + Natural Suffix */}
          <span className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="font-sans text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Maki{" "}
              <span className="text-sky-700 dark:text-sky-300">Cat</span>
            </span>
            <span className="font-sans text-2xl font-medium tracking-tight text-slate-600 sm:text-3xl dark:text-sky-100/85">
              の小破站
            </span>
          </span>
        </h1>

        {/* Right Vertical Japanese Poetry Strip */}
        <div
          aria-hidden="true"
          className="hidden shrink-0 items-center border-l border-slate-900/12 pl-3 pt-0.5 sm:flex dark:border-sky-200/20"
        >
          <span
            style={{ writingMode: "vertical-rl" }}
            className="text-xs font-medium tracking-[0.28em] text-slate-600/80 dark:text-sky-200/70"
          >
            雪の降る、青い時間。
          </span>
        </div>
      </div>
    </div>
  );
}
