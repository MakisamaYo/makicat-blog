import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/lib/site-config";
import {
  DEFAULT_BACKGROUND_SCENES,
  getSiteSettingsAsync,
} from "@/lib/site-settings";
import {
  DEFAULT_BACKDROP_SETTINGS,
  DEFAULT_MASCOT_SETTINGS,
  isLightHexColor,
  type MascotSettings,
  type SiteBackdropSettings,
  type ThemePaletteId,
} from "@/lib/site-customization";
import { ThemeProvider } from "@/components/ThemeProvider";
import { BackgroundProvider } from "@/components/BackgroundProvider";
import { BookmarkProvider } from "@/components/BookmarkProvider";
import { AmbientBackdrop } from "@/components/AmbientBackdrop";
import { SnowfallCanvas } from "@/components/SnowfallCanvas";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileBottomDock } from "@/components/MobileBottomDock";
import { BgmPlayer } from "@/components/BgmPlayer";
import { GlobalLyricsBar } from "@/components/GlobalLyricsBar";
import { BackToTopButton } from "@/components/BackToTopButton";
import { EntranceSplash } from "@/components/EntranceSplash";
import { ImageZoomProvider } from "@/components/ImageZoomProvider";
import { PageTransition } from "@/components/PageTransition";
import { ClickSparkleLayer } from "@/components/ClickSparkleLayer";
import { MakiMascot } from "@/components/MakiMascot";
import { VisitorTracker } from "@/components/VisitorTracker";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    type: "website",
    locale: "zh_CN",
    url: siteConfig.url,
    siteName: siteConfig.name,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": `${siteConfig.url}/rss.xml`,
    },
  },
};

const CANONICAL_SITE_URL = siteConfig.url.replace(/\/+$/, "");

const SITE_STRUCTURED_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${CANONICAL_SITE_URL}/#website`,
      url: `${CANONICAL_SITE_URL}/`,
      name: siteConfig.name,
      alternateName: siteConfig.englishName,
      description: siteConfig.description,
      inLanguage: "zh-CN",
      publisher: { "@id": `${CANONICAL_SITE_URL}/#person` },
    },
    {
      "@type": "Person",
      "@id": `${CANONICAL_SITE_URL}/#person`,
      name: siteConfig.author.name,
      url: `${CANONICAL_SITE_URL}/`,
      image: {
        "@type": "ImageObject",
        url: `${CANONICAL_SITE_URL}/favicon-512x512.png`,
        width: 512,
        height: 512,
      },
      sameAs: [siteConfig.author.bilibili, siteConfig.author.github],
    },
  ],
});

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('yukilog-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (localStorage.getItem('yukilog-pure-mode') === '1') {
      document.documentElement.dataset.pureMode = 'true';
    }
    if (sessionStorage.getItem('yukilog-entrance-seen') === '1') {
      document.documentElement.dataset.entranceSeen = '1';
    }
  } catch (e) {}
  try {
    var fl = document.createElement('link');
    fl.rel = 'stylesheet';
    fl.href = 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/style.css';
    fl.media = 'print';
    fl.onload = function() { fl.media = 'all'; };
    document.head.appendChild(fl);
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialBackgrounds = DEFAULT_BACKGROUND_SCENES;
  let initialPalette: ThemePaletteId = "glacier";
  let initialBackdrop: SiteBackdropSettings = DEFAULT_BACKDROP_SETTINGS;
  let initialMascot: MascotSettings = DEFAULT_MASCOT_SETTINGS;
  try {
    const settings = await getSiteSettingsAsync();
    if (settings.backgrounds && settings.backgrounds.length > 0) {
      initialBackgrounds = settings.backgrounds;
    }
    initialPalette = settings.themePalette || "glacier";
    initialBackdrop = settings.backdrop || DEFAULT_BACKDROP_SETTINGS;
    initialMascot = settings.mascot || DEFAULT_MASCOT_SETTINGS;
  } catch {
    initialBackgrounds = DEFAULT_BACKGROUND_SCENES;
    initialPalette = "glacier";
    initialBackdrop = DEFAULT_BACKDROP_SETTINGS;
    initialMascot = DEFAULT_MASCOT_SETTINGS;
  }

  const initialSolidTone = isLightHexColor(initialBackdrop.solidColor)
    ? "light"
    : "dark";

  return (
    <html
      lang="zh-CN"
      data-palette={initialPalette}
      data-backdrop-mode={initialBackdrop.mode}
      data-solid-tone={initialSolidTone}
      style={
        {
          "--site-solid-bg": initialBackdrop.solidColor,
        } as React.CSSProperties
      }
      suppressHydrationWarning
    >
      <head>
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: SITE_STRUCTURED_DATA }}
        />
        {initialBackdrop.mode !== "solid" && initialBackgrounds[0]?.url && (
          <link
            rel="preload"
            as="image"
            href={initialBackgrounds[0].url}
            fetchPriority="high"
          />
        )}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <noscript>
          <link
            rel="stylesheet"
            href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/style.css"
          />
        </noscript>
      </head>
      <body className="min-h-screen antialiased selection:bg-sky-400/35 selection:text-sky-950 dark:selection:text-sky-100">
        <a
          href="#main-content"
          className="sr-only fixed left-4 top-4 z-[100] rounded-xl border border-sky-400 bg-white px-4 py-2 text-sm font-semibold text-sky-700 shadow-lg focus:not-sr-only dark:bg-slate-900 dark:text-sky-200"
        >
          跳转到正文
        </a>
        <ThemeProvider
          initialPalette={initialPalette}
          initialBackdrop={initialBackdrop}
        >
          <BackgroundProvider initialBackgrounds={initialBackgrounds}>
            <BookmarkProvider>
              <ImageZoomProvider>
                <EntranceSplash />
                <VisitorTracker />
                <AmbientBackdrop initialBackdrop={initialBackdrop} />
                <SnowfallCanvas />
                <ClickSparkleLayer />
                <div className="site-chrome-shell">
                  <Navbar />
                  <main
                    id="main-content"
                    className="relative z-10 mx-auto min-h-[calc(100vh-14rem)] max-w-6xl px-4 pb-8 pt-24 sm:px-6"
                  >
                    <PageTransition>{children}</PageTransition>
                  </main>
                  <Footer />
                  <MobileBottomDock />
                  <MakiMascot initialConfig={initialMascot} />
                  <BackToTopButton />
                  <GlobalLyricsBar />
                  <BgmPlayer />
                </div>
              </ImageZoomProvider>
            </BookmarkProvider>
          </BackgroundProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
