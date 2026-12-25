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
