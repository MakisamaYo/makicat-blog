import Link from "next/link";
import { Github, HeartHandshake, Lock, Rss, Snowflake } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { SiteUptime } from "./SiteUptime";

export function Footer() {
  return (
    <footer className="relative z-10 mx-auto mt-20 max-w-6xl px-4 pb-12 sm:px-6">
      <div className="ice-glass flex flex-col items-center justify-between gap-4 rounded-3xl px-6 py-6 text-center sm:flex-row sm:text-left">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-md shadow-sky-400/30">
            <Snowflake className="h-4 w-4" />
          </span>
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-[var(--fg-primary)]">
              {siteConfig.name}
            </p>
            <SiteUptime />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-[var(--fg-secondary)]">
          <Link
            href="/friends"
            className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 px-3 py-1.5 transition hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300"
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>友链留言</span>
          </Link>
          <Link
            href="/rss.xml"
            className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 px-3 py-1.5 transition hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300"
          >
            <Rss className="h-3.5 w-3.5" />
            <span>RSS 订阅</span>
          </Link>
          <Link
            href="/sitemap.xml"
            className="rounded-full border border-sky-300/35 px-3 py-1.5 transition hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300"
          >
            Sitemap
          </Link>
          <a
            href={siteConfig.author.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 px-3 py-1.5 transition hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300"
          >
            <Github className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>
          <Link
            href="/admin"
            title="站长后台入口"
            aria-label="站长后台入口"
            className="inline-flex items-center gap-1 rounded-full border border-sky-300/25 px-2.5 py-1.5 text-[var(--fg-muted)] transition hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300"
          >
            <Lock className="h-3 w-3" />
            <span>后台</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
