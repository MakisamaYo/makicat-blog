"use client";

import { useEffect, useState } from "react";

const SCENES = [
  { id: "scene-hero", code: "01", label: "OP" },
  { id: "scene-featured", code: "02", label: "精选" },
  { id: "scene-polaroid", code: "03", label: "拍立得" },
  { id: "scene-exhibition", code: "04", label: "声画" },
  { id: "scene-journal", code: "05", label: "文章" },
  { id: "scene-visitors", code: "06", label: "访客" },
] as const;

export function HomeCinemaRail() {
  const [activeId, setActiveId] = useState<string>(SCENES[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-18% 0px -58% 0px", threshold: 0.05 }
    );

    SCENES.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
  };

  return (
    <aside
      aria-label="主页剧场版分镜导航标尺"
      className="pointer-events-none fixed right-2 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex 2xl:right-5"
    >
      <div className="group/rail pointer-events-auto flex flex-col items-end gap-2 rounded-2xl border border-white/45 bg-white/42 px-2 py-2.5 shadow-lg shadow-sky-900/8 backdrop-blur-md transition-all duration-300 dark:border-sky-200/15 dark:bg-slate-950/42 2xl:px-2.5 2xl:py-3">
        {SCENES.map((scene) => {
          const active = activeId === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => jumpTo(scene.id)}
              title={`跳转至 ${scene.code} · ${scene.label}`}
              className="group flex items-center gap-1.5 py-0.5 text-right focus:outline-none 2xl:gap-2"
            >
              <span
                className={`whitespace-nowrap font-mono text-[9px] font-bold tracking-[0.14em] transition-all duration-300 ${
                  active
                    ? "translate-x-0 text-slate-900 opacity-100 dark:text-sky-200"
                    : "translate-x-0.5 text-[var(--fg-muted)] opacity-55 group-hover:translate-x-0 group-hover:opacity-100"
                }`}
              >
                <span>{scene.code}</span>
                <span className="hidden group-hover/rail:inline 2xl:inline">
                  ·{scene.label}
                </span>
              </span>
              <span
                className={`block h-[2px] rounded-full transition-all duration-300 ${
                  active
                    ? "w-3.5 bg-slate-900 shadow-[0_0_8px_rgba(56,189,248,0.7)] dark:bg-sky-300 2xl:w-5"
                    : "w-1.5 bg-slate-900/25 group-hover:w-3 group-hover:bg-sky-500 dark:bg-sky-200/25 2xl:w-2"
                }`}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
