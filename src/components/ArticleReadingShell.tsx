"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BookOpenCheck, Check, Link2, Type } from "lucide-react";

type FontSizePreset = "sm" | "md" | "lg";

const FONT_STORAGE_KEY = "yukilog-article-font-size";

const FONT_SIZE_CLASS: Record<FontSizePreset, string> = {
  sm: "[&_.yuki-prose]:text-[14.5px] [&_.yuki-prose]:leading-7",
  md: "[&_.yuki-prose]:text-[15.5px] [&_.yuki-prose]:leading-8",
  lg: "[&_.yuki-prose]:text-[17px] [&_.yuki-prose]:leading-[1.95]",
};

export function ArticleReadingShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer: ReactNode;
}) {
  const [fontSize, setFontSize] = useState<FontSizePreset>("md");
  const [focusMode, setFocusMode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(FONT_STORAGE_KEY) as FontSizePreset | null;
      if (saved === "sm" || saved === "md" || saved === "lg") {
        setFontSize(saved);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  useEffect(() => {
    if (focusMode) {
      document.documentElement.dataset.readingFocus = "1";
    } else {
      delete document.documentElement.dataset.readingFocus;
    }
    return () => {
      delete document.documentElement.dataset.readingFocus;
    };
  }, [focusMode]);

  const changeFontSize = (next: FontSizePreset) => {
    setFontSize(next);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopiedLink(true);
      } finally {
        document.body.removeChild(ta);
      }
    }
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <article
      data-testid="article-reading-shell"
      className={`rounded-[2rem] p-6 transition-colors duration-300 sm:p-10 ${
        focusMode
          ? "border border-white/85 bg-white/94 shadow-[0_24px_64px_-20px_rgba(12,74,110,0.22)] backdrop-blur-xl dark:border-sky-200/20 dark:bg-slate-950/92"
          : "ice-glass"
      } ${FONT_SIZE_CLASS[fontSize]}`}
    >
      {/* Compact Magazine Reading Toolbar */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-2.5 border-b border-sky-900/8 pb-4 dark:border-sky-200/10">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-muted)]">
          <Type className="h-3.5 w-3.5 text-sky-500 dark:text-cyan-300" />
          <span>字号</span>
          <div className="ml-1 inline-flex items-center rounded-full border border-sky-900/10 bg-white/55 p-0.5 dark:border-sky-200/14 dark:bg-slate-900/55">
            {(
              [
                { id: "sm", label: "小" },
                { id: "md", label: "标准" },
                { id: "lg", label: "大" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => changeFontSize(opt.id)}
                aria-pressed={fontSize === opt.id}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  fontSize === opt.id
                    ? "bg-sky-500 text-white shadow-sm"
                    : "text-[var(--fg-secondary)] hover:text-sky-700 dark:hover:text-sky-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFocusMode((prev) => !prev)}
            aria-pressed={focusMode}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition active:scale-95 ${
              focusMode
                ? "border-sky-400/75 bg-sky-500/18 text-sky-800 dark:border-cyan-300/50 dark:bg-cyan-400/18 dark:text-cyan-200"
                : "border-sky-900/10 bg-white/55 text-[var(--fg-secondary)] hover:border-sky-400/65 hover:text-sky-700 dark:border-sky-200/14 dark:bg-slate-900/55 dark:hover:text-sky-200"
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            <span>{focusMode ? "退出纯净阅读" : "纯净阅读"}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition active:scale-95 ${
              copiedLink
                ? "border-emerald-400/70 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300"
                : "border-sky-900/10 bg-white/55 text-[var(--fg-secondary)] hover:border-sky-400/65 hover:text-sky-700 dark:border-sky-200/14 dark:bg-slate-900/55 dark:hover:text-sky-200"
            }`}
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>已复制链接</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                <span>复制链接</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="yuki-prose">{children}</div>

      {footer}
    </article>
  );
}
