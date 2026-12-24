export const VISITOR_MOOD_TAGS = [
  "听雪路过",
  "赏画打卡",
  "冬夜听歌",
  "夜猫探班",
  "催更喵喵",
] as const;

export type VisitorMoodTag = (typeof VISITOR_MOOD_TAGS)[number];

export interface VisitorEntry {
  id: string;
  visitorNo: number;
  hashPrefix: string;
  region: string;
  os: string;
  browser: string;
  deviceType: "desktop" | "mobile";
  path: string;
  pageLabel: string;
  moodTag?: string;
  visitedAt: string;
}

export interface VisitorDailyPoint {
  date: string;
  count: number;
}

export interface CurrentVisitorInfo {
  visitorNo: number;
  hashPrefix: string;
  region: string;
  os: string;
  browser: string;
  moodTag?: string;
  isReturning: boolean;
}

export interface VisitorSummary {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  onlineNow: number;
  dailySeries: VisitorDailyPoint[];
  recent: VisitorEntry[];
  currentVisitor?: CurrentVisitorInfo;
}
