"use client";

import { useEffect, useState } from "react";
import { Clapperboard } from "lucide-react";

const SCENES = [
  { id: "scene-hero", code: "01", label: "OP" },
  { id: "scene-featured", code: "02", label: "精选" },
  { id: "scene-polaroid", code: "03", label: "拍立得" },
  { id: "scene-exhibition", code: "04", label: "声画" },
  { id: "scene-journal", code: "05", label: "手札" },
] as const;

export function HomeCinemaRail() {
  const [activeId, setActiveId] = useState<string>(SCENES[0].id);
  const [cinemaOn, setCinemaOn] = useState(false);

  useEffect(() => {
    const onState = (e: Event) => {
      const next = (e as CustomEvent<{ active?: boolean }>).detail?.active;
      if (typeof next === "boolean") setCinemaOn(next);
    };
    window.addEventListener("yukilog:cinema-scope-state", onState);
    return () => window.removeEventListener("yukilog:cinema-scope-state", onState);
  }, []);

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
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new Event("yukilog:toggle-cinema-scope"))
          }
          title={cinemaOn ? "退出 2.39:1 剧场放映模式" : "开启 2.39:1 剧场放映模式"}
          aria-label="切换 2.39:1 剧场放映模式"
          className={`mb-0.5 flex items-center gap-1 rounded-xl border px-1.5 py-1 font-mono text-[9px] font-bold tracking-wider transition ${
            cinemaOn
              ? "border-slate-900 bg-slate-900 text-sky-200 dark:border-sky-300 dark:bg-sky-300/25 dark:text-sky-100"
              : "border-sky-300/40 bg-white/55 text-sky-700 hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/50 dark:text-sky-300"
          }`}
        >
          <Clapperboard className="h-3 w-3 shrink-0" />
          <span className="hidden group-hover/rail:inline 2xl:inline">2.39</span>
        </button>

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
