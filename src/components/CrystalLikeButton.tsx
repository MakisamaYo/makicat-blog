"use client";

import { useEffect, useState } from "react";
import { Snowflake } from "lucide-react";

export function CrystalLikeButton({
  itemKey,
  initialCount = 0,
  compact = false,
}: {
  itemKey: string;
  initialCount?: number;
  compact?: boolean;
}) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(false);
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(`yukilog-liked-${itemKey}`);
    if (saved === "1") setLiked(true);

    if (initialCount === 0) {
      fetch(`/api/likes?key=${encodeURIComponent(itemKey)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { count?: number } | null) => {
          if (d?.count !== undefined) setCount(d.count);
        })
        .catch(() => {});
    }
  }, [itemKey, initialCount]);

  const handleLike = async () => {
    if (liked) return;
    setLiked(true);
    setBurst(true);
    setCount((c) => c + 1);
    localStorage.setItem(`yukilog-liked-${itemKey}`, "1");
    setTimeout(() => setBurst(false), 650);

    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: itemKey }),
      });
      if (res.ok) {
        const data = (await res.json()) as { count?: number };
        if (typeof data.count === "number") setCount(data.count);
      }
    } catch {
      // optimistic UI already applied
    }
  };

  return (
    <button
      type="button"
      onClick={handleLike}
      className={`relative inline-flex items-center gap-1.5 rounded-full border transition ${
        compact ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm font-medium"
      } ${
        liked
          ? "border-sky-400/70 bg-gradient-to-r from-sky-500/20 to-cyan-400/20 text-sky-700 shadow-sm shadow-sky-400/30 dark:text-sky-200"
          : "border-sky-300/40 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/40 dark:hover:text-sky-300"
      }`}
    >
      <Snowflake
        className={`${compact ? "h-3.5 w-3.5" : "h-4 w-4"} transition-transform duration-500 ${
          burst ? "scale-150 rotate-180 text-sky-400" : liked ? "text-sky-500" : ""
        }`}
      />
      <span>{liked ? "已凝结冰晶" : compact ? "冰晶" : "送一片雪花"}</span>
      <span className="font-mono text-xs opacity-80">{count}</span>
    </button>
  );
}
