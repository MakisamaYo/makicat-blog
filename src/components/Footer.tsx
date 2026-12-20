import Link from "next/link";
import { Github, HeartHandshake, Lock, Rss, Snowflake, Timer } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { SiteUptime } from "./SiteUptime";

export function Footer() {
  return (
    <footer className="relative z-10 mx-auto mt-24 max-w-6xl px-4 pb-24 sm:px-6">
      <div className="ice-glass-whisper flex flex-col items-center justify-between gap-5 rounded-3xl px-6 py-6 text-center sm:flex-row sm:px-8 sm:text-left">
        <div className="flex items-center gap-3.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#11395c] text-white shadow-sm dark:border dark:border-sky-300/30 dark:bg-sky-400/20 dark:text-sky-200">
            <Snowflake className="h-4 w-4" />
          </span>
          <div className="space-y-0.5">
            <div className="flex items-center justify-center gap-2.5 sm:justify-start">
              <p className="text-sm font-bold tracking-tight text-[var(--fg-primary)]">
                {siteConfig.name}
              </p>
              <Link
                href="/admin"
                title="站长后台入口"
                aria-label="站长后台入口"
                className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--fg-muted)] opacity-70 transition hover:text-sky-600 hover:opacity-100 dark:hover:text-sky-300"
              >
                <Lock className="h-2.5 w-2.5" />
                <span>后台</span>
              </Link>
            </div>
            <SiteUptime />
          </div>
        </div>

        <nav
          aria-label="页脚导航"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--fg-secondary)]"
        >
          <Link
            href="/focus"
            className="inline-flex items-center gap-1.5 transition hover:text-sky-600 dark:hover:text-sky-300"
          >
            <Timer className="h-3.5 w-3.5 opacity-70" />
            <span>自习室</span>
          </Link>
          <Link
            href="/friends"
            className="inline-flex items-center gap-1.5 transition hover:text-sky-600 dark:hover:text-sky-300"
          >
            <HeartHandshake className="h-3.5 w-3.5 opacity-70" />
            <span>友链</span>
          </Link>
          <Link
            href="/rss.xml"
            className="inline-flex items-center gap-1.5 transition hover:text-sky-600 dark:hover:text-sky-300"
          >
            <Rss className="h-3.5 w-3.5 opacity-70" />
            <span>RSS</span>
          </Link>
          <Link
            href="/sitemap.xml"
            className="transition hover:text-sky-600 dark:hover:text-sky-300"
          >
            Sitemap
          </Link>
          <a
            href={siteConfig.author.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition hover:text-sky-600 dark:hover:text-sky-300"
          >
            <Github className="h-3.5 w-3.5 opacity-70" />
            <span>GitHub</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
