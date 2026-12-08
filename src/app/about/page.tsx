import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Cloud,
  Code2,
  Feather,
  Gamepad2,
  GitBranch,
  Layers,
  Mail,
  Rss,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Tv,
} from "lucide-react";
import { getAllAcgItems } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import { GameUidCards } from "@/components/GameUidCards";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "关于 Maki Cat",
  description: "关于博主 Maki Cat の小破站的全栈架构设计介绍与喜爱的动画、游戏清单。",
};

const STACK_CARDS = [
  {
    icon: Layers,
    title: "Next.js 15 + React 19",
    desc: "App Router 服务端组件、静态预渲染与增量更新，兼顾流畅交互与极速首屏。",
  },
  {
    icon: Sparkles,
    title: "Tailwind CSS 4 毛玻璃",
    desc: "自定义冰晶水昼 / 极光雪夜双主题令牌、多层折射高光与 60fps Canvas 飘雪。",
  },
  {
    icon: GitBranch,
    title: "Git MDX + GitHub API",
    desc: "文章与碎碎念全部托管于 Git 仓库，支持在线 Studio 一键 Commit 发布。",
  },
  {
    icon: Cloud,
    title: "S3 / R2 云存储图床",
    desc: "兼容 Cloudflare R2、AWS S3 与阿里云 OSS，写作台拖拽图片/视频自动上传。",
  },
  {
    icon: ShieldCheck,
    title: "安全与技术 SEO",
    desc: "内置安全响应头、Timing-Safe 鉴权、动态 Sitemap、OG 分享图与 RSS 2.0 订阅源。",
  },
  {
    icon: Code2,
    title: "Shiki 高亮与二次元体验",
    desc: "服务端代码语法高亮、冰晶目录跟踪、双模云端 BGM 播放器与 Giscus 评论。",
  },
];

export default function AboutPage() {
  const allAcg = getAllAcgItems();
  const favoriteAnime = allAcg.filter((item) => item.kind === "anime");
  const favoriteGames = allAcg.filter((item) => item.kind === "game");

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* Anime Character Sheet with Enlarged Avatar */}
      <section className="ice-glass relative overflow-hidden rounded-[2rem] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-sky-400/25 blur-3xl" />
        <div className="flex flex-col items-center gap-7 text-center sm:flex-row sm:text-left">
          <div className="relative shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-[2.4rem] bg-gradient-to-tr from-sky-400/55 via-cyan-300/45 to-indigo-400/55 blur-md"
            />
            <img
              src={siteConfig.author.avatar}
              alt={siteConfig.author.name}
              data-zoomable="true"
              className="animate-float-slow relative h-40 w-40 rounded-[2.2rem] border-[3px] border-white/90 object-cover shadow-2xl shadow-sky-400/40 sm:h-44 sm:w-44 dark:border-sky-300/65"
            />
          </div>

          <div className="flex-1">
            <div className="ice-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-200">
              <Snowflake className="h-3.5 w-3.5 text-sky-500" />
              <span>CHARACTER PROFILE</span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-[var(--fg-primary)] sm:text-4xl">
              你好，我是 <span className="ice-text-gradient">{siteConfig.author.name}</span>
            </h1>
            <p className="mt-1.5 text-sm font-medium text-sky-600 dark:text-sky-300">
              {siteConfig.author.role} · {siteConfig.author.location}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--fg-secondary)] sm:text-[15px]">
              {siteConfig.author.bio}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:justify-start">
              <a
                href={siteConfig.author.email}
                className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Mail className="h-3.5 w-3.5" />
                联系我
              </a>
              <Link
                href="/friends"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/45 bg-white/55 px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:bg-slate-900/45"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                友链与留言板
              </Link>
              <Link
                href="/rss.xml"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/45 bg-white/55 px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:bg-slate-900/45"
              >
                <Rss className="h-3.5 w-3.5 text-sky-500" />
                订阅 RSS
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Cute Anime Game UID Cards (One-click Copy + Custom Edit) */}
      <GameUidCards />

      {/* Dedicated Favorite Anime & Games Lists */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Sparkles className="h-4 w-4 text-sky-500" />
            <span>我喜欢的动画 & 游戏清单</span>
          </h2>

          <div className="flex items-center gap-2">
            <Link
              href="/studio?mode=acg"
              className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:text-sky-200"
            >
              <Feather className="h-3.5 w-3.5" />
              添加 / 编辑清单
            </Link>
            <Link
              href="/acg"
              className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:border-indigo-400 dark:text-indigo-200"
            >
              全部 ACG 角落 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Favorite Anime Column */}
          <div className="ice-glass rounded-[2rem] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-sky-300/25 pb-3.5">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/18 text-sky-600 dark:text-sky-300">
                  <Tv className="h-4 w-4" />
                </span>
                <span>我喜欢的动画</span>
              </h3>
              <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-700 dark:text-sky-200">
                {favoriteAnime.length} 部
              </span>
            </div>

            <div className="space-y-3.5">
              {favoriteAnime.map((anime) => (
                <div
                  key={anime.id}
                  className="group flex gap-3.5 rounded-2xl border border-sky-300/30 bg-white/45 p-3.5 transition hover:border-sky-400/60 hover:bg-white/65 dark:bg-slate-900/40 dark:hover:bg-slate-900/60"
                >
                  <img
                    src={anime.cover}
                    alt={anime.title}
                    data-zoomable="true"
                    className="h-20 w-28 shrink-0 rounded-xl border border-white/60 object-cover shadow-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-bold text-[var(--fg-primary)]">
                          {anime.title}
                        </h4>
                        {anime.originalTitle && (
                          <p className="truncate text-[11px] text-[var(--fg-muted)]">
                            {anime.originalTitle}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-current" />
                        {anime.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                      {anime.comment}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-200">
                        {anime.progress}
                      </span>
                      {anime.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] text-[var(--fg-muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Favorite Games Column */}
          <div className="ice-glass rounded-[2rem] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-sky-300/25 pb-3.5">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/18 text-indigo-600 dark:text-indigo-300">
                  <Gamepad2 className="h-4 w-4" />
                </span>
                <span>我喜欢的游戏</span>
              </h3>
              <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-200">
                {favoriteGames.length} 款
              </span>
            </div>

            <div className="space-y-3.5">
              {favoriteGames.map((game) => (
                <div
                  key={game.id}
                  className="group flex gap-3.5 rounded-2xl border border-sky-300/30 bg-white/45 p-3.5 transition hover:border-indigo-400/60 hover:bg-white/65 dark:bg-slate-900/40 dark:hover:bg-slate-900/60"
                >
                  <img
                    src={game.cover}
                    alt={game.title}
                    data-zoomable="true"
                    className="h-20 w-28 shrink-0 rounded-xl border border-white/60 object-cover shadow-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-bold text-[var(--fg-primary)]">
                          {game.title}
                        </h4>
                        {game.originalTitle && (
                          <p className="truncate text-[11px] text-[var(--fg-muted)]">
                            {game.originalTitle}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-current" />
                        {game.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                      {game.comment}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-200">
                        {game.progress}
                      </span>
                      {game.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] text-[var(--fg-muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Matrix */}
      <section className="space-y-4">
        <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
          ❄️ 本站全栈技术架构
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STACK_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="ice-glass-interactive rounded-3xl p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-sm font-bold text-[var(--fg-primary)]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
