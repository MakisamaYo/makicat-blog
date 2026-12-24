export const VISITOR_MOOD_TAGS = [
  "听雪路过",
  "赏画打卡",
  "冬夜听歌",
  "夜猫探班",
  "催更喵喵",
] as const;

export type VisitorMoodTag = (typeof VISITOR_MOOD_TAGS)[number];

export interface VisitorDailyPoint {
  date: string;
  count: number;
}

export interface VisitorSummary {
  totalVisits: number;
  todayVisits: number;
  onlineNow: number;
  /** Current date in Asia/Shanghai (YYYY-MM-DD) */
  todayKey: string;
  /** Daily visitor counts keyed by YYYY-MM-DD (retained up to 366 days for calendar browsing) */
  dailyCounts: Record<string, number>;
  /** Convenience last 14-day series */
  dailySeries: VisitorDailyPoint[];
  /** Aggregate anonymous mood stamp counts */
  moodCounts: Record<string, number>;
}
