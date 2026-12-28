"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  HeartHandshake,
  Sparkles,
} from "lucide-react";
import type { FriendLink } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import { CrystalImage } from "./CrystalImage";
import { CinemaSceneDivider } from "./CinemaSceneDivider";

const PUBLIC_SITE_URL = "https://makicat.cn";
const canonicalSiteUrl =
  siteConfig.url &&
  !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(siteConfig.url)
    ? siteConfig.url.replace(/\/+$/, "")
    : PUBLIC_SITE_URL;

interface AccentStyle {
  bar: string;
  hairline: string;
  ring: string;
  tag: string;
  hoverBorder: string;
  hoverGlow: string;
  hoverTitle: string;
  visit: string;
}

const ACCENT_STYLES: AccentStyle[] = [
  {
    bar: "bg-gradient-to-b from-sky-400 via-cyan-300 to-sky-300/60",
    hairline: "from-sky-400/70 via-cyan-300/50 to-transparent",
    ring: "border-sky-200/80 shadow-sky-400/20 dark:border-sky-300/30",
    tag: "border-sky-300/45 bg-sky-500/12 text-sky-700 dark:border-sky-300/30 dark:text-sky-200",
    hoverBorder: "hover:border-sky-400/65 dark:hover:border-sky-300/50",
    hoverGlow: "hover:shadow-[0_20px_42px_-16px_rgba(14,165,233,0.30)]",
    hoverTitle: "group-hover:text-sky-600 dark:group-hover:text-sky-300",
    visit: "group-hover:border-sky-400/60 group-hover:bg-sky-500/12 group-hover:text-sky-600 dark:group-hover:text-sky-200",
  },
  {
    bar: "bg-gradient-to-b from-pink-400 via-rose-300 to-pink-300/60",
    hairline: "from-pink-400/70 via-rose-300/50 to-transparent",
    ring: "border-pink-200/80 shadow-pink-400/20 dark:border-pink-300/30",
    tag: "border-pink-300/45 bg-pink-500/12 text-pink-700 dark:border-pink-300/30 dark:text-pink-200",
    hoverBorder: "hover:border-pink-400/65 dark:hover:border-pink-300/50",
    hoverGlow: "hover:shadow-[0_20px_42px_-16px_rgba(244,114,182,0.28)]",
    hoverTitle: "group-hover:text-pink-600 dark:group-hover:text-pink-300",
    visit: "group-hover:border-pink-400/60 group-hover:bg-pink-500/12 group-hover:text-pink-600 dark:group-hover:text-pink-200",
  },
  {
    bar: "bg-gradient-to-b from-indigo-400 via-violet-300 to-indigo-300/60",
    hairline: "from-indigo-400/70 via-violet-300/50 to-transparent",
    ring: "border-indigo-200/80 shadow-indigo-400/20 dark:border-indigo-300/30",
    tag: "border-indigo-300/45 bg-indigo-500/12 text-indigo-700 dark:border-indigo-300/30 dark:text-indigo-200",
    hoverBorder: "hover:border-indigo-400/65 dark:hover:border-indigo-300/50",
    hoverGlow: "hover:shadow-[0_20px_42px_-16px_rgba(129,140,248,0.30)]",
    hoverTitle: "group-hover:text-indigo-600 dark:group-hover:text-indigo-300",
    visit: "group-hover:border-indigo-400/60 group-hover:bg-indigo-500/12 group-hover:text-indigo-600 dark:group-hover:text-indigo-200",
  },
  {
    bar: "bg-gradient-to-b from-cyan-400 via-teal-300 to-cyan-300/60",
    hairline: "from-cyan-400/70 via-teal-300/50 to-transparent",
    ring: "border-cyan-200/80 shadow-cyan-400/20 dark:border-cyan-300/30",
    tag: "border-cyan-300/45 bg-cyan-500/12 text-cyan-700 dark:border-cyan-300/30 dark:text-cyan-200",
    hoverBorder: "hover:border-cyan-400/65 dark:hover:border-cyan-300/50",
    hoverGlow: "hover:shadow-[0_20px_42px_-16px_rgba(34,211,238,0.28)]",
    hoverTitle: "group-hover:text-cyan-600 dark:group-hover:text-cyan-300",
    visit: "group-hover:border-cyan-400/60 group-hover:bg-cyan-500/12 group-hover:text-cyan-600 dark:group-hover:text-cyan-200",
  },
];

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, "");
  } catch {
    return rawUrl.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0] || "";
  }
}

export function SiteExchangeCard() {
  const [copied, setCopied] = useState(false);

  const avatarUrl = `${canonicalSiteUrl}${siteConfig.author.avatar}`;
  const siteCardText = [
    `名称：${siteConfig.name}`,
    `链接：${canonicalSiteUrl}`,
    `头像：${avatarUrl}`,
    `简介：${siteConfig.tagline}`,
  ].join("\n");

  const copySiteInfo = async () => {
    try {
      await navigator.clipboard.writeText(siteCardText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <section className="space-y-5">
      <CinemaSceneDivider
        cut="CUT 03"
        title="SITE CARD"
        meta="ONE-CLICK COPY · MAKICAT.CN"
        heading="交换友链名片"
        subtitle="复制本站名片信息，在上方按友链格式提交你的站点即可申请互换"
      />

      <div className="ice-glass relative overflow-hidden rounded-3xl p-6 sm:p-7">
        {/* Top Pastel Ice-to-Sakura Hairline Ribbon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--fg-primary)]">
              <HeartHandshake className="h-5 w-5 text-sky-500" />
              <span>欢迎交换友链 · 本站名片信息</span>
            </h3>
            <p className="mt-1 text-xs text-[var(--fg-secondary)]">
              如果你也有自己的二次元博客或技术小站，欢迎在上方「申请加入友链」填写你的站点信息，审核通过后就会直接上架冰晶友链墙！
            </p>
          </div>

          <button
            type="button"
            onClick={copySiteInfo}
            className="ice-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>已复制本站名片</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>一键复制本站信息</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-sky-300/35 bg-white/50 p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:p-5 dark:border-sky-200/18 dark:bg-slate-900/50">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white/85 shadow-md shadow-sky-400/20 dark:border-sky-300/35">
            <img
              src={siteConfig.author.avatar}
              alt={siteConfig.name}
              className="h-full w-full object-cover"
            />
          </div>

          <dl className="min-w-0 flex-1 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <dt className="w-9 shrink-0 font-bold text-sky-700 dark:text-sky-300">
                名称
              </dt>
              <dd className="font-semibold text-[var(--fg-primary)]">
                {siteConfig.name}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <dt className="w-9 shrink-0 font-bold text-sky-700 dark:text-sky-300">
                链接
              </dt>
              <dd className="select-all break-all font-mono text-[var(--fg-primary)]">
                {canonicalSiteUrl}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <dt className="w-9 shrink-0 font-bold text-sky-700 dark:text-sky-300">
                头像
              </dt>
              <dd className="select-all break-all font-mono text-[var(--fg-primary)]">
                {avatarUrl}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <dt className="w-9 shrink-0 font-bold text-sky-700 dark:text-sky-300">
                简介
              </dt>
              <dd className="text-[var(--fg-secondary)]">
                {siteConfig.tagline}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
          <span>小提示：在上方按友链格式填写你的站点名称、网址、头像、标签与一句话简介，审核通过后即自动成为冰晶友链</span>
        </div>
      </div>
    </section>
  );
}

export function FriendsBoard({ friends }: { friends: FriendLink[] }) {
  return (
    <section className="space-y-5">
      <CinemaSceneDivider
        cut="CUT 01"
        title="FRIENDS CIRCLE"
        meta={`${friends.length} SITES · SNOWFIELD LINKS`}
        heading="冰晶友链墙"
        subtitle="同频共振的二次元小站与灵感工具站，点击卡片即可启程串门"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {friends.map((friend, idx) => {
          const accent = ACCENT_STYLES[idx % ACCENT_STYLES.length];
          const folio = String(idx + 1).padStart(2, "0");
          const hostname = getHostname(friend.url);

          return (
            <a
              key={friend.id}
              href={friend.url}
              target="_blank"
              rel="noreferrer"
              className={`ice-glass-editorial about-glass-sweep group relative flex items-center gap-4 overflow-hidden rounded-3xl border border-white/65 p-5 pl-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 ${accent.hoverBorder} ${accent.hoverGlow} dark:border-sky-200/18`}
            >
              {/* Soft Blurred Ambient Cover Halo */}
              <img
                src={friend.avatar}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full object-cover opacity-20 blur-2xl transition-opacity duration-500 group-hover:opacity-35"
              />

              {/* Left 3px Pastel Accent Bar */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-4 left-0 w-[3px] rounded-r-full ${accent.bar}`}
              />

              {/* Top Subtle Hairline */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r ${accent.hairline}`}
              />

              {/* Avatar Frame */}
              <div
                className={`relative z-10 h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 bg-white/70 shadow-md transition-transform duration-500 group-hover:scale-105 ${accent.ring}`}
              >
                <CrystalImage
                  src={friend.avatar}
                  alt={friend.name}
                  thumbWidth={320}
                  quality={82}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
              </div>

              {/* Right Content */}
              <div className="relative z-10 min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <h2
                      className={`truncate text-base font-extrabold text-[var(--fg-primary)] transition ${accent.hoverTitle}`}
                    >
                      {friend.name}
                    </h2>
                    <span className="shrink-0 font-mono text-[10px] font-semibold tracking-wider text-[var(--fg-muted)]">
                      {folio}
                    </span>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-300/35 bg-white/60 px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)] transition dark:border-sky-200/15 dark:bg-slate-900/55 ${accent.visit}`}
                  >
                    <span>访问</span>
                    <ExternalLink className="h-2.5 w-2.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                  {friend.desc}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${accent.tag}`}
                  >
                    {friend.tag}
                  </span>
                  {hostname && (
                    <span className="truncate font-mono text-[10px] text-[var(--fg-muted)]">
                      {hostname}
                    </span>
                  )}
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
