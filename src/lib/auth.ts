import crypto from "crypto";
import {
  ADMIN_COOKIE_NAME,
  extractCookieValue,
  verifyAdminSessionToken,
} from "@/lib/admin-session";

function normalizeToken(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

export function verifyAdminToken(
  providedToken: string | null | undefined
): boolean {
  const expected =
    process.env.STUDIO_ADMIN_TOKEN ||
    (process.env.NODE_ENV !== "production" ? "Makicat" : "");

  if (!expected || !providedToken) {
    return false;
  }

  const a = Buffer.from(normalizeToken(providedToken), "utf8");
  const b = Buffer.from(normalizeToken(expected), "utf8");
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return request.headers.get("x-studio-token");
}

/**
 * Unified backend authentication check:
 * 1) HttpOnly signed session cookie (`makicat_admin_session`)
 * 2) Legacy Authorization: Bearer / x-studio-token header
 */
export function verifyAdminRequest(request: Request): boolean {
  const cookieToken = extractCookieValue(
    request.headers.get("cookie"),
    ADMIN_COOKIE_NAME
  );
  if (verifyAdminSessionToken(cookieToken)) {
    return true;
  }

  const headerToken = extractBearerToken(request);
  return verifyAdminToken(headerToken);
}
