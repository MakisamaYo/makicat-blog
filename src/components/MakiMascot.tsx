"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Compass, Heart, Sparkles, X } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { useYukiTheme } from "./ThemeProvider";

const PAT_LINES = [
  "喵呜～再摸下去耳朵要变成冰激凌啦 (〃∀〃)",
  "呼噜呼噜…今天也要开开心心写代码哦 ❄️",
  "哼、哼！才不是因为喜欢被摸头才摇尾巴的呢 🐾",
  "好感度 +1！送你一片刚接住的六角雪花 ✨",
  "累了的话可以去「雪境自习室」开个番茄钟听歌 🎧",
  "点一下「任意门」，让我随机带你逛逛小破站吧 🧭",
];

function getContextLine(pathname: string): string {
  const hour = new Date().getHours();
  if (pathname.startsWith("/moments")) {
    return "欢迎翻看日常碎碎念～多图与视频都支持直接预览哦 🎬";
  }
  if (pathname.startsWith("/gallery")) {
    return "点开任意插画即可开启策展灯箱、实时五色板吸色与放大镜 📷";
  }
  if (pathname.startsWith("/music")) {
    return "戴上耳机听首冬日旋律吧～切到别的页面音乐与桌面歌词也不会断 🎧";
  }
  if (pathname.startsWith("/acg")) {
    return "这里是私藏番剧与游戏手账，顶部还能直接看日常 04:00 刷新倒计时 🐾";
  }
  if (pathname.startsWith("/focus")) {
    return "雪境自习室就绪！开一轮 25 分钟番茄钟，让旋律陪你专注吧 🍅";
  }
  if (pathname.startsWith("/friends")) {
    return "海内存知己，雪落共此时～欢迎交换友链并在雪境留言板打卡 ❄️";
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

export function MakiMascot() {
  const pathname = usePathname();
  const router = useRouter();
  const { clickFx, toggleClickFx } = useYukiTheme();

  // Collapsed sleek pill by default so it never covers page cards
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState("欢迎来到 Maki Cat の小破站 ❄️");
  const [wiggling, setWiggling] = useState(false);
  const [pats, setPats] = useState(0);
  const [patPopId, setPatPopId] = useState(0);
  const [teleporting, setTeleporting] = useState(false);

  useEffect(() => {
    try {
      const savedPats = Number(localStorage.getItem("yukilog-maki-pats") || "0");
      if (Number.isFinite(savedPats) && savedPats > 0) setPats(savedPats);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMessage(getContextLine(pathname));
  }, [pathname]);

  const handlePat = () => {
    const nextPats = pats + 1;
    setPats(nextPats);
    setPatPopId((n) => n + 1);
    try {
      localStorage.setItem("yukilog-maki-pats", String(nextPats));
    } catch {
      // ignore
    }
    setWiggling(true);
    setMessage(PAT_LINES[nextPats % PAT_LINES.length]);
    window.setTimeout(() => setWiggling(false), 560);
  };

  const handleRandomPortal = async () => {
    if (teleporting) return;
    setTeleporting(true);
    setMessage("任意门坐标校准中…正在带你前往小破站的一处角落 🧭");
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

  return (
    <div className="fixed bottom-4 left-4 z-40 sm:bottom-5 sm:left-6">
      {!expanded ? (
        /* Ultra-Clean Compact Editorial Comms Pill (Never blocks page cards!) */
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="展开 Maki Cat 伴随终端"
          title="展开 Maki Cat 伴随终端"
          className="ice-glass-strong group flex items-center gap-2.5 rounded-2xl border border-slate-900/12 p-1.5 pr-3.5 text-left shadow-lg shadow-sky-900/10 transition hover:-translate-y-0.5 hover:border-sky-400/60 dark:border-sky-200/20"
        >
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-white/80 dark:border-sky-300/35">
            <img
              src={siteConfig.author.avatar}
              alt="Maki Cat"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full bg-sky-400 ring-1.5 ring-white dark:ring-slate-900"
            />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.18em] text-sky-700/85 dark:text-sky-300/85">
              <span>MAKI · COMMS</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-800 dark:text-sky-50">
              <span>{bondLevel}</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="inline-flex items-center gap-0.5 text-pink-500 dark:text-pink-300">
                <Heart className="h-2.5 w-2.5 fill-current" />
                {pats}
              </span>
            </div>
          </div>
        </button>
      ) : (
        /* Expanded Japanese Anime Visual-Novel Comms HUD Panel */
        <div className="ice-glass-strong relative w-[296px] overflow-hidden rounded-3xl border border-slate-900/12 p-4 shadow-2xl shadow-sky-900/15 sm:w-[324px] dark:border-sky-200/20">
          {/* Subtle top registration hairline */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-sky-700 dark:text-sky-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.85)] dark:bg-sky-300" />
              <span>COMMS // MAKI CAT</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-slate-900/10 bg-white/55 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] text-slate-600 dark:border-sky-200/15 dark:bg-slate-900/55 dark:text-sky-200">
                BOND {bondLevel}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="收起伴随终端"
                title="收起"
                className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--fg-muted)] transition hover:bg-slate-900/8 hover:text-[var(--fg-primary)] dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Portrait + Visual-Novel Dialogue Frame */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={handlePat}
              aria-label="摸摸 Maki Cat 的头"
              title="点击摸摸头增加好感度"
              className={`group relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-900/12 bg-white/70 p-0.5 shadow-sm transition hover:border-pink-400/70 dark:border-sky-200/25 dark:bg-slate-900/60 ${
                wiggling ? "animate-mascot-wiggle" : ""
              }`}
            >
              <img
                src={siteConfig.author.avatar}
                alt="Maki Cat"
                className="h-full w-full rounded-[13px] object-cover transition duration-300 group-hover:scale-105"
              />
              {patPopId > 0 && wiggling && (
                <span
                  key={patPopId}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center bg-pink-400/25 text-xs font-extrabold text-white backdrop-blur-[1px]"
                >
                  +1 ♡
                </span>
              )}
            </button>

            <div className="min-w-0 flex-1 border-l border-sky-400/35 pl-3">
              <p className="text-xs leading-relaxed font-medium text-slate-800 dark:text-sky-50">
                {message}
              </p>
            </div>
          </div>

          {/* Bottom Architectural Control Bar */}
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-900/10 pt-2.5 dark:border-sky-200/15">
            <button
              type="button"
              onClick={handlePat}
              className="inline-flex items-center gap-1 rounded-xl border border-pink-300/45 bg-pink-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-pink-600 transition hover:bg-pink-500/20 dark:border-pink-400/30 dark:text-pink-300"
            >
              <Heart className="h-3 w-3 fill-current" />
              <span>摸头 · {pats}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRandomPortal}
                disabled={teleporting}
                title="随机传送到站内一处页面"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-900/12 bg-white/60 px-2.5 py-1 text-[10px] font-bold text-slate-700 transition hover:border-sky-400 hover:text-sky-600 dark:border-sky-200/20 dark:bg-slate-900/55 dark:text-sky-100 dark:hover:text-sky-300"
              >
                <Compass
                  className={`h-3 w-3 text-sky-500 ${
                    teleporting ? "animate-spin" : ""
                  }`}
                />
                <span>任意门</span>
              </button>

              <button
                type="button"
                onClick={toggleClickFx}
                title={clickFx ? "关闭全站点击特效" : "开启全站点击特效"}
                aria-label="切换全站点击特效"
                className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-bold transition ${
                  clickFx
                    ? "border-sky-400/50 bg-sky-500/14 text-sky-700 dark:text-sky-200"
                    : "border-slate-900/10 bg-white/40 text-[var(--fg-muted)] dark:border-sky-200/15 dark:bg-slate-900/40"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>{clickFx ? "开" : "关"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
