"use client";

import { useState } from "react";
import { Flame } from "lucide-react";

interface HeatmapDay {
  date: string;
  count: number;
}

function buildHeatmapDays(dateCounts: Record<string, number>, totalDays = 112): HeatmapDay[] {
  const days: HeatmapDay[] = [];
  // Anchor to the latest activity date or today so recent entries always shine brightly
  const knownDates = Object.keys(dateCounts).sort();
  const latestKnown = knownDates.length > 0 ? knownDates[knownDates.length - 1] : null;
  const now = new Date();
  const anchor =
    latestKnown && new Date(latestKnown) > now ? new Date(latestKnown) : now;

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: dateCounts[key] || 0 });
  }
  return days;
}

function cellTone(count: number): string {
  if (count <= 0) {
    return "bg-sky-200/35 dark:bg-slate-800/70";
  }
  if (count === 1) {
    return "bg-sky-300/80 dark:bg-sky-700/80";
  }
  if (count === 2) {
    return "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)] dark:bg-sky-500";
  }
  return "bg-gradient-to-br from-cyan-400 to-indigo-500 shadow-[0_0_10px_rgba(56,189,248,0.75)]";
}

export function ActivityHeatmap({
  dateCounts,
  totalRecords,
}: {
  dateCounts: Record<string, number>;
  totalRecords: number;
}) {
  const days = buildHeatmapDays(dateCounts, 182); // 26 weeks × 7 days (balanced full-width footprint)
  const [hovered, setHovered] = useState<HeatmapDay | null>(null);

  // Split into columns of 7 days (GitHub contribution grid)
  const weeks: HeatmapDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <section className="ice-glass-whisper rounded-3xl p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--fg-primary)]">
            <Flame className="h-3.5 w-3.5 text-sky-500" />
            <span>生活足迹 · FOOTPRINT</span>
          </h3>
          <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
            近 26 周累计凝结 {totalRecords} 条文章、碎碎念与 ACG 记忆
          </p>
        </div>

        <div className="min-h-[20px] text-xs font-medium text-sky-700 dark:text-sky-200">
          {hovered ? (
            <span className="ice-pill rounded-full px-2.5 py-0.5 font-mono text-[11px]">
              {hovered.date} · {hovered.count > 0 ? `${hovered.count} 条记录 ❄` : "静谧飘雪"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[10px] text-[var(--fg-muted)]">
              <span>少</span>
              <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-200/45 dark:bg-slate-800" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-300/80 dark:bg-sky-700" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-400 dark:bg-sky-500" />
              <span className="h-2.5 w-2.5 rounded-[3px] bg-gradient-to-br from-cyan-400 to-indigo-500" />
              <span>多</span>
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[480px] grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHovered(day)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(day)}
                  aria-label={`${day.date}: ${day.count} 条记录`}
                  className={`aspect-square w-full rounded-[4px] transition-transform duration-200 hover:scale-125 ${cellTone(
                    day.count
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
