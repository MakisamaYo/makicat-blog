"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Zero-Jank Route Transition & Instant Click Progress Bar
 * - Gives immediate 0ms visual feedback on internal link click via a thin glacial top beam
 * - Dispatches `yukilog:route-busy` on both click and commit so background canvases yield
 *   100% CPU/GPU priority during React route mount & first paint
 * - Uses a fast pure-opacity fade (no full-page transform over backdrop-filter glass cards)
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);
  const [navigating, setNavigating] = useState(false);
  const [streamKey, setStreamKey] = useState(0);
  const safetyTimerRef = useRef<number | null>(null);

  // Instant 0ms click detection for internal Next.js routes
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("rel")?.includes("external")
      ) {
        return;
      }
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let destUrl: URL;
      try {
        destUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (destUrl.origin !== window.location.origin) return;
      if (destUrl.pathname === window.location.pathname && destUrl.search === window.location.search) {
        return;
      }

      // Immediately notify canvases to yield & show the thin top progress beam
      window.dispatchEvent(new Event("yukilog:route-busy"));
      setNavigating(true);
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
      safetyTimerRef.current = window.setTimeout(() => {
        setNavigating(false);
        safetyTimerRef.current = null;
      }, 6000);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    setNavigating(false);
    setStreamKey((k) => k + 1);
    window.dispatchEvent(new Event("yukilog:route-busy"));
    window.dispatchEvent(new Event("yukilog:fluid-wave"));
  }, [pathname]);

  return (
    <>
      {navigating && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[86] h-[2.5px] overflow-hidden bg-sky-400/15"
        >
          <span className="route-nav-progress block h-full w-full origin-left bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300 shadow-[0_0_12px_rgba(56,189,248,0.85)]" />
        </div>
      )}
      {!navigating && streamKey > 0 && (
        <div
          key={`stream-${streamKey}`}
          aria-hidden="true"
          className="route-aurora-stream pointer-events-none fixed inset-x-0 top-0 z-[85] h-[2.5px] overflow-hidden"
        >
          <span className="route-aurora-filament block h-full w-full bg-gradient-to-r from-transparent via-sky-400 via-55% to-pink-300 shadow-[0_0_12px_rgba(56,189,248,0.8)]" />
        </div>
      )}
      <div key={pathname} className="page-crystal-enter">
        {children}
      </div>
    </>
  );
}
