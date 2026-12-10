"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  CornerDownLeft,
  Dices,
  Droplets,
  Film,
  Gamepad2,
  Heart,
  Moon,
  Music2,
  Search,
  SkipForward,
  Snowflake,
  Sparkles,
  Sun,
  Ticket,
  Tv,
  X,
} from "lucide-react";
import type { AcgItem, MomentItem, PostMeta } from "@/lib/content";
import { useYukiTheme } from "./ThemeProvider";

interface SearchResult {
  posts: PostMeta[];
  moments: MomentItem[];
  acg: AcgItem[];
}

interface PaletteEntry {
  id: string;
  group: "command" | "post" | "moment" | "acg";
  title: string;
  subtitle: string;
  badge?: string;
  keywords?: string;
  icon: "theme" | "snow" | "bgm" | "next" | "entrance" | "random" | "uid" | "gallery" | "music" | "post" | "moment" | "acg" | "frost" | "ticket" | "ed";
  action: () => void;
}

const RANDOM_ROUTES = ["/", "/posts", "/moments", "/gallery", "/music", "/acg", "/focus", "/friends", "/archive", "/about"];

export function SearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { theme, toggleTheme, snowLevel, cycleSnowLevel } = useYukiTheme();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [results, setResults] = useState<SearchResult>({
    posts: [],
    moments: [],
    acg: [],
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router]
  );

  // Cute anime quick commands
  const quickCommands = useMemo<PaletteEntry[]>(() => {
    const snowDesc =
      snowLevel === "gentle"
        ? "当前：轻雪飘落 → 点击切初雪纷飞"
        : snowLevel === "blizzard"
          ? "当前：初雪纷飞 → 点击暂停飘雪"
          : "当前：已静止 → 点击开启轻雪";

    return [
      {
        id: "cmd-theme",
        group: "command",
        title: theme === "light" ? "切换至「极光雪夜」主题" : "切换至「冰晶水昼」主题",
        subtitle: "一键切换白天梦幻水景 / 夜晚极光雪境",
        badge: theme === "light" ? "夜间模式" : "日间模式",
        keywords: "主题 昼夜 暗黑 亮色 theme dark light 极光 水昼",
        icon: "theme",
        action: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "cmd-bgm-toggle",
        group: "command",
        title: "播放 / 暂停冬日 BGM",
        subtitle: "控制右下角冰晶音乐盒或云端歌单",
        badge: "音乐",
        keywords: "bgm 音乐 播放 暂停 歌单 music play pause",
        icon: "bgm",
        action: () => {
          window.dispatchEvent(new Event("yukilog:bgm-toggle"));
          onClose();
        },
      },
      {
        id: "cmd-bgm-next",
        group: "command",
        title: "切换下一首冬日歌单",
        subtitle: "立刻跳到下一首治愈旋律",
        badge: "切歌",
        keywords: "下一首 切歌 bgm next 音乐",
        icon: "next",
        action: () => {
          window.dispatchEvent(new Event("yukilog:bgm-next"));
          onClose();
        },
      },
      {
        id: "cmd-entrance",
        group: "command",
        title: "重播初雪加载动画",
        subtitle: "随时再次欣赏 Maki Cat 水晶球自动加载动画",
        badge: "动画",
        keywords: "加载 入场 动画 重播 雪花 splash entrance loading",
        icon: "entrance",
        action: () => {
          onClose();
          window.dispatchEvent(new Event("yukilog:replay-entrance"));
        },
      },
      {
        id: "cmd-snow",
        group: "command",
        title: "调节飘雪密度",
        subtitle: snowDesc,
        badge: "飘雪",
        keywords: "雪花 飘雪 暴雪 snow",
        icon: "snow",
        action: () => {
          cycleSnowLevel();
          onClose();
        },
      },
      {
        id: "cmd-gallery",
        group: "command",
        title: "逛逛雪境相册 · 视觉收藏馆",
        subtitle: "浏览二次元壁纸、游戏巡礼与初雪日常大图灯箱",
        badge: "相册",
        keywords: "相册 图片 画廊 壁纸 照片 gallery photo",
        icon: "gallery",
        action: () => go("/gallery"),
      },
      {
        id: "cmd-music",
        group: "command",
        title: "进入冬日音乐屋 · 听歌室",
        subtitle: "旋转冰晶黑胶、云端歌单与二次元原声碟安利",
        badge: "音乐",
        keywords: "音乐 歌单 听歌 唱片 原声 ost music",
        icon: "music",
        action: () => go("/music"),
      },
      {
        id: "cmd-focus",
        group: "command",
        title: "打开雪境自习室 & 实用工具台",
        subtitle: "番茄钟专注台、全屏雪境时钟屏保、待办清单与 LRC 歌词校准",
        badge: "工具",
        keywords: "自习室 番茄钟 专注 时钟 屏保 待办 todo lrc 工具 focus pomodoro",
        icon: "entrance",
        action: () => go("/focus"),
      },
      {
        id: "cmd-desktop-lyrics",
        group: "command",
        title: "开关全站透明桌面歌词条",
        subtitle: "在首页/文章等任意页面同步悬浮显示当前双语歌词",
        badge: "歌词",
        keywords: "歌词 桌面歌词 lrc lyrics 音乐",
        icon: "music",
        action: () => {
          window.dispatchEvent(new Event("yukilog:toggle-desktop-lyrics"));
          onClose();
        },
      },
      {
        id: "cmd-uid",
        group: "command",
        title: "查看二次元玩家 UID 名片",
        subtitle: "原神 · 星穹铁道 · 绝区零 · 鸣潮一键复制好友位",
        badge: "好友位",
        keywords: "uid 游戏 名片 原神 星穹铁道 绝区零 鸣潮 好友",
        icon: "uid",
        action: () => go("/about#uid-cards"),
      },
      {
        id: "cmd-frost",
        group: "command",
        title: "开启冬日哈气画窗（涂鸦保存明信片）",
        subtitle: "给屏幕结一层半透明冰雾，手指擦出画作并导出 PNG 明信片",
        badge: "彩蛋",
        keywords: "哈气 画窗 冰雾 玻璃 涂鸦 画画 明信片 frost window draw",
        icon: "frost",
        action: () => {
          onClose();
          window.dispatchEvent(new Event("yukilog:toggle-frost-window"));
        },
      },
      {
        id: "cmd-ticket",
        group: "command",
        title: "制作雪境站台纪念车票 PNG",
        subtitle: "前往友链站台定制你的访客昵称与目的地，导出高清火车票",
        badge: "车票",
        keywords: "车票 纪念票 站台 友链 导出 ticket boarding pass friends",
        icon: "ticket",
        action: () => go("/friends"),
      },
      {
        id: "cmd-ed",
        group: "command",
        title: "播放剧场版片尾 ED 演职员表",
        subtitle: "2.35:1 电影黑边缓缓滚动致谢片尾与技术栈清单",
        badge: "ED",
        keywords: "片尾 演职员表 剧场版 致谢 ed credits movie anime",
        icon: "ed",
        action: () => {
          onClose();
          window.dispatchEvent(new Event("yukilog:open-ed-credits"));
        },
      },
      {
        id: "cmd-random",
        group: "command",
        title: "随机任意门 · 去逛逛",
        subtitle: "让 Maki Cat 随机带你传送到一个角落",
        badge: "随机",
        keywords: "随机 任意门 传送 random",
        icon: "random",
        action: () => {
          const pool = [
            ...RANDOM_ROUTES,
            ...results.posts.map((p) => `/posts/${p.slug}`),
          ];
          const pick = pool[Math.floor(Math.random() * pool.length)] || "/posts";
          go(pick);
        },
      },
    ];
  }, [theme, snowLevel, toggleTheme, cycleSnowLevel, onClose, go, results.posts]);

  // Reset on open & fetch search
  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(focusTimer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as SearchResult;
          setResults(data);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  // Build unified filtered entries list for keyboard navigation
  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const matchedCommands = q
      ? quickCommands.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.subtitle.toLowerCase().includes(q) ||
            (c.keywords && c.keywords.toLowerCase().includes(q))
        )
      : quickCommands;

    const postEntries: PaletteEntry[] = results.posts.slice(0, q ? 6 : 3).map((post) => ({
      id: `post-${post.slug}`,
      group: "post",
      title: post.title,
      subtitle: post.summary,
      badge: post.date,
      icon: "post",
      action: () => go(`/posts/${post.slug}`),
    }));

    const momentEntries: PaletteEntry[] = results.moments.slice(0, q ? 5 : 2).map((m) => ({
      id: `moment-${m.id}`,
      group: "moment",
      title: m.content,
      subtitle: `${m.mood} · ${m.date}`,
      badge: "碎碎念",
      icon: "moment",
      action: () => go("/moments"),
    }));

    const acgEntries: PaletteEntry[] = results.acg.slice(0, q ? 5 : 3).map((a) => ({
      id: `acg-${a.id}`,
      group: "acg",
      title: a.title,
      subtitle: a.comment,
      badge: `★ ${a.rating.toFixed(1)}`,
      icon: "acg",
      action: () => go("/acg"),
    }));

    return [...matchedCommands, ...postEntries, ...momentEntries, ...acgEntries];
  }, [query, quickCommands, results, go]);

  // Keep activeIndex in bounds
  useEffect(() => {
    setActiveIndex(0);
  }, [query, results]);

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (entries.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev + 1) % entries.length;
          itemRefs.current[next]?.scrollIntoView({ block: "nearest" });
          return next;
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev - 1 + entries.length) % entries.length;
          itemRefs.current[next]?.scrollIntoView({ block: "nearest" });
          return next;
        });
      } else if (e.key === "Enter") {
        e.preventDefault();
        entries[activeIndex]?.action();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, entries, activeIndex]);

  if (!open) return null;

  const renderIcon = (kind: PaletteEntry["icon"]) => {
    switch (kind) {
      case "theme":
        return theme === "light" ? (
          <Moon className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
        ) : (
          <Sun className="h-4 w-4 text-amber-400" />
        );
      case "snow":
        return <Snowflake className="h-4 w-4 text-sky-500 dark:text-sky-300" />;
      case "bgm":
        return <Music2 className="h-4 w-4 text-pink-500 dark:text-pink-300" />;
      case "next":
        return <SkipForward className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />;
      case "entrance":
        return <Sparkles className="h-4 w-4 text-sky-500 dark:text-cyan-300" />;
      case "random":
        return <Dices className="h-4 w-4 text-violet-500 dark:text-violet-300" />;
      case "uid":
        return <Gamepad2 className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />;
      case "gallery":
        return <Camera className="h-4 w-4 text-pink-500 dark:text-pink-300" />;
      case "music":
        return <Music2 className="h-4 w-4 text-sky-500 dark:text-sky-300" />;
      case "post":
        return <BookOpen className="h-4 w-4 text-sky-500 dark:text-sky-300" />;
      case "moment":
        return <Heart className="h-4 w-4 text-pink-400" />;
      case "acg":
        return <Tv className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />;
      case "frost":
        return <Droplets className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />;
      case "ticket":
        return <Ticket className="h-4 w-4 text-sky-500 dark:text-sky-300" />;
      case "ed":
        return <Film className="h-4 w-4 text-pink-500 dark:text-pink-300" />;
    }
  };

  const groups: { key: PaletteEntry["group"]; label: string; emoji: string }[] = [
    { key: "command", label: "快捷魔法指令", emoji: "✨" },
    { key: "post", label: "雪境文章", emoji: "📖" },
    { key: "moment", label: "生活碎碎念", emoji: "💭" },
    { key: "acg", label: "二次元收藏", emoji: "🎮" },
  ];

  // Precompute global index map for each entry id
  const indexMap = new Map<string, number>();
  entries.forEach((entry, idx) => indexMap.set(entry.id, idx));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/42 px-4 pt-[10vh] backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Maki Cat 任意门快捷命令与搜索"
        className="ice-glass-strong relative w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/65 shadow-[0_24px_80px_-14px_rgba(14,165,233,0.45)] dark:border-sky-300/35"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cute pastel ice-to-sakura hairline accent */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        {/* Cute Header Pill & Search Input */}
        <div className="border-b border-sky-300/25 px-5 pb-3.5 pt-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500/15 via-cyan-400/15 to-pink-400/15 px-3 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-200">
              <span>🐾</span>
              <span>Maki Cat 任意门 · 快捷指令 & 全局搜索</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭命令面板"
              className="rounded-xl p-1 text-[var(--fg-muted)] transition hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <Search className="h-5 w-5 shrink-0 text-sky-500" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入关键词搜文章/番剧，或输入「主题」「BGM」「UID」触发指令..."
              className="w-full bg-transparent text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:outline-none sm:text-[15px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="shrink-0 rounded-full bg-sky-500/12 px-2 py-0.5 text-[11px] font-medium text-sky-600 hover:bg-sky-500/20 dark:text-sky-300"
              >
                清空
              </button>
            )}
          </div>
        </div>

        {/* Unified Command & Search Results */}
        <div className="max-h-[56vh] overflow-y-auto p-3.5">
          {loading && entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--fg-muted)]">
              ❄️ 猫猫正在翻找雪境记忆...
            </p>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[var(--fg-secondary)]">
                没有找到与 “{query}” 相关的指令或冰雪记忆呢 🐾
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                试试搜「芙莉莲」「原神」「主题」或「BGM」吧～
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map((grp) => {
                const groupItems = entries.filter((e) => e.group === grp.key);
                if (groupItems.length === 0) return null;
                return (
                  <div key={grp.key}>
                    <div className="mb-1.5 flex items-center gap-1.5 px-2.5 text-xs font-bold text-sky-600/90 dark:text-sky-300/90">
                      <span>{grp.emoji}</span>
                      <span>{grp.label}</span>
                      <span className="text-[10px] font-normal text-[var(--fg-muted)]">
                        ({groupItems.length})
                      </span>
                    </div>
                    <div className="space-y-1">
                      {groupItems.map((item) => {
                        const globalIdx = indexMap.get(item.id) ?? 0;
                        const selected = globalIdx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            ref={(el) => {
                              itemRefs.current[globalIdx] = el;
                            }}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={item.action}
                            className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                              selected
                                ? "border-sky-400/55 bg-gradient-to-r from-sky-500/16 via-cyan-400/12 to-pink-400/10 shadow-sm"
                                : "border-transparent hover:bg-white/40 dark:hover:bg-sky-300/8"
                            }`}
                          >
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                                selected
                                  ? "bg-white/85 shadow-sm dark:bg-slate-900/75"
                                  : "bg-sky-500/10"
                              }`}
                            >
                              {renderIcon(item.icon)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[var(--fg-primary)]">
                                {item.title}
                              </p>
                              <p className="truncate text-xs text-[var(--fg-secondary)]">
                                {item.subtitle}
                              </p>
                            </div>
                            {item.badge && (
                              <span className="ice-pill shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-200">
                                {item.badge}
                              </span>
                            )}
                            {selected && (
                              <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cute Keyboard Hint Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-300/25 bg-white/30 px-5 py-2.5 text-[11px] text-[var(--fg-muted)] dark:bg-slate-950/35">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded-md border border-sky-300/40 bg-white/60 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-900/60">
                ↑↓
              </kbd>
              切换
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded-md border border-sky-300/40 bg-white/60 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-900/60">
                Enter
              </kbd>
              执行
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded-md border border-sky-300/40 bg-white/60 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-900/60">
                Esc
              </kbd>
              收起
            </span>
          </div>
          <span className="text-sky-600/85 dark:text-sky-300/85">
            ❄️ 随时按 Ctrl+K / ⌘K 召唤任意门
          </span>
        </div>
      </div>
    </div>
  );
}
