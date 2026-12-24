"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_KEY = "yukilog-visitor-session-v1";

/**
 * Lightweight invisible site-wide visitor beacon.
 * - Fires once on initial session arrival (isNewSession = true) and on route switches (isNewSession = false).
 * - Broadcasts the updated VisitorSummary via a CustomEvent so HomeVisitorLog refreshes immediately
 *   without firing duplicate API requests.
 */
export function VisitorTracker() {
  const pathname = usePathname();
  const lastSentPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (lastSentPathRef.current === pathname) return;
    lastSentPathRef.current = pathname;

    let isNewSession = false;
    try {
      if (!window.sessionStorage.getItem(SESSION_KEY)) {
        window.sessionStorage.setItem(SESSION_KEY, String(Date.now()));
        isNewSession = true;
      }
    } catch {
      // sessionStorage blocked -> default false
    }

    const controller = new AbortController();
    fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, isNewSession }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok && data.summary) {
          window.dispatchEvent(
            new CustomEvent("yukilog:visitors-updated", { detail: data.summary })
          );
        }
      })
      .catch(() => {
        // silent fail — never disrupt UX
      });

    return () => controller.abort();
  }, [pathname]);

  return null;
}
