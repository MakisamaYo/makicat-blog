"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Compass,
  Heart,
  Music2,
  Pause,
  Sparkles,
  X,
} from "lucide-react";
import { useYukiTheme } from "./ThemeProvider";

const PAT_LINES = [
  "喵呜～再摸雪白猫耳的话，发梢要冒出彩虹星光啦 (〃∀〃)",
  "G-01 雪境看板娘待命中！今天也要开开心心写代码哦 ❄️",
  "哼、哼！才不是因为喜欢被摸头才摇雪白大尾巴的呢 🐾",
  "异瞳星光充能 +1！送你一枚刚接住的六角冰晶 ✦",
  "听歌的时候我会跟着节奏摇摆哦～点旁边音符试试 🎧",
  "点一下「任意门」，让我带你去逛逛雪境的秘密角落吧 🧭",
];

function getContextLine(pathname: string): string {
  const hour = new Date().getHours();
  if (pathname.startsWith("/moments")) {
    return "欢迎翻看生活碎碎念～多图与视频都支持直接预览哦 🎬";
  }
  if (pathname.startsWith("/gallery")) {
    return "点开任意插画可以进入策展灯箱，还能实时提取五色板 📷";
  }
  if (pathname.startsWith("/music")) {
    return "戴上耳机听首冬日旋律吧～切页音乐与桌面歌词也不会断 🎧";
  }
  if (pathname.startsWith("/acg")) {
    return "这里是私藏番剧与游戏手账，顶部还能看日常刷新倒计时 🐾";
  }
  if (pathname.startsWith("/focus")) {
    return "雪境自习室就绪！开一轮番茄钟，我在这里陪你专注吧 🍅";
  }
  if (pathname.startsWith("/friends")) {
    return "雪境站台欢迎打卡～顺手给自己印一张专属纪念车票 PNG 吧 🎫";
  }
  if (pathname.startsWith("/about")) {
    return "被你发现关于 Maki Cat 的官方设定档案啦 ✨";
  }
  if (pathname.startsWith("/posts/")) {
    return "慢慢读吧～右侧有吸顶目录，文末还可以投喂小鱼干哦 🐟";
  }
  if (hour >= 5 && hour < 11) return "早安喵！来杯温热可可开启今天的冬日之旅吧 ☀️";
  if (hour >= 11 && hour < 17) return "午后好呀～点我摸摸头，或试试「任意门」随机漫游 🐾";
  if (hour >= 17 && hour < 21) return "现在是最温柔的蓝调时刻，雪花慢慢落下来啦 💙";
  return "夜深啦，别太熬夜哦～切到极光雪夜模式更护眼 🌙";
}

function getBondLevel(pats: number): string {
  if (pats >= 50) return "MAX";
  if (pats >= 25) return "LV.03";
  if (pats >= 10) return "LV.02";
  return "LV.01";
}

interface BurstStar {
  id: number;
  glyph: string;
  left: string;
  sx: string;
  color: string;
}

export function MakiMascot() {
  const pathname = usePathname();
  const router = useRouter();
  const { clickFx, toggleClickFx } = useYukiTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [message, setMessage] = useState("欢迎来到 Maki Cat の小破站 ❄️");
  const [patAnimating, setPatAnimating] = useState(false);
  const [pats, setPats] = useState(0);
  const [stars, setStars] = useState<BurstStar[]>([]);
  const [teleporting, setTeleporting] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const hideBubbleTimerRef = useRef<number | null>(null);
  const starIdRef = useRef(0);

  // Restore persisted affection & collapsed preference
  useEffect(() => {
    try {
      const savedPats = Number(localStorage.getItem("yukilog-maki-pats") || "0");
      if (Number.isFinite(savedPats) && savedPats > 0) setPats(savedPats);
      if (localStorage.getItem("yukilog-maki-stand-hidden") === "1") {
        setCollapsed(true);
      }
    } catch {
      // ignore
    }
  }, []);

  // Listen to global BGM state so the mascot dances softly when music plays
  useEffect(() => {
    const onBgm = (e: Event) => {
      const playing = (e as CustomEvent<{ playing?: boolean }>).detail?.playing;
      if (typeof playing === "boolean") setBgmPlaying(playing);
    };
    window.addEventListener("yukilog:bgm-state", onBgm);
    window.dispatchEvent(new Event("yukilog:bgm-request-state"));
    return () => window.removeEventListener("yukilog:bgm-state", onBgm);
  }, []);

  useEffect(() => {
    setMessage(getContextLine(pathname));
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (hideBubbleTimerRef.current) {
        window.clearTimeout(hideBubbleTimerRef.current);
      }
    };
  }, []);

  const showBubbleBriefly = useCallback((text: string, ms = 4600) => {
    setMessage(text);
    setBubbleOpen(true);
    if (hideBubbleTimerRef.current) {
      window.clearTimeout(hideBubbleTimerRef.current);
    }
    hideBubbleTimerRef.current = window.setTimeout(() => {
      setBubbleOpen(false);
    }, ms);
  }, []);

  const spawnStars = useCallback(() => {
    const glyphs = ["✦", "♡", "❄", "+1"];
    const colors = [
      "text-sky-400",
      "text-pink-400",
      "text-violet-300",
      "text-amber-300",
    ];
    const batch: BurstStar[] = Array.from({ length: 4 }, (_, i) => ({
      id: ++starIdRef.current,
      glyph: glyphs[i],
      left: `${28 + i * 16}%`,
      sx: `${(i - 1.5) * 16}px`,
      color: colors[i],
    }));
    setStars((prev) => [...prev.slice(-8), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setStars((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 980);
  }, []);

  const handlePat = () => {
    const nextPats = pats + 1;
    setPats(nextPats);
    try {
      localStorage.setItem("yukilog-maki-pats", String(nextPats));
    } catch {
      // ignore
    }
    setPatAnimating(false);
    window.requestAnimationFrame(() => setPatAnimating(true));
    window.setTimeout(() => setPatAnimating(false), 540);
    spawnStars();
    showBubbleBriefly(PAT_LINES[nextPats % PAT_LINES.length], 4800);
  };

  const handleToggleCollapse = (next: boolean) => {
    setCollapsed(next);
    setBubbleOpen(false);
    try {
      localStorage.setItem("yukilog-maki-stand-hidden", next ? "1" : "0");
    } catch {
      // ignore
    }
  };

  const handleRandomPortal = async () => {
    if (teleporting) return;
    setTeleporting(true);
    showBubbleBriefly("任意门坐标校准中…正在带你前往雪境的一处角落 🧭", 3000);
    try {
      const res = await fetch("/api/search?q=");
      const data = (await res.json()) as {
        posts?: { slug: string }[];
      };
      const candidates = [
        "/moments",
        "/gallery",
        "/music",
        "/acg",
        "/focus",
        "/friends",
        "/archive",
        "/about",
        ...(data.posts || []).map((p) => `/posts/${p.slug}`),
      ].filter((route) => route !== pathname);

      const pick =
        candidates[Math.floor(Math.random() * candidates.length)] || "/posts";
      window.setTimeout(() => {
        router.push(pick);
        setTeleporting(false);
      }, 240);
    } catch {
      router.push("/posts");
      setTeleporting(false);
    }
  };

  const handleFigureMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    setTilt({ x: nx * 4, y: ny * -2.5 });
  };

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const bondLevel = getBondLevel(pats);

  if (collapsed) {
    return (
      <div className="fixed bottom-4 left-4 z-40">
        <button
          type="button"
          onClick={() => handleToggleCollapse(false)}
          aria-label="召唤 Maki 看板娘"
          title="召唤 Maki 看板娘"
          className="ice-glass-strong group flex items-center gap-2 rounded-full border border-sky-300/50 py-1.5 pl-1.5 pr-3.5 text-xs font-bold text-sky-700 shadow-lg shadow-sky-900/12 transition hover:-translate-y-0.5 hover:border-sky-400 dark:text-sky-200"
        >
          <span className="h-7 w-7 overflow-hidden rounded-full border border-white/80 bg-gradient-to-b from-sky-100 to-indigo-100 dark:border-sky-300/40 dark:from-slate-800 dark:to-indigo-950">
            <img
              src="/images/maki-mascot-stand.png?v=chibi"
              alt="Maki"
              className="h-full w-full scale-[1.45] object-cover object-top"
            />
          </span>
          <span className="font-mono text-[10px] tracking-[0.16em]">
            G-01 ✦
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-0 left-2 z-30 select-none sm:left-4">
      <div className="group/mascot relative flex items-end">
        {/* Contextual Galgame Speech Bubble (Auto-hides so cards stay unobstructed) */}
        {bubbleOpen && (
          <div
            role="status"
            className="nav-pop-in pointer-events-auto absolute bottom-[calc(100%+6px)] left-2 z-40 w-[248px] rounded-2xl border border-sky-200/80 bg-white/94 px-3.5 py-2.5 shadow-xl shadow-sky-900/18 backdrop-blur-md sm:w-[268px] dark:border-sky-300/35 dark:bg-slate-900/94"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.18em] text-sky-600 dark:text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-pink-400 to-amber-300" />
                <span>MAKI · G-01</span>
                <span className="opacity-60">{bondLevel}</span>
              </span>
              <button
                type="button"
                onClick={() => setBubbleOpen(false)}
                aria-label="关闭看板娘对话气泡"
                className="rounded-md p-0.5 text-[var(--fg-muted)] transition hover:text-[var(--fg-primary)]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="text-xs leading-relaxed font-medium text-slate-800 dark:text-sky-50">
              {message}
            </p>
            {/* Delicate speech pointer */}
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-12 h-3 w-3 rotate-45 border-b border-r border-sky-200/80 bg-white/95 dark:border-sky-300/35 dark:bg-slate-900/95"
            />
          </div>
        )}

        {/* Bottom-Edge Peeking Snow-White Chibi Head & Waving Hand (Hugs bottom-left screen ledge!) */}
        <button
          type="button"
          onClick={handlePat}
          onMouseMove={handleFigureMouseMove}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          aria-label="摸摸 Maki 看板娘互动"
          title={`点击摸摸头互动（好感度 ${pats} · ${bondLevel}）`}
          className="pointer-events-auto relative block cursor-pointer focus:outline-none"
        >
          {/* Floating Starlight Burst on Head-Pat */}
          {stars.map((s) => (
            <span
              key={s.id}
              aria-hidden="true"
              style={
                {
                  left: s.left,
                  "--sx": s.sx,
                } as React.CSSProperties
              }
              className={`mascot-star-float pointer-events-none absolute top-1 z-20 text-sm font-extrabold drop-shadow-[0_2px_8px_rgba(56,189,248,0.65)] ${s.color}`}
            >
              {s.glyph}
            </span>
          ))}

          {/* Playing-mode drifting music note beside her cat ears */}
          {bgmPlaying && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 top-1 z-20 animate-bounce font-serif text-sm font-bold text-pink-400 drop-shadow-[0_2px_8px_rgba(244,114,182,0.75)] dark:text-pink-300"
            >
              ♪
            </span>
          )}

          {/* Clipped Bottom-Edge Peeking Viewport: shows adorable head, snow-white cat ears & waving paw flush to bottom edge! */}
          <div className="relative h-[112px] w-[148px] overflow-hidden sm:h-[132px] sm:w-[172px]">
            <div
              style={{
                transform: `translate3d(${(tilt.x * 0.6).toFixed(1)}px, ${(tilt.y * 0.6).toFixed(1)}px, 0)`,
              }}
              className="h-full w-full transition-transform duration-300 ease-out"
            >
              <div
                className={`h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  bubbleOpen
                    ? "-translate-y-2"
                    : "translate-y-2 group-hover/mascot:-translate-y-2"
                }`}
              >
                <div className={patAnimating ? "mascot-pat-bounce" : ""}>
                  <img
                    src="/images/maki-mascot-stand.png?v=chibi"
                    alt="Maki Cat 贴边探头 Q版看板娘"
                    draggable={false}
                    className={`mx-auto h-[206px] w-auto max-w-none object-contain object-top drop-shadow-[0_6px_16px_rgba(30,58,138,0.2)] transition-[filter] duration-300 group-hover/mascot:drop-shadow-[0_8px_22px_rgba(56,189,248,0.44)] sm:h-[244px] dark:drop-shadow-[0_8px_20px_rgba(56,189,248,0.34)] ${
                      bgmPlaying ? "mascot-music-sway" : "mascot-live-breathe"
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* Hover-Revealed Compact Action Strip (Appears neatly beside her peeking head) */}
        <div
          className={`pointer-events-auto mb-2.5 -ml-3 flex flex-col items-center gap-1 transition-all duration-300 ${
            bubbleOpen
              ? "translate-x-0 opacity-100"
              : "-translate-x-2 opacity-0 group-hover/mascot:translate-x-0 group-hover/mascot:opacity-100 focus-within:translate-x-0 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={handlePat}
            title={`好感度 ${pats}（${bondLevel}）· 点击摸摸头`}
            aria-label="给看板娘摸摸头增加好感度"
            className="ice-glass-strong flex h-7 min-w-7 items-center justify-center gap-1 rounded-full px-2 font-mono text-[10px] font-bold text-pink-500 shadow-md transition hover:scale-105 hover:border-pink-400/70 dark:text-pink-300"
          >
            <Heart className="h-3 w-3 fill-current" />
            <span>{pats}</span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
            title={bgmPlaying ? "暂停冬日 BGM" : "播放冬日 BGM（看她跟着节奏摇摆）"}
            aria-label={bgmPlaying ? "暂停冬日 BGM" : "播放冬日 BGM"}
            className={`ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
              bgmPlaying
                ? "border-sky-400/70 text-sky-600 dark:text-cyan-300"
                : "text-[var(--fg-secondary)] hover:text-sky-500"
            }`}
          >
            {bgmPlaying ? (
              <Pause className="h-3 w-3" />
            ) : (
              <Music2 className="h-3 w-3" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRandomPortal}
            disabled={teleporting}
            title="任意门 · 随机漫游小破站"
            aria-label="任意门随机传送"
            className="ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full text-sky-600 shadow-md transition hover:scale-105 hover:border-sky-400/70 dark:text-sky-300"
          >
            <Compass
              className={`h-3.5 w-3.5 ${teleporting ? "animate-spin" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={toggleClickFx}
            title={clickFx ? "关闭全站点击特效" : "开启全站点击特效"}
            aria-label="切换全站点击特效"
            className={`ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
              clickFx
                ? "text-sky-500 dark:text-cyan-300"
                : "text-[var(--fg-muted)]"
            }`}
          >
            <Sparkles className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => handleToggleCollapse(true)}
            title="暂时收起看板娘"
            aria-label="暂时收起看板娘"
            className="ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full text-[var(--fg-muted)] shadow-md transition hover:scale-105 hover:text-[var(--fg-primary)]"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
