"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useYukiTheme } from "./ThemeProvider";

const INTERACTIVE_SELECTOR =
  "a, button, [role='button'], [data-zoomable='true'], summary, label[for]";
const TEXT_INPUT_SELECTOR =
  "input, textarea, select, [contenteditable='true']";

type CursorMode = "default" | "interactive" | "text";

/**
 * Ultra-Restrained Desktop Ice-Crystal Prism Cursor Halo
 * - Never hides or replaces the native OS pointer (100% precision & accessibility)
 * - Fine desktop mouse pointers only; skips touch, /admin, and prefers-reduced-motion
 * - Respects global clickFx toggle (via Mascot or Ctrl+K Command Center)
 * - Self-sleeping rAF damper -> 0% CPU when pointer is stationary
 */
export function CrystalCursor() {
  const pathname = usePathname();
  const { clickFx } = useYukiTheme();
  const ringRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!clickFx || pathname.startsWith("/admin")) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const ring = ringRef.current;
    const inner = innerRef.current;
    if (!ring || !inner) return;

    let visible = false;
    let pressed = false;
    let mode: CursorMode = "default";
    let targetX = -100;
    let targetY = -100;
    let currX = -100;
    let currY = -100;
    let rafId = 0;

    const syncAppearance = () => {
      if (!visible) {
        ring.style.opacity = "0";
        return;
      }
      if (mode === "text") {
        ring.style.opacity = "0.14";
        inner.style.transform = "scale(0.55) rotate(0deg)";
        inner.style.borderRadius = "9999px";
        inner.dataset.state = "text";
        return;
      }
      if (mode === "interactive") {
        ring.style.opacity = pressed ? "0.95" : "0.86";
        inner.style.transform = pressed
          ? "scale(0.82) rotate(45deg)"
          : "scale(1.18) rotate(45deg)";
        inner.style.borderRadius = "7px";
        inner.dataset.state = "interactive";
        return;
      }
      ring.style.opacity = pressed ? "0.8" : "0.52";
      inner.style.transform = pressed
        ? "scale(0.76) rotate(12deg)"
        : "scale(1) rotate(0deg)";
      inner.style.borderRadius = "9999px";
      inner.dataset.state = "default";
    };

    const tick = () => {
      rafId = 0;
      currX += (targetX - currX) * 0.22;
      currY += (targetY - currY) * 0.22;

      ring.style.transform = `translate3d(${currX.toFixed(2)}px, ${currY.toFixed(2)}px, 0)`;

      if (Math.abs(targetX - currX) > 0.15 || Math.abs(targetY - currY) > 0.15) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const classifyTarget = (el: EventTarget | null): CursorMode => {
      if (!(el instanceof Element)) return "default";
      if (el.closest(TEXT_INPUT_SELECTOR)) return "text";
      if (el.closest(INTERACTIVE_SELECTOR)) return "interactive";
      return "default";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (!visible) {
        currX = e.clientX;
        currY = e.clientY;
        ring.style.transform = `translate3d(${currX.toFixed(2)}px, ${currY.toFixed(2)}px, 0)`;
        visible = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      const nextMode = classifyTarget(e.target);
      if (nextMode !== mode) {
        mode = nextMode;
        syncAppearance();
      } else if (ring.style.opacity === "0" || !ring.style.opacity) {
        syncAppearance();
      }
      schedule();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      pressed = true;
      syncAppearance();
    };

    const onPointerUp = () => {
      if (!pressed) return;
      pressed = false;
      syncAppearance();
    };

    const onLeave = () => {
      visible = false;
      pressed = false;
      syncAppearance();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [clickFx, pathname]);

  if (!clickFx || pathname.startsWith("/admin")) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      data-testid="crystal-cursor"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed left-0 top-0 z-[92] -ml-[14px] -mt-[14px] hidden h-7 w-7 transition-opacity duration-200 will-change-transform md:block"
    >
      <div
        ref={innerRef}
        data-state="default"
        className="relative h-full w-full rounded-full border border-sky-400/60 bg-sky-200/10 shadow-[0_0_16px_rgba(56,189,248,0.28),inset_0_0_8px_rgba(255,255,255,0.45)] transition-[transform,border-radius,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=interactive]:border-sky-400/90 data-[state=interactive]:bg-gradient-to-br data-[state=interactive]:from-sky-300/18 data-[state=interactive]:to-pink-300/16 data-[state=interactive]:shadow-[0_0_20px_rgba(56,189,248,0.48),inset_0_0_10px_rgba(255,255,255,0.65)] dark:border-cyan-300/50 dark:bg-cyan-300/8 dark:data-[state=interactive]:border-cyan-300/85 dark:data-[state=interactive]:shadow-[0_0_22px_rgba(125,211,252,0.52)]"
      >
        {/* Subtle cardinal crystal glint ticks */}
        <span className="absolute -top-[2px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-white/85 shadow-[0_0_6px_rgba(56,189,248,0.9)] dark:bg-cyan-200" />
        <span className="absolute -bottom-[2px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-sky-300/80 dark:bg-pink-300/85" />
      </div>
    </div>
  );
}
