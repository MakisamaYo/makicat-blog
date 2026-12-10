"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPathRef = useRef(pathname);

  const [loadingBar, setLoadingBar] = useState(false);
  const [barPercent, setBarPercent] = useState(0);
  const [mistPulse, setMistPulse] = useState(false);

  // Instant visual feedback when clicking any same-origin internal link
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank"
      ) {
        return;
      }

      try {
        const nextUrl = new URL(href, window.location.origin);
        if (nextUrl.origin !== window.location.origin) return;
        if (nextUrl.pathname === window.location.pathname) return;

        setLoadingBar(true);
        setBarPercent(34);
        window.setTimeout(() => {
          setBarPercent((p) => (p > 0 && p < 78 ? 78 : p));
        }, 120);
      } catch {
        // ignore invalid URLs
      }
    };

    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  // Complete progress hairline & trigger gentle frost mist pulse on route change
  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    setLoadingBar(true);
    setBarPercent(100);
    setMistPulse(true);

    const tBar = window.setTimeout(() => {
      setLoadingBar(false);
      setBarPercent(0);
    }, 320);

    const tMist = window.setTimeout(() => {
      setMistPulse(false);
    }, 420);

    return () => {
      clearTimeout(tBar);
      clearTimeout(tMist);
    };
  }, [pathname]);

  return (
    <>
      {/* Ultra-slim Top Architectural Precision Progress Hairline */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] transition-opacity duration-300 ${
          loadingBar ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="h-full bg-slate-900 transition-[width] duration-300 ease-out dark:bg-sky-300"
          style={{ width: `${barPercent}%` }}
        />
      </div>

      {/* Crisp Architectural Scene-Cut Light Sweep (Non-blocking 320ms wipe) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[65] h-[1px] bg-gradient-to-r from-transparent via-sky-500/80 to-transparent transition-all duration-300 ease-out ${
          mistPulse ? "translate-y-[38vh] opacity-100" : "translate-y-0 opacity-0"
        }`}
      />

      {/* Smooth Frost-Focus Page Content Wrapper */}
      <div key={pathname} className="page-crystal-enter">
        {children}
      </div>
    </>
  );
}
