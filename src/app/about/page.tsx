import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cloud,
  Code2,
  Database,
  Gamepad2,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Tv,
} from "lucide-react";
import { getAllAcgItemsAsync } from "@/lib/content";
import { getSiteSettingsAsync } from "@/lib/site-settings";
import { siteConfig } from "@/lib/site-config";
import { GameUidCards } from "@/components/GameUidCards";
import { BilibiliTvIcon } from "@/components/BilibiliTvIcon";
import { CrystalImage } from "@/components/CrystalImage";
import { CinemaSceneDivider } from "@/components/CinemaSceneDivider";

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

function resolveSafeLink(url?: string): { href: string; external: boolean } | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) {
    return { href: trimmed, external: false };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { href: trimmed, external: true };
  }
  return null;
}

export default async function AboutPage() {
  const [allAcg, settings] = await Promise.all([
    getAllAcgItemsAsync(),
    getSiteSettingsAsync(),
  ]);
  const favoriteAnime = allAcg.filter((item) => item.kind === "anime");
  const favoriteGames = allAcg.filter((item) => item.kind === "game");

  const renderFavoriteRow = (
    item: (typeof allAcg)[number],
    defaultLinkLabel: string
  ) => {
    const safeLink = resolveSafeLink(item.linkUrl);
    const linkLabel = item.linkLabel?.trim() || defaultLinkLabel;

    return (
      <div
        key={item.id}
        className="about-glass-sweep group relative -mx-3 flex gap-4 overflow-hidden rounded-2xl px-3 py-4 transition-colors duration-200 hover:bg-white/40 dark:hover:bg-slate-800/35"
      >
        <CrystalImage
          src={item.cover}
          alt={item.title}
          thumbWidth={320}
          quality={82}
          zoomable
          wrapperClassName="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-white/60 shadow-sm dark:border-sky-200/15"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="truncate text-sm font-bold text-[var(--fg-primary)]">
                {item.title}
              </h4>
              {item.originalTitle && (
                <p className="truncate text-[11px] text-[var(--fg-muted)]">
                  {item.originalTitle}
                </p>
              )}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-amber-600 dark:text-amber-300">
              <Star className="h-3 w-3 fill-current" />
              {item.rating.toFixed(1)}
            </span>
          </div>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
            {item.comment}
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[var(--fg-muted)]">
              <span className="font-medium text-sky-700/90 dark:text-sky-300/90">
                {item.progress}
              </span>
              {item.tags.slice(0, 2).map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>

            {safeLink &&
              (safeLink.external ? (
                <a
                  href={safeLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-sky-200"
                >
                  <span>{linkLabel}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ) : (
                <Link
                  href={safeLink.href}
                  className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-sky-200"
                >
                  <span>{linkLabel}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-12">
      {/* Block 1: Tier-1 Editorial Character Dossier Sheet */}
      <section className="ice-glass-editorial relative overflow-hidden rounded-3xl p-7 sm:p-10">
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
          <span className="hero-ghost-wireframe block whitespace-nowrap text-[74px] font-bold uppercase leading-none tracking-[0.16em] sm:text-[112px]">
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
          {/* Clean Hairline-Framed Portrait (no double-nested outer card) */}
          <div className="shrink-0">
            <CrystalImage
              src={siteConfig.author.avatar}
              alt={settings.authorName}
              thumbWidth={480}
              quality={84}
              priority
              zoomable
              wrapperClassName="relative h-40 w-40 overflow-hidden rounded-2xl border border-white/80 shadow-lg shadow-sky-900/10 sm:h-44 sm:w-44 dark:border-sky-200/22"
              className="h-full w-full object-cover"
            />
            <div className="mt-2.5 flex items-center justify-between px-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-600 dark:text-sky-200/80">
              <span>ID · {settings.authorHandle.replace(/^@/, "").toUpperCase()}</span>
              <span className="text-sky-600 dark:text-sky-300">LIVE ●</span>
            </div>
          </div>

          {/* Center Character Specs + Bio */}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-semibold tracking-[0.24em] text-slate-500 dark:text-sky-200/70">
              — ABOUT THE CREATOR
            </p>
            <h1 className="pv-mask-rise mt-1.5 text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl dark:text-white">
              {settings.authorName}
              <span className="ml-2.5 text-lg font-normal text-sky-600 sm:text-xl dark:text-sky-300">
                の小破站站长
              </span>
            </h1>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)] sm:text-[15px]">
              {settings.authorBio}
            </p>

            {/* Hairline-Divided 3-Column Spec Ledger (zero nested boxes) */}
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-sky-900/10 pt-4 text-left sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-sky-900/10 dark:border-sky-200/12 dark:sm:divide-sky-200/12">
              {[
                { label: "CLASS / 职业", value: settings.authorRole },
                { label: "LOC / 坐标", value: settings.authorLocation },
                { label: "MOOD / 状态", value: settings.authorMood },
              ].map((spec, idx) => (
                <div
                  key={spec.label}
                  className={
                    idx === 0
                      ? "sm:pr-4"
                      : idx === 1
                        ? "sm:px-4"
                        : "sm:pl-4"
                  }
                >
                  <div className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--fg-muted)]">
                    {spec.label}
                  </div>
                  <div className="mt-1 truncate text-xs font-bold text-[var(--fg-primary)]">
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-2.5 sm:justify-start">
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
              <Link
                href="/friends"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/12 bg-white/60 px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/50"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                友链与留言板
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

      {/* Block 2: Tier-2 Clean Game UID Plates */}
      <GameUidCards uids={settings.gameUids} />

      {/* Block 3: Tier-2 Hairline-Divided Favorite Anime & Games */}
      <section className="space-y-5">
        <CinemaSceneDivider
          cut="CUT 03"
          title="FAVORITE ARCHIVE"
          meta={`${favoriteAnime.length} ANIME · ${favoriteGames.length} GAMES`}
          heading="我喜欢的动画 & 游戏清单"
          subtitle="常驻心头好 · 同步自番剧与游戏柜"
          action={
            <Link
              href="/acg"
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 transition hover:text-sky-600 dark:text-sky-200 dark:hover:text-sky-100"
            >
              <span>全部番剧和游戏</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Favorite Anime Column */}
          <div className="ice-glass overflow-hidden rounded-3xl p-6">
            <div className="mb-1 flex items-center justify-between border-b border-sky-900/10 pb-3.5 dark:border-sky-200/12">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-[var(--fg-primary)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                  <Tv className="h-4 w-4" />
                </span>
                <span>我喜欢的动画</span>
              </h3>
              <span className="font-mono text-xs font-semibold text-[var(--fg-muted)]">
                {String(favoriteAnime.length).padStart(2, "0")} 部
              </span>
            </div>

            <div className="divide-y divide-sky-900/10 dark:divide-sky-200/12">
              {favoriteAnime.map((anime) => renderFavoriteRow(anime, "去追番"))}
            </div>
          </div>

          {/* Favorite Games Column */}
          <div className="ice-glass overflow-hidden rounded-3xl p-6">
            <div className="mb-1 flex items-center justify-between border-b border-sky-900/10 pb-3.5 dark:border-sky-200/12">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-[var(--fg-primary)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  <Gamepad2 className="h-4 w-4" />
                </span>
                <span>我喜欢的游戏</span>
              </h3>
              <span className="font-mono text-xs font-semibold text-[var(--fg-muted)]">
                {String(favoriteGames.length).padStart(2, "0")} 款
              </span>
            </div>

            <div className="divide-y divide-sky-900/10 dark:divide-sky-200/12">
              {favoriteGames.map((game) => renderFavoriteRow(game, "游戏官网"))}
            </div>
          </div>
        </div>
      </section>

      {/* Block 4: Tier-3 Unified Light-Mist Hairline Architecture Sheet */}
      <section className="space-y-5">
        <CinemaSceneDivider
          cut="CUT 04"
          title="SYSTEM ARCHITECTURE"
          meta="06 MODULES"
          heading="本站全栈技术架构"
          subtitle="小破站的底层器物与工艺"
        />

        <div className="ice-glass-whisper overflow-hidden rounded-3xl">
          <div className="-mb-px -mr-px grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {STACK_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="about-glass-sweep group relative overflow-hidden border-b border-r border-sky-900/10 p-6 transition-colors duration-200 hover:bg-white/35 dark:border-sky-200/12 dark:hover:bg-slate-800/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 transition-colors duration-200 group-hover:bg-sky-500/18 dark:text-sky-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[var(--fg-muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[var(--fg-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-pretty text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
