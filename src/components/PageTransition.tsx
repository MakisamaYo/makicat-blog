"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Silky, Fatigue-Free Route Transition
 * - Zero heavy full-screen curtains that obstruct or tire the eyes
 * - Fires a whisper-thin 2.5px glacial-aurora light stream along the top viewport edge
 *   paired with a pure-GPU 10px opacity glide on the incoming view
 * - Still dispatches `yukilog:fluid-wave` for the subtle Navbar brand droplet bounce
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);
  const [streamKey, setStreamKey] = useState(0);

  useEffect(() => {
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    setStreamKey((k) => k + 1);
    window.dispatchEvent(new Event("yukilog:fluid-wave"));
  }, [pathname]);

  return (
    <>
      {streamKey > 0 && (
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
