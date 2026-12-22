"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, HeartHandshake, Sparkles } from "lucide-react";
import type { FriendLink } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";
import { CrystalImage } from "./CrystalImage";

const PUBLIC_SITE_URL = "https://makicat.cn";
const canonicalSiteUrl =
  siteConfig.url &&
  !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(siteConfig.url)
    ? siteConfig.url.replace(/\/+$/, "")
    : PUBLIC_SITE_URL;

export function FriendsBoard({ friends }: { friends: FriendLink[] }) {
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
    <div className="space-y-8">
      {/* Friends Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-2">
        {friends.map((friend) => (
          <a
            key={friend.id}
            href={friend.url}
            target="_blank"
            rel="noreferrer"
            className="ice-glass-interactive group flex items-center gap-4 rounded-3xl p-5"
          >
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white/80 shadow-md shadow-sky-400/25 dark:border-sky-300/40">
              <CrystalImage
                src={friend.avatar}
                alt={friend.name}
                thumbWidth={320}
                quality={82}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-base font-bold text-[var(--fg-primary)] transition group-hover:text-sky-600 dark:group-hover:text-sky-300">
                  {friend.name}
                </h2>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-500" />
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                {friend.desc}
              </p>
              <div className="mt-2">
                <span className="ice-pill inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-200">
                  ❄ {friend.tag}
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>

      {/* Exchange Friend Link Info Card */}
      <section className="ice-glass relative overflow-hidden rounded-3xl p-6 sm:p-7">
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
              如果你也有自己的二次元博客或技术小站，欢迎在下方雪境留言贴纸墙留下你的站点信息，审核通过后就会挂上冰晶友链墙！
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
          <span>小提示：在下方雪境留言贴纸墙留下你的站点名称、网址、头像与一句话简介即可申请互换友链</span>
        </div>
      </section>
    </div>
  );
}
