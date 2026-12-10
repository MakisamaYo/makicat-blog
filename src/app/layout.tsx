import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/lib/site-config";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AmbientBackdrop } from "@/components/AmbientBackdrop";
import { SnowfallCanvas } from "@/components/SnowfallCanvas";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BgmPlayer } from "@/components/BgmPlayer";
import { GlobalLyricsBar } from "@/components/GlobalLyricsBar";
import { FrostWindowCanvas } from "@/components/FrostWindowCanvas";
import { AnimeEdCredits } from "@/components/AnimeEdCredits";
import { BackToTopButton } from "@/components/BackToTopButton";
import { EntranceSplash } from "@/components/EntranceSplash";
import { ImageZoomProvider } from "@/components/ImageZoomProvider";
import { PageTransition } from "@/components/PageTransition";
import { ClickSparkleLayer } from "@/components/ClickSparkleLayer";
import { MakiMascot } from "@/components/MakiMascot";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    type: "website",
    locale: "zh_CN",
  },
  alternates: {
    types: {
      "application/rss+xml": `${siteConfig.url}/rss.xml`,
    },
  },
};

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
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-sky-400/35 selection:text-sky-950 dark:selection:text-sky-100">
        <ThemeProvider>
          <ImageZoomProvider>
            <EntranceSplash />
            <AmbientBackdrop />
            <SnowfallCanvas />
            <ClickSparkleLayer />
            <Navbar />
            <main className="relative z-10 mx-auto min-h-[calc(100vh-14rem)] max-w-6xl px-4 pb-8 pt-24 sm:px-6">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
            <MakiMascot />
            <BackToTopButton />
            <GlobalLyricsBar />
            <FrostWindowCanvas />
            <AnimeEdCredits />
            <BgmPlayer />
          </ImageZoomProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
