import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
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
import { PostCard } from "@/components/PostCard";
import { ProfileFlipCard } from "@/components/ProfileFlipCard";
import { BookmarkDrawerButton } from "@/components/BookmarkProvider";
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
import { SnowPawTrailZone } from "@/components/SnowPawTrailZone";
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
    <>
      {/* Static Zero-Lag 35mm Optical Lens Vignette & Micro Film Grain (kept outside space-y so fixed inset-0 stays 100vh!) */}
      <div
        aria-hidden="true"
        className="cinema-optical-vignette pointer-events-none fixed inset-0 z-[5]"
      />
      <div
        aria-hidden="true"
        className="cinema-film-grain pointer-events-none fixed inset-0 z-[6]"
      />
      <HomeCinemaRail />

      <div className="space-y-16 sm:space-y-20">
        {/* Symmetrical 3-Column Wide-Screen Hero Wing Grid */}
        <div className="hero-wing-grid">
          {/* Left Wing: Fortune & Recent Moments right beside Profile Card */}
          <aside
            aria-label="雪境左侧观测栏"
            className="hero-wing-left space-y-4"
          >
            <FortuneCard />

            {/* Moments Preview — Hairline Divided Editorial Feed */}
            <div className="ice-glass-whisper rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-[var(--fg-primary)]">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                  <span>最近碎碎念 · MOMENTS</span>
                </h3>
                <Link
                  href="/moments"
                  className="text-[11px] font-medium text-sky-600 transition hover:text-sky-500 dark:text-sky-300"
                >
                  全部 →
                </Link>
              </div>
              <div className="divide-y divide-sky-900/8 dark:divide-sky-200/10">
                {moments.map((m) => (
                  <Link
                    key={m.id}
                    href={`/moments#moment-${m.id}`}
                    className="group block py-3 first:pt-1 last:pb-0.5 transition"
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                      <span className="font-medium text-sky-700/90 dark:text-sky-300/90">
                        {m.mood}
                      </span>
                      <span className="font-mono text-[10px]">
                        {m.date.slice(5, 16)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)] transition group-hover:text-[var(--fg-primary)]">
                      {m.content}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </aside>

          {/* Center Hero Stage: Profile/Clock & Welcome Card */}
          <section
            id="scene-hero"
            className="hero-wing-center grid scroll-mt-28 grid-cols-1 items-stretch gap-5 lg:grid-cols-12 min-[1680px]:gap-6"
          >
            {/* Left Hero Column: 3D Flippable Acrylic Profile Pass + Clock & Prism */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              <ProfileFlipCard
                authorName={settings.authorName}
                authorHandle={settings.authorHandle}
                authorRole={settings.authorRole}
                authorLocation={settings.authorLocation}
                authorBio={settings.authorBio}
                bilibiliUrl={siteConfig.author.bilibili}
                stats={stats}
                gameUids={settings.gameUids}
              />

              {/* Standalone Cute Live Clock Card + Creative Crystal Prism Backdrop Switcher side-by-side */}
              <div className="hero-clock-row">
                <HolographicCard maxTilt={4} className="h-full rounded-3xl">
                  <HomeClockCard />
                </HolographicCard>
                <HolographicCard maxTilt={6} className="h-full rounded-3xl">
                  <HomeBackdropPrism />
                </HolographicCard>
              </div>
            </div>

            {/* Right Hero Column: Anime Ice-Crystal Welcome Card */}
            <HolographicCard maxTilt={3.2} className="h-full rounded-3xl lg:col-span-7">
              <div className="ice-glass-editorial relative flex h-full flex-col justify-center overflow-hidden rounded-3xl p-6 sm:p-9">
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
          </section>

          {/* Right Wing: ACG Tracker & Tag Index right beside Welcome Card */}
          <aside
            aria-label="雪境右侧观测栏"
            className="hero-wing-right space-y-4"
          >
            {/* ACG Corner Mini Widget — Hairline Divided List */}
            <div className="ice-glass-whisper rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-[var(--fg-primary)]">
                  <Tv className="h-3.5 w-3.5 text-indigo-500" />
                  <span>二次元观测 · ACG</span>
                </h3>
                <Link
                  href="/acg"
                  className="text-[11px] font-medium text-sky-600 transition hover:text-sky-500 dark:text-sky-300"
                >
                  全部 →
                </Link>
              </div>
              <div className="divide-y divide-sky-900/8 dark:divide-sky-200/10">
                {acg.map((item) => (
                  <Link
                    key={item.id}
                    href="/acg"
                    className="group flex items-center gap-3 py-3 first:pt-1 last:pb-0.5 transition"
                  >
                    <img
                      src={getOptimizedImageUrl(item.cover, 320, 80)}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-16 shrink-0 rounded-lg bg-sky-100/50 object-cover transition duration-300 group-hover:scale-[1.03] dark:bg-slate-800/50"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-xs font-bold text-[var(--fg-primary)] transition group-hover:text-sky-600 dark:group-hover:text-sky-300">
                          {item.title}
                        </p>
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                          ★{item.rating}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                        {item.progress}
                      </p>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-sky-900/10 dark:bg-slate-800">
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

            {/* Quiet Typographic Tag Index */}
            <div className="ice-glass-whisper rounded-3xl p-5">
              <h3 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-[var(--fg-primary)]">
                <Tag className="h-3.5 w-3.5 text-sky-500" />
                <span>主题索引 · INDEX</span>
              </h3>
              <div className="flex flex-wrap gap-x-3 gap-y-2">
                {tags.map((t) => (
                  <Link
                    key={t.name}
                    href={`/posts?tag=${encodeURIComponent(t.name)}`}
                    className="inline-flex items-baseline gap-1 text-xs font-medium text-[var(--fg-secondary)] transition hover:text-sky-600 dark:hover:text-sky-300"
                  >
                    <span>#{t.name}</span>
                    <span className="font-mono text-[10px] text-[var(--fg-muted)] opacity-75">
                      {t.count}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>

      {/* Invisible Feathered Snowdrift Cat-Paw Trail Zone */}
      <SnowPawTrailZone />

      {/* Featured Pinned Post with 3D Holo Sheen */}
      {featuredPost && (
        <CinemaReveal>
          <section id="scene-featured" className="scroll-mt-28 space-y-5">
            <CinemaSceneDivider
              cut="CUT 02"
              title="FEATURED REEL"
              meta="50MM F/1.4 · 00:00:24:00"
              heading="雪境精选"
              subtitle="卷首特辑"
              action={
                <div className="flex items-center gap-4">
                  <BookmarkDrawerButton />
                  <span aria-hidden="true" className="text-xs opacity-30">
                    /
                  </span>
                  <Link
                    href="/posts"
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 transition hover:text-sky-600 dark:text-sky-200 dark:hover:text-sky-100"
                  >
                    <span>全部文章</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              }
            />
            <HolographicCard maxTilt={2.4} className="rounded-3xl">
              <PostCard post={featuredPost} featured />
            </HolographicCard>
          </section>
        </CinemaReveal>
      )}

      {/* Winter Polaroid Memory Strip */}
      <CinemaReveal>
        <div id="scene-polaroid" className="scroll-mt-28 space-y-5">
          <CinemaSceneDivider
            cut="CUT 03"
            title="POLAROID MEMORIES"
            meta="35MM FILM · 00:00:52:12"
            heading="冬日拍立得"
            subtitle="一框一碎碎念 · 多图缓显切换"
            action={
              <Link
                href="/moments"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 transition hover:text-sky-600 dark:text-sky-200 dark:hover:text-sky-100"
              >
                <span>更多碎片</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            }
          />
          <PolaroidStrip photos={polaroids} hideHeader />
        </div>
      </CinemaReveal>

      {/* Sound & Gallery Exhibition Showcase (Live Vinyl + Curated Art Bento) */}
      <CinemaReveal>
        <div id="scene-exhibition" className="scroll-mt-28 space-y-5">
          <CinemaSceneDivider
            cut="CUT 04"
            title="ACOUSTIC & GALLERY"
            meta="ANAMORPHIC · 00:01:28:06"
            heading="雪境声画展厅"
            subtitle="冬夜歌单与冰晶画廊"
            action={
              <div className="flex items-center gap-4 text-xs font-semibold text-sky-800 dark:text-sky-200">
                <Link
                  href="/music"
                  className="group inline-flex items-center gap-1 transition hover:text-sky-600 dark:hover:text-sky-100"
                >
                  <span>音乐屋</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <span aria-hidden="true" className="opacity-30">
                  /
                </span>
                <Link
                  href="/gallery"
                  className="group inline-flex items-center gap-1 transition hover:text-sky-600 dark:hover:text-sky-100"
                >
                  <span>全部相册</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            }
          />
          <HomeMediaBento tracks={allBgm} photos={allGallery} hideHeader />
        </div>
      </CinemaReveal>

      {/* Mid-Page Scroll-Driven Tagline Reveal Moment (B11) */}
      <ScrollTaglineReveal />

      {/* Main Content + Calm Editorial Monograph Sidebar */}
      <CinemaReveal>
        <div id="scene-journal" className="scroll-mt-28 space-y-5">
          <CinemaSceneDivider
            cut="CUT 05"
            title="WINTER CHRONICLE"
            meta="24FPS · 00:02:04:18"
            heading="最新文章与日常观测"
            subtitle="随笔、碎片与二次元足迹"
            action={
              <Link
                href="/archive"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 transition hover:text-sky-600 dark:text-sky-200 dark:hover:text-sky-100"
              >
                <span>时间线归档</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            }
          />
          <section className="space-y-6">
        {/* Latest Articles + Calm Footprint Heatmap */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {otherPosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>

          <ActivityHeatmap
            dateCounts={activity.counts}
            totalRecords={activity.total}
          />
      </section>
        </div>
      </CinemaReveal>
      </div>
    </>
  );
}
