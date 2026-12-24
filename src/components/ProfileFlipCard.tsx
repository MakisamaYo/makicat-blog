"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Gamepad2,
  MapPin,
  RotateCw,
} from "lucide-react";
import type { GameUidEntry } from "@/lib/site-settings";
import { InteractiveAvatar } from "./InteractiveAvatar";
import { BilibiliTvIcon } from "./BilibiliTvIcon";

interface ProfileFlipCardProps {
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorLocation: string;
  authorBio: string;
  bilibiliUrl: string;
  stats: {
    postCount: number;
    momentCount: number;
    acgCount: number;
    totalWords: number;
  };
  gameUids: GameUidEntry[];
  variant?: "default" | "theater";
}

/**
 * 3D Flippable Acrylic Collector's Profile Pass
 * - Front: Calm Japanese editorial profile & hairline 4-column stats ledger
 * - Back: Frosted acrylic identity pass with one-click copyable Game UIDs
 *   (directly synced from Admin settings) and Bilibili quick jump
 */
export function ProfileFlipCard({
  authorName,
  authorHandle,
  authorRole,
  authorLocation,
  authorBio,
  bilibiliUrl,
  stats,
  gameUids,
  variant = "default",
}: ProfileFlipCardProps) {
  const isTheater = variant === "theater";
  const [flipped, setFlipped] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);
  const [animAngle, setAnimAngle] = useState<0 | 180>(0);
  const [enableTransition, setEnableTransition] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const flipTimerRef = useRef<number | null>(null);
  const raf1Ref = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (raf1Ref.current !== null) window.cancelAnimationFrame(raf1Ref.current);
      if (raf2Ref.current !== null) window.cancelAnimationFrame(raf2Ref.current);
    };
  }, []);

  const triggerFlip = (nextFlipped: boolean) => {
    if (isFlipping || nextFlipped === flipped) return;

    if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
    if (raf1Ref.current !== null) window.cancelAnimationFrame(raf1Ref.current);
    if (raf2Ref.current !== null) window.cancelAnimationFrame(raf2Ref.current);

    const startAngle: 0 | 180 = flipped ? 180 : 0;
    const endAngle: 0 | 180 = nextFlipped ? 180 : 0;

    setEnableTransition(false);
    setAnimAngle(startAngle);
    setIsFlipping(true);

    raf1Ref.current = window.requestAnimationFrame(() => {
      raf2Ref.current = window.requestAnimationFrame(() => {
        setEnableTransition(true);
        setAnimAngle(endAngle);
      });
    });

    flipTimerRef.current = window.setTimeout(() => {
      setFlipped(nextFlipped);
      setIsFlipping(false);
      setEnableTransition(false);
      flipTimerRef.current = null;
    }, 740);
  };

  const handleCopyUid = async (entry: GameUidEntry) => {
    try {
      await navigator.clipboard.writeText(entry.uid);
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === entry.id ? null : curr));
      }, 1600);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement("textarea");
      ta.value = entry.uid;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopiedId(entry.id);
        window.setTimeout(() => {
          setCopiedId((curr) => (curr === entry.id ? null : curr));
        }, 1600);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  // Solid-porcelain face styling used ONLY during the 700ms 3D spin so Chromium
  // never creates an unclipped rectangular backdrop-filter RenderPass inside preserve-3d.
  const spinningSurfaceClass = isTheater
    ? "border border-white/35 bg-sky-50/65 shadow-[0_18px_40px_-16px_rgba(12,74,110,0.22)] dark:border-sky-200/18 dark:bg-[#0a1730]/78"
    : "border border-white/85 bg-white/88 shadow-[var(--glass-shadow-editorial)] dark:border-sky-200/20 dark:bg-[#0a1730]/88";

  const restingSurfaceClass = isTheater
    ? "bg-transparent border-0 shadow-none"
    : "ice-glass-editorial";

  const frontPad = isTheater ? "p-5" : "p-6";
  const backPad = isTheater ? "p-5" : "p-5 sm:p-6";

  const frontFaceClass = isFlipping
    ? `${spinningSurfaceClass} relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl ${frontPad} [backface-visibility:hidden]`
    : !flipped
      ? `${restingSurfaceClass} relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl ${frontPad}`
      : `pointer-events-none invisible opacity-0 relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl ${frontPad}`;

  const backFaceClass = isFlipping
    ? `${spinningSurfaceClass} relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl ${backPad} [backface-visibility:hidden] [transform:rotateY(180deg)]`
    : flipped
      ? `${restingSurfaceClass} relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl ${backPad}`
      : `pointer-events-none invisible opacity-0 relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl ${backPad}`;

  return (
    <div className={isFlipping ? "[perspective:1200px]" : ""}>
      <div
        className={`grid ${
          isFlipping
            ? `[transform-style:preserve-3d] ${
                enableTransition
                  ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  : ""
              }`
            : ""
        }`}
        style={
          isFlipping
            ? { transform: `rotateY(${animAngle}deg)` }
            : undefined
        }
      >
        {/* ==================== FRONT FACE ==================== */}
        <div
          aria-hidden={!isFlipping && flipped}
          className={frontFaceClass}
        >
          {!isTheater && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
              <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-sky-400/22 blur-2xl" />
            </div>
          )}

          {/* Subtle Tactile Flip Trigger */}
          <button
            type="button"
            onClick={() => triggerFlip(true)}
            aria-label="翻面查看游戏 UID 亚克力通行证"
            title="翻面查看游戏 UID 名片"
            className={`group/flip absolute right-4 top-4 z-20 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider transition duration-200 active:scale-95 ${
              isTheater
                ? "border-white/38 bg-white/24 text-sky-900 backdrop-blur-sm hover:border-white/65 hover:bg-white/48 dark:border-sky-200/20 dark:bg-slate-900/35 dark:text-sky-200 dark:hover:bg-slate-900/60"
                : "border-sky-900/10 bg-white/60 text-sky-700 hover:border-sky-400/70 hover:bg-white/90 dark:border-sky-200/18 dark:bg-slate-900/55 dark:text-sky-200 dark:hover:bg-slate-900/85"
            }`}
          >
            <Gamepad2 className="h-3 w-3 text-sky-500" />
            <span>UID</span>
            <RotateCw className="h-2.5 w-2.5 opacity-70 transition-transform duration-300 group-hover/flip:rotate-90" />
          </button>

          <div>
            <div className="flex items-center gap-4 pr-14">
              <InteractiveAvatar size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    className={`text-xl font-semibold ${
                      isTheater
                        ? "text-slate-900 drop-shadow-[0_1px_8px_rgba(255,255,255,0.6)] dark:text-white dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.75)]"
                        : "text-[var(--fg-primary)]"
                    }`}
                  >
                    {authorName}
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-xs font-medium ${
                      isTheater
                        ? "border border-sky-400/25 bg-sky-500/15 text-sky-900 dark:border-sky-300/20 dark:bg-sky-400/15 dark:text-sky-200"
                        : "bg-sky-500/15 text-sky-600 dark:text-sky-300"
                    }`}
                  >
                    {authorHandle}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <a
                    href={bilibiliUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="访问真纪Makiovo的哔哩哔哩个人空间"
                    title="哔哩哔哩 · 真纪Makiovo 的个人空间"
                    className={`group/bili inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_4px_14px_-4px_rgba(251,114,153,0.45)] active:scale-[0.97] ${
                      isTheater
                        ? "border-[#fb7299]/40 bg-white/58 text-[#c92a5d] shadow-[0_2px_10px_-4px_rgba(251,114,153,0.28)] hover:border-[#fb7299]/75 hover:bg-white/78 dark:border-pink-400/35 dark:bg-pink-500/18 dark:text-pink-200 dark:hover:bg-pink-500/28"
                        : "border-[#fb7299]/35 bg-[#fb7299]/10 text-[#fb7299] hover:border-[#fb7299]/70 hover:bg-[#fb7299]/18 dark:border-pink-400/35 dark:bg-pink-500/15 dark:text-pink-300 dark:hover:bg-pink-500/25"
                    }`}
                  >
                    <BilibiliTvIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover/bili:scale-110" />
                    <span>Bilibili · 真纪Makiovo</span>
                  </a>
                </div>
                <p
                  className={`mt-1.5 text-xs font-semibold ${
                    isTheater
                      ? "text-sky-900 dark:text-sky-300"
                      : "text-sky-600 dark:text-sky-300"
                  }`}
                >
                  {authorRole}
                </p>
                <p
                  className={`mt-1 flex items-center gap-1 text-xs ${
                    isTheater
                      ? "text-slate-800/85 dark:text-sky-100/78"
                      : "text-[var(--fg-muted)]"
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{authorLocation}</span>
                </p>
              </div>
            </div>

            <p
              className={`mt-4 text-pretty text-sm leading-relaxed ${
                isTheater
                  ? "text-slate-900/92 drop-shadow-[0_1px_8px_rgba(255,255,255,0.55)] dark:text-sky-50/92 dark:drop-shadow-[0_1px_10px_rgba(2,8,23,0.72)]"
                  : "text-[var(--fg-secondary)]"
              }`}
            >
              {authorBio}
            </p>
          </div>

          {/* Editorial Hairline Stats Ledger */}
          <div
            className={`mt-5 grid grid-cols-4 divide-x border-t pt-4 ${
              isTheater
                ? "divide-white/30 border-white/30 dark:divide-sky-200/14 dark:border-sky-200/14"
                : "divide-sky-900/10 border-sky-900/10 dark:divide-sky-200/12 dark:border-sky-200/12"
            }`}
          >
            {[
              { label: "文章", value: stats.postCount, href: "/posts" },
              { label: "瞬间", value: stats.momentCount, href: "/moments" },
              { label: "ACG", value: stats.acgCount, href: "/acg" },
              {
                label: "千字",
                value: (stats.totalWords / 1000).toFixed(1),
                href: "/archive",
              },
            ].map((s) => (
              <Link
                key={s.label}
                href={s.href}
                className="group py-0.5 text-center transition duration-200 hover:text-sky-600 dark:hover:text-sky-300"
              >
                <div
                  className={`font-mono text-lg font-semibold tracking-tight transition-transform duration-200 group-hover:-translate-y-0.5 ${
                    isTheater
                      ? "text-sky-900 drop-shadow-[0_1px_8px_rgba(255,255,255,0.55)] dark:text-sky-200"
                      : "text-sky-700 dark:text-sky-300"
                  }`}
                >
                  {s.value}
                </div>
                <div
                  className={`mt-0.5 text-[11px] font-medium ${
                    isTheater
                      ? "text-slate-800/85 dark:text-sky-100/78"
                      : "text-[var(--fg-muted)]"
                  }`}
                >
                  {s.label}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ==================== BACK FACE: ACRYLIC GAME UID PASS ==================== */}
        <div
          aria-hidden={!isFlipping && !flipped}
          className={backFaceClass}
        >
          {/* Subtle Pearlescent Acrylic Foil Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl"
            style={{
              background: isTheater
                ? "linear-gradient(128deg, rgba(255,255,255,0.14) 0%, rgba(125,211,252,0.08) 38%, rgba(249,168,212,0.08) 72%, rgba(255,255,255,0.10) 100%)"
                : "linear-gradient(128deg, rgba(255,255,255,0.34) 0%, rgba(125,211,252,0.12) 38%, rgba(249,168,212,0.12) 72%, rgba(255,255,255,0.22) 100%)",
            }}
          />

          {/* Pass Header */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-sm">
                <Gamepad2 className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className={`font-mono text-[10px] font-bold tracking-[0.18em] ${isTheater ? "text-sky-900 dark:text-cyan-300" : "text-sky-700 dark:text-cyan-300"}`}>
                  MAKI PASS // GAME UID
                </p>
                <p className={`text-[11px] ${isTheater ? "text-slate-800/85 dark:text-sky-100/78" : "text-[var(--fg-muted)]"}`}>
                  点击任意卡片一键复制好友位 UID
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => triggerFlip(false)}
              aria-label="翻回个人资料正面"
              className={`group/back inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition active:scale-95 ${
                isTheater
                  ? "border-white/38 bg-white/24 text-sky-900 backdrop-blur-sm hover:border-white/65 hover:bg-white/48 dark:border-sky-200/20 dark:bg-slate-900/35 dark:text-sky-200 dark:hover:bg-slate-900/60"
                  : "border-sky-900/12 bg-white/65 text-sky-700 hover:border-sky-400 hover:bg-white/95 dark:border-sky-200/20 dark:bg-slate-900/60 dark:text-sky-200"
              }`}
            >
              <span>正面</span>
              <RotateCw className="h-2.5 w-2.5 transition-transform duration-300 group-hover/back:-rotate-90" />
            </button>
          </div>

          {/* 2x2 Compact Copyable Game UID Grid */}
          <div className="relative z-10 my-3.5 grid grid-cols-2 gap-2">
            {gameUids.slice(0, 4).map((entry) => {
              const isCopied = copiedId === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => void handleCopyUid(entry)}
                  className={`group/uid flex flex-col justify-between rounded-2xl border px-3 py-2.5 text-left transition duration-200 active:scale-[0.98] ${
                    isCopied
                      ? "border-emerald-400/70 bg-emerald-500/12"
                      : isTheater
                        ? "border-white/30 bg-white/22 hover:border-sky-400/60 hover:bg-white/42 dark:border-sky-200/14 dark:bg-slate-900/35 dark:hover:bg-slate-900/60"
                        : "border-sky-900/10 bg-white/55 hover:border-sky-400/70 hover:bg-white/85 dark:border-sky-200/14 dark:bg-slate-900/45 dark:hover:bg-slate-900/75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`truncate text-xs font-bold ${isTheater ? "text-slate-900 dark:text-white" : "text-[var(--fg-primary)]"}`}>
                      {entry.game}
                    </span>
                    <span className={`shrink-0 text-[10px] ${isTheater ? "text-slate-700/80 dark:text-sky-100/70" : "text-[var(--fg-muted)]"}`}>
                      {isCopied ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-300">
                          <Check className="h-3 w-3" />
                          已复制
                        </span>
                      ) : (
                        <Copy className="h-3 w-3 opacity-55 transition group-hover/uid:text-sky-500 group-hover/uid:opacity-100" />
                      )}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-1">
                    <span className={`truncate font-mono text-[11px] font-semibold tracking-tight ${isTheater ? "text-sky-900 dark:text-sky-200" : "text-sky-700 dark:text-sky-300"}`}>
                      {entry.uid}
                    </span>
                    <span className={`shrink-0 text-[9px] ${isTheater ? "text-slate-800/80 dark:text-sky-100/75" : "text-[var(--fg-muted)]"}`}>
                      {entry.server}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pass Footer */}
          <div
            className={`relative z-10 flex items-center justify-between border-t pt-3 text-[11px] ${
              isTheater
                ? "border-white/30 dark:border-sky-200/14"
                : "border-sky-900/10 dark:border-sky-200/12"
            }`}
          >
            <a
              href={bilibiliUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 font-semibold transition hover:opacity-80 ${
                isTheater
                  ? "rounded-full bg-white/48 px-2 py-0.5 text-[#c92a5d] hover:bg-white/72 dark:bg-pink-500/14 dark:text-pink-200 dark:hover:bg-pink-500/24"
                  : "text-[#fb7299] dark:text-pink-300"
              }`}
            >
              <BilibiliTvIcon className="h-3.5 w-3.5" />
              <span>Bilibili 空间</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <Link
              href="/about"
              className={`inline-flex items-center gap-1 font-semibold transition hover:text-sky-500 ${
                isTheater
                  ? "text-sky-900 dark:text-sky-200"
                  : "text-sky-700 dark:text-sky-200"
              }`}
            >
              <span>完整名片</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
