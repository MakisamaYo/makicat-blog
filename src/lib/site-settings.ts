import { siteConfig } from "@/lib/site-config";
import { readJsonCollection, writeJsonCollection } from "@/lib/store";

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
  gameUids: GameUidEntry[];
}

const SETTINGS_BLOB_KEY = "collection:site-settings:v1";
const SETTINGS_LOCAL_FILE = "site-settings.json";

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
    gameUids: siteConfig.gameUids.map((item) => ({ ...item })),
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
  };
}

export async function saveSiteSettingsAsync(next: SiteSettings) {
  return writeJsonCollection(
    SETTINGS_BLOB_KEY,
    SETTINGS_LOCAL_FILE,
    next,
    "feat(settings): update site profile and game UIDs"
  );
}
