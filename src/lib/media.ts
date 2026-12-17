const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|mkv)(\?|#|$)/i;
const GIF_EXT_RE = /\.(gif|apng)(\?|#|$)/i;
const OPTIMIZABLE_LOCAL_RASTER_RE =
  /^\/(uploads|images)\/[a-zA-Z0-9._-]+\.(jpe?g|jfif|png|webp|avif|bmp)$/i;

export function isVideoUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return VIDEO_EXT_RE.test(url.trim());
}

export function isGifUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return GIF_EXT_RE.test(url.trim());
}

export function detectMediaKind(
  url: string | undefined | null
): "video" | "gif" | "image" {
  if (isVideoUrl(url)) return "video";
  if (isGifUrl(url)) return "gif";
  return "image";
}

/**
 * Rewrite local /uploads/* and /images/* static raster URLs to request an
 * on-demand cached WebP thumbnail from /api/thumb.
 * GIFs, videos, SVGs, external URLs, and already-rewritten URLs pass through untouched.
 */
export function getOptimizedImageUrl(
  url: string | undefined | null,
  width: number,
  quality = 80
): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!OPTIMIZABLE_LOCAL_RASTER_RE.test(trimmed)) return trimmed;
  return `/api/thumb?src=${encodeURIComponent(trimmed)}&w=${width}&q=${quality}`;
}
