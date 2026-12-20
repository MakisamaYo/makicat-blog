"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Snowflake, Sparkles } from "lucide-react";

interface FortuneSlip {
  grade: string;
  subtitle: string;
  luckyColor: string;
  colorHex: string;
  luckyItem: string;
  good: string;
  avoid: string;
  quote: string;
  work: string;
}

const FORTUNE_POOL: FortuneSlip[] = [
  {
    grade: "超大吉",
    subtitle: "极光降临 · 万事胜意",
    luckyColor: "极光冰蓝",
    colorHex: "#38bdf8",
    luckyItem: "加满棉花糖的热可可",
    good: "写新代码、重温神回番剧、记录灵感",
    avoid: "过度内耗与熬夜赶工",
    quote: "即便只是人生中短短不到百分之一的时间，也足以照亮往后的旅途。",
    work: "《葬送的芙莉莲》",
  },
  {
    grade: "雪吉",
    subtitle: "初雪晴空 · 思路清澈",
    luckyColor: "初雪银白",
    colorHex: "#bae6fd",
    luckyItem: "玻璃雪花镇纸",
    good: "整理书桌、蓝调散步、发一条带图碎碎念",
    avoid: "忘记提交 Git Commit",
    quote: "只要心怀温柔，即便是寒冷的冬夜也能开出光的花。",
    work: "《紫罗兰永恒花园》",
  },
  {
    grade: "喵吉",
    subtitle: "猫猫护体 · 幸运翻倍",
    luckyColor: "雾凇淡紫",
    colorHex: "#818cf8",
    luckyItem: "降噪耳机 + 动漫 OST",
    good: "打一局喜欢的独立游戏、摸摸看板小猫",
    avoid: "空腹喝冰美式",
    quote: "就算有点笨拙也没关系，发出属于自己的声音就很闪耀！",
    work: "《孤独摇滚！》",
  },
  {
    grade: "星吉",
    subtitle: "星光满格 · 灵感迸发",
    luckyColor: "晴海青蓝",
    colorHex: "#22d3ee",
    luckyItem: "机械键盘与暖光台灯",
    good: "重构一段优雅组件、收藏一张新壁纸",
    avoid: "同时开超过 50 个浏览器标签页",
    quote: "我很好奇！每一次微小的好奇心，都是新世界的入口。",
    work: "《冰菓》",
  },
  {
    grade: "冰晶吉",
    subtitle: "静谧治愈 · 细水长流",
    luckyColor: "蓝调钴蓝",
    colorHex: "#60a5fa",
    luckyItem: "便利店海盐热饮",
    good: "早点休息、给好友的博客串门留个言",
    avoid: "盯着报错发呆超过半小时",
    quote: "重要的不是永远停留在原地，而是带着回忆继续向前走。",
    work: "《蔚蓝 Celeste》",
  },
];

export function FortuneCard() {
  const [slip, setSlip] = useState<FortuneSlip | null>(null);
  const [shaking, setShaking] = useState(false);

  const todayKey = () =>
    `yukilog-fortune-${new Date().toISOString().slice(0, 10)}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(todayKey());
      if (saved !== null) {
        const idx = Number(saved);
        if (FORTUNE_POOL[idx]) setSlip(FORTUNE_POOL[idx]);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const drawFortune = () => {
    if (shaking) return;
    setShaking(true);
    window.setTimeout(() => {
      const nextIdx = Math.floor(Math.random() * FORTUNE_POOL.length);
      setSlip(FORTUNE_POOL[nextIdx]);
      try {
        localStorage.setItem(todayKey(), String(nextIdx));
      } catch {
        // ignore
      }
      setShaking(false);
    }, 420);
  };

  return (
    <div className="ice-glass-whisper rounded-3xl p-5">
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-sky-500" />
          <h3 className="text-xs font-bold tracking-[0.12em] text-[var(--fg-primary)]">
            冰雪御神签 · OMIKUJI
          </h3>
        </div>
        {slip && (
          <button
            type="button"
            onClick={drawFortune}
            disabled={shaking}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 transition hover:text-sky-500 dark:text-sky-300"
          >
            <RefreshCw className={`h-3 w-3 ${shaking ? "animate-spin" : ""}`} />
            重抽
          </button>
        )}
      </div>

      {!slip ? (
        <button
          type="button"
          onClick={drawFortune}
          disabled={shaking}
          className={`group flex w-full items-center gap-3.5 rounded-2xl border border-sky-900/10 bg-white/40 px-4 py-4 text-left transition duration-300 hover:border-sky-400/55 hover:bg-white/65 dark:border-sky-200/12 dark:bg-slate-900/35 dark:hover:bg-slate-900/55 ${
            shaking ? "animate-mascot-wiggle" : ""
          }`}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400/90 to-indigo-500/90 text-white shadow-md shadow-sky-400/25 transition duration-300 group-hover:scale-105">
            <Snowflake className="h-5 w-5 animate-spin-slow" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--fg-primary)]">
              {shaking ? "摇签中..." : "摇一摇 · 抽取今日冰雪签"}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
              解锁今日幸运色、宜忌与随机台词
            </p>
          </div>
        </button>
      ) : (
        <div
          className={`space-y-3 border-t border-sky-900/8 pt-3.5 transition duration-300 dark:border-sky-200/10 ${
            shaking ? "scale-95 opacity-60" : "scale-100 opacity-100"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="ice-text-gradient text-2xl font-extrabold tracking-tight">
                {slip.grade}
              </span>
              <p className="mt-0.5 text-[11px] font-medium text-[var(--fg-secondary)]">
                {slip.subtitle}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-900/10 bg-white/55 px-2.5 py-1 text-[11px] font-medium text-[var(--fg-primary)] dark:border-sky-200/15 dark:bg-slate-900/50">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: slip.colorHex }}
              />
              {slip.luckyColor}
            </div>
          </div>

          <div className="space-y-1.5 border-y border-sky-900/8 py-2.5 text-xs text-[var(--fg-secondary)] dark:border-sky-200/10">
            <p>
              <span className="mr-1.5 font-mono text-[10px] font-bold text-sky-600 dark:text-sky-300">
                宜
              </span>
              {slip.good}
            </p>
            <p>
              <span className="mr-1.5 font-mono text-[10px] font-bold text-indigo-500 dark:text-indigo-300">
                忌
              </span>
              {slip.avoid}
            </p>
            <p>
              <span className="mr-1.5 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-300">
                物
              </span>
              {slip.luckyItem}
            </p>
          </div>

          <blockquote className="pl-2.5 text-[11px] italic leading-relaxed text-[var(--fg-secondary)] border-l-2 border-sky-400/70">
            “{slip.quote}”
            <span className="mt-1 block text-right not-italic text-[10px] text-[var(--fg-muted)]">
              —— {slip.work}
            </span>
          </blockquote>
        </div>
      )}
    </div>
  );
}
