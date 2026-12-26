import { siteConfig } from "@/lib/site-config";
import { readJsonCollection, writeJsonCollection } from "@/lib/store";
import {
  DEFAULT_BACKDROP_SETTINGS,
  DEFAULT_GREETING_SETTINGS,
  DEFAULT_MAGIC_QUOTE_SETTINGS,
  DEFAULT_MASCOT_SETTINGS,
  DEFAULT_PAPER_PLANE_SETTINGS,
  normalizeBackdropSettings,
  normalizeGreetingSettings,
  normalizeMagicQuoteSettings,
  normalizeMascotSettings,
  normalizePaperPlaneSettings,
  normalizeThemePalette,
  type GreetingSettings,
  type MagicQuoteSettings,
  type MascotSettings,
  type PaperPlaneSettings,
  type SiteBackdropSettings,
  type ThemePaletteId,
} from "@/lib/site-customization";

export interface GameUidEntry {
  id: string;
  game: string;
  englishName: string;
  server: string;
  uid: string;
  nickname: string;
  note: string;
  cover: string;
  accent: string;
}

export interface BackgroundScene {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  focalPoint?: string;
}

export interface SiteSettings {
  tagline: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorLocation: string;
  authorBio: string;
  authorMood: string;
  authorEmail: string;
  authorGithub: string;
  themePalette: ThemePaletteId;
  backdrop: SiteBackdropSettings;
  mascot: MascotSettings;
  paperPlane: PaperPlaneSettings;
  greetings: GreetingSettings;
  magicQuote: MagicQuoteSettings;
  gameUids: GameUidEntry[];
  backgrounds: BackgroundScene[];
}

const SETTINGS_BLOB_KEY = "site-settings-v1";
const SETTINGS_LOCAL_FILE = "site-settings.json";

export const DEFAULT_BACKGROUND_SCENES: BackgroundScene[] = [
  {
    id: "bg-ice-water",
    title: "冰晶水昼",
    subtitle: "Blue Hour Pool · 2K",
    url: "/images/wallpapers/wp-00-ice-water.webp",
    focalPoint: "50% 24%",
  },
  {
    id: "wp-eclipse-horizon",
    title: "流萤蚀日",
    subtitle: "Eclipse Horizon · 2K",
    url: "/images/wallpapers/wp-05.webp",
    focalPoint: "56% 32%",
  },
  {
    id: "wp-sky-archway",
    title: "云端穹廊",
    subtitle: "Sky Archway · 2K",
    url: "/images/wallpapers/wp-06.webp",
    focalPoint: "66% 32%",
  },
  {
    id: "wp-sunlit-florist",
    title: "向阳花坊",
    subtitle: "Sunlit Florist · 2K",
    url: "/images/wallpapers/wp-08.webp",
    focalPoint: "54% 34%",
  },
  {
    id: "wp-snow-bunny",
    title: "初雪兔影",
    subtitle: "Snow Bunny Day · 2K",
    url: "/images/wallpapers/wp-09.webp",
    focalPoint: "55% 32%",
  },
  {
    id: "wp-azure-blade",
    title: "蓝焰圣剑",
    subtitle: "Azure Blade · 2K",
    url: "/images/wallpapers/wp-04.webp",
    focalPoint: "50% 30%",
  },
  {
    id: "wp-sunset-sanctuary",
    title: "落日圣殿",
    subtitle: "Sunset Sanctuary · 2K",
    url: "/images/wallpapers/wp-01.webp",
    focalPoint: "46% 32%",
  },
  {
    id: "wp-twilight-train",
    title: "黄昏电车",
    subtitle: "Twilight Train · 2K",
    url: "/images/wallpapers/wp-02.webp",
    focalPoint: "50% 34%",
  },
  {
    id: "wp-maple-engawa",
    title: "秋枫缘廊",
    subtitle: "Maple Engawa · 2K",
    url: "/images/wallpapers/wp-03.webp",
    focalPoint: "62% 38%",
  },
  {
    id: "wp-dawn-banner",
    title: "圣旗暮光",
    subtitle: "Dawn Banner · 2K",
    url: "/images/wallpapers/wp-07.webp",
    focalPoint: "42% 32%",
  },
];

export function normalizeBackgroundScenes(
  input: unknown
): BackgroundScene[] {
  if (!Array.isArray(input) || input.length === 0) {
    return DEFAULT_BACKGROUND_SCENES.map((item) => ({ ...item }));
  }
  const cleaned: BackgroundScene[] = [];
  const seen = new Set<string>();
  input.forEach((raw, idx) => {
    if (!raw || typeof raw !== "object") return;
    const item = raw as Partial<BackgroundScene>;
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!url) return;
    const rawId =
      typeof item.id === "string" && item.id.trim()
        ? item.id.trim()
        : `bg-custom-${idx + 1}`;
    const id = seen.has(rawId) ? `${rawId}-${idx + 1}` : rawId;
    seen.add(id);
    cleaned.push({
      id,
      title:
        typeof item.title === "string" && item.title.trim()
          ? item.title.trim().slice(0, 28)
          : `雪境画布 #${idx + 1}`,
      subtitle:
        typeof item.subtitle === "string" && item.subtitle.trim()
          ? item.subtitle.trim().slice(0, 40)
          : "Crystal Backdrop",
      url,
      focalPoint:
        typeof item.focalPoint === "string" && item.focalPoint.trim()
          ? item.focalPoint.trim().slice(0, 24)
          : "50% 28%",
    });
  });
  return cleaned.length > 0
    ? cleaned
    : DEFAULT_BACKGROUND_SCENES.map((item) => ({ ...item }));
}

export function getDefaultSiteSettings(): SiteSettings {
  return {
    tagline: siteConfig.tagline,
    authorName: siteConfig.author.name,
    authorHandle: siteConfig.author.handle,
    authorRole: siteConfig.author.role,
    authorLocation: siteConfig.author.location,
    authorBio: siteConfig.author.bio,
    authorMood: siteConfig.author.mood,
    authorEmail: siteConfig.author.email,
    authorGithub: siteConfig.author.github,
    themePalette: "glacier",
    backdrop: { ...DEFAULT_BACKDROP_SETTINGS },
    mascot: { ...DEFAULT_MASCOT_SETTINGS, customLines: [] },
    paperPlane: { ...DEFAULT_PAPER_PLANE_SETTINGS, messages: [] },
    greetings: { ...DEFAULT_GREETING_SETTINGS },
    magicQuote: { ...DEFAULT_MAGIC_QUOTE_SETTINGS },
    gameUids: siteConfig.gameUids.map((item) => ({ ...item })),
    backgrounds: DEFAULT_BACKGROUND_SCENES.map((item) => ({ ...item })),
  };
}

export async function getSiteSettingsAsync(): Promise<SiteSettings> {
  const defaults = getDefaultSiteSettings();
  const stored = await readJsonCollection<Partial<SiteSettings>>(
    SETTINGS_BLOB_KEY,
    SETTINGS_LOCAL_FILE,
    defaults
  );

  return {
    tagline: stored.tagline?.trim() || defaults.tagline,
    authorName: stored.authorName?.trim() || defaults.authorName,
    authorHandle: stored.authorHandle?.trim() || defaults.authorHandle,
    authorRole: stored.authorRole?.trim() || defaults.authorRole,
    authorLocation: stored.authorLocation?.trim() || defaults.authorLocation,
    authorBio: stored.authorBio?.trim() || defaults.authorBio,
    authorMood: stored.authorMood?.trim() || defaults.authorMood,
    authorEmail: stored.authorEmail?.trim() || defaults.authorEmail,
    authorGithub: stored.authorGithub?.trim() || defaults.authorGithub,
    themePalette: normalizeThemePalette(stored.themePalette),
    backdrop: normalizeBackdropSettings(stored.backdrop),
    mascot: normalizeMascotSettings(stored.mascot),
    paperPlane: normalizePaperPlaneSettings(stored.paperPlane),
    greetings: normalizeGreetingSettings(stored.greetings),
    magicQuote: normalizeMagicQuoteSettings(stored.magicQuote),
    gameUids:
      Array.isArray(stored.gameUids) && stored.gameUids.length > 0
        ? stored.gameUids.map((entry, idx) => {
            const fallback = defaults.gameUids[idx] || defaults.gameUids[0];
            return {
              id: entry.id || fallback.id,
              game: entry.game?.trim() || fallback.game,
              englishName: entry.englishName?.trim() || fallback.englishName,
              server: entry.server?.trim() || fallback.server,
              uid: entry.uid?.trim() || fallback.uid,
              nickname: entry.nickname?.trim() || fallback.nickname,
              note: entry.note?.trim() || fallback.note,
              cover: entry.cover?.trim() || fallback.cover,
              accent: entry.accent?.trim() || fallback.accent,
            };
          })
        : defaults.gameUids,
    backgrounds: normalizeBackgroundScenes(stored.backgrounds),
  };
}

export async function saveSiteSettingsAsync(next: SiteSettings) {
  return writeJsonCollection(
    SETTINGS_BLOB_KEY,
    SETTINGS_LOCAL_FILE,
    next,
    "feat(settings): update site profile, backgrounds, and game UIDs"
  );
}
