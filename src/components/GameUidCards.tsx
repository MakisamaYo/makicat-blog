"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Gamepad2, Pencil, RotateCcw, Save, Sparkles } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

interface GameUidEntry {
  id: string;
  game: string;
  englishName: string;
  server: string;
  uid: string;
  nickname: string;
  note: string;
  cover: string;
  accent: string;
}

const STORAGE_KEY = "yukilog-custom-game-uids";

const ACCENT_MAP: Record<
  string,
  { ring: string; badge: string; btn: string; bar: string }
> = {
  sky: {
    ring: "hover:border-sky-400/70",
    badge: "bg-sky-500/15 text-sky-700 dark:text-sky-200",
    btn: "from-sky-400 to-cyan-400 shadow-sky-400/35",
    bar: "from-sky-400 via-cyan-300 to-indigo-300",
  },
  indigo: {
    ring: "hover:border-indigo-400/70",
    badge: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-200",
    btn: "from-indigo-400 to-sky-400 shadow-indigo-400/35",
    bar: "from-indigo-400 via-sky-300 to-pink-300",
  },
  pink: {
    ring: "hover:border-pink-400/70",
    badge: "bg-pink-500/15 text-pink-700 dark:text-pink-200",
    btn: "from-pink-400 to-sky-400 shadow-pink-400/35",
    bar: "from-pink-400 via-rose-300 to-sky-300",
  },
  cyan: {
    ring: "hover:border-cyan-400/70",
    badge: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-200",
    btn: "from-cyan-400 to-teal-400 shadow-cyan-400/35",
    bar: "from-cyan-400 via-sky-300 to-teal-300",
  },
};

export function GameUidCards() {
  const defaultList: GameUidEntry[] = siteConfig.gameUids.map((item) => ({
    ...item,
  }));

  const [cards, setCards] = useState<GameUidEntry[]>(defaultList);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Load any user-customized UIDs from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, { uid?: string; server?: string; nickname?: string }>;
      setCards((prev) =>
        prev.map((c) => {
          const patch = saved[c.id];
          if (!patch) return c;
          return {
            ...c,
            uid: patch.uid ?? c.uid,
            server: patch.server ?? c.server,
            nickname: patch.nickname ?? c.nickname,
          };
        })
      );
    } catch {
      // ignore invalid storage
    }
  }, []);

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

  const handleFieldChange = (
    id: string,
    field: "uid" | "server" | "nickname",
    value: string
  ) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleSaveCustom = () => {
    try {
      const payload: Record<string, { uid: string; server: string; nickname: string }> = {};
      for (const c of cards) {
        payload[c.id] = { uid: c.uid, server: c.server, nickname: c.nickname };
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setEditing(false);
      showToast("已保存你的专属游戏 UID 名片 ✨");
    } catch {
      showToast("保存失败，请检查浏览器存储权限");
    }
  };

  const handleReset = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setCards(defaultList);
    setEditing(false);
    showToast("已恢复默认 UID 名片 ❄️");
  };

  return (
    <section id="uid-cards" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
          <Gamepad2 className="h-4 w-4 text-pink-400" />
          <span>🎮 二次元玩家名片 · 好友位 UID</span>
        </h2>

        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button
                type="button"
                onClick={handleSaveCustom}
                className="ice-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5" />
                保存修改
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="ice-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-pink-300/70 dark:text-sky-200"
            >
              <Pencil className="h-3.5 w-3.5 text-pink-400" />
              填写我的真实 UID
            </button>
          )}
        </div>
      </div>

      {/* Cute Copy Toast */}
      {toast && (
        <div className="ice-glass-strong inline-flex items-center gap-2 rounded-full border border-pink-300/50 px-4 py-1.5 text-xs font-semibold text-sky-700 shadow-md dark:text-sky-200">
          <Sparkles className="h-3.5 w-3.5 text-pink-400" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {cards.map((card) => {
          const style = ACCENT_MAP[card.accent] || ACCENT_MAP.sky;
          const isCopied = copiedId === card.id;

          return (
            <div
              key={card.id}
              className={`ice-glass group relative overflow-hidden rounded-[1.85rem] border border-white/55 p-4 transition duration-300 hover:-translate-y-0.5 ${style.ring} dark:border-sky-300/25`}
            >
              {/* Pastel Top Ribbon */}
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${style.bar}`}
              />

              <div className="flex items-start gap-3.5 pt-1">
                {/* Cute Game Cover Sticker */}
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-white/80 shadow-md dark:border-sky-300/45">
                  <img
                    src={card.cover}
                    alt={card.game}
                    data-zoomable="true"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                {/* Game Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <h3 className="truncate text-sm font-extrabold text-[var(--fg-primary)]">
                      {card.game}
                    </h3>
                    {editing ? (
                      <input
                        type="text"
                        value={card.server}
                        onChange={(e) => handleFieldChange(card.id, "server", e.target.value)}
                        aria-label={`${card.game} 区服`}
                        className="w-28 rounded-lg border border-sky-300/60 bg-white/70 px-2 py-0.5 text-[10px] font-semibold text-slate-800 focus:outline-none dark:bg-slate-900/75 dark:text-sky-100"
                      />
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${style.badge}`}
                      >
                        {card.server}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                    {card.note}
                  </p>

                  {/* UID Pill & Copy Action */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 rounded-xl border border-sky-300/35 bg-white/55 px-2.5 py-1 dark:bg-slate-950/45">
                      <span className="text-[10px] font-bold text-sky-600 dark:text-sky-300">
                        UID
                      </span>
                      {editing ? (
                        <input
                          type="text"
                          value={card.uid}
                          onChange={(e) => handleFieldChange(card.id, "uid", e.target.value)}
                          aria-label={`${card.game} UID`}
                          className="w-28 bg-transparent font-mono text-xs font-bold text-[var(--fg-primary)] focus:outline-none"
                        />
                      ) : (
                        <span className="font-mono text-xs font-extrabold tracking-wider text-[var(--fg-primary)]">
                          {card.uid}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy(card)}
                      className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r px-3 py-1.5 text-[11px] font-bold text-white shadow-md transition hover:scale-105 active:scale-95 ${style.btn}`}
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
