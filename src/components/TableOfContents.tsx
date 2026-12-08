"use client";

import { useEffect, useState } from "react";
import { ListTree } from "lucide-react";
import type { TocHeading } from "@/lib/content";

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || "");

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0.1 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <aside className="ice-glass sticky top-24 rounded-3xl p-5">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
        <ListTree className="h-4 w-4" />
        <span>冰晶目录</span>
      </div>
      <nav aria-label="文章目录" className="space-y-1.5">
        {headings.map((h) => {
          const isActive = activeId === h.id;
          return (
            <a
              key={h.id}
              href={`#${h.id}`}
              className={`block rounded-xl py-1.5 pr-2 text-xs leading-snug transition ${
                h.level === 3 ? "pl-5" : "pl-2.5"
              } ${
                isActive
                  ? "bg-sky-500/18 font-semibold text-sky-700 dark:text-sky-200"
                  : "text-[var(--fg-secondary)] hover:bg-sky-500/10 hover:text-[var(--fg-primary)]"
              }`}
            >
              {h.text}
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
