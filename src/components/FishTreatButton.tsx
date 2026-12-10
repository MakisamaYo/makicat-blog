"use client";

import { useEffect, useState } from "react";

export function FishTreatButton({ slug }: { slug: string }) {
  const key = `fish:${slug}`;
  const [count, setCount] = useState<number | null>(null);
  const [fed, setFed] = useState(false);
  const [popId, setPopId] = useState(0);

  useEffect(() => {
    try {
      if (localStorage.getItem(`yukilog-fed-${slug}`) === "1") setFed(true);
    } catch {
      // ignore
    }
    fetch(`/api/views?key=${encodeURIComponent(key)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: number } | null) => {
        if (typeof d?.count === "number") setCount(d.count);
      })
      .catch(() => {});
  }, [key, slug]);

  const handleFeed = async () => {
    setFed(true);
    setPopId((n) => n + 1);
    setCount((c) => (c ?? 12) + 1);
    try {
      localStorage.setItem(`yukilog-fed-${slug}`, "1");
    } catch {
      // ignore
    }
    try {
      const res = await fetch("/api/views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (res.ok) {
        const d = (await res.json()) as { count?: number };
        if (typeof d.count === "number") setCount(d.count);
      }
    } catch {
      // optimistic UI already applied
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleFeed()}
      className={`relative inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
        fed
          ? "border-pink-400/65 bg-gradient-to-r from-pink-500/18 to-sky-400/16 text-pink-700 shadow-sm shadow-pink-400/25 dark:text-pink-200"
          : "border-pink-300/45 bg-white/50 text-[var(--fg-secondary)] hover:border-pink-400 hover:text-pink-600 dark:bg-slate-900/45 dark:hover:text-pink-300"
      }`}
    >
      {popId > 0 && (
        <span
          key={popId}
          aria-hidden="true"
          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 animate-bounce font-mono text-xs font-bold text-pink-500"
        >
          +1 🐟
        </span>
      )}
      <span aria-hidden="true">🐟</span>
      <span>{fed ? "已投喂小鱼干" : "投喂小鱼干"}</span>
      <span className="font-mono text-xs opacity-80">{count ?? "--"}</span>
    </button>
  );
}
