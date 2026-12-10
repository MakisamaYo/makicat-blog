"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Droplets, RefreshCw, X } from "lucide-react";

export function FrostWindowCanvas() {
  const [open, setOpen] = useState(false);
  const [melting, setMelting] = useState(false);
  const [brushSize, setBrushSize] = useState<"fine" | "finger">("finger");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const paintFreshFrost = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.classList.contains("dark");

    // 1) Translucent Winter Condensation Layer (softly shows anime scene behind glass)
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.08,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    if (isDark) {
      grad.addColorStop(0, "rgba(203, 224, 245, 0.74)");
      grad.addColorStop(0.65, "rgba(186, 214, 240, 0.84)");
      grad.addColorStop(1, "rgba(148, 185, 224, 0.92)");
    } else {
      grad.addColorStop(0, "rgba(241, 248, 255, 0.78)");
      grad.addColorStop(0.65, "rgba(224, 240, 255, 0.86)");
      grad.addColorStop(1, "rgba(203, 230, 252, 0.93)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2) Delicate procedural micro-condensation mist droplets across the windowpane
    for (let i = 0; i < 320; i++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      const rr = 0.8 + Math.random() * 2.4;
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.18 + Math.random() * 0.32).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) Subtle poetic frost-edge watermark on the foggy pane
    ctx.save();
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = isDark
      ? "rgba(15, 23, 42, 0.45)"
      : "rgba(30, 58, 138, 0.32)";
    ctx.textAlign = "center";
    ctx.fillText(
      "PRESS & DRAG TO DRAW ON THE FROSTED WINDOW · 按住鼠标在起雾玻璃窗上画画写字",
      w / 2,
      h - 34
    );
    ctx.restore();
  }, []);

  useEffect(() => {
    const onToggle = () => {
      setMelting(false);
      setOpen((v) => !v);
    };
    window.addEventListener("yukilog:toggle-frost-window", onToggle);
    return () =>
      window.removeEventListener("yukilog:toggle-frost-window", onToggle);
  }, []);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => paintFreshFrost());
    const onResize = () => paintFreshFrost();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMelting(true);
        window.setTimeout(() => {
          setOpen(false);
          setMelting(false);
        }, 420);
      }
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, paintFreshFrost]);

  const wipeAt = (x: number, y: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const r = brushSize === "finger" ? 30 : 14;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";

    const stamp = (px: number, py: number) => {
      const g = ctx.createRadialGradient(px, py, r * 0.2, px, py, r);
      g.addColorStop(0, "rgba(0, 0, 0, 0.96)");
      g.addColorStop(0.65, "rgba(0, 0, 0, 0.72)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const prev = lastPtRef.current;
    if (prev) {
      const dist = Math.hypot(x - prev.x, y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / (r * 0.28)));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        stamp(prev.x + (x - prev.x) * t, prev.y + (y - prev.y) * t);
      }
    } else {
      stamp(x, y);
    }

    ctx.restore();
    lastPtRef.current = { x, y };
  };

  const handleClose = () => {
    setMelting(true);
    window.setTimeout(() => {
      setOpen(false);
      setMelting(false);
    }, 420);
  };

  const handleExportPostcard = () => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas) return;

    const out = document.createElement("canvas");
    const w = 1280;
    const h = 720;
    out.width = w;
    out.height = h;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    const finishExport = (bgImg?: HTMLImageElement) => {
      if (bgImg) {
        const scale = Math.max(w / bgImg.width, h / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        const sky = ctx.createLinearGradient(0, 0, w, h);
        sky.addColorStop(0, "#0c4a6e");
        sky.addColorStop(0.55, "#38bdf8");
        sky.addColorStop(1, "#f9a8d4");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
      }

      // Composite user's actual frost drawing right over the winter backdrop!
      ctx.drawImage(srcCanvas, 0, 0, w, h);

      // Minimalist Anime Postcard Stamp
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(36, h - 76, 332, 42);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(
        `MAKI CAT SNOWFIELD · ${new Date().toISOString().slice(0, 10)}`,
        52,
        h - 50
      );

      const url = out.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `maki-frost-window-${Date.now()}.png`;
      a.click();
    };

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => finishExport(img);
    img.onerror = () => finishExport();
    img.src = "/images/ice-water-day.jpg";
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[115] select-none transition-opacity duration-400 ${
        melting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Interactive Frosted Condensation Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          drawingRef.current = true;
          lastPtRef.current = null;
          e.currentTarget.setPointerCapture(e.pointerId);
          wipeAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current) return;
          wipeAt(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          drawingRef.current = false;
          lastPtRef.current = null;
        }}
        onPointerCancel={() => {
          drawingRef.current = false;
          lastPtRef.current = null;
        }}
        className="h-full w-full cursor-crosshair touch-none"
      />

      {/* Sleek Floating Architectural Frost Toolbar */}
      <div className="pointer-events-none fixed inset-x-0 top-5 z-20 flex justify-center px-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-full border border-slate-900/15 bg-white/88 px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xl shadow-sky-900/15 backdrop-blur-xl dark:border-sky-200/20 dark:bg-slate-900/88 dark:text-sky-100">
          <span className="inline-flex items-center gap-1.5 pl-1 font-mono text-[10px] font-bold tracking-[0.18em] text-sky-600 dark:text-sky-300">
            <Droplets className="h-3.5 w-3.5" />
            <span>FROST WINDOW · 哈气画窗</span>
          </span>

          <span className="h-3.5 w-[1px] bg-slate-900/15 dark:bg-sky-200/20" />

          <button
            type="button"
            onClick={() =>
              setBrushSize((b) => (b === "finger" ? "fine" : "finger"))
            }
            className="rounded-full border border-slate-900/12 bg-white/75 px-2.5 py-1 text-[11px] font-bold transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-800/70"
          >
            笔触：{brushSize === "finger" ? "指尖" : "细笔"}
          </button>

          <button
            type="button"
            onClick={paintFreshFrost}
            className="inline-flex items-center gap-1 rounded-full border border-slate-900/12 bg-white/75 px-2.5 py-1 text-[11px] font-bold transition hover:border-sky-400 dark:border-sky-200/20 dark:bg-slate-800/70"
          >
            <RefreshCw className="h-3 w-3" />
            <span>重新哈气</span>
          </button>

          <button
            type="button"
            onClick={handleExportPostcard}
            className="ice-btn-primary inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
          >
            <Download className="h-3 w-3" />
            <span>存雪窗明信片</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="散雾退出"
            className="inline-flex items-center gap-1 rounded-full border border-rose-300/50 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
          >
            <X className="h-3 w-3" />
            <span>散雾 (Esc)</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
