"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const WELCOME_CHARS = ["欢", "迎", "来", "到"];
const BRAND_CHARS = Array.from("Maki Catの小破站");
const THAWABLE_COUNT = BRAND_CHARS.filter((c) => c !== " ").length;

const KITTY_KAOMOJIS = [
  "(=^･ω･^=)",
  "(ฅ'ω'ฅ)",
  "(ﾐⓛᆽⓛﾐ)",
  "(=^-ω-^=)",
  "✧(=✪ ᆺ ✪=)✧",
  "(ฅ´ω`ฅ)❄️",
];

interface SparkParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  glyph: string;
}

interface KaomojiPop {
  id: number;
  x: number;
  text: string;
}

export function HeroKittyTitle() {
  const brandRowRef = useRef<HTMLSpanElement | null>(null);
  const thawTimersRef = useRef<Map<number, number>>(new Map());
  const nextIdRef = useRef(1);
  const lastSparkAtRef = useRef(0);

  const [hoveredWelcomeIdx, setHoveredWelcomeIdx] = useState<number | null>(
    null
  );
  const [thawedMap, setThawedMap] = useState<Record<number, boolean>>({});
  const [rippleIdx, setRippleIdx] = useState<number | null>(null);
  const [pointerActive, setPointerActive] = useState(false);
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [kaomojiIdx, setKaomojiIdx] = useState(0);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);
  const [poppedKaomoji, setPoppedKaomoji] = useState<KaomojiPop | null>(null);

  // Clean up all timers on unmount
  useEffect(() => {
    const timers = thawTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const thawedCount = useMemo(
    () => Object.values(thawedMap).filter(Boolean).length,
    [thawedMap]
  );
  const thawPercent = Math.round((thawedCount / Math.max(THAWABLE_COUNT, 1)) * 100);
  const isFullyThawed = thawPercent >= 100;

  const spawnSparks = useCallback((x: number, y: number, count = 3) => {
    const glyphs = ["✦", "❄️", "🐾", "✧", "🌸"];
    const batch: SparkParticle[] = Array.from({ length: count }, (_, i) => {
      const id = nextIdRef.current++;
      const angle = ((i / Math.max(count, 1)) * Math.PI * 2) + Math.random() * 0.8;
      const dist = 20 + Math.random() * 28;
      return {
        id,
        x,
        y,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 22,
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
      };
    });
    setSparks((prev) => [...prev.slice(-16), ...batch]);
    const ids = new Set(batch.map((b) => b.id));
    window.setTimeout(() => {
      setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
    }, 850);
  }, []);

  const thawChar = useCallback((idx: number, durationMs = 3400) => {
    if (BRAND_CHARS[idx] === " ") return;
    setThawedMap((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));

    const existing = thawTimersRef.current.get(idx);
    if (existing) window.clearTimeout(existing);

    const timer = window.setTimeout(() => {
      setThawedMap((prev) => {
        if (!prev[idx]) return prev;
        const next = { ...prev };
        delete next[idx];
        return next;
      });
      thawTimersRef.current.delete(idx);
    }, durationMs);
    thawTimersRef.current.set(idx, timer);
  }, []);

  // Click any letter -> cascading radial frost-thaw wave + cute kitty kaomoji pop!
  const triggerCrystalWave = useCallback(
    (originIdx: number, relX: number, relY: number) => {
      setRippleIdx(originIdx);
      window.setTimeout(() => {
        setRippleIdx((curr) => (curr === originIdx ? null : curr));
      }, 750);

      BRAND_CHARS.forEach((ch, idx) => {
        if (ch === " ") return;
        const dist = Math.abs(idx - originIdx);
        window.setTimeout(() => {
          thawChar(idx, 4200);
        }, dist * 42);
      });

      setKaomojiIdx((prev) => {
        const next = (prev + 1) % KITTY_KAOMOJIS.length;
        const popId = nextIdRef.current++;
        setPoppedKaomoji({ id: popId, x: relX, text: KITTY_KAOMOJIS[next] });
        window.setTimeout(() => {
          setPoppedKaomoji((curr) => (curr?.id === popId ? null : curr));
        }, 1650);
        return next;
      });

      spawnSparks(relX, relY, 7);
    },
    [spawnSparks, thawChar]
  );

  const handleRowPointerMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    const rect = brandRowRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setPointerActive(true);
    setPointerPos({ x, y });

    const now = performance.now();
    if (now - lastSparkAtRef.current > 150) {
      lastSparkAtRef.current = now;
      spawnSparks(x, y, 2);
    }
  };

  return (
    <h1 className="mt-5 select-none text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.2]">
      {/* Row 1: 3D Auto-Rotating "欢迎来到" + High-Tech Frost-Thaw Telemetry & Kitty Kaomoji HUD */}
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className="inline-flex items-baseline text-[var(--fg-primary)]"
          style={{ perspective: "680px" }}
        >
          {WELCOME_CHARS.map((ch, idx) => (
            <span
              key={idx}
              role="button"
              tabIndex={0}
              onMouseEnter={() => {
                setHoveredWelcomeIdx(idx);
                window.setTimeout(() => {
                  setHoveredWelcomeIdx((curr) => (curr === idx ? null : curr));
                }, 760);
              }}
              onClick={() => {
                const rect = brandRowRef.current?.getBoundingClientRect();
                triggerCrystalWave(
                  Math.min(BRAND_CHARS.length - 1, idx * 3),
                  rect ? rect.width * 0.32 : 120,
                  24
                );
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  triggerCrystalWave(0, 100, 24);
                }
              }}
              style={{
                animationDelay: `${idx * 0.24}s`,
                transformStyle: "preserve-3d",
              }}
              className={`welcome-char-spin inline-block cursor-pointer transition-colors duration-200 hover:text-sky-600 dark:hover:text-sky-300 ${
                hoveredWelcomeIdx === idx ? "welcome-char-spin-boost" : ""
              }`}
            >
              {ch}
            </span>
          ))}
        </span>

        {/* Sleek Tech-Cute Frost Telemetry + Reactive Kitty Kaomoji Pill */}
        <button
          type="button"
          onClick={() => {
            const rect = brandRowRef.current?.getBoundingClientRect();
            triggerCrystalWave(5, rect ? rect.width * 0.45 : 140, 22);
          }}
          title="点击一键触发全字拂霜脉冲波"
          className="group inline-flex items-center gap-2 rounded-full border border-sky-300/45 bg-white/60 px-3 py-1 text-[11px] font-semibold tracking-normal text-sky-700 shadow-sm shadow-sky-400/15 backdrop-blur-md transition hover:border-pink-300/70 hover:bg-white/80 dark:border-sky-400/30 dark:bg-slate-900/55 dark:text-sky-200"
        >
          <span className="font-mono text-[11px] text-pink-500 transition-transform duration-300 group-hover:scale-110 dark:text-pink-300">
            {KITTY_KAOMOJIS[kaomojiIdx]}
          </span>
          <span className="h-3 w-[1px] bg-sky-300/45" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider">
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                isFullyThawed
                  ? "bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.9)]"
                  : thawPercent > 0
                    ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                    : "bg-sky-300/75"
              }`}
            />
            <span>
              {isFullyThawed
                ? "CRYSTAL 100%"
                : thawPercent > 0
                  ? `THAW ${thawPercent}%`
                  : "🐾 拂霜显字"}
            </span>
          </span>
        </button>
      </span>

      {/* Row 2: Option 2 High-Tech Dual-Layer "猫爪拂霜 · 冰晶擦雪显字" */}
      <span
        ref={brandRowRef}
        onMouseMove={handleRowPointerMove}
        onMouseLeave={() => setPointerActive(false)}
        style={
          {
            ["--mx" as string]: `${pointerPos.x}px`,
            ["--my" as string]: `${pointerPos.y}px`,
          } as React.CSSProperties
        }
        className="relative mt-3 inline-flex flex-wrap items-baseline py-1 sm:mt-3.5 sm:flex-nowrap sm:whitespace-nowrap"
      >
        {/* Real-Time Prismatic Specular Aura tracking pointer behind letters */}
        <span
          aria-hidden="true"
          style={{
            left: `${pointerPos.x}px`,
            top: `${pointerPos.y}px`,
            opacity: pointerActive ? 0.92 : 0,
          }}
          className="pointer-events-none absolute -z-10 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-sky-300/45 via-cyan-200/40 to-pink-300/45 blur-2xl transition-opacity duration-300"
        />

        {/* Floating Kitty Kaomoji Pop on Click */}
        {poppedKaomoji && (
          <span
            key={poppedKaomoji.id}
            style={{ left: `${poppedKaomoji.x}px` }}
            className="kitty-bubble-pop pointer-events-none absolute -top-8 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-pink-300/60 bg-white/92 px-3 py-1 font-mono text-xs font-bold text-sky-700 shadow-lg shadow-sky-400/25 backdrop-blur-md dark:border-pink-400/45 dark:bg-slate-900/92 dark:text-sky-100"
          >
            🐾 {poppedKaomoji.text}
          </span>
        )}

        {/* Ice-Crystal & Sakura-Paw Brush Sparks */}
        {sparks.map((sp) => (
          <span
            key={sp.id}
            aria-hidden="true"
            style={{
              left: `${sp.x}px`,
              top: `${sp.y}px`,
              ["--burst-dx" as string]: `${sp.dx}px`,
              ["--burst-dy" as string]: `${sp.dy}px`,
            }}
            className="kitty-burst-particle pointer-events-none absolute z-30 text-xs"
          >
            {sp.glyph}
          </span>
        ))}

        {/* Dual-Layer Frost-to-Crystal Characters */}
        {BRAND_CHARS.map((ch, idx) => {
          if (ch === " ") {
            return (
              <span key={idx} className="inline-block w-[0.26em]">
                &nbsp;
              </span>
            );
          }

          const isThawed = Boolean(thawedMap[idx]);
          const isRippleHit =
            rippleIdx !== null && Math.abs(rippleIdx - idx) <= 2;

          return (
            <span
              key={idx}
              role="button"
              tabIndex={0}
              onMouseEnter={(e) => {
                thawChar(idx, 3400);
                const rect = brandRowRef.current?.getBoundingClientRect();
                if (rect) {
                  spawnSparks(
                    e.clientX - rect.left,
                    e.clientY - rect.top,
                    2
                  );
                }
              }}
              onClick={(e) => {
                const rect = brandRowRef.current?.getBoundingClientRect();
                const relX = rect ? e.clientX - rect.left : idx * 28;
                const relY = rect ? e.clientY - rect.top : 24;
                triggerCrystalWave(idx, relX, relY);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  triggerCrystalWave(idx, idx * 28, 24);
                }
              }}
              style={{
                animationDelay: `${idx * 0.14}s`,
              }}
              className={`frost-wipe-char relative inline-block cursor-pointer transition-all duration-700 ease-out ${
                isThawed
                  ? "frost-wipe-char-thawed -translate-y-[3px] scale-[1.06]"
                  : "frost-wipe-char-frozen"
              } ${isRippleHit ? "scale-[1.1]" : ""}`}
            >
              {ch}
            </span>
          );
        })}

        {/* Sleek Laser Frost-Progress Micro-Line under the Title */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 left-0 right-0 h-[2px] overflow-hidden rounded-full bg-sky-300/20"
        >
          <span
            style={{ width: `${Math.max(14, thawPercent)}%` }}
            className={`block h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-400 transition-[width] duration-500 ${
              thawPercent > 0
                ? "shadow-[0_0_10px_rgba(56,189,248,0.85)] opacity-100"
                : "opacity-45"
            }`}
          />
        </span>
      </span>
    </h1>
  );
}
