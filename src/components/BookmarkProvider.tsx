"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  FileText,
  ListTree,
  Trash2,
  X,
} from "lucide-react";
import type { PostMeta } from "@/lib/content";
import { CrystalImage } from "./CrystalImage";

const BOOKMARKS_KEY = "yukilog-bookmarks-v1";

export interface BookmarkedPost {
  slug: string;
  title: string;
  category: string;
  date: string;
  cover: string;
  readingTime: number;
  summary: string;
  savedAt: number;
}

interface BookmarkContextValue {
  bookmarks: BookmarkedPost[];
  isBookmarked: (slug: string) => boolean;
  toggleBookmark: (post: PostMeta | BookmarkedPost) => void;
  removeBookmark: (slug: string) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  previewPost: PostMeta | null;
  openPreview: (post: PostMeta) => void;
  closePreview: () => void;
}

const BookmarkContext = createContext<BookmarkContextValue>({
  bookmarks: [],
  isBookmarked: () => false,
  toggleBookmark: () => {},
  removeBookmark: () => {},
  drawerOpen: false,
  setDrawerOpen: () => {},
  previewPost: null,
  openPreview: () => {},
  closePreview: () => {},
});

export function BookmarkProvider({ children }: { children: React.ReactNode }) {
  const [bookmarks, setBookmarks] = useState<BookmarkedPost[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [previewPost, setPreviewPost] = useState<PostMeta | null>(null);
  const [mounted, setMounted] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = window.localStorage.getItem(BOOKMARKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setBookmarks(parsed);
        }
      }
    } catch {
      // ignore corrupted local storage
    }
  }, []);

  useEffect(() => {
    if (!drawerOpen && !previewPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewPost(null);
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, previewPost]);

  const persist = useCallback((next: BookmarkedPost[]) => {
    setBookmarks(next);
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const flashToast = useCallback((text: string) => {
    setToastText(text);
    window.setTimeout(() => {
      setToastText((curr) => (curr === text ? null : curr));
    }, 1800);
  }, []);

  const isBookmarked = useCallback(
    (slug: string) => bookmarks.some((b) => b.slug === slug),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    (post: PostMeta | BookmarkedPost) => {
      const exists = bookmarks.some((b) => b.slug === post.slug);
      if (exists) {
        persist(bookmarks.filter((b) => b.slug !== post.slug));
        flashToast("已从雪境书签夹移出");
      } else {
        const entry: BookmarkedPost = {
          slug: post.slug,
          title: post.title,
          category: post.category,
          date: post.date,
          cover: post.cover,
          readingTime: post.readingTime,
          summary: post.summary,
          savedAt: Date.now(),
        };
        persist([entry, ...bookmarks]);
        flashToast("已夹入「雪境书签夹」");
      }
    },
    [bookmarks, persist, flashToast]
  );

  const removeBookmark = useCallback(
    (slug: string) => {
      persist(bookmarks.filter((b) => b.slug !== slug));
    },
    [bookmarks, persist]
  );

  const openPreview = useCallback((post: PostMeta) => {
    setPreviewPost(post);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewPost(null);
  }, []);

  return (
    <BookmarkContext.Provider
      value={{
        bookmarks,
        isBookmarked,
        toggleBookmark,
        removeBookmark,
        drawerOpen,
        setDrawerOpen,
        previewPost,
        openPreview,
        closePreview,
      }}
    >
      {children}

      {/* Quiet Micro Toast for Bookmark Clip/Unclip */}
      {mounted &&
        toastText &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-20 z-[98] -translate-x-1/2 rounded-full border border-white/75 bg-white/88 px-4 py-1.5 text-xs font-semibold text-sky-800 shadow-[0_12px_30px_-10px_rgba(14,116,198,0.45)] backdrop-blur-xl dark:border-sky-300/30 dark:bg-slate-900/90 dark:text-sky-200"
          >
            <span className="inline-flex items-center gap-1.5">
              <Bookmark className="h-3.5 w-3.5 fill-sky-500 text-sky-500" />
              {toastText}
            </span>
          </div>,
          document.body
        )}

      {/* ==================== BOOK-LEAF QUICK PREVIEW MODAL ==================== */}
      {mounted &&
        previewPost &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`文章速览：${previewPost.title}`}
            className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-950/38 p-4 backdrop-blur-sm"
            onClick={closePreview}
          >
            <div
              className="ice-glass-strong relative w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/75 shadow-[0_28px_72px_-20px_rgba(12,74,110,0.5)] dark:border-sky-300/25"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cover Header Strip */}
              <div className="relative h-44 w-full overflow-hidden sm:h-48">
                <CrystalImage
                  src={previewPost.cover}
                  alt={previewPost.title}
                  thumbWidth={640}
                  quality={82}
                  priority
                  wrapperClassName="relative h-full w-full overflow-hidden"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-slate-950/15" />

                <div className="absolute left-5 top-4 flex items-center gap-2">
                  <span className="rounded-full border border-white/35 bg-slate-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                    {previewPost.category}
                  </span>
                  <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-sky-100 backdrop-blur-md">
                    BOOK PREVIEW
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="关闭文章速览"
                  className="absolute right-4 top-4 rounded-full border border-white/40 bg-slate-950/45 p-1.5 text-white backdrop-blur-md transition hover:bg-slate-950/75"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="absolute inset-x-5 bottom-4 text-white">
                  <h3 className="text-lg font-bold leading-snug sm:text-xl">
                    {previewPost.title}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-sky-100/85">
                    <span>{previewPost.date.replace(/-/g, ".")}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      约 {previewPost.readingTime} 分钟
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {previewPost.wordCount} 字
                    </span>
                  </div>
                </div>
              </div>

              {/* Book-Leaf Editorial Body */}
              <div className="max-h-[54vh] space-y-4 overflow-y-auto p-5 sm:p-6">
                <p className="text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
                  {previewPost.summary}
                </p>

                {previewPost.highlightQuote && (
                  <blockquote className="rounded-2xl border-l-2 border-sky-400 bg-sky-500/8 px-4 py-3 text-xs italic leading-relaxed text-[var(--fg-secondary)] dark:bg-sky-400/10">
                    “{previewPost.highlightQuote}”
                  </blockquote>
                )}

                {previewPost.outline && previewPost.outline.length > 0 && (
                  <div className="rounded-2xl border border-sky-900/8 bg-white/45 p-4 dark:border-sky-200/12 dark:bg-slate-900/40">
                    <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--fg-primary)]">
                      <ListTree className="h-3.5 w-3.5 text-sky-500" />
                      <span>章节目录速览（点击直达对应小节）</span>
                    </div>
                    <ol className="space-y-1.5">
                      {previewPost.outline.map((h, idx) => (
                        <li key={h.id}>
                          <Link
                            href={`/posts/${previewPost.slug}#${h.id}`}
                            onClick={closePreview}
                            className={`group flex items-baseline gap-2 rounded-lg px-2 py-1 text-xs transition hover:bg-sky-500/10 hover:text-sky-700 dark:hover:text-sky-200 ${
                              h.level === 3
                                ? "pl-6 text-[var(--fg-muted)]"
                                : "font-medium text-[var(--fg-primary)]"
                            }`}
                          >
                            <span className="font-mono text-[10px] text-sky-500/80">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="truncate">{h.text}</span>
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-900/10 px-5 py-4 sm:px-6 dark:border-sky-200/12">
                <button
                  type="button"
                  onClick={() => toggleBookmark(previewPost)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98] ${
                    isBookmarked(previewPost.slug)
                      ? "border-sky-400/70 bg-sky-500/14 text-sky-700 dark:text-sky-200"
                      : "border-sky-900/12 bg-white/60 text-[var(--fg-primary)] hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/50"
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      isBookmarked(previewPost.slug)
                        ? "fill-sky-500 text-sky-500"
                        : "text-sky-500"
                    }`}
                  />
                  <span>
                    {isBookmarked(previewPost.slug)
                      ? "已夹入书签夹"
                      : "夹入雪境书签"}
                  </span>
                </button>

                <Link
                  href={`/posts/${previewPost.slug}`}
                  onClick={closePreview}
                  className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>打开全文阅读</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ==================== SLIDE-OVER SNOWFIELD BOOKMARK DRAWER ==================== */}
      {mounted &&
        drawerOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="雪境收藏书签夹"
            className="fixed inset-0 z-[96] flex justify-end bg-slate-950/32 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              className="ice-glass-strong flex h-full w-full max-w-md flex-col border-l border-white/70 p-6 shadow-2xl dark:border-sky-300/20"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-sky-900/10 pb-4 dark:border-sky-200/12">
                <div>
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-4 w-4 fill-sky-500 text-sky-500" />
                    <h3 className="text-base font-bold text-[var(--fg-primary)]">
                      雪境书签夹
                    </h3>
                    <span className="rounded-full bg-sky-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-700 dark:text-sky-200">
                      {bookmarks.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                    收藏在此设备的冬日文章书签，随时翻开续读
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="关闭书签夹"
                  className="rounded-full border border-sky-900/10 bg-white/60 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-900/50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
                {bookmarks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sky-900/15 py-16 text-center dark:border-sky-200/15">
                    <Bookmark className="h-8 w-8 text-sky-400/55" />
                    <p className="mt-3 text-sm font-semibold text-[var(--fg-primary)]">
                      书签夹还是空的
                    </p>
                    <p className="mt-1 max-w-[220px] text-xs text-[var(--fg-muted)]">
                      点击任意文章卡片右上角的书签图标，即可把喜欢的文章夹进这里
                    </p>
                  </div>
                ) : (
                  bookmarks.map((item) => (
                    <div
                      key={item.slug}
                      className="group flex items-start gap-3 rounded-2xl border border-sky-900/10 bg-white/55 p-3 transition hover:border-sky-400/60 dark:border-sky-200/12 dark:bg-slate-900/45"
                    >
                      <Link
                        href={`/posts/${item.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="h-16 w-24 shrink-0 overflow-hidden rounded-xl"
                      >
                        <CrystalImage
                          src={item.cover}
                          alt={item.title}
                          thumbWidth={320}
                          quality={78}
                          wrapperClassName="relative h-full w-full overflow-hidden"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/posts/${item.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="line-clamp-2 text-xs font-bold leading-snug text-[var(--fg-primary)] transition hover:text-sky-600 dark:hover:text-sky-300"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 font-mono text-[10px] text-[var(--fg-muted)]">
                          {item.category} · {item.date.replace(/-/g, ".")} ·{" "}
                          {item.readingTime} min
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeBookmark(item.slug)}
                        aria-label={`移出书签：${item.title}`}
                        title="移出书签夹"
                        className="shrink-0 rounded-lg p-1.5 text-[var(--fg-muted)] transition hover:bg-rose-500/12 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks() {
  return useContext(BookmarkContext);
}

/**
 * Quiet Editorial Trigger to open the Snowfield Bookmark Drawer
 */
export function BookmarkDrawerButton() {
  const { bookmarks, setDrawerOpen } = useBookmarks();
  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)] transition hover:text-sky-600 dark:hover:text-sky-300"
    >
      <Bookmark
        className={`h-3.5 w-3.5 transition ${
          bookmarks.length > 0
            ? "fill-sky-500 text-sky-500"
            : "text-sky-500/80 group-hover:text-sky-500"
        }`}
      />
      <span>书签夹</span>
      {bookmarks.length > 0 && (
        <span className="rounded-full bg-sky-500/14 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-sky-700 dark:text-sky-200">
          {bookmarks.length}
        </span>
      )}
    </button>
  );
}

/**
 * Inline Bookmark Clip Button for Article Detail Page
 */
export function PostBookmarkButton({ post }: { post: PostMeta }) {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const saved = isBookmarked(post.slug);
  return (
    <button
      type="button"
      onClick={() => toggleBookmark(post)}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.97] ${
        saved
          ? "border-sky-400/70 bg-sky-500/15 text-sky-700 dark:text-sky-200"
          : "border-sky-300/45 bg-white/55 text-[var(--fg-secondary)] hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/45 dark:hover:text-sky-200"
      }`}
    >
      <Bookmark
        className={`h-3.5 w-3.5 ${
          saved ? "fill-sky-500 text-sky-500" : "text-sky-500"
        }`}
      />
      <span>{saved ? "已夹入书签" : "夹入书签"}</span>
    </button>
  );
}
