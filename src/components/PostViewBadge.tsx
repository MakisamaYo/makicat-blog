"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

export function PostViewBadge({ slug }: { slug: string }) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    const key = `view:${slug}`;
    const sessionKey = `yukilog-viewed-${slug}`;
    let alreadyViewed = false;
    try {
      alreadyViewed = sessionStorage.getItem(sessionKey) === "1";
    } catch {
      // ignore
    }

    if (alreadyViewed) {
      fetch(`/api/views?key=${encodeURIComponent(key)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { count?: number } | null) => {
          if (typeof d?.count === "number") setViews(d.count);
        })
        .catch(() => {});
    } else {
      try {
        sessionStorage.setItem(sessionKey, "1");
      } catch {
        // ignore
      }
      fetch("/api/views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { count?: number } | null) => {
          if (typeof d?.count === "number") setViews(d.count);
        })
        .catch(() => {});
    }
  }, [slug]);

  return (
    <span className="inline-flex items-center gap-1.5 font-mono">
      <Eye className="h-3.5 w-3.5 text-pink-500" />
      <span>{views !== null ? `${views} 次阅读` : "统计中..."}</span>
    </span>
  );
}
