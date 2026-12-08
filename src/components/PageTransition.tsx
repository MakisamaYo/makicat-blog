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
      {/* Ultra-slim Top Glacial Aurora Transition Bar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] transition-opacity duration-300 ${
          loadingBar ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 shadow-[0_0_14px_rgba(56,189,248,0.9)] transition-[width] duration-300 ease-out"
          style={{ width: `${barPercent}%` }}
        />
      </div>

      {/* Whisper-soft Frost Breeze Light Wash */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[35] bg-[radial-gradient(ellipse_at_50%_18%,rgba(186,230,253,0.22),transparent_68%)] transition-opacity duration-400 ease-out dark:bg-[radial-gradient(ellipse_at_50%_18%,rgba(56,189,248,0.14),transparent_68%)] ${
          mistPulse ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Smooth Frost-Focus Page Content Wrapper */}
      <div key={pathname} className="page-crystal-enter">
        {children}
      </div>
    </>
  );
}
