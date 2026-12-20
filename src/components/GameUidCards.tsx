"use client";

import { useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import type { GameUidEntry } from "@/lib/site-settings";
import { CrystalImage } from "./CrystalImage";
import { CinemaSceneDivider } from "./CinemaSceneDivider";

const ACCENT_DOT_MAP: Record<string, string> = {
  sky: "bg-sky-500 dark:bg-sky-300",
  indigo: "bg-indigo-500 dark:bg-indigo-300",
  pink: "bg-pink-400 dark:bg-pink-300",
  cyan: "bg-cyan-500 dark:bg-cyan-300",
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
    showToast(`已复制「${card.game}」UID：${card.uid}`);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === card.id ? null : prev));
    }, 1800);
  };

  return (
    <section id="uid-cards" className="scroll-mt-24 space-y-5">
      <CinemaSceneDivider
        cut="CUT 02"
        title="PLAYER PASS"
        meta={`${uids.length} GAMES · ONE-CLICK COPY`}
        heading="二次元玩家名片"
        subtitle="好友位 UID · 点击即复制"
      />

      {toast && (
        <div className="ice-glass-strong inline-flex items-center gap-2 rounded-full border border-sky-300/50 px-4 py-1.5 text-xs font-semibold text-sky-700 shadow-md dark:border-sky-300/30 dark:text-sky-200">
          <Sparkles className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {uids.map((card) => {
          const dotClass = ACCENT_DOT_MAP[card.accent] || ACCENT_DOT_MAP.sky;
          const isCopied = copiedId === card.id;

          return (
            <div
              key={card.id}
              className="ice-glass about-glass-sweep group relative overflow-hidden rounded-3xl p-5 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sky-400/65"
            >
              {/* Top Row: Cover Thumbnail + Game Metadata */}
              <div className="flex items-start gap-4">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/75 shadow-sm dark:border-sky-200/20">
                  <CrystalImage
                    src={card.cover}
                    alt={card.game}
                    thumbWidth={320}
                    quality={82}
                    zoomable
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-base font-bold text-[var(--fg-primary)]">
                      {card.game}
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[var(--fg-muted)]">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${dotClass}`}
                      />
                      <span>{card.server}</span>
                    </span>
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {card.note}
                  </p>
                </div>
              </div>

              {/* Bottom Hairline Footer: Clean Monospace UID + Copy Trigger */}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-sky-900/10 pt-3.5 dark:border-sky-200/12">
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--fg-muted)]">
                    UID
                  </span>
                  <span className="select-all truncate font-mono text-sm font-semibold tracking-wider text-sky-800 dark:text-sky-200">
                    {card.uid}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(card)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition duration-200 active:scale-95 ${
                    isCopied
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-emerald-200"
                      : "border-sky-300/50 bg-white/60 text-sky-700 hover:border-sky-400 hover:bg-sky-500/12 dark:border-sky-200/22 dark:bg-slate-900/50 dark:text-sky-200 dark:hover:border-sky-300/55 dark:hover:bg-sky-400/15"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>复制</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
