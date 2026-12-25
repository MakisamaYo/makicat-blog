"use client";

import { useEffect, useRef, useState } from "react";
import { Snowflake } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/media";

interface CrystalImageProps {
  src: string;
  alt: string;
  thumbWidth?: number;
  quality?: number;
  priority?: boolean;
  zoomable?: boolean;
  className?: string;
  wrapperClassName?: string;
  showSkeleton?: boolean;
  objectPosition?: string;
}

/**
 * Site-wide Fast-Loading Image Wrapper
 * - Serves cached on-demand WebP thumbnails via /api/thumb for local /uploads & /images raster assets
 * - Preserves full-resolution original URL via data-zoom-src for ImageZoomProvider lightbox
 * - SSR-safe hydration check (never stalls behind skeleton on fast/cached images)
 * - Soft frosted ice-crystal shimmer placeholder + smooth opacity fade-in
 */
export function CrystalImage({
  src,
  alt,
  thumbWidth = 640,
  quality = 80,
  priority = false,
  zoomable = false,
  className = "h-full w-full object-cover",
  wrapperClassName = "relative h-full w-full overflow-hidden",
  showSkeleton = true,
  objectPosition,
}: CrystalImageProps) {
  const displaySrc = getOptimizedImageUrl(src, thumbWidth, quality);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [displaySrc]);

  return (
    <span className={`block ${wrapperClassName}`}>
      {showSkeleton && !loaded && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sky-100/75 via-white/80 to-indigo-100/70 dark:from-slate-800/80 dark:via-slate-900/75 dark:to-sky-950/75"
        >
          <Snowflake className="h-4 w-4 animate-spin-slow text-sky-400/65" />
        </span>
      )}
      <img
        ref={(el) => {
          imgRef.current = el;
          if (el && el.complete && el.naturalWidth > 0) {
            setLoaded(true);
          }
        }}
        src={displaySrc}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        data-zoomable={zoomable ? "true" : undefined}
        data-zoom-src={zoomable ? src : undefined}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        style={objectPosition ? { objectPosition } : undefined}
        className={`transition-opacity duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        } ${className}`}
      />
    </span>
  );
}
