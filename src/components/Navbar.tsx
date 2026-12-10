"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  Camera,
  Droplets,
  HeartHandshake,
  Home,
  Menu,
  Moon,
  Music2,
  Search,
  Snowflake,
  Sparkles,
  Sun,
  Tv,
  User,
  X,
} from "lucide-react";
import { useYukiTheme } from "./ThemeProvider";
import { SearchModal } from "./SearchModal";

const NAV_ITEMS = [
  { href: "/", label: "雪境", icon: Home },
  { href: "/posts", label: "文章", icon: BookOpen },
  { href: "/moments", label: "碎碎念", icon: Sparkles },
  { href: "/gallery", label: "相册", icon: Camera },
  { href: "/music", label: "音乐", icon: Music2 },
  { href: "/acg", label: "二次元", icon: Tv },
  { href: "/friends", label: "友链", icon: HeartHandshake },
  { href: "/archive", label: "归档", icon: CalendarClock },
  { href: "/about", label: "关于", icon: User },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, snowLevel, cycleSnowLevel } = useYukiTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const snowTooltip =
    snowLevel === "gentle"
      ? "飘雪：轻雪（点击切暴雪）"
      : snowLevel === "blizzard"
        ? "飘雪：初雪纷飞（点击关闭）"
        : "飘雪：已静止（点击开启）";

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 pt-3">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="ice-glass-strong flex h-14 items-center justify-between rounded-2xl px-3 sm:px-5">
          {/* Brand Logo */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-cyan-400 to-indigo-500 text-white shadow-md shadow-sky-400/35">
              <Snowflake className="h-4 w-4 transition-transform duration-700 group-hover:rotate-180" />
            </span>
            <div className="flex h-8 flex-col justify-between py-[1px]">
              <span className="bg-gradient-to-r from-sky-600 via-cyan-500 to-indigo-500 bg-clip-text text-[15px] font-extrabold leading-none tracking-tight text-transparent dark:from-sky-200 dark:via-cyan-200 dark:to-indigo-300">
                Maki Cat
              </span>
              <span
                className="block w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 bg-clip-text text-[10px] font-semibold leading-none text-transparent dark:from-sky-300 dark:via-cyan-300 dark:to-indigo-300"
                style={{ textAlign: "justify", textAlignLast: "justify" }}
              >
                の 小 破 站
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-0.5 lg:flex lg:gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-[13px] font-medium transition xl:gap-1.5 xl:px-2.5 xl:text-sm ${
                    active
                      ? "bg-sky-500/18 text-sky-700 shadow-inner dark:bg-sky-400/20 dark:text-sky-200"
                      : "text-[var(--fg-secondary)] hover:bg-white/45 hover:text-[var(--fg-primary)] dark:hover:bg-sky-300/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Action Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="全局搜索"
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-300/35 bg-white/45 px-2.5 py-1.5 text-xs text-[var(--fg-secondary)] transition hover:border-sky-400/70 hover:text-[var(--fg-primary)] dark:bg-slate-900/40"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-sky-500" />
              <span className="hidden whitespace-nowrap xl:inline">搜索</span>
              <kbd className="hidden rounded bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] text-sky-700 dark:text-sky-300 sm:inline">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("yukilog:replay-entrance"))}
              title="重播冰雪加载动画"
              aria-label="重播冰雪加载动画"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/40 bg-white/45 text-cyan-600 transition hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/40 dark:text-cyan-300"
            >
              <Sparkles className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event("yukilog:toggle-frost-window"))
              }
              title="开启冬日哈气画窗（在起雾玻璃上涂鸦并保存明信片）"
              aria-label="开启冬日哈气画窗"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/40 bg-white/45 text-sky-600 transition hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/40 dark:text-sky-300"
            >
              <Droplets className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={cycleSnowLevel}
              title={snowTooltip}
              aria-label={snowTooltip}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                snowLevel === "off"
                  ? "border-transparent text-[var(--fg-muted)] hover:bg-white/40 dark:hover:bg-sky-300/10"
                  : snowLevel === "blizzard"
                    ? "border-sky-400/60 bg-sky-400/20 text-sky-600 dark:text-sky-200"
                    : "border-sky-300/40 bg-white/40 text-sky-500 dark:bg-slate-900/40 dark:text-sky-300"
              }`}
            >
              <Snowflake
                className={`h-4 w-4 ${
                  snowLevel === "blizzard" ? "animate-spin-slow" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "light" ? "切换至极光雪夜" : "切换至冰晶水昼"}
              aria-label="切换主题"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/40 bg-white/45 text-sky-600 transition hover:border-sky-400 hover:bg-sky-500/15 dark:bg-slate-900/40 dark:text-sky-300"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="展开导航菜单"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/40 bg-white/45 text-[var(--fg-primary)] lg:hidden dark:bg-slate-900/40"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Glass Drawer */}
        {mobileOpen && (
          <div className="ice-glass-strong mt-2 rounded-2xl p-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-sky-500/20 text-sky-700 dark:text-sky-200"
                        : "text-[var(--fg-secondary)] hover:bg-white/40 dark:hover:bg-sky-300/10"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
        </div>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
