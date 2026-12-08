const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|mkv)(\?|#|$)/i;
const GIF_EXT_RE = /\.(gif|apng)(\?|#|$)/i;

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
