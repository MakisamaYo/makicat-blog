"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Film,
  Maximize2,
  Repeat,
  RotateCw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { detectMediaKind } from "@/lib/media";

interface ZoomState {
  src: string;
  alt: string;
  kind: "video" | "gif" | "image";
}

interface ImageZoomContextValue {
  openZoom: (src: string, alt?: string) => void;
  closeZoom: () => void;
}

const ImageZoomContext = createContext<ImageZoomContextValue>({
  openZoom: () => {},
  closeZoom: () => {},
});

export function useImageZoom() {
  return useContext(ImageZoomContext);
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export function ImageZoomProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [active, setActive] = useState<ZoomState | null>(null);
  const [closing, setClosing] = useState(false);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  // Video cinema state
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopVideo, setLoopVideo] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const dragStartRef = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
  } | null>(null);
  const movedRef = useRef(false);

  const openZoom = useCallback((src: string, alt = "媒体预览") => {
    setClosing(false);
    setScale(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setPlaybackRate(1);
    setLoopVideo(true);
    setActive({ src, alt, kind: detectMediaKind(src) });
  }, []);

  const closeZoom = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setActive(null);
      setClosing(false);
      setScale(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
    }, 200);
  }, []);

  // Sync video playback rate
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, active]);

  // Global click delegation for MDX prose images and [data-zoomable="true"] images
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.tagName !== "IMG") return;
      const img = target as HTMLImageElement;
      const isZoomable =
        img.dataset.zoomable === "true" ||
        Boolean(img.closest(".yuki-prose"));

      if (!isZoomable) return;
      e.preventDefault();
      e.stopPropagation();
      openZoom(img.dataset.zoomSrc || img.currentSrc || img.src, img.alt || "图片预览");
    };

    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [openZoom]);

  // Keyboard shortcuts & scroll lock while open
  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeZoom();
      if (active.kind !== "video") {
        if (e.key === "+" || e.key === "=") {
          setScale((s) => Math.min(3.5, Number((s + 0.35).toFixed(2))));
        }
        if (e.key === "-") {
          setScale((s) => {
            const next = Math.max(0.6, Number((s - 0.35).toFixed(2)));
            if (next <= 1) setOffset({ x: 0, y: 0 });
            return next;
          });
        }
        if (e.key === "0") {
          setScale(1);
          setRotation(0);
          setOffset({ x: 0, y: 0 });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, closeZoom]);

  const handleWheel = (e: React.WheelEvent) => {
    if (active?.kind === "video") return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setScale((prev) => {
      const next = Math.min(
        3.5,
        Math.max(0.6, Number((prev + delta).toFixed(2)))
      );
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scale <= 1 || active?.kind === "video") return;
    e.preventDefault();
    setDragging(true);
    movedRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedRef.current = true;
    }
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const toggleQuickZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (movedRef.current) {
      movedRef.current = false;
      return;
    }
    if (scale > 1.1) {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    } else {
      setScale(2);
    }
  };

  const resetTransform = () => {
    setScale(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const cycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(playbackRate);
    setPlaybackRate(PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length]);
  };

  return (
    <ImageZoomContext.Provider value={{ openZoom, closeZoom }}>
      {children}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.alt || "媒体缩放预览"}
          onClick={closeZoom}
          onWheel={handleWheel}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`fixed inset-0 z-[90] flex flex-col items-center justify-center bg-slate-950/78 p-4 backdrop-blur-xl transition-opacity duration-200 ${
            closing ? "opacity-0" : "opacity-100"
          }`}
        >
          {/* Top Bar */}
          <div
            className="pointer-events-auto fixed inset-x-0 top-4 z-10 flex items-center justify-between px-4 sm:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex max-w-[72vw] items-center gap-2 truncate rounded-full border border-white/25 bg-slate-900/60 px-4 py-1.5 text-xs font-medium text-sky-100 backdrop-blur-md">
              {active.kind === "video" ? (
                <Film className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              ) : active.kind === "gif" ? (
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              ) : null}
              <span className="truncate">
                {active.kind === "video"
                  ? "影院视频 · "
                  : active.kind === "gif"
                    ? "GIF 动态图 · "
                    : "❄️ "}
                {active.alt || "媒体预览"}
              </span>
            </div>
            <button
              type="button"
              onClick={closeZoom}
              aria-label="关闭图片预览"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-slate-900/60 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:border-sky-300 hover:bg-sky-500/40"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Media Stage */}
          <div
            className={`zoom-modal-enter relative flex max-h-[82vh] max-w-[92vw] items-center justify-center transition-transform duration-200 ${
              closing ? "scale-90 opacity-0" : ""
            }`}
            onClick={(e) => {
              if (active.kind === "video") e.stopPropagation();
            }}
          >
            {active.kind === "video" ? (
              <video
                ref={videoRef}
                src={active.src}
                controls
                autoPlay
                playsInline
                loop={loopVideo}
                className="max-h-[78vh] w-auto max-w-[90vw] rounded-3xl border border-sky-300/45 bg-slate-950 shadow-[0_24px_80px_-12px_rgba(14,165,233,0.55)]"
              />
            ) : (
              <img
                src={active.src}
                alt={active.alt}
                draggable={false}
                onClick={toggleQuickZoom}
                onPointerDown={handlePointerDown}
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale}) rotate(${rotation}deg)`,
                  transition: dragging
                    ? "none"
                    : "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={`select-none rounded-3xl border border-white/35 object-contain shadow-[0_24px_80px_-12px_rgba(14,165,233,0.45)] ${
                  active.src.toLowerCase().includes(".svg")
                    ? "h-auto max-h-[78vh] w-[min(86vw,960px)]"
                    : "h-auto max-h-[78vh] w-auto max-w-[88vw]"
                } ${
                  scale > 1
                    ? dragging
                      ? "cursor-grabbing"
                      : "cursor-grab"
                    : "cursor-zoom-in"
                }`}
              />
            )}
          </div>

          {/* Bottom Frosted Control Pill */}
          <div
            className="pointer-events-auto fixed bottom-5 z-10 flex items-center gap-1.5 rounded-full border border-white/30 bg-slate-900/65 px-3 py-1.5 text-white shadow-xl backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {active.kind === "video" ? (
              <>
                <button
                  type="button"
                  onClick={cycleRate}
                  className="rounded-full px-3 py-1 font-mono text-xs font-semibold text-sky-200 transition hover:bg-sky-400/25"
                  title="切换播放倍速"
                >
                  {playbackRate}x 倍速
                </button>
                <span className="mx-0.5 h-4 w-px bg-white/20" />
                <button
                  type="button"
                  onClick={() => setLoopVideo((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                    loopVideo
                      ? "bg-sky-500/35 text-sky-100"
                      : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  <span>{loopVideo ? "循环开" : "循环关"}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setScale((s) => {
                      const next = Math.max(0.6, Number((s - 0.3).toFixed(2)));
                      if (next <= 1) setOffset({ x: 0, y: 0 });
                      return next;
                    })
                  }
                  aria-label="缩小"
                  className="rounded-full p-2 transition hover:bg-sky-400/25"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={resetTransform}
                  title="点击重置为 100%"
                  className="min-w-[56px] rounded-full px-2 py-1 font-mono text-xs font-semibold text-sky-200 transition hover:bg-sky-400/25"
                >
                  {Math.round(scale * 100)}%
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setScale((s) =>
                      Math.min(3.5, Number((s + 0.3).toFixed(2)))
                    )
                  }
                  aria-label="放大"
                  className="rounded-full p-2 transition hover:bg-sky-400/25"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>

                <span className="mx-1 h-4 w-px bg-white/20" />

                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="顺时针旋转 90 度"
                  title="旋转 90°"
                  className="rounded-full p-2 transition hover:bg-sky-400/25"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={resetTransform}
                  aria-label="恢复原始比例"
                  title="重置视图"
                  className="rounded-full p-2 transition hover:bg-sky-400/25"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </ImageZoomContext.Provider>
  );
}
