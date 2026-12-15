import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Cloud,
  Code2,
  Database,
  Gamepad2,
  Layers,
  Mail,
  Rss,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Tv,
} from "lucide-react";
import { getAllAcgItemsAsync } from "@/lib/content";
import { getSiteSettingsAsync } from "@/lib/site-settings";
import { siteConfig } from "@/lib/site-config";
import { GameUidCards } from "@/components/GameUidCards";
import { BilibiliTvIcon } from "@/components/BilibiliTvIcon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "关于 Maki Cat",
  description: "关于博主 Maki Cat の小破站的全栈架构设计介绍与喜爱的动画、游戏清单。",
};

const STACK_CARDS = [
  {
    icon: Layers,
    title: "Next.js 15 + React 19 全栈引擎",
    desc: "App Router 服务端直出、动态 OG 分享卡片与预解码就绪门控轮播，兼顾首屏速度与剧场版质感。",
  },
  {
    icon: Sparkles,
    title: "Tailwind CSS 4 冰晶设计系统",
    desc: "冰晶水昼 / 极光雪夜双主题、磁吸液态顶栏、星霜魔法阵星尘卡、35mm 光学质感与离屏精灵图飘雪。",
  },
  {
    icon: Database,
    title: "独立 Linux 服务器持久化",
    desc: "部署于 makicat.cn 自有服务器（宝塔 + Nginx HTTPS + PM2），文章、碎碎念、相册、歌单与评论直写硬盘。",
  },
  {
    icon: ShieldCheck,
    title: "独立服务端 HttpOnly 后台",
    desc: "管理台前后端彻底分离，采用 HMAC-SHA256 签名 Cookie 鉴权，前台零管理入口暴露，覆盖全站 8 大模块。",
  },
  {
    icon: Cloud,
    title: "120MB 大媒体与流式音频",
    desc: "Nginx 120M 反代、静态资源强缓存与 HTTP 206 断点流式加载，搭配 Web Audio 三段声场 EQ 与双语歌词。",
  },
  {
    icon: Code2,
    title: "剧场版交互与二次元生态",
    desc: "真 3D 数学建模 PV 开场、四表情软萌雪龙娘看板娘、雪境自习室、纪念车票 PNG 生成与 Giscus 真实评论。",
  },
];

export default async function AboutPage() {
  const [allAcg, settings] = await Promise.all([
    getAllAcgItemsAsync(),
    getSiteSettingsAsync(),
  ]);
  const favoriteAnime = allAcg.filter((item) => item.kind === "anime");
  const favoriteGames = allAcg.filter((item) => item.kind === "game");

  return (
    <div className="space-y-10">
      {/* Japanese Anime Official Character Dossier Sheet */}
      <section className="ice-glass relative overflow-hidden rounded-[2rem] p-7 sm:p-10">
        {/* Corner Registration Marks + Hollow Wireframe Ghost Watermark */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-3 font-mono text-[10px] text-slate-900/20 dark:text-sky-200/20"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-3 font-mono text-[10px] text-slate-900/20 dark:text-sky-200/20"
        >
          +
        </span>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-3 select-none opacity-[0.1] dark:opacity-[0.08]"
        >
          <span className="hero-ghost-wireframe block whitespace-nowrap font-black uppercase tracking-[0.16em] text-[74px] leading-none sm:text-[112px]">
            PROFILE // 001
          </span>
        </div>

        {/* Top Architectural Dossier Hairline Bar */}
        <div className="relative z-10 mb-6 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.22em] text-sky-700/90 dark:text-sky-300/90">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.85)] dark:bg-sky-300" />
            <span>CHARACTER DOSSIER // NO.001</span>
          </span>
          <span
            aria-hidden="true"
            className="h-[1px] flex-1 bg-gradient-to-r from-slate-900/20 via-sky-400/25 to-transparent dark:from-sky-200/25"
          />
          <span className="hidden font-mono text-[10px] tracking-[0.18em] text-[var(--fg-muted)] sm:inline">
            SNOWFIELD OBSERVER
          </span>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-8 text-center sm:flex-row sm:items-start sm:text-left">
          {/* Framed Editorial Character Portrait with Spec Footer */}
          <div className="relative shrink-0">
            <div className="rounded-[1.75rem] border border-slate-900/12 bg-white/65 p-2 shadow-xl shadow-sky-900/10 backdrop-blur-md dark:border-sky-200/20 dark:bg-slate-900/65">
              <img
                src={siteConfig.author.avatar}
                alt={settings.authorName}
                data-zoomable="true"
                className="h-40 w-40 rounded-[1.35rem] object-cover sm:h-44 sm:w-44"
              />
              <div className="mt-2 flex items-center justify-between px-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-slate-600 dark:text-sky-200/80">
                <span>ID · {settings.authorHandle.replace(/^@/, "").toUpperCase()}</span>
                <span className="text-sky-600 dark:text-sky-300">LIVE ●</span>
              </div>
            </div>
          </div>

          {/* Center Character Specs + Bio */}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-semibold tracking-[0.24em] text-slate-500 dark:text-sky-200/70">
              — ABOUT THE CREATOR
            </p>
            <h1 className="pv-mask-rise mt-1.5 text-3xl font-black tracking-[-0.03em] text-slate-900 sm:text-4xl dark:text-white">
              {settings.authorName}
              <span className="ml-2.5 text-lg font-light text-sky-600 sm:text-xl dark:text-sky-300">
                の小破站站长
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--fg-secondary)] sm:text-[15px]">
              {settings.authorBio}
            </p>

            {/* Crisp Editorial Character Spec Matrix */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 text-left sm:grid-cols-3">
              {[
                { label: "CLASS / 职业", value: settings.authorRole },
                { label: "LOC / 坐标", value: settings.authorLocation },
                { label: "MOOD / 状态", value: settings.authorMood },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-xl border border-slate-900/10 bg-white/50 px-3 py-2 backdrop-blur-sm dark:border-sky-200/15 dark:bg-slate-900/40"
                >
                  <div className="font-mono text-[9px] font-bold tracking-[0.16em] text-[var(--fg-muted)]">
                    {spec.label}
                  </div>
                  <div className="mt-0.5 truncate text-xs font-bold text-[var(--fg-primary)]">
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:justify-start">
              <a
                href={siteConfig.author.bilibili}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="访问真纪Makiovo的哔哩哔哩个人空间"
                title="哔哩哔哩 · 真纪Makiovo 的个人空间"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#fb7299]/40 bg-[#fb7299]/12 px-4 py-2 text-xs font-semibold text-[#fb7299] transition hover:-translate-y-0.5 hover:border-[#fb7299]/75 hover:bg-[#fb7299]/20 dark:border-pink-400/35 dark:bg-pink-500/15 dark:text-pink-300"
              >
                <BilibiliTvIcon className="h-3.5 w-3.5" />
                Bilibili 空间
              </a>
              <a
                href={settings.authorEmail}
                className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Mail className="h-3.5 w-3.5" />
                联系我
              </a>
              <Link
                href="/friends"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/12 bg-white/60 px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/50"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                友链与留言板
              </Link>
              <Link
                href="/rss.xml"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/12 bg-white/60 px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/50"
              >
                <Rss className="h-3.5 w-3.5 text-sky-500" />
                订阅 RSS
              </Link>
            </div>
          </div>

          {/* Right Vertical Japanese Character Epigraph */}
          <div
            aria-hidden="true"
            className="hidden shrink-0 border-l border-slate-900/12 pl-3.5 pt-1 lg:block dark:border-sky-200/20"
          >
            <span
              style={{ writingMode: "vertical-rl" }}
              className="text-[11px] font-medium tracking-[0.28em] text-slate-600/80 dark:text-sky-200/70"
            >
              雪境の観測者、マキキャット。
            </span>
          </div>
        </div>
      </section>

      {/* Cute Anime Game UID Cards (Server-managed, Visitor One-click Copy) */}
      <GameUidCards uids={settings.gameUids} />

      {/* Dedicated Favorite Anime & Games Lists */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Sparkles className="h-4 w-4 text-sky-500" />
            <span>我喜欢的动画 & 游戏清单</span>
          </h2>

          <Link
            href="/acg"
            className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:border-indigo-400 dark:text-indigo-200"
          >
            全部 ACG 角落 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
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
        <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-semibold text-[var(--fg-primary)]">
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
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-sm font-semibold text-[var(--fg-primary)]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-pretty text-xs leading-relaxed text-[var(--fg-secondary)]">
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
