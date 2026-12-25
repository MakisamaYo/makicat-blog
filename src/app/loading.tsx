export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="页面加载中"
      className="space-y-8 animate-pulse"
    >
      {/* Editorial header skeleton */}
      <div className="ice-glass rounded-[2rem] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="h-5 w-14 rounded-full bg-sky-400/25 dark:bg-sky-300/20" />
          <div className="h-4 w-36 rounded-full bg-sky-400/15 dark:bg-sky-300/12" />
        </div>
        <div className="mt-4 h-8 w-56 rounded-2xl bg-sky-900/10 dark:bg-sky-100/15 sm:w-72" />
        <div className="mt-3 h-4 w-full max-w-xl rounded-full bg-sky-900/8 dark:bg-sky-100/10" />
      </div>

      {/* Content cards skeleton */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="ice-glass overflow-hidden rounded-3xl p-4"
          >
            <div className="aspect-[16/10] w-full rounded-2xl bg-sky-400/12 dark:bg-sky-300/10" />
            <div className="mt-4 space-y-2.5 px-1">
              <div className="h-3.5 w-24 rounded-full bg-sky-400/18 dark:bg-sky-300/14" />
              <div className="h-5 w-4/5 rounded-xl bg-sky-900/10 dark:bg-sky-100/15" />
              <div className="h-3.5 w-full rounded-full bg-sky-900/8 dark:bg-sky-100/10" />
              <div className="h-3.5 w-2/3 rounded-full bg-sky-900/8 dark:bg-sky-100/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
