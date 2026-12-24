"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Compass,
  Fish,
  Heart,
  Music2,
  Pause,
  Smile,
  Sparkles,
  X,
} from "lucide-react";
import { useYukiTheme } from "./ThemeProvider";
import { getOptimizedImageUrl } from "@/lib/media";

type DragonMood =
  | "idle"
  | "shy"
  | "happy"
  | "fish"
  | "pout"
  | "tired"
  | "coding"
  | "hmph";

const ALL_MOODS: DragonMood[] = [
  "idle",
  "shy",
  "happy",
  "fish",
  "pout",
  "tired",
  "coding",
  "hmph",
];

const PAT_SEQUENCE: DragonMood[] = [
  "shy",
  "happy",
  "coding",
  "pout",
  "hmph",
  "tired",
  "fish",
];

const DRAGON_SPRITES: Record<DragonMood, { src: string; alt: string; label: string }> = {
  idle: {
    src: "/images/maki-dragon-idle.png",
    alt: "Maki 雪龙娘 · 呆萌待机",
    label: "呆萌待机",
  },
  shy: {
    src: "/images/maki-dragon-shy.png",
    alt: "Maki 雪龙娘 · 害羞脸红",
    label: "害羞捂脸",
  },
  happy: {
    src: "/images/maki-dragon-happy.png",
    alt: "Maki 雪龙娘 · 开心欢呼",
    label: "开心欢呼",
  },
  fish: {
    src: "/images/maki-dragon-fish.png",
    alt: "Maki 雪龙娘 · 馋嘴啃小鱼干",
    label: "啃小鱼干",
  },
  pout: {
    src: "/images/maki-dragon-pout.png",
    alt: "Maki 雪龙娘 · 气鼓鼓叉腰",
    label: "气鼓鼓哼气",
  },
  tired: {
    src: "/images/maki-dragon-tired.png",
    alt: "Maki 雪龙娘 · 电量告急摸鱼",
    label: "电量告急",
  },
  coding: {
    src: "/images/maki-dragon-coding.png",
    alt: "Maki 雪龙娘 · 认真敲键盘",
    label: "认真敲键盘",
  },
  hmph: {
    src: "/images/maki-dragon-hmph.png",
    alt: "Maki 雪龙娘 · 托腮傲娇哼",
    label: "傲娇哼！",
  },
};

const MOOD_LINES: Record<DragonMood, string[]> = {
  idle: [
    "欢迎来到 Maki Cat の小破站！今天也要开开心心哒 ❄️",
    "雪龙娘待命中～点我切换表情，或者投喂一条小鱼干吧 🐾",
  ],
  shy: [
    "呜、呜哇…别突然摸龙角啦，会害羞到躲进袖子里的 (〃ﾉωﾉ)",
    "才、才不是因为喜欢被你摸头才脸红的呢 ♡",
  ],
  happy: [
    "好耶！雪龙娘元气充能 +100%，小龙翼扑棱扑棱起飞啦 ✦",
    "嘿嘿，放首冬日歌单吧！我会跟着节拍蹦蹦跳跳的 🎧",
  ],
  fish: [
    "哇啊——是冰蓝色大鱼干！啊呜啊呜一口吞掉 (º﹃º )🐟",
    "这条鱼好香！别抢别抢，这可是雪龙娘的私藏夜宵 🐟✨",
  ],
  pout: [
    "呼——气鼓鼓！老是戳我呆毛，今天不理你三秒钟！😤",
    "哼唧！再不投喂小鱼干我就要叉腰生气啦！(๑•̀д•́๑)",
  ],
  tired: [
    "电量只剩 1% 了喵…让我趴在电脑前摸会儿鱼缓缓 🪫",
    "呜…肝游戏肝到眼皮打架了，快去喝口热咖啡续命 ☕",
  ],
  coding: [
    "哒哒哒哒！正在高速敲键盘搞点抽象大活 </> ✨",
    "别打扰本龙！这把马上就要打出全场最佳操作啦 💻🔥",
  ],
  hmph: [
    "哼！托腮盯——被我抓到在偷看小破站了吧 (￣^￣)",
    "哼！除非夸我可爱，不然本龙才不给你开任意门呢 ♡",
  ],
};

function getContextLine(pathname: string): string {
  const hour = new Date().getHours();
  if (pathname.startsWith("/moments")) {
    return "欢迎翻看生活碎碎念～多图与视频都可以直接点开预览哦 🎬";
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
    return "雪境自习室就绪！小龙娘已经搬出笔记本陪你专注啦 💻";
  }
  if (pathname.startsWith("/friends")) {
    return "雪境站台欢迎打卡～顺手给自己印一张专属纪念车票 PNG 吧 🎫";
  }
  if (pathname.startsWith("/about")) {
    return "被你发现关于 Maki Cat 的秘密档案啦 ✨";
  }
  if (pathname.startsWith("/posts/")) {
    return "慢慢读文章吧～小龙娘在左下角认真记笔记中 💻";
  }
  if (hour >= 23 || hour < 5) {
    return "夜深啦电量告急 🪫 别太熬夜哦～切到极光雪夜模式更护眼 🌙";
  }
  if (hour >= 5 && hour < 11) return "早安！雪龙娘刚睡醒，呆毛翘得高高的 ☀️";
  if (hour >= 11 && hour < 17) return "午后好呀～点我摸摸头，或给我投喂一条小鱼干吧 🐟";
  return "现在是最温柔的蓝调时刻，小龙翼沾满星霜雪光啦 💙";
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
  const [overrideMood, setOverrideMood] = useState<DragonMood | null>(null);
  const [patAnimating, setPatAnimating] = useState(false);
  const [idleHopping, setIdleHopping] = useState(false);
  const [pats, setPats] = useState(0);
  const [stars, setStars] = useState<BurstStar[]>([]);
  const [teleporting, setTeleporting] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [isLateNight, setIsLateNight] = useState(false);

  const gazeWrapRef = useRef<HTMLDivElement | null>(null);
  const hideBubbleTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const starIdRef = useRef(0);
  const hoverRef = useRef(false);
  const rapidClickTimestampsRef = useRef<number[]>([]);
  const manualMoodIndexRef = useRef(0);

  // Restore persisted affection & collapsed preference + detect late night on client only (0 hydration mismatch)
  useEffect(() => {
    const h = new Date().getHours();
    setIsLateNight(h >= 23 || h < 5);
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

  // Listen to global BGM state so she switches into happy dancing mode when music plays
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

  // Global cursor gaze & gentle 2.5D lean-follow (zero React re-renders!)
  useEffect(() => {
    if (collapsed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId: number | null = null;
    let latestX = 0;
    let latestY = 0;

    const applyGaze = () => {
      rafId = null;
      const el = gazeWrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.45;
      const dx = (latestX - cx) / Math.max(window.innerWidth * 0.55, 240);
      const dy = (latestY - cy) / Math.max(window.innerHeight * 0.55, 240);
      const clampedX = Math.max(-1, Math.min(1, dx));
      const clampedY = Math.max(-1, Math.min(1, dy));

      const rotY = clampedX * 11;
      const rotX = -clampedY * 6.5;
      const shiftX = clampedX * 5;
      const shiftY = clampedY * 2.5;
      const lean = clampedX * 2.6;

      el.style.transform = `perspective(520px) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotateY(${rotY.toFixed(1)}deg) rotateX(${rotX.toFixed(1)}deg) rotate(${lean.toFixed(1)}deg)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyGaze);
      }
    };

    const onPointerLeave = () => {
      if (gazeWrapRef.current) {
        gazeWrapRef.current.style.transform =
          "perspective(520px) translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotate(0deg)";
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [collapsed]);

  // Autonomous idle micro-behaviors cycling naturally across all expressions
  useEffect(() => {
    if (collapsed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const idlePool: DragonMood[] = ["shy", "fish", "coding", "tired", "hmph", "pout"];
    const timer = window.setInterval(() => {
      if (hoverRef.current || bgmPlaying || overrideMood !== null) return;
      const roll = Math.random();
      if (roll < 0.34) {
        setIdleHopping(false);
        window.requestAnimationFrame(() => setIdleHopping(true));
        window.setTimeout(() => setIdleHopping(false), 660);
      } else {
        const pick = idlePool[Math.floor(Math.random() * idlePool.length)];
        setOverrideMood(pick);
        if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
        moodTimerRef.current = window.setTimeout(() => setOverrideMood(null), 3200);
      }
    }, 9500);

    return () => window.clearInterval(timer);
  }, [collapsed, bgmPlaying, overrideMood]);

  useEffect(() => {
    return () => {
      if (hideBubbleTimerRef.current) window.clearTimeout(hideBubbleTimerRef.current);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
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

  const setTemporaryMood = useCallback((mood: DragonMood, ms = 4200) => {
    setOverrideMood(mood);
    if (moodTimerRef.current) {
      window.clearTimeout(moodTimerRef.current);
    }
    moodTimerRef.current = window.setTimeout(() => {
      setOverrideMood(null);
    }, ms);
  }, []);

  const spawnStars = useCallback((customGlyphs?: string[]) => {
    const glyphs = customGlyphs || ["♡", "✦", "❄", "+1"];
    const colors = [
      "text-violet-400",
      "text-sky-400",
      "text-pink-400",
      "text-amber-300",
    ];
    const batch: BurstStar[] = Array.from({ length: 4 }, (_, i) => ({
      id: ++starIdRef.current,
      glyph: glyphs[i % glyphs.length],
      left: `${24 + i * 17}%`,
      sx: `${(i - 1.5) * 18}px`,
      color: colors[i % colors.length],
    }));
    setStars((prev) => [...prev.slice(-8), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setStars((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 980);
  }, []);

  const triggerBounce = () => {
    setPatAnimating(false);
    window.requestAnimationFrame(() => setPatAnimating(true));
    window.setTimeout(() => setPatAnimating(false), 580);
  };

  const glyphsForMood = (mood: DragonMood): string[] => {
    if (mood === "fish") return ["🐟", "♡", "✦", "+1"];
    if (mood === "pout" || mood === "hmph") return ["💢", "♡", "✦", "+1"];
    if (mood === "coding") return ["💻", "✦", "⚡", "+1"];
    if (mood === "tired") return ["💤", "☕", "✦", "+1"];
    return ["♡", "✦", "❄", "+1"];
  };

  const handlePat = () => {
    const nextPats = pats + 1;
    setPats(nextPats);
    try {
      localStorage.setItem("yukilog-maki-pats", String(nextPats));
    } catch {
      // ignore
    }

    triggerBounce();

    // Detect rapid pokes (3+ clicks within 2.4s) -> instant tsundere pout / hmph!
    const now = Date.now();
    const recent = [...rapidClickTimestampsRef.current.filter((t) => now - t < 2400), now];
    rapidClickTimestampsRef.current = recent;

    let nextMood: DragonMood;
    if (recent.length >= 3) {
      nextMood = nextPats % 2 === 0 ? "pout" : "hmph";
      rapidClickTimestampsRef.current = [];
    } else {
      nextMood = PAT_SEQUENCE[(nextPats - 1) % PAT_SEQUENCE.length];
    }

    const lines = MOOD_LINES[nextMood];
    setTemporaryMood(nextMood, 4200);
    spawnStars(glyphsForMood(nextMood));
    showBubbleBriefly(lines[nextPats % lines.length], 4800);
  };

  const handleCycleMood = () => {
    manualMoodIndexRef.current = (manualMoodIndexRef.current + 1) % ALL_MOODS.length;
    const nextMood = ALL_MOODS[manualMoodIndexRef.current];
    triggerBounce();
    setTemporaryMood(nextMood, 6500);
    spawnStars(glyphsForMood(nextMood));
    const lines = MOOD_LINES[nextMood];
    showBubbleBriefly(
      `【${DRAGON_SPRITES[nextMood].label}】${lines[0]}`,
      4600
    );
  };

  const handleFeedFish = () => {
    const nextPats = pats + 2;
    setPats(nextPats);
    try {
      localStorage.setItem("yukilog-maki-pats", String(nextPats));
    } catch {
      // ignore
    }
    triggerBounce();
    setTemporaryMood("fish", 4800);
    spawnStars(["🐟", "♡", "✦", "+2"]);
    showBubbleBriefly(MOOD_LINES.fish[nextPats % MOOD_LINES.fish.length], 4800);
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
    setTemporaryMood("happy", 2600);
    showBubbleBriefly("小龙翼展开！正在带你随机传送到雪境的一处角落 🧭", 3000);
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

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const bondLevel = getBondLevel(pats);

  // Context-aware default mood when no temporary interaction override is active
  const defaultMood: DragonMood = bgmPlaying
    ? "happy"
    : pathname.startsWith("/focus") || pathname.startsWith("/posts/")
      ? "coding"
      : isLateNight
        ? "tired"
        : "idle";

  const activeMood: DragonMood = overrideMood ?? defaultMood;

  const bodyMotionClass =
    activeMood === "fish" || activeMood === "coding"
      ? "mascot-fish-nibble"
      : activeMood === "shy" || activeMood === "pout" || activeMood === "hmph"
        ? "mascot-shy-wiggle"
        : bgmPlaying || activeMood === "happy"
          ? "mascot-music-sway"
          : "mascot-live-breathe";

  if (collapsed) {
    return (
      <div className="fixed bottom-[82px] left-3 z-40 lg:bottom-4 lg:left-4">
        <button
          type="button"
          onClick={() => handleToggleCollapse(false)}
          aria-label="召唤 Maki 雪龙娘看板娘"
          title="召唤 Maki 雪龙娘看板娘"
          className="ice-glass-strong group flex items-center gap-2 rounded-full border border-violet-300/50 py-1.5 pl-1.5 pr-3.5 text-xs font-bold text-sky-700 shadow-lg shadow-sky-900/12 transition hover:-translate-y-0.5 hover:border-violet-400 dark:text-sky-200"
        >
          <span className="h-7 w-7 overflow-hidden rounded-full border border-white/85 bg-gradient-to-b from-sky-100 to-violet-100 dark:border-violet-300/40 dark:from-slate-800 dark:to-violet-950">
            <img
              src={getOptimizedImageUrl("/images/maki-dragon-idle.png", 320, 84)}
              alt="Maki 雪龙娘"
              decoding="async"
              className="h-full w-full scale-[1.2] object-cover object-top"
            />
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em]">
            雪龙娘 ✦
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed bottom-[74px] left-1 z-30 select-none sm:left-3 lg:bottom-0"
      onMouseEnter={() => {
        hoverRef.current = true;
      }}
      onMouseLeave={() => {
        hoverRef.current = false;
      }}
    >
      <div className="group/mascot relative flex items-end">
        {/* Contextual Galgame Speech Bubble */}
        {bubbleOpen && (
          <div
            role="status"
            className="nav-pop-in pointer-events-auto absolute bottom-[calc(100%+4px)] left-2 z-40 w-[252px] rounded-2xl border border-violet-200/80 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-indigo-900/15 backdrop-blur-md sm:w-[276px] dark:border-violet-300/35 dark:bg-slate-900/95"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-violet-600 dark:text-violet-300">
                <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-sky-400 to-violet-400" />
                <span>MAKI · 雪龙娘</span>
                <span className="opacity-65">{bondLevel}</span>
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
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-12 h-3 w-3 rotate-45 border-b border-r border-violet-200/80 bg-white/95 dark:border-violet-300/35 dark:bg-slate-900/95"
            />
          </div>
        )}

        {/* Full-Body Interactive 8-Expression Chibi Snow-Dragon */}
        <button
          type="button"
          onClick={handlePat}
          aria-label="摸摸 Maki 雪龙娘互动"
          title={`点击摸摸头切换 8 种表情（当前：${DRAGON_SPRITES[activeMood].label} · 好感度 ${pats}）`}
          className="pointer-events-auto relative block cursor-pointer pb-1 focus:outline-none"
        >
          {/* Floating Heart / Star / Fish Bursts on Interaction */}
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
              className={`mascot-star-float pointer-events-none absolute top-2 z-20 text-sm font-extrabold drop-shadow-[0_2px_8px_rgba(167,139,250,0.65)] ${s.color}`}
            >
              {s.glyph}
            </span>
          ))}

          {/* Live Mood Ambient Emote Beside Her Horns */}
          {activeMood === "shy" && (
            <span
              aria-hidden="true"
              className="mascot-emote-bob pointer-events-none absolute right-2 top-3 z-20 text-base font-bold text-violet-400 drop-shadow-[0_2px_8px_rgba(167,139,250,0.7)] dark:text-violet-300"
            >
              ♡
            </span>
          )}
          {activeMood === "fish" && (
            <span
              aria-hidden="true"
              className="mascot-emote-bob pointer-events-none absolute right-1 top-2 z-20 text-sm drop-shadow-[0_2px_8px_rgba(56,189,248,0.6)]"
            >
              🐟
            </span>
          )}
          {bgmPlaying && activeMood === "happy" && (
            <span
              aria-hidden="true"
              className="mascot-emote-bob pointer-events-none absolute right-2 top-2 z-20 font-serif text-base font-bold text-pink-400 drop-shadow-[0_2px_8px_rgba(244,114,182,0.75)] dark:text-pink-300"
            >
              ♪
            </span>
          )}

          {/* Soft Frost-Violet Ground Glow Under Her Little Feet */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 left-1/2 h-3.5 w-24 -translate-x-1/2 rounded-full bg-violet-400/20 blur-md transition-opacity duration-300 group-hover/mascot:opacity-90 dark:bg-sky-400/25"
          />

          {/* 2.5D Global Gaze-Tracking & Elastic Spring Stage */}
          <div className="relative h-[138px] w-[138px] sm:h-[164px] sm:w-[164px]">
            <div
              ref={gazeWrapRef}
              className="h-full w-full transition-transform duration-200 ease-out"
            >
              <div
                className={`h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  bubbleOpen
                    ? "-translate-y-1.5"
                    : "translate-y-0.5 group-hover/mascot:-translate-y-1.5"
                }`}
              >
                <div
                  className={
                    patAnimating
                      ? "mascot-pat-bounce h-full w-full"
                      : idleHopping
                        ? "mascot-idle-hop h-full w-full"
                        : "h-full w-full"
                  }
                >
                  <div className={`${bodyMotionClass} relative h-full w-full`}>
                    {ALL_MOODS.map((mood) => {
                      const sprite = DRAGON_SPRITES[mood];
                      const isActive = activeMood === mood;
                      return (
                        <img
                          key={mood}
                          src={getOptimizedImageUrl(sprite.src, 320, 85)}
                          alt={sprite.alt}
                          loading={isActive ? "eager" : "lazy"}
                          decoding="async"
                          draggable={false}
                          className={`absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_6px_14px_rgba(49,46,129,0.22)] transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/mascot:drop-shadow-[0_8px_20px_rgba(139,92,246,0.38)] dark:drop-shadow-[0_6px_18px_rgba(125,211,252,0.32)] ${
                            isActive
                              ? "scale-100 opacity-100"
                              : "pointer-events-none scale-95 opacity-0"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* Hover-Revealed Compact Action Strip */}
        <div
          className={`pointer-events-auto mb-3 -ml-1.5 flex flex-col items-center gap-1 transition-all duration-300 ${
            bubbleOpen
              ? "translate-x-0 opacity-100"
              : "-translate-x-2 opacity-0 group-hover/mascot:translate-x-0 group-hover/mascot:opacity-100 focus-within:translate-x-0 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={handlePat}
            title={`好感度 ${pats}（${bondLevel}）· 点击摸摸头`}
            aria-label="给雪龙娘摸摸头增加好感度"
            className="ice-glass-strong flex h-7 min-w-7 items-center justify-center gap-1 rounded-full px-2 font-mono text-[10px] font-bold text-pink-500 shadow-md transition hover:scale-105 hover:border-pink-400/70 dark:text-pink-300"
          >
            <Heart className="h-3 w-3 fill-current" />
            <span>{pats}</span>
          </button>

          <button
            type="button"
            onClick={handleCycleMood}
            title="一键切换雪龙娘 8 种表情"
            aria-label="切换雪龙娘表情"
            className="ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full text-violet-500 shadow-md transition hover:scale-110 hover:border-violet-400/70 hover:text-violet-600 dark:text-violet-300"
          >
            <Smile className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleFeedFish}
            title="投喂一条冰蓝小鱼干（好感度 +2）"
            aria-label="给雪龙娘投喂小鱼干"
            className="ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full text-sky-500 shadow-md transition hover:scale-110 hover:border-sky-400/70 hover:text-sky-600 dark:text-sky-300"
          >
            <Fish className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
            title={bgmPlaying ? "暂停冬日 BGM" : "播放冬日 BGM（看她开心摇摆）"}
            aria-label={bgmPlaying ? "暂停冬日 BGM" : "播放冬日 BGM"}
            className={`ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
              bgmPlaying
                ? "border-violet-400/70 text-violet-600 dark:text-violet-300"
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
                ? "text-violet-500 dark:text-violet-300"
                : "text-[var(--fg-muted)]"
            }`}
          >
            <Sparkles className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => handleToggleCollapse(true)}
            title="暂时收起雪龙娘"
            aria-label="暂时收起雪龙娘"
            className="ice-glass-strong flex h-7 w-7 items-center justify-center rounded-full text-[var(--fg-muted)] shadow-md transition hover:scale-105 hover:text-[var(--fg-primary)]"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
