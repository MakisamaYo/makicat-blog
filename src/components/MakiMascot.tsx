"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Compass, Heart, Minimize2, Sparkles } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { useYukiTheme } from "./ThemeProvider";

const PAT_LINES = [
  "喵呜～再摸下去耳朵要变成冰激凌啦！(〃∀〃)",
  "呼噜呼噜…今天也要开开心心写代码哦 ❄️",
  "哼、哼！才不是因为喜欢被摸头才摇尾巴的呢 🐾",
  "好感度 +1！送你一片刚接住的六角雪花 ✨",
  "要不要顺便去右边抽一签今天的冰雪运势呀？",
  "累了的话点右下角黑胶放首八音盒休息一下吧 🎧",
];

function getContextLine(pathname: string): string {
  const hour = new Date().getHours();
  if (pathname.startsWith("/moments")) {
    return "欢迎翻看我的日常碎碎念～悬停视频还能预览哦 🎬";
  }
  if (pathname.startsWith("/gallery")) {
    return "相册里每一张都是壁纸级珍藏，点开大图还能用方向键切图哦 📷✨";
  }
  if (pathname.startsWith("/music")) {
    return "戴上耳机听首冬日旋律吧～切到别的页面音乐也不会中断哦 🎧❄️";
  }
  if (pathname.startsWith("/acg")) {
    return "这里是私藏番剧和游戏手账！有同好记得去友链留言 🐾";
  }
  if (pathname.startsWith("/friends")) {
    return "海内存知己，雪落共此时～欢迎交换友链串门！❄️";
  }
  if (pathname.startsWith("/about")) {
    return "嘿嘿，被你发现关于 Maki Cat 的秘密档案啦 ✨";
  }
  if (pathname.startsWith("/posts/")) {
    return "慢慢读吧～右侧有吸顶目录，图片也都能点击放大哦 🔍";
  }
  if (hour >= 5 && hour < 11) return "早安喵！来杯温热可可开启今天的冬日之旅吧 ☀️❄️";
  if (hour >= 11 && hour < 17) return "午后好呀～点我摸摸头，或者试试「任意门」随机漫游 🐾";
  if (hour >= 17 && hour < 21) return "现在是最温柔的蓝调时刻，雪花落下来啦 💙❄️";
  return "夜深啦，别太熬夜哦～切到极光雪夜模式更护眼 🌙✨";
}

export function MakiMascot() {
  const pathname = usePathname();
  const router = useRouter();
  const { clickFx, toggleClickFx } = useYukiTheme();

  const [minimized, setMinimized] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [message, setMessage] = useState("欢迎来到 Maki Cat の小破站喵 ❄️");
  const [wiggling, setWiggling] = useState(false);
  const [pats, setPats] = useState(0);
  const [teleporting, setTeleporting] = useState(false);

  useEffect(() => {
    const savedPats = Number(localStorage.getItem("yukilog-maki-pats") || "0");
    if (Number.isFinite(savedPats) && savedPats > 0) setPats(savedPats);
  }, []);

  useEffect(() => {
    setMessage(getContextLine(pathname));
  }, [pathname]);

  const handlePat = () => {
    const nextPats = pats + 1;
    setPats(nextPats);
    localStorage.setItem("yukilog-maki-pats", String(nextPats));
    setWiggling(true);
    setBubbleOpen(true);
    setMessage(PAT_LINES[nextPats % PAT_LINES.length]);
    window.setTimeout(() => setWiggling(false), 580);
  };

  const handleRandomPortal = async () => {
    if (teleporting) return;
    setTeleporting(true);
    setBubbleOpen(true);
    setMessage("🌀 任意门开启！带你随机瞬移到小破站的一处角落...");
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
      }, 260);
    } catch {
      router.push("/posts");
      setTeleporting(false);
    }
  };

  if (pathname.startsWith("/admin")) {
    return null;
  }

  if (minimized) {
    return (
      <div className="fixed bottom-4 left-4 z-40 sm:bottom-6 sm:left-6">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="唤出 Maki Cat 看板小猫"
          title="唤出 Maki Cat"
          className="ice-glass-strong flex h-11 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-xs font-semibold text-sky-700 transition hover:scale-105 hover:border-sky-400 dark:text-sky-200"
        >
          <img
            src={siteConfig.author.avatar}
            alt="Maki Cat"
            className="h-8 w-8 rounded-full border border-white/80 object-cover"
          />
          <span className="hidden sm:inline">🐾 唤出小猫</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2 sm:bottom-6 sm:left-6">
      {/* Speech Bubble */}
      {bubbleOpen && (
        <div className="ice-glass-strong max-w-[245px] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-xs leading-relaxed text-[var(--fg-primary)] shadow-lg sm:max-w-[270px]">
          <p>{message}</p>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-sky-300/25 pt-1.5 text-[10px] text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1 font-medium text-sky-600 dark:text-sky-300">
              <Heart className="h-3 w-3 fill-sky-400 text-sky-400" />
              好感度 {pats}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleRandomPortal}
                disabled={teleporting}
                title="随机逛一处页面"
                className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-700 transition hover:bg-sky-500/30 dark:text-sky-200"
              >
                <Compass className={`h-3 w-3 ${teleporting ? "animate-spin" : ""}`} />
                任意门
              </button>
              <button
                type="button"
                onClick={toggleClickFx}
                title={clickFx ? "关闭全站点击特效" : "开启全站点击特效"}
                className={`rounded-full px-1.5 py-0.5 font-semibold transition ${
                  clickFx
                    ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-200"
                    : "text-[var(--fg-muted)] hover:bg-white/40"
                }`}
              >
                <Sparkles className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="收起看板小猫"
                title="收起小猫"
                className="rounded-full p-0.5 text-[var(--fg-muted)] hover:bg-sky-500/15 hover:text-[var(--fg-primary)]"
              >
                <Minimize2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Cat Mascot Avatar */}
      <button
        type="button"
        onClick={handlePat}
        aria-label="摸摸 Maki Cat 的头"
        title="点我摸摸头 🐾"
        className={`group relative flex items-center gap-2 rounded-full border border-white/75 bg-white/65 p-1 pr-3 shadow-lg shadow-sky-400/30 backdrop-blur-xl transition hover:scale-105 hover:border-sky-400 dark:border-sky-300/40 dark:bg-slate-900/70 ${
          wiggling ? "animate-mascot-wiggle" : ""
        }`}
      >
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-sky-300/80">
          <img
            src={siteConfig.author.avatar}
            alt="Maki Cat 看板娘"
            className="h-full w-full object-cover"
          />
          {wiggling && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-sky-400/25 text-base">
              ♡
            </span>
          )}
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-xs font-bold text-[var(--fg-primary)]">Maki Cat</p>
          <p className="text-[10px] text-sky-600 dark:text-sky-300">
            点我摸摸头 🐾
          </p>
        </div>
      </button>
    </div>
  );
}
