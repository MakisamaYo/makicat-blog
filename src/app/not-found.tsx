import Link from "next/link";
import { ArrowLeft, Compass, Radio } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[68vh] items-center justify-center py-10">
      <section className="ice-glass relative w-full max-w-3xl overflow-hidden rounded-[2rem] p-8 text-center sm:p-14">
        {/* Corner Registration Marks + Giant 404 Wireframe */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-4 font-mono text-xs text-slate-900/25 dark:text-sky-200/25"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-4 font-mono text-xs text-slate-900/25 dark:text-sky-200/25"
        >
          +
        </span>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none opacity-[0.11] dark:opacity-[0.09]"
        >
          <span className="hero-ghost-wireframe block font-mono text-[140px] font-black leading-none tracking-[0.18em] sm:text-[210px]">
            404
          </span>
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-900/12 bg-white/65 px-3.5 py-1 font-mono text-[10px] font-bold tracking-[0.24em] text-sky-700 dark:border-sky-200/20 dark:bg-slate-900/60 dark:text-sky-300">
            <Radio className="h-3.5 w-3.5 animate-pulse text-pink-500" />
            <span>ERROR 404 // SIGNAL LOST IN BLIZZARD</span>
          </span>

          <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            迷失在暴风雪中了…
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--fg-secondary)]">
            你寻找的坐标似乎被初雪掩埋了（或者链接已经搬家）。跟着星轨罗盘回到暖和的雪境小屋吧 ❄️
          </p>

          <p className="mt-2 font-mono text-xs tracking-[0.24em] text-[var(--fg-muted)]">
            吹雪の中で、道を見失った。
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回雪境首页</span>
            </Link>
            <Link
              href="/posts"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-900/12 bg-white/65 px-5 py-2.5 text-sm font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/55"
            >
              <Compass className="h-4 w-4 text-sky-500" />
              <span>去文章馆逛逛</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
