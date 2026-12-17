import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  MapPin,
  Snowflake,
  Sparkles,
  Tag,
  Tv,
} from "lucide-react";
import {
  getAllAcgItemsAsync,
  getAllBgmTracksAsync,
  getAllGalleryPhotosAsync,
  getAllMomentsAsync,
  getAllPostsAsync,
} from "@/lib/content";
import { getSiteSettingsAsync } from "@/lib/site-settings";
import { siteConfig } from "@/lib/site-config";
import { getOptimizedImageUrl } from "@/lib/media";
import { BilibiliTvIcon } from "@/components/BilibiliTvIcon";
import { PostCard } from "@/components/PostCard";
import { InteractiveAvatar } from "@/components/InteractiveAvatar";
import { HolographicCard } from "@/components/HolographicCard";
import { FortuneCard } from "@/components/FortuneCard";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { PolaroidStrip, type PolaroidPhoto } from "@/components/PolaroidStrip";
import { HomeClockCard } from "@/components/HomeClockCard";
import { HomeBackdropPrism } from "@/components/HomeBackdropPrism";
import { HeroKittyTitle } from "@/components/HeroKittyTitle";
import { HomeMediaBento } from "@/components/HomeMediaBento";
import { HomeCinemaRail } from "@/components/HomeCinemaRail";
import { CinemaSceneDivider } from "@/components/CinemaSceneDivider";
import { CinemaReveal } from "@/components/CinemaReveal";
import { ScrollTaglineReveal } from "@/components/ScrollTaglineReveal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [posts, allMoments, allAcg, allBgm, allGallery, settings] =
    await Promise.all([
      getAllPostsAsync(),
      getAllMomentsAsync(),
      getAllAcgItemsAsync(),
      getAllBgmTracksAsync(),
      getAllGalleryPhotosAsync(),
      getSiteSettingsAsync(),
    ]);

  const moments = allMoments.slice(0, 3);
  const acg = allAcg.slice(0, 3);

  const tagMap = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags) {
      tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
    }
  }
  const tags = Array.from(tagMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const stats = {
    postCount: posts.length,
    momentCount: allMoments.length,
    acgCount: allAcg.length,
    totalWords: posts.reduce((acc, p) => acc + p.wordCount, 0),
  };

  const counts: Record<string, number> = {};
  const addDate = (rawDate: string | undefined) => {
    const key = (rawDate || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    counts[key] = (counts[key] || 0) + 1;
  };
  posts.forEach((p) => addDate(p.date));
  allMoments.forEach((m) => addDate(m.date));
  allAcg.forEach((a) => addDate(a.updatedAt));
  const activity = {
    counts,
    total: posts.length + allMoments.length + allAcg.length,
  };

  const featuredPost = posts.find((p) => p.featured) || posts[0];
  const otherPosts = posts.filter((p) => p.slug !== featuredPost?.slug);

  // Build Polaroid memory wall: 1 frame = 1 Moment (supports multi-photo slow-reveal carousel & direct jump)
  const polaroids: PolaroidPhoto[] = allMoments
    .filter((m) => Array.isArray(m.images) && m.images.length > 0)
    .slice(0, 4)
    .map((m) => ({
      momentId: m.id,
      media: m.images!,
      caption: m.content.replace(/\s+/g, " ").trim().slice(0, 22),
      mood: m.mood,
      date: m.date.slice(0, 10),
    }));

  return (
    <div className="space-y-11">
      {/* Static Zero-Lag 35mm Optical Lens Vignette & Micro Film Grain */}
      <div
        aria-hidden="true"
        className="cinema-optical-vignette pointer-events-none fixed inset-0 z-[5]"
      />
      <div
        aria-hidden="true"
        className="cinema-film-grain pointer-events-none fixed inset-0 z-[6]"
      />
      <HomeCinemaRail />

      {/* Anime Ice-Crystal Hero with 3D Holographic Tilt */}
      <section
        id="scene-hero"
        className="grid scroll-mt-28 grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
      >
        <HolographicCard maxTilt={3.2} className="h-full rounded-3xl lg:col-span-7">
          <div className="ice-glass relative flex h-full flex-col justify-center overflow-hidden rounded-3xl p-6 sm:p-8">
            <div className="ice-pill inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-200">
              <Snowflake className="h-3.5 w-3.5 animate-spin-slow text-sky-500" />
              <span>{settings.authorMood}</span>
            </div>

            <HeroKittyTitle />

            <p className="mt-4 max-w-[680px] text-pretty text-sm leading-relaxed text-[var(--fg-secondary)] sm:text-base">
              {settings.tagline}。这里收纳着我的日常散步、架构随笔、二次元番剧与冬夜歌单，每一页都覆着一层清透的雪花冰晶记录~
            </p>

            {/* Clear Primary CTA + Calm Secondary Links (A4 + B9 active press feedback) */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/posts"
                className="ice-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
              >
                <BookOpen className="h-4 w-4" />
                <span>探索文章馆</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/moments"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-900/12 bg-white/50 px-4 py-2.5 text-sm font-medium text-[var(--fg-primary)] transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sky-400/70 hover:bg-white/80 active:scale-[0.98] dark:border-sky-200/20 dark:bg-slate-900/40 dark:hover:bg-slate-900/70"
              >
                <Sparkles className="h-4 w-4 text-sky-500" />
                <span>生活碎碎念</span>
              </Link>

              <Link
                href="/acg"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-sky-700 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-sky-500/12 active:scale-[0.98] dark:text-sky-200"
              >
                <Tv className="h-4 w-4" />
                <span>二次元角落</span>
              </Link>
            </div>
          </div>
        </HolographicCard>

        {/* Right Hero Column: Anime Character Profile + Standalone Clock Card */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <HolographicCard maxTilt={4.5} className="rounded-3xl">
            <div className="ice-glass relative rounded-3xl p-6">
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
                <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-sky-400/25 blur-2xl" />
              </div>
              <div className="flex items-center gap-4">
                <InteractiveAvatar size="lg" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-semibold text-[var(--fg-primary)]">
                      {settings.authorName}
                    </h2>
                    <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-medium text-sky-600 dark:text-sky-300">
                      {settings.authorHandle}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <a
                      href={siteConfig.author.bilibili}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="访问真纪Makiovo的哔哩哔哩个人空间"
                      title="哔哩哔哩 · 真纪Makiovo 的个人空间"
                      className="group/bili inline-flex items-center gap-1.5 rounded-full border border-[#fb7299]/35 bg-[#fb7299]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#fb7299] transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#fb7299]/70 hover:bg-[#fb7299]/18 hover:shadow-[0_4px_14px_-4px_rgba(251,114,153,0.45)] active:scale-[0.97] dark:border-pink-400/35 dark:bg-pink-500/15 dark:text-pink-300 dark:hover:bg-pink-500/25"
                    >
                      <BilibiliTvIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover/bili:scale-110" />
                      <span>Bilibili · 真纪Makiovo</span>
                    </a>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
                    {settings.authorRole}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[var(--fg-muted)]">
                    <MapPin className="h-3 w-3" />
                    {settings.authorLocation}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-pretty text-sm leading-relaxed text-[var(--fg-secondary)]">
                {settings.authorBio}
              </p>

              {/* Stats Crystal Grid (Nested radius: rounded-3xl 24px outer -> rounded-xl 12px inner) */}
              <div className="mt-5 grid grid-cols-4 gap-2">
                {[
                  { label: "文章", value: stats.postCount, href: "/posts" },
                  { label: "瞬间", value: stats.momentCount, href: "/moments" },
                  { label: "ACG", value: stats.acgCount, href: "/acg" },
                  {
                    label: "千字",
                    value: (stats.totalWords / 1000).toFixed(1),
                    href: "/archive",
                  },
                ].map((s) => (
                  <Link
                    key={s.label}
                    href={s.href}
                    className="rounded-xl border border-sky-300/30 bg-white/45 py-2.5 text-center transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sky-400/60 hover:bg-sky-500/12 active:scale-[0.98] dark:bg-slate-900/40"
                  >
                    <div className="font-mono text-lg font-semibold text-sky-600 dark:text-sky-300">
                      {s.value}
                    </div>
                    <div className="text-xs text-[var(--fg-muted)]">
                      {s.label}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </HolographicCard>

          {/* Standalone Cute Live Clock Card + Creative Crystal Prism Backdrop Switcher side-by-side */}
          <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-[minmax(0,1fr)_148px]">
            <HolographicCard maxTilt={4} className="h-full rounded-3xl">
              <HomeClockCard />
            </HolographicCard>
            <HolographicCard maxTilt={6} className="h-full rounded-3xl">
              <HomeBackdropPrism />
            </HolographicCard>
          </div>
        </div>
      </section>

      {/* Featured Pinned Post with 3D Holo Sheen */}
      {featuredPost && (
        <CinemaReveal>
          <section id="scene-featured" className="scroll-mt-28 space-y-4">
            <CinemaSceneDivider
              cut="CUT 02"
              title="FEATURED REEL"
              meta="50MM F/1.4 · 00:00:24:00"
            />
            <div className="flex items-center justify-between">
              <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
                <Snowflake className="h-4 w-4 text-sky-500" />
                <span>雪境精选</span>
              </h2>
              <Link
                href="/posts"
                className="ice-glass-subtle inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:text-sky-200"
              >
                全部文章 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <HolographicCard maxTilt={2.6} className="rounded-3xl">
              <PostCard post={featuredPost} featured />
            </HolographicCard>
          </section>
        </CinemaReveal>
      )}

      {/* Winter Polaroid Memory Strip */}
      <CinemaReveal>
        <div id="scene-polaroid" className="scroll-mt-28 space-y-4">
          <CinemaSceneDivider
            cut="CUT 03"
            title="POLAROID MEMORIES"
            meta="35MM FILM · 00:00:52:12"
          />
          <PolaroidStrip photos={polaroids} />
        </div>
      </CinemaReveal>

      {/* Sound & Gallery Exhibition Showcase (Live Vinyl + Curated Art Bento) */}
      <CinemaReveal>
        <div id="scene-exhibition" className="scroll-mt-28 space-y-4">
          <CinemaSceneDivider
            cut="CUT 04"
            title="ACOUSTIC & GALLERY"
            meta="ANAMORPHIC · 00:01:28:06"
          />
          <HomeMediaBento tracks={allBgm} photos={allGallery} />
        </div>
      </CinemaReveal>

      {/* Mid-Page Scroll-Driven Tagline Reveal Moment (B11) */}
      <ScrollTaglineReveal />

      {/* Main Content + Bento Sidebar */}
      <CinemaReveal>
        <div id="scene-journal" className="scroll-mt-28 space-y-4">
          <CinemaSceneDivider
            cut="CUT 05"
            title="WINTER CHRONICLE"
            meta="24FPS · 00:02:04:18"
          />
          <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Latest Articles + Activity Heatmap */}
        <div className="space-y-6 lg:col-span-8">
          <h2 className="ice-glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-1.5 text-base font-bold text-[var(--fg-primary)]">
            <BookOpen className="h-4 w-4 text-sky-500" />
            <span>最新文章</span>
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {otherPosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>

          <ActivityHeatmap
            dateCounts={activity.counts}
            totalRecords={activity.total}
          />
        </div>

        {/* Right Sidebar Bento */}
        <aside className="space-y-6 lg:col-span-4">
          <FortuneCard />

          {/* Moments Preview */}
          <div className="ice-glass rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--fg-primary)]">
                <Sparkles className="h-4 w-4 text-cyan-500" />
                <span>最近碎碎念</span>
              </h3>
              <Link
                href="/moments"
                className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-300"
              >
                更多 →
              </Link>
            </div>
            <div className="space-y-3">
              {moments.map((m) => (
                <Link
                  key={m.id}
                  href={`/moments#moment-${m.id}`}
                  className="block rounded-2xl border border-sky-300/25 bg-white/40 p-3.5 transition hover:border-sky-400/50 hover:bg-sky-500/10 dark:bg-slate-900/35"
                >
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                    <span className="font-medium text-sky-600 dark:text-sky-300">
                      {m.mood}
                    </span>
                    <span>{m.date.slice(5, 16)}</span>
                  </div>
                  <p className="line-clamp-3 text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {m.content}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* ACG Corner Mini Widget */}
          <div className="ice-glass rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--fg-primary)]">
                <Tv className="h-4 w-4 text-indigo-500" />
                <span>二次元观测</span>
              </h3>
              <Link
                href="/acg"
                className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-300"
              >
                全部 →
              </Link>
            </div>
            <div className="space-y-3">
              {acg.map((item) => (
                <Link
                  key={item.id}
                  href="/acg"
                  className="flex items-center gap-3 rounded-2xl border border-sky-300/25 bg-white/40 p-2.5 transition hover:border-sky-400/50 dark:bg-slate-900/35"
                >
                  <img
                    src={getOptimizedImageUrl(item.cover, 320, 80)}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-16 shrink-0 rounded-xl bg-sky-100/50 object-cover dark:bg-slate-800/50"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                        {item.title}
                      </p>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                        ★{item.rating}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                      {item.progress}
                    </p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-200/50 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Snow Tag Cloud */}
          <div className="ice-glass rounded-3xl p-5">
            <h3 className="mb-3.5 flex items-center gap-1.5 text-sm font-bold text-[var(--fg-primary)]">
              <Tag className="h-4 w-4 text-sky-500" />
              <span>冰晶标签云</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <Link
                  key={t.name}
                  href={`/posts?tag=${encodeURIComponent(t.name)}`}
                  className="ice-pill rounded-full px-3 py-1 text-xs font-medium text-sky-700 transition hover:scale-105 hover:border-sky-400 dark:text-sky-200"
                >
                  # {t.name}
                  <span className="ml-1 opacity-60">{t.count}</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </section>
        </div>
      </CinemaReveal>
    </div>
  );
}
