export const GALLERY_ALBUMS = ["AI绘图", "游戏插画"] as const;
export type GalleryAlbum = (typeof GALLERY_ALBUMS)[number];

/**
 * Normalize legacy or free-text gallery album labels into the 2 canonical categories:
 * - "AI绘图"
 * - "游戏插画"
 */
export function normalizeGalleryAlbum(raw?: string | null): GalleryAlbum {
  const val = (raw || "").trim();
  if (!val) return "AI绘图";
  if (val === "AI绘图") return "AI绘图";
  if (val === "游戏插画") return "游戏插画";
  if (/ai|绘图|日常|初雪|站点|摄影|生活/i.test(val)) return "AI绘图";
  if (/游戏|插画|巡礼|二次元|番剧|壁纸/i.test(val)) return "游戏插画";
  return "AI绘图";
}

export type ThemePaletteId =
  | "glacier"
  | "sakura"
  | "violet"
  | "mint"
  | "amber"
  | "crimson";

export interface ThemePalettePreset {
  id: ThemePaletteId;
  name: string;
  englishName: string;
  description: string;
  swatches: [string, string, string];
  previewBg: string;
}

export const SITE_THEME_PALETTES: ThemePalettePreset[] = [
  {
    id: "glacier",
    name: "冰晶雪蓝",
    englishName: "GLACIER ICE",
    description: "经典清透蓝调与冰川靛青，小破站原生冬日雪境配色。",
    swatches: ["#0ea5e9", "#38bdf8", "#6366f1"],
    previewBg: "linear-gradient(135deg, #e0f2fe 0%, #bae6fd 52%, #c7d2fe 100%)",
  },
  {
    id: "sakura",
    name: "初樱微醺粉",
    englishName: "SAKURA MIST",
    description: "清透樱花浅粉与桃雾玫瑰，温柔治愈系日系二次元氛围。",
    swatches: ["#ec4899", "#f472b6", "#fb7185"],
    previewBg: "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 52%, #fecdd3 100%)",
  },
  {
    id: "violet",
    name: "星穹紫晶雾",
    englishName: "ASTRAL VIOLET",
    description: "薰衣草星霜与极光紫罗兰，梦幻深邃的星穹观测站质感。",
    swatches: ["#8b5cf6", "#a78bfa", "#c084fc"],
    previewBg: "linear-gradient(135deg, #ede9fe 0%, #ddd6fe 52%, #f3e8ff 100%)",
  },
  {
    id: "mint",
    name: "森语薄荷青",
    englishName: "MINT CELADON",
    description: "夏日汽水青瓷与清冷松翠，轻盈通透的森系护眼色调。",
    swatches: ["#10b981", "#34d399", "#14b8a6"],
    previewBg: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 52%, #99f6e4 100%)",
  },
  {
    id: "amber",
    name: "秋枫落日橙",
    englishName: "SUNSET AMBER",
    description: "黄昏电车琥珀金与暖阳枫叶，温暖通透的剧场版黄昏感。",
    swatches: ["#f59e0b", "#fb923c", "#f43f5e"],
    previewBg: "linear-gradient(135deg, #fef3c7 0%, #fed7aa 52%, #fecdd3 100%)",
  },
  {
    id: "crimson",
    name: "绯夜星渊红",
    englishName: "CRIMSON NOIR",
    description: "高定绯红与霜银洋红，更具游戏视觉冲击力的锐利主题。",
    swatches: ["#e11d48", "#fb7185", "#9333ea"],
    previewBg: "linear-gradient(135deg, #ffe4e6 0%, #fecdd3 52%, #e9d5ff 100%)",
  },
];

export function normalizeThemePalette(raw?: string | null): ThemePaletteId {
  const val = (raw || "").trim() as ThemePaletteId;
  if (SITE_THEME_PALETTES.some((p) => p.id === val)) {
    return val;
  }
  return "glacier";
}

export type MascotStyleMode = "dragon" | "custom";
export type MascotPosition = "left" | "right";
export type MascotScale = "sm" | "md" | "lg";

export interface MascotSettings {
  enabled: boolean;
  name: string;
  style: MascotStyleMode;
  customImage: string;
  position: MascotPosition;
  scale: MascotScale;
  defaultCollapsed: boolean;
  welcomeMessage: string;
  customLines: string[];
}

export const DEFAULT_MASCOT_SETTINGS: MascotSettings = {
  enabled: true,
  name: "Maki 雪龙娘",
  style: "dragon",
  customImage: "/images/maki-dragon-idle.png",
  position: "left",
  scale: "md",
  defaultCollapsed: false,
  welcomeMessage: "欢迎来到 Maki Cat の小破站！今天也要开开心心哒 ❄️",
  customLines: [],
};

export function normalizeMascotSettings(raw?: unknown): MascotSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_MASCOT_SETTINGS, customLines: [] };
  }
  const input = raw as Partial<MascotSettings>;
  const style: MascotStyleMode =
    input.style === "custom" ? "custom" : "dragon";
  const position: MascotPosition =
    input.position === "right" ? "right" : "left";
  const scale: MascotScale =
    input.scale === "sm" || input.scale === "lg" ? input.scale : "md";
  const customLines = Array.isArray(input.customLines)
    ? input.customLines
        .map((line) => (typeof line === "string" ? line.trim() : ""))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  return {
    enabled: input.enabled !== false,
    name:
      typeof input.name === "string" && input.name.trim()
        ? input.name.trim().slice(0, 24)
        : DEFAULT_MASCOT_SETTINGS.name,
    style,
    customImage:
      typeof input.customImage === "string" && input.customImage.trim()
        ? input.customImage.trim()
        : DEFAULT_MASCOT_SETTINGS.customImage,
    position,
    scale,
    defaultCollapsed: Boolean(input.defaultCollapsed),
    welcomeMessage:
      typeof input.welcomeMessage === "string" && input.welcomeMessage.trim()
        ? input.welcomeMessage.trim().slice(0, 120)
        : DEFAULT_MASCOT_SETTINGS.welcomeMessage,
    customLines,
  };
}

export type PaperPlaneModel = "origami" | "crystal" | "sakura";
export type PaperPlaneTrailStyle = "comet" | "petals" | "stardust" | "none";
export type PaperPlaneSpeed = "slow" | "normal" | "fast";
export type PaperPlaneScale = "sm" | "md" | "lg";

export interface PaperPlaneSettings {
  enabled: boolean;
  model: PaperPlaneModel;
  trailStyle: PaperPlaneTrailStyle;
  speed: PaperPlaneSpeed;
  scale: PaperPlaneScale;
  intervalSeconds: number;
  messages: string[];
}

export const DEFAULT_PAPER_PLANE_MESSAGES: string[] = [
  "折一架蓝调纸飞机，飞向下一站星光 ✦",
  "愿今夜的初雪，替你捎去温柔好心情 ❄",
  "捕捉到一封冬日来信 · 今日幸运值 +1",
  "风起时，记得抬头看看雪境的天空 ✧",
  "Maki Cat 的秘密纸条：今天也要开心喵~",
  "把此刻的微光折进纸翼，寄给明天的自己",
];

export const DEFAULT_PAPER_PLANE_SETTINGS: PaperPlaneSettings = {
  enabled: true,
  model: "origami",
  trailStyle: "comet",
  speed: "normal",
  scale: "md",
  intervalSeconds: 10,
  messages: [],
};

export function normalizePaperPlaneSettings(raw?: unknown): PaperPlaneSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PAPER_PLANE_SETTINGS, messages: [] };
  }
  const input = raw as Partial<PaperPlaneSettings>;
  const model: PaperPlaneModel =
    input.model === "crystal" || input.model === "sakura"
      ? input.model
      : "origami";
  const rawTrail = String(input.trailStyle || "");
  const trailStyle: PaperPlaneTrailStyle =
    rawTrail === "none"
      ? "none"
      : rawTrail === "petals"
        ? "petals"
        : rawTrail === "stardust" || rawTrail === "aurora"
          ? "stardust"
          : "comet";
  const speed: PaperPlaneSpeed =
    input.speed === "slow" || input.speed === "fast" ? input.speed : "normal";
  const scale: PaperPlaneScale =
    input.scale === "sm" || input.scale === "lg" ? input.scale : "md";
  const rawInterval = Number(input.intervalSeconds);
  const intervalSeconds = Number.isFinite(rawInterval)
    ? Math.max(4, Math.min(30, Math.round(rawInterval)))
    : DEFAULT_PAPER_PLANE_SETTINGS.intervalSeconds;
  const messages = Array.isArray(input.messages)
    ? input.messages
        .map((m) => (typeof m === "string" ? m.trim() : ""))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  return {
    enabled: input.enabled !== false,
    model,
    trailStyle,
    speed,
    scale,
    intervalSeconds,
    messages,
  };
}

export type DayPeriod =
  | "dawn"
  | "morning"
  | "noon"
  | "afternoon"
  | "evening"
  | "lateNight";

export interface GreetingSettings {
  enabled: boolean;
  dawn: string;
  morning: string;
  noon: string;
  afternoon: string;
  evening: string;
  lateNight: string;
  sleepReminder: string;
}

export const DEFAULT_GREETING_SETTINGS: GreetingSettings = {
  enabled: true,
  dawn: "早安，晨雪微亮",
  morning: "上午好，元气满满",
  noon: "午安，记得好好吃饭",
  afternoon: "下午好，来杯热可可吗",
  evening: "晚上好，蓝调时光刚刚好",
  lateNight: "夜深啦，该去睡觉了喵",
  sleepReminder: "该睡觉啦",
};

export function normalizeGreetingSettings(raw?: unknown): GreetingSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_GREETING_SETTINGS };
  }
  const input = raw as Partial<GreetingSettings>;
  const pick = (val: unknown, fallback: string, max = 36) =>
    typeof val === "string" && val.trim() ? val.trim().slice(0, max) : fallback;
  return {
    enabled: input.enabled !== false,
    dawn: pick(input.dawn, DEFAULT_GREETING_SETTINGS.dawn),
    morning: pick(input.morning, DEFAULT_GREETING_SETTINGS.morning),
    noon: pick(input.noon, DEFAULT_GREETING_SETTINGS.noon),
    afternoon: pick(input.afternoon, DEFAULT_GREETING_SETTINGS.afternoon),
    evening: pick(input.evening, DEFAULT_GREETING_SETTINGS.evening),
    lateNight: pick(input.lateNight, DEFAULT_GREETING_SETTINGS.lateNight),
    sleepReminder: pick(
      input.sleepReminder,
      DEFAULT_GREETING_SETTINGS.sleepReminder,
      20
    ),
  };
}

export function resolveTimeGreeting(
  hour: number,
  settings: GreetingSettings = DEFAULT_GREETING_SETTINGS
): {
  period: DayPeriod;
  greeting: string;
  badge: string;
  dotClass: string;
  isLateNight: boolean;
} {
  if (hour >= 5 && hour < 9) {
    return {
      period: "dawn",
      greeting: settings.dawn,
      badge: "晨光",
      dotClass: "bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.95)]",
      isLateNight: false,
    };
  }
  if (hour >= 9 && hour < 12) {
    return {
      period: "morning",
      greeting: settings.morning,
      badge: "上午",
      dotClass: "bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.95)]",
      isLateNight: false,
    };
  }
  if (hour >= 12 && hour < 14) {
    return {
      period: "noon",
      greeting: settings.noon,
      badge: "午安",
      dotClass: "bg-yellow-200 shadow-[0_0_8px_rgba(254,240,138,0.95)]",
      isLateNight: false,
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      period: "afternoon",
      greeting: settings.afternoon,
      badge: "午后",
      dotClass: "bg-orange-200 shadow-[0_0_8px_rgba(254,215,170,0.95)]",
      isLateNight: false,
    };
  }
  if (hour >= 18 && hour < 23) {
    return {
      period: "evening",
      greeting: settings.evening,
      badge: "蓝调夜",
      dotClass: "bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.95)]",
      isLateNight: false,
    };
  }
  return {
    period: "lateNight",
    greeting: settings.lateNight,
    badge: settings.sleepReminder || "该睡觉啦",
    dotClass: "bg-violet-300 shadow-[0_0_10px_rgba(196,181,253,0.95)]",
    isLateNight: true,
  };
}

export interface MagicQuoteSettings {
  enabled: boolean;
  line1: string;
  line2: string;
  punchlinePrefix: string;
  punchlineHighlight: string;
}

export const DEFAULT_MAGIC_QUOTE_SETTINGS: MagicQuoteSettings = {
  enabled: true,
  line1: "我真的是无语了，刚刚去超市，他们不让我进，说我很危险。",
  line2: "我说我很健康，没咳嗽没发烧怎么就危✕险了？",
  punchlinePrefix: "他们说：",
  punchlineHighlight: "你帅气外表，就是一把尖利的刀。",
};

export function normalizeMagicQuoteSettings(raw?: unknown): MagicQuoteSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_MAGIC_QUOTE_SETTINGS };
  }
  const input = raw as Partial<MagicQuoteSettings>;
  const clean = (val: unknown, max = 120) =>
    typeof val === "string" ? val.trim().slice(0, max) : undefined;

  const line1 =
    clean(input.line1) !== undefined
      ? clean(input.line1)!
      : DEFAULT_MAGIC_QUOTE_SETTINGS.line1;
  const line2 =
    clean(input.line2) !== undefined
      ? clean(input.line2)!
      : DEFAULT_MAGIC_QUOTE_SETTINGS.line2;
  const punchlinePrefix =
    clean(input.punchlinePrefix, 48) !== undefined
      ? clean(input.punchlinePrefix, 48)!
      : DEFAULT_MAGIC_QUOTE_SETTINGS.punchlinePrefix;
  const punchlineHighlight =
    clean(input.punchlineHighlight) !== undefined
      ? clean(input.punchlineHighlight)!
      : DEFAULT_MAGIC_QUOTE_SETTINGS.punchlineHighlight;

  const hasAny = Boolean(line1 || line2 || punchlinePrefix || punchlineHighlight);
  if (!hasAny) {
    return {
      ...DEFAULT_MAGIC_QUOTE_SETTINGS,
      enabled: input.enabled !== false,
    };
  }

  return {
    enabled: input.enabled !== false,
    line1,
    line2,
    punchlinePrefix,
    punchlineHighlight,
  };
}

export type SiteBackdropMode = "wallpaper" | "solid";

export type WallpaperFontId =
  | "sans"
  | "wenkai"
  | "serif"
  | "display"
  | "italic"
  | "mono";

export type WallpaperSubtitleEffect = "wave" | "typewriter" | "flip";

export type MagicCircleStyle = "hexagram" | "octagram" | "ring";

export interface MagicCirclesSettings {
  enabled: boolean;
  showTopRight: boolean;
  showBottomLeft: boolean;
  style: MagicCircleStyle;
  scale: number;
  opacity: number;
  speed: number;
}

export const MAGIC_CIRCLE_STYLES: Array<{
  id: MagicCircleStyle;
  name: string;
  desc: string;
}> = [
  {
    id: "hexagram",
    name: "六芒星阵",
    desc: "经典交错雪晶六芒星 + 刻度星轨",
  },
  {
    id: "octagram",
    name: "八芒星阵",
    desc: "双重旋转菱方八芒圣印 + 璀璨节点",
  },
  {
    id: "ring",
    name: "极简星轨环",
    desc: "去除内嵌多边形，仅留双层轻盈星轨",
  },
];

export const DEFAULT_MAGIC_CIRCLES_SETTINGS: MagicCirclesSettings = {
  enabled: true,
  showTopRight: true,
  showBottomLeft: true,
  style: "hexagram",
  scale: 1,
  opacity: 1,
  speed: 1,
};

export function normalizeMagicCirclesSettings(
  raw?: unknown
): MagicCirclesSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_MAGIC_CIRCLES_SETTINGS };
  }
  const input = raw as Partial<MagicCirclesSettings>;
  const style: MagicCircleStyle =
    input.style === "octagram" || input.style === "ring"
      ? input.style
      : "hexagram";
  const clampNum = (v: unknown, min: number, max: number, fb: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fb;
    return Math.round(Math.max(min, Math.min(max, n)) * 100) / 100;
  };
  return {
    enabled: input.enabled !== false,
    showTopRight: input.showTopRight !== false,
    showBottomLeft: input.showBottomLeft !== false,
    style,
    scale: clampNum(input.scale, 0.7, 1.35, 1),
    opacity: clampNum(input.opacity, 0.35, 1.5, 1),
    speed: clampNum(input.speed, 0, 2, 1),
  };
}

export interface SiteBackdropSettings {
  mode: SiteBackdropMode;
  solidColor: string;
  wallpaperTitleText: string;
  wallpaperTitleFont: WallpaperFontId;
  wallpaperSubtitleFont: WallpaperFontId;
  wallpaperSubtitleEffect: WallpaperSubtitleEffect;
  wallpaperSubtitleLines: string[];
  magicCircles: MagicCirclesSettings;
}

export const WALLPAPER_SUBTITLE_EFFECTS: Array<{
  id: WallpaperSubtitleEffect;
  name: string;
  desc: string;
}> = [
  {
    id: "wave",
    name: "星霜逐字浮现",
    desc: "剧场版逐字雾化升起 + 冰晶流光扫影",
  },
  {
    id: "typewriter",
    name: "蓝调流光打字机",
    desc: "逐字敲出文案 + 呼吸青光光标 + 丝滑退格",
  },
  {
    id: "flip",
    name: "3D 剧场卷轴",
    desc: "立体纵深透视翻转切换 + 底部进度细条",
  },
];

export const DEFAULT_WALLPAPER_SUBTITLE_LINES: string[] = [
  "在飘雪的蓝调时光里，收藏生活碎片与二次元星光",
  "隔窗听雪，白银静谧，愿与你的每次相遇都开心喵",
  "BLUE HOUR · SNOWFIELD ARCHIVE · MAKI CAT",
  "把此刻的微光折进纸翼，寄给明天的自己",
];

export interface SolidColorPreset {
  name: string;
  hex: string;
  tone: "light" | "dark";
}

export const SITE_SOLID_COLORS: SolidColorPreset[] = [
  { name: "纯白", hex: "#f8fafc", tone: "light" },
  { name: "纯黑", hex: "#09090b", tone: "dark" },
];

export interface WallpaperFontPreset {
  id: WallpaperFontId;
  name: string;
  englishName: string;
  description: string;
  className: string;
}

export const WALLPAPER_FONT_PRESETS: WallpaperFontPreset[] = [
  {
    id: "sans",
    name: "现代黑体",
    englishName: "BOLD SANS",
    description: "经典醒目无衬线字标，利落通透",
    className: "font-sans font-black tracking-[-0.03em]",
  },
  {
    id: "wenkai",
    name: "霞鹜文楷",
    englishName: "LXGW WENKAI",
    description: "温润清雅的手写楷体，冬日文艺气息",
    className: "font-wenkai font-normal tracking-[0.06em]",
  },
  {
    id: "serif",
    name: "杂志衬线",
    englishName: "EDITORIAL SERIF",
    description: "高雅电影海报衬线体，克制典雅",
    className: "font-serif font-bold tracking-[0.02em]",
  },
  {
    id: "display",
    name: "极细电影体",
    englishName: "CINEMA LIGHT",
    description: "轻盈宽字距纤细字形，剧场版开场感",
    className: "font-sans font-extralight tracking-[0.22em]",
  },
  {
    id: "italic",
    name: "黑胶艺术斜体",
    englishName: "VINYL ITALIC",
    description: "浪漫诗意斜体衬线，适合黑胶与蓝调壁纸",
    className: "font-serif italic font-semibold tracking-[0.01em]",
  },
  {
    id: "mono",
    name: "赛博等宽",
    englishName: "TECH MONO",
    description: "极客终端等宽字形，硬核代码美学",
    className: "font-mono font-bold tracking-[-0.02em]",
  },
];

export const DEFAULT_WALLPAPER_TITLE_TEXT = "Maki Cat";

export const DEFAULT_BACKDROP_SETTINGS: SiteBackdropSettings = {
  mode: "wallpaper",
  solidColor: "#f8fafc",
  wallpaperTitleText: DEFAULT_WALLPAPER_TITLE_TEXT,
  wallpaperTitleFont: "sans",
  wallpaperSubtitleFont: "wenkai",
  wallpaperSubtitleEffect: "wave",
  wallpaperSubtitleLines: [],
  magicCircles: { ...DEFAULT_MAGIC_CIRCLES_SETTINGS },
};

export function splitWallpaperTitle(raw?: string | null): {
  full: string;
  primary: string;
  accent: string;
} {
  const full =
    typeof raw === "string" && raw.trim()
      ? raw.trim().slice(0, 36)
      : DEFAULT_WALLPAPER_TITLE_TEXT;
  const lastSpace = full.lastIndexOf(" ");
  if (lastSpace > 0 && lastSpace < full.length - 1) {
    return {
      full,
      primary: full.slice(0, lastSpace + 1),
      accent: full.slice(lastSpace + 1),
    };
  }
  return { full, primary: full, accent: "" };
}

export function isLightHexColor(hex: string): boolean {
  const clean = (hex || "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

export function getWallpaperFontClass(fontId?: WallpaperFontId | null): string {
  const found = WALLPAPER_FONT_PRESETS.find((f) => f.id === fontId);
  return found ? found.className : WALLPAPER_FONT_PRESETS[0].className;
}

export function normalizeBackdropSettings(raw?: unknown): SiteBackdropSettings {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_BACKDROP_SETTINGS,
      wallpaperSubtitleLines: [],
      magicCircles: { ...DEFAULT_MAGIC_CIRCLES_SETTINGS },
    };
  }
  const input = raw as Partial<SiteBackdropSettings>;
  const mode: SiteBackdropMode =
    input.mode === "solid" ? "solid" : "wallpaper";
  const solidColor =
    typeof input.solidColor === "string" &&
    /^#[0-9a-fA-F]{6}$/.test(input.solidColor.trim())
      ? input.solidColor.trim().toLowerCase()
      : DEFAULT_BACKDROP_SETTINGS.solidColor;
  const wallpaperTitleText =
    typeof input.wallpaperTitleText === "string" &&
    input.wallpaperTitleText.trim()
      ? input.wallpaperTitleText.trim().slice(0, 36)
      : DEFAULT_WALLPAPER_TITLE_TEXT;
  const wallpaperTitleFont: WallpaperFontId = WALLPAPER_FONT_PRESETS.some(
    (f) => f.id === input.wallpaperTitleFont
  )
    ? (input.wallpaperTitleFont as WallpaperFontId)
    : DEFAULT_BACKDROP_SETTINGS.wallpaperTitleFont;
  const wallpaperSubtitleFont: WallpaperFontId = WALLPAPER_FONT_PRESETS.some(
    (f) => f.id === input.wallpaperSubtitleFont
  )
    ? (input.wallpaperSubtitleFont as WallpaperFontId)
    : DEFAULT_BACKDROP_SETTINGS.wallpaperSubtitleFont;
  const wallpaperSubtitleEffect: WallpaperSubtitleEffect =
    input.wallpaperSubtitleEffect === "typewriter" ||
    input.wallpaperSubtitleEffect === "flip"
      ? input.wallpaperSubtitleEffect
      : "wave";
  const wallpaperSubtitleLines = Array.isArray(input.wallpaperSubtitleLines)
    ? input.wallpaperSubtitleLines
        .map((line) => (typeof line === "string" ? line.trim().slice(0, 80) : ""))
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const magicCircles = normalizeMagicCirclesSettings(input.magicCircles);
  return {
    mode,
    solidColor,
    wallpaperTitleText,
    wallpaperTitleFont,
    wallpaperSubtitleFont,
    wallpaperSubtitleEffect,
    wallpaperSubtitleLines,
    magicCircles,
  };
}


