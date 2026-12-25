"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_ID_KEY = "yukilog-anon-session-v2";
const VISITOR_KEY_STORAGE = "yukilog-anon-visitor-v2";
const HEARTBEAT_MS = 4 * 60 * 1000;

function generateAnonToken(prefix: string): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    }
  } catch {
    // fallback below
  }
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateAnonVisitorTokens(): {
  sessionId: string;
  visitorKey: string;
} {
  let sessionId = "";
  let visitorKey = "";
  try {
    sessionId = window.sessionStorage.getItem(SESSION_ID_KEY) || "";
    if (!sessionId) {
      sessionId = generateAnonToken("s");
      window.sessionStorage.setItem(SESSION_ID_KEY, sessionId);
    }
  } catch {
    sessionId = generateAnonToken("s");
  }

  try {
    visitorKey = window.localStorage.getItem(VISITOR_KEY_STORAGE) || "";
    if (!visitorKey) {
      visitorKey = generateAnonToken("v");
      window.localStorage.setItem(VISITOR_KEY_STORAGE, visitorKey);
    }
  } catch {
    visitorKey = sessionId;
  }

  return { sessionId, visitorKey };
}

/**
 * Privacy-first zero-IP visitor beacon.
 * - Uses only browser-local random tokens (no IP, geolocation, or device fingerprinting).
 * - Updates today's arrival count & live online counter cleanly, plus keeps online status fresh
 *   with a gentle 4-minute heartbeat while the tab is visible.
 */
export function VisitorTracker() {
  const pathname = usePathname();
  const isAdminRef = useRef(Boolean(pathname?.startsWith("/admin")));
  const hasSentInitialRef = useRef(false);

  useEffect(() => {
    isAdminRef.current = Boolean(pathname?.startsWith("/admin"));
  }, [pathname]);

  useEffect(() => {
    let disposed = false;

    const sendPing = () => {
      if (isAdminRef.current) return;
      const { sessionId, visitorKey } = getOrCreateAnonVisitorTokens();
      fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "visit", sessionId, visitorKey }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!disposed && data?.ok && data.summary) {
            window.dispatchEvent(
              new CustomEvent("yukilog:visitors-updated", {
                detail: data.summary,
              })
            );
          }
        })
        .catch(() => {
          // silent fail
        });
    };

    if (!hasSentInitialRef.current && !isAdminRef.current) {
      hasSentInitialRef.current = true;
      // Delay initial visitor telemetry ping slightly so it never competes with first-paint assets
      window.setTimeout(() => {
        if (!disposed) sendPing();
      }, 900);
    }

    const timer = window.setInterval(() => {
      if (!document.hidden && !isAdminRef.current) {
        sendPing();
      }
    }, HEARTBEAT_MS);

    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, []);

  return null;
}
