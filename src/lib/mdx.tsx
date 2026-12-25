import React from "react";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { codeToHtml } from "shiki";
import { slugifyHeading } from "./content";
import { getOptimizedImageUrl } from "./media";
import { CopyCodeButton } from "@/components/CopyCodeButton";
import { IceVideo } from "@/components/IceVideo";

// In-memory LRU caches so dynamic /posts/[slug] visits skip repeated MDX compile & Shiki WASM work
type EvaluatedMdxComponent = Awaited<ReturnType<typeof evaluate>>["default"];
const SHIKI_CACHE_MAX = 256;
const MDX_CACHE_MAX = 64;
const shikiHtmlCache = new Map<string, string>();
const compiledMdxCache = new Map<string, EvaluatedMdxComponent>();

function setLru<K, V>(cache: Map<K, V>, key: K, value: V, max: number) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= max) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

async function getHighlightedHtml(code: string, lang: string): Promise<string> {
  const trimmed = code.trimEnd();
  const safeLang = lang || "text";
  const cacheKey = `${safeLang}\0${trimmed}`;
  const cached = shikiHtmlCache.get(cacheKey);
  if (cached !== undefined) {
    setLru(shikiHtmlCache, cacheKey, cached, SHIKI_CACHE_MAX);
    return cached;
  }

  let html = "";
  try {
    html = await codeToHtml(trimmed, {
      lang: safeLang,
      theme: "tokyo-night",
    });
  } catch {
    html = await codeToHtml(trimmed, {
      lang: "text",
      theme: "tokyo-night",
    });
  }

  setLru(shikiHtmlCache, cacheKey, html, SHIKI_CACHE_MAX);
  return html;
}

async function getCompiledMdx(source: string): Promise<EvaluatedMdxComponent> {
  const cached = compiledMdxCache.get(source);
  if (cached) {
    setLru(compiledMdxCache, source, cached, MDX_CACHE_MAX);
    return cached;
  }
  const { default: MDXContent } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm],
  });
  setLru(compiledMdxCache, source, MDXContent, MDX_CACHE_MAX);
  return MDXContent;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function IceCallout({
  title = "雪境小记",
  type = "info",
  children,
}: {
  title?: string;
  type?: "info" | "tip" | "warn";
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-sky-400/50 bg-sky-500/10 text-sky-900 dark:text-sky-100",
    tip: "border-cyan-400/50 bg-cyan-500/10 text-cyan-950 dark:text-cyan-100",
    warn: "border-indigo-400/50 bg-indigo-500/10 text-indigo-950 dark:text-indigo-100",
  }[type];

  const badge = {
    info: "❄️",
    tip: "✨",
    warn: "🌙",
  }[type];

  return (
    <div className={`my-6 rounded-2xl border p-4 backdrop-blur-md ${styles}`}>
      <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        <span>{badge}</span>
        <span>{title}</span>
      </div>
      <div className="text-sm leading-relaxed opacity-90 [&>p]:my-1">{children}</div>
    </div>
  );
}

function AnimeQuote({
  author,
  work,
  children,
}: {
  author?: string;
  work?: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="ice-glass-subtle my-7 rounded-2xl p-5">
      <blockquote className="!m-0 !border-none !bg-transparent !p-0 text-base italic leading-relaxed text-[var(--fg-primary)]">
        “{children}”
      </blockquote>
      {(author || work) && (
        <figcaption className="mt-3 text-right text-xs font-medium text-sky-600 dark:text-sky-300">
          —— {author}
          {work ? `《${work}》` : ""}
        </figcaption>
      )}
    </figure>
  );
}

async function HighlightedCodeBlock({
  code,
  lang,
}: {
  code: string;
  lang: string;
}) {
  const html = await getHighlightedHtml(code, lang);

  return (
    <div className="group relative my-6 overflow-hidden rounded-2xl border border-sky-300/30 bg-[#1a1b26] shadow-lg">
      <div className="flex items-center justify-between border-b border-sky-200/10 bg-slate-900/70 px-4 py-2 text-xs text-sky-200/80">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-300/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-400/70" />
          <span className="ml-2 font-mono uppercase tracking-wider opacity-75">
            {lang || "code"}
          </span>
        </div>
        <CopyCodeButton code={code.trimEnd()} />
      </div>
      <div
        className="[&_pre]:!m-0 [&_pre]:!rounded-none [&_pre]:!border-none [&_pre]:!bg-transparent [&_pre]:!p-4 [&_pre]:!shadow-none"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

export async function renderMdxContent(source: string) {
  const seen = new Map<string, number>();

  const makeHeading = (Tag: "h2" | "h3") => {
    const Heading = ({ children }: { children?: React.ReactNode }) => {
      const text = extractNodeText(children);
      const baseId = slugifyHeading(text) || "section";
      const count = seen.get(baseId) ?? 0;
      seen.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count}`;

      return (
        <Tag id={id} className="group relative">
          <a
            href={`#${id}`}
            className="!no-underline opacity-60 transition group-hover:opacity-100"
            aria-label={`跳转到 ${text}`}
          >
            <span className="mr-1.5 text-sky-400">#</span>
          </a>
          <span>{children}</span>
        </Tag>
      );
    };
    return Heading;
  };

  const Pre = async ({ children }: { children?: React.ReactNode }) => {
    if (
      React.isValidElement<{ className?: string; children?: React.ReactNode }>(
        children
      )
    ) {
      const className = children.props.className || "";
      const lang = className.replace(/^language-/, "");
      const code = extractNodeText(children.props.children);
      return <HighlightedCodeBlock code={code} lang={lang} />;
    }
    return <pre>{children}</pre>;
  };

  const MDXContent = await getCompiledMdx(source);

  const MdxImg = (props: React.ImgHTMLAttributes<HTMLImageElement>) => {
    const rawSrc = typeof props.src === "string" ? props.src : "";
    const optimizedSrc = rawSrc ? getOptimizedImageUrl(rawSrc, 1280, 84) : rawSrc;
    return (
      <img
        {...props}
        src={optimizedSrc}
        loading={props.loading || "lazy"}
        decoding={props.decoding || "async"}
        data-zoomable="true"
        data-zoom-src={rawSrc || undefined}
      />
    );
  };

  return (
    <MDXContent
      components={{
        h2: makeHeading("h2"),
        h3: makeHeading("h3"),
        pre: Pre as unknown as React.ComponentType<React.HTMLAttributes<HTMLPreElement>>,
        img: MdxImg,
        IceCallout,
        AnimeQuote,
        IceVideo,
      }}
    />
  );
}
