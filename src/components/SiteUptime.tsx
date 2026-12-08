"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site-config";

interface UptimeParts {
  days: number;
  hours: string;
  minutes: string;
  seconds: string;
}

function calcUptime(launchIso: string): UptimeParts {
  const start = new Date(launchIso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - start) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = String(Math.floor((diffSec % 86400) / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const seconds = String(diffSec % 60).padStart(2, "0");
  return { days, hours, minutes, seconds };
}

export function SiteUptime() {
  const [parts, setParts] = useState<UptimeParts | null>(null);

  useEffect(() => {
    setParts(calcUptime(siteConfig.launchedAt));
    const timer = window.setInterval(() => {
      setParts(calcUptime(siteConfig.launchedAt));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!parts) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
        <span className="h-2 w-2 rounded-full bg-cyan-400" />
        小破站安稳飘雪运行中...
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500" />
      </span>
      <span>
        已安稳飘雪运行{" "}
        <strong className="font-mono font-semibold text-sky-600 dark:text-sky-300">
          {parts.days}
        </strong>{" "}
        天{" "}
        <strong className="font-mono font-semibold text-sky-600 dark:text-sky-300">
          {parts.hours}:{parts.minutes}:{parts.seconds}
        </strong>
      </span>
    </span>
  );
}
