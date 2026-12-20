"use client";

import { useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import type { GameUidEntry } from "@/lib/site-settings";
import { getOptimizedImageUrl } from "@/lib/media";
import { CrystalImage } from "./CrystalImage";
import { CinemaSceneDivider } from "./CinemaSceneDivider";

const ACCENT_MAP: Record<
  string,
  { ring: string; badge: string; btn: string; bar: string }
> = {
  sky: {
    ring: "hover:border-sky-400/75",
    badge: "bg-sky-500/15 text-sky-700 dark:text-sky-200",
    btn: "from-sky-400 to-cyan-400 shadow-sky-400/35",
    bar: "from-sky-400 via-cyan-300 to-indigo-300",
  },
  indigo: {
    ring: "hover:border-indigo-400/75",
    badge: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-200",
    btn: "from-indigo-400 to-sky-400 shadow-indigo-400/35",
    bar: "from-indigo-400 via-sky-300 to-pink-300",
  },
  pink: {
    ring: "hover:border-pink-400/75",
    badge: "bg-pink-500/15 text-pink-700 dark:text-pink-200",
    btn: "from-pink-400 to-sky-400 shadow-pink-400/35",
    bar: "from-pink-400 via-rose-300 to-sky-300",
  },
  cyan: {
    ring: "hover:border-cyan-400/75",
    badge: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-200",
    btn: "from-cyan-400 to-teal-400 shadow-cyan-400/35",
    bar: "from-cyan-400 via-sky-300 to-teal-300",
  },
};

export function GameUidCards({ uids }: { uids: GameUidEntry[] }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleCopy = async (card: GameUidEntry) => {
    try {
      await navigator.clipboard.writeText(card.uid);
    } catch {
      const input = document.createElement("input");
      input.value = card.uid;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopiedId(card.id);
    showToast(`已复制「${card.game}」UID：${card.uid} 🐾`);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === card.id ? null : prev));
    }, 1800);
  };

  return (
    <section id="uid-cards" className="scroll-mt-24 space-y-4">
      <CinemaSceneDivider
        cut="CUT 02"
        title="PLAYER PASS"
        meta={`${uids.length} GAMES · ONE-CLICK COPY`}
        heading="二次元玩家名片"
        subtitle="好友位 UID · 点击即复制"
      />

      {/* Cute Copy Toast */}
      {toast && (
        <div className="ice-glass-strong inline-flex items-center gap-2 rounded-full border border-pink-300/50 px-4 py-1.5 text-xs font-semibold text-sky-700 shadow-md dark:text-sky-200">
          <Sparkles className="h-3.5 w-3.5 text-pink-400" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {uids.map((card) => {
          const style = ACCENT_MAP[card.accent] || ACCENT_MAP.sky;
          const isCopied = copiedId === card.id;

          return (
            <div
              key={card.id}
              className={`ice-glass about-glass-sweep group relative overflow-hidden rounded-[1.75rem] border border-white/60 p-4 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 ${style.ring} dark:border-sky-300/25`}
            >
              {/* Pastel Top Accent Ribbon */}
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${style.bar}`}
              />

              {/* Soft Ambient Cover-Art Tint Halo */}
              <img
                src={getOptimizedImageUrl(card.cover, 160, 60)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute -left-6 top-0 h-full w-44 object-cover opacity-[0.16] blur-2xl dark:opacity-[0.22]"
              />

              {/* Balanced 2-Column Horizontal Collectible Pass */}
              <div className="relative z-10 flex items-stretch gap-4 pt-1.5">
                {/* Left Full-Height Framed Game Cover */}
                <div className="relative h-[96px] w-[112px] shrink-0 overflow-hidden rounded-2xl border-2 border-white/85 shadow-md sm:h-[104px] sm:w-[126px] dark:border-sky-300/35">
                  <CrystalImage
                    src={card.cover}
                    alt={card.game}
                    thumbWidth={320}
                    quality={82}
                    zoomable
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                {/* Right Tightly Stacked Info + Action */}
                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-base font-extrabold text-[var(--fg-primary)]">
                        {card.game}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${style.badge}`}
                      >
                        {card.server}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                      {card.note}
                    </p>
                  </div>

                  {/* Inline UID Pill + Vibrant Copy Action */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 rounded-xl border border-sky-300/40 bg-white/65 px-3 py-1.5 dark:border-sky-200/18 dark:bg-slate-950/50">
                      <span className="text-[10px] font-bold text-sky-600 dark:text-sky-300">
                        UID
                      </span>
                      <span className="select-all truncate font-mono text-xs font-extrabold tracking-wider text-[var(--fg-primary)]">
                        {card.uid}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy(card)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r px-3 py-1.5 text-[11px] font-bold text-white shadow-md transition duration-200 hover:scale-[1.03] active:scale-95 ${style.btn}`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>已复制 🐾</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>复制 UID</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
