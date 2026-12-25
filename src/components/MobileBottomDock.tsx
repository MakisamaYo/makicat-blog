"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Aperture,
  BookOpen,
  HeartHandshake,
  Home,
  Music2,
  Sparkles,
} from "lucide-react";
import { useBackground } from "./BackgroundProvider";

const DOCK_LINKS = [
  { href: "/", label: "雪境", icon: Home, exact: true },
  { href: "/posts", label: "文章项目", icon: BookOpen, exact: false },
  { href: "/moments", label: "碎碎念", icon: Sparkles, exact: false },
  { href: "/music", label: "音乐", icon: Music2, exact: false },
] as const;

export function MobileBottomDock() {
  const pathname = usePathname();
  const { backgrounds, displayScene, isSwitching, cycleNext } = useBackground();
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [warmed, setWarmed] = useState<Record<string, boolean>>({});
  const warmHref = (href: string) =>
    setWarmed((prev) => (prev[href] ? prev : { ...prev, [href]: true }));

  useEffect(() => {
    const onBgmState = (e: Event) => {
      const detail = (e as CustomEvent<{ playing?: boolean }>).detail;
      if (!detail) return;
      setBgmPlaying(Boolean(detail.playing));
    };
    window.addEventListener("yukilog:bgm-state", onBgmState);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onBgmState);
  }, []);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/studio")) {
    return null;
  }

  return (
    <nav
      aria-label="移动端快捷导航坞"
      className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="ice-glass-strong relative flex w-full max-w-[390px] items-center justify-around rounded-[1.5rem] border border-white/75 px-1.5 py-1.5 shadow-[0_16px_42px_-12px_rgba(14,165,233,0.38)] dark:border-sky-300/25">
        {/* Top crystal specular hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-sky-200/35"
        />

        {DOCK_LINKS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : Boolean(pathname?.startsWith(item.href));
          const isMusic = item.href === "/music";

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={warmed[item.href] ? true : false}
              onTouchStart={() => warmHref(item.href)}
              onMouseEnter={() => warmHref(item.href)}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 transition-all duration-200 active:scale-95 ${
                active
                  ? "bg-gradient-to-b from-white/85 via-sky-50/80 to-sky-100/65 text-sky-700 shadow-[0_4px_14px_-4px_rgba(14,165,233,0.3)] dark:from-sky-400/25 dark:via-cyan-400/18 dark:to-indigo-500/18 dark:text-cyan-100"
                  : "text-[var(--fg-secondary)] hover:bg-white/45 hover:text-[var(--fg-primary)] dark:hover:bg-slate-900/45"
              }`}
            >
              <span className="relative">
                <Icon
                  className={`h-[18px] w-[18px] ${
                    active ? "text-sky-500 dark:text-cyan-300" : "opacity-85"
                  }`}
                />
                {isMusic && bgmPlaying && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1.5 -top-0.5 flex h-2 w-2"
                  >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-gradient-to-r from-sky-400 to-pink-400" />
                  </span>
                )}
              </span>
              <span className="text-[10px] font-semibold leading-none tracking-tight">
                {item.label}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-[3px] left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-pink-400"
                />
              )}
            </Link>
          );
        })}

        {backgrounds.length > 1 ? (
          <button
            type="button"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              cycleNext({
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
              });
            }}
            aria-label={`切换雪境壁纸，当前 ${displayScene.title}`}
            title={`切换雪境壁纸（当前：${displayScene.title}）`}
            className="relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 text-sky-600 transition-all duration-200 hover:bg-white/45 active:scale-95 dark:text-cyan-300 dark:hover:bg-slate-900/45"
          >
            <Aperture
              className={`h-[18px] w-[18px] ${
                isSwitching ? "animate-spin" : ""
              }`}
            />
            <span className="text-[10px] font-semibold leading-none tracking-tight">
              换景
            </span>
          </button>
        ) : (
          <Link
            href="/friends"
            aria-current={pathname?.startsWith("/friends") ? "page" : undefined}
            className={`relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 transition-all duration-200 active:scale-95 ${
              pathname?.startsWith("/friends")
                ? "bg-gradient-to-b from-white/85 via-sky-50/80 to-sky-100/65 text-sky-700 shadow-[0_4px_14px_-4px_rgba(14,165,233,0.3)] dark:from-sky-400/25 dark:via-cyan-400/18 dark:to-indigo-500/18 dark:text-cyan-100"
                : "text-[var(--fg-secondary)] hover:bg-white/45 hover:text-[var(--fg-primary)] dark:hover:bg-slate-900/45"
            }`}
          >
            <HeartHandshake className="h-[18px] w-[18px] opacity-85" />
            <span className="text-[10px] font-semibold leading-none tracking-tight">
              友链
            </span>
          </Link>
        )}
      </div>
    </nav>
  );
}
