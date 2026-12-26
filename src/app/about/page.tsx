import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cloud,
  Code2,
  Database,
  Gamepad2,
  Github,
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
    iconBg: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
    title: "Next.js 15 + React 19 极速全栈引擎",
    desc: "App Router 服务端直出、动态路由缓存与智能预加载、MDX / Shiki 内存缓存及动态 OG 卡片，兼顾首屏速度与顺滑切页。",
  },
  {
    icon: Sparkles,
    iconBg: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
    title: "Tailwind CSS 4 多主题冰晶系统",
    desc: "内置 6 套全站配色与日夜双模，支持 2K 壁纸棱镜切换、全屏纯享壁纸模式、极简纯色模式与顶栏一键纯净模式。",
  },
  {
    icon: Database,
    iconBg: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300",
    title: "统一轻量化持久化存储",
    desc: "统一存储抽象层兼容本地持久化、Netlify Blobs 与云端对象存储，零外部数据库运维负担，源码公开可独立部署。",
  },
  {
    icon: ShieldCheck,
    iconBg: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
    title: "独立安全后台与接口防刷护栏",
    desc: "前后端分离管理台，采用 HMAC-SHA256 HttpOnly 会话鉴权与滑动窗口限流防爆破，支持 7 大模块多选批量管理与一键备份。",
  },
  {
    icon: Cloud,
    iconBg: "bg-blue-500/15 text-blue-600 dark:text-blue-300",
    title: "Sharp 按需缩略图与流式影音",
    desc: "大文件 2MB 自动分片上传、Sharp WebP 按需裁剪与双层缓存、HTTP 206 音视频断点续传，搭配 Web Audio 三段声场 EQ 与实时声谱。",
  },
  {
    icon: Code2,
    iconBg: "bg-pink-500/15 text-pink-600 dark:text-pink-300",
    title: "剧场版交互与二次元生态",
    desc: "可定制首页纸飞机与动态时段问候、八表情联动雪龙娘、3D 实体翻页相册、雪境自习室、零 IP 隐私访客日历与留言审核系统。",
  },
];

const SPEC_ACCENTS = [
  "border-l-sky-400 dark:border-l-sky-300",
  "border-l-cyan-400 dark:border-l-cyan-300",
  "border-l-pink-400 dark:border-l-pink-300",
];

function resolveSafeLink(
  url?: string
): { href: string; external: boolean } | null {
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

  const renderFavoriteCard = (
    item: (typeof allAcg)[number],
    tone: "sky" | "indigo",
    defaultLinkLabel: string
  ) => {
    const safeLink = resolveSafeLink(item.linkUrl);
    const linkLabel = item.linkLabel?.trim() || defaultLinkLabel;
    const progressPillClass =
      tone === "indigo"
        ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-200"
        : "bg-sky-500/15 text-sky-700 dark:text-sky-200";
    const hoverBorderClass =
      tone === "indigo"
        ? "hover:border-indigo-400/65"
        : "hover:border-sky-400/65";

    return (
      <div
        key={item.id}
        className={`about-glass-sweep group relative flex gap-3.5 overflow-hidden rounded-2xl border border-white/65 bg-white/55 p-3.5 shadow-sm transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white/78 ${hoverBorderClass} dark:border-sky-200/15 dark:bg-slate-900/45 dark:hover:bg-slate-900/68`}
      >
        <CrystalImage
          src={item.cover}
          alt={item.title}
          thumbWidth={320}
          quality={82}
          zoomable
          wrapperClassName="relative h-[84px] w-[124px] shrink-0 overflow-hidden rounded-xl border border-white/75 shadow-sm dark:border-sky-200/20"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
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
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
                <Star className="h-3 w-3 fill-current" />
                {item.rating.toFixed(1)}
              </span>
            </div>

            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
              {item.comment}
            </p>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${progressPillClass}`}
              >
                {item.progress}
              </span>
              {item.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] text-[var(--fg-muted)]"
                >
                  #{tag}
                </span>
              ))}
            </div>

            {safeLink &&
              (safeLink.external ? (
                <a
                  href={safeLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-sky-200"
                >
                  <span>{linkLabel}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ) : (
                <Link
                  href={safeLink.href}
                  className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-sky-200"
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
    <div className="space-y-10">
      {/* Block 1: Japanese Anime Official Character Dossier Sheet */}
      <section className="ice-glass-editorial relative overflow-hidden rounded-[2rem] p-7 sm:p-10">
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
          <span className="hero-ghost-wireframe block whitespace-nowrap text-[74px] font-black uppercase leading-none tracking-[0.16em] sm:text-[112px]">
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
              <CrystalImage
                src={siteConfig.author.avatar}
                alt={settings.authorName}
                thumbWidth={480}
                quality={84}
                priority
                zoomable
                wrapperClassName="relative h-40 w-40 overflow-hidden rounded-[1.35rem] sm:h-44 sm:w-44"
                className="h-full w-full object-cover"
              />
              <div className="mt-2 flex items-center justify-between px-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-slate-600 dark:text-sky-200/80">
                <span>
                  ID · {settings.authorHandle.replace(/^@/, "").toUpperCase()}
                </span>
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
            <p className="mt-3 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)] sm:text-[15px]">
              {settings.authorBio}
            </p>

            {/* Sleek Left-Accented Frosted Spec Cards */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
              {[
                { label: "CLASS / 职业", value: settings.authorRole },
                { label: "LOC / 坐标", value: settings.authorLocation },
                { label: "MOOD / 状态", value: settings.authorMood },
              ].map((spec, idx) => (
                <div
                  key={spec.label}
                  className={`rounded-xl border border-slate-900/10 border-l-2 bg-white/55 px-3.5 py-2.5 backdrop-blur-sm dark:border-sky-200/15 dark:bg-slate-900/45 ${
                    SPEC_ACCENTS[idx] || SPEC_ACCENTS[0]
                  }`}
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
                href={settings.authorGithub || siteConfig.author.github}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="about-github-link"
                aria-label="访问 Maki Cat 的 GitHub 主页"
                title="GitHub · MakisamaYo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-slate-900/8 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:border-sky-400/75 hover:bg-slate-900/12 dark:border-sky-300/30 dark:bg-slate-800/70 dark:text-sky-100 dark:hover:border-sky-300/65 dark:hover:bg-slate-800"
              >
                <Github className="h-3.5 w-3.5" />
                GitHub 主页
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

      {/* Block 2: Vibrant Collectible Game UID Pass Cards */}
      <GameUidCards uids={settings.gameUids} />

      {/* Block 3: Dedicated Favorite Anime & Games Lists */}
      <section className="space-y-4">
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
              {favoriteAnime.map((anime) =>
                renderFavoriteCard(anime, "sky", "去追番")
              )}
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
              {favoriteGames.map((game) =>
                renderFavoriteCard(game, "indigo", "游戏官网")
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Block 4: Architecture Matrix (6 Harmonious Individual Glass Cards) */}
      <section className="space-y-4">
        <CinemaSceneDivider
          cut="CUT 04"
          title="SYSTEM ARCHITECTURE"
          meta="06 MODULES"
          heading="本站全栈技术架构"
          subtitle="小破站的底层器物与工艺"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STACK_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="ice-glass-interactive about-glass-sweep rounded-3xl p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--fg-muted)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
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
