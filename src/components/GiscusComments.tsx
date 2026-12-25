"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquareHeart, Snowflake, Sparkles } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { useYukiTheme } from "./ThemeProvider";

const PROD_ORIGIN = "https://makicat.cn";
const THEME_VERSION = "v1";

function resolveThemeUrl(mode: "light" | "dark"): string {
  const baseOrigin =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? window.location.origin
      : PROD_ORIGIN;
  return `${baseOrigin}/giscus-ice-${mode}.css?${THEME_VERSION}`;
}

export function GiscusComments({ term }: { term: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const { theme } = useYukiTheme();
  const { repo, repoId, category, categoryId } = siteConfig.giscus;
  const configured = Boolean(repo && repoId && categoryId);

  const giscusTheme = useMemo(
    () => resolveThemeUrl(theme === "dark" ? "dark" : "light"),
    [theme]
  );

  // Defer external giscus.app script load until user actually scrolls near the comment section
  useEffect(() => {
    if (!configured || inView) return;
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [configured, inView]);

  // Mount Giscus once per discussion term after entering viewport proximity
  useEffect(() => {
    if (!configured || !inView || !containerRef.current) return;

    const container = containerRef.current;
    container.innerHTML = "";

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-repo", repo);
    script.setAttribute("data-repo-id", repoId);
    script.setAttribute("data-category", category);
    script.setAttribute("data-category-id", categoryId);
    script.setAttribute("data-mapping", "specific");
    script.setAttribute("data-term", term);
    script.setAttribute("data-strict", "0");
    script.setAttribute("data-reactions-enabled", "1");
    script.setAttribute("data-emit-metadata", "0");
    script.setAttribute("data-input-position", "top");
    script.setAttribute("data-theme", giscusTheme);
    script.setAttribute("data-lang", "zh-CN");
    script.setAttribute("data-loading", "lazy");

    container.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured, inView, repo, repoId, category, categoryId, term]);

  // Smoothly sync custom ice-glass Giscus theme via postMessage when toggling Day/Night
  useEffect(() => {
    if (!configured || !containerRef.current) return;
    const iframe = containerRef.current.querySelector<HTMLIFrameElement>(
      "iframe.giscus-frame"
    );
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      { giscus: { setConfig: { theme: giscusTheme } } },
      "https://giscus.app"
    );
  }, [configured, giscusTheme]);

  return (
    <section
      ref={sectionRef}
      className="ice-glass relative mt-10 overflow-hidden rounded-[2rem] border border-white/60 p-6 shadow-[0_18px_50px_-18px_rgba(14,165,233,0.28)] sm:p-8 dark:border-sky-300/25"
    >
      {/* Signature Pastel Ice-to-Sakura Top Hairline Ribbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
      />

      {/* Soft Ambient Crystal Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-sky-400/20 blur-3xl dark:bg-sky-400/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-pink-300/18 blur-3xl dark:bg-pink-400/12"
      />

      {/* Dreamy Header Bar */}
      <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/25 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400/25 via-cyan-300/25 to-pink-300/25 text-sky-600 shadow-inner dark:text-sky-300">
            <MessageSquareHeart className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-lg">
                雪境留言板
              </h2>
              <span className="ice-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-200">
                <Snowflake className="h-3 w-3 text-sky-500" />
                <span>冰雪毛玻璃主题</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              欢迎留下你的足迹、交流与二次元贴贴～支持 Markdown 与表情回应 ✨
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 bg-white/45 px-3 py-1 text-[11px] font-semibold text-sky-700 dark:bg-slate-900/45 dark:text-sky-200">
          <Sparkles className="h-3 w-3 text-pink-400" />
          <span>GitHub 实时同步</span>
        </span>
      </div>

      {/* Giscus Embed Area */}
      {configured ? (
        <div
          ref={containerRef}
          className="relative [&_.giscus-frame]:w-full [&_.giscus-frame]:[color-scheme:normal]"
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-sky-400/45 bg-sky-500/5 p-5 text-sm leading-relaxed text-[var(--fg-secondary)]">
          <p className="font-medium text-[var(--fg-primary)]">
            ❄️ 尚未绑定 GitHub Discussions（Giscus 评论即插即用）
          </p>
          <p className="mt-2">
            配置{" "}
            <code className="rounded bg-sky-500/12 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_GISCUS_*
            </code>{" "}
            环境变量后即可激活评论区。
          </p>
        </div>
      )}
    </section>
  );
}
