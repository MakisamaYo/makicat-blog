"use client";

import { useEffect, useRef } from "react";
import { MessageSquareHeart } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { useYukiTheme } from "./ThemeProvider";

export function GiscusComments({ term }: { term: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useYukiTheme();
  const { repo, repoId, category, categoryId } = siteConfig.giscus;
  const configured = Boolean(repo && repoId && categoryId);

  const giscusTheme =
    theme === "dark" ? "transparent_dark" : "light_protanopia";

  // Mount Giscus once per discussion term
  useEffect(() => {
    if (!configured || !containerRef.current) return;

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
  }, [configured, repo, repoId, category, categoryId, term]);

  // Smoothly sync Giscus theme via postMessage when toggling Day/Night without iframe flicker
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
    <section className="ice-glass mt-10 rounded-3xl p-6 sm:p-8">
      <div className="mb-4 flex items-center gap-2 text-base font-bold text-[var(--fg-primary)]">
        <MessageSquareHeart className="h-5 w-5 text-sky-500" />
        <span>雪境留言板 · Giscus 评论</span>
      </div>

      {configured ? (
        <div ref={containerRef} />
      ) : (
        <div className="rounded-2xl border border-dashed border-sky-400/45 bg-sky-500/5 p-5 text-sm leading-relaxed text-[var(--fg-secondary)]">
          <p className="font-medium text-[var(--fg-primary)]">
            ❄️ 尚未绑定 GitHub Discussions（Giscus 评论即插即用）
          </p>
          <p className="mt-2">
            只需在你的 GitHub 仓库开启 Discussions，访问{" "}
            <a
              href="https://giscus.app/zh-CN"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-sky-600 underline dark:text-sky-300"
            >
              giscus.app
            </a>{" "}
            获取参数，并配置到{" "}
            <code className="rounded bg-sky-500/12 px-1.5 py-0.5 text-xs">
              .env.local
            </code>{" "}
            或 Vercel 环境变量中的{" "}
            <code className="rounded bg-sky-500/12 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_GISCUS_REPO
            </code>
            、
            <code className="rounded bg-sky-500/12 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_GISCUS_REPO_ID
            </code>{" "}
            与{" "}
            <code className="rounded bg-sky-500/12 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_GISCUS_CATEGORY_ID
            </code>
            ，评论区将自动随昼夜主题无缝渲染。
          </p>
        </div>
      )}
    </section>
  );
}
