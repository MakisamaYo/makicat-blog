"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WELCOME_CHARS = ["欢", "迎", "来", "到"];
const BRAND_CHARS = Array.from("Maki Catの小破站");

const MEOW_LINES = [
  "喵呜~ ❄️",
  "蹭蹭你 🐾",
  "蓝眼睛好看嘛 ✨",
  "咕噜咕噜~ 💙",
  "别乱戳标题啦 >w<",
  "一起听雪发呆吧 ❄️",
  "(=^･ω･^=) 贴贴~",
];

interface PawPrint {
  id: number;
  x: number;
  rotate: number;
}

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  glyph: string;
}

function RagdollKittySvg({
  happy,
  walking,
  facingRight,
}: {
  happy: boolean;
  walking: boolean;
  facingRight: boolean;
}) {
  return (
    <span
      className="inline-block transition-transform duration-300"
      style={{
        transform: facingRight ? "scaleX(1)" : "scaleX(-1)",
      }}
    >
      <svg
        viewBox="0 0 88 68"
        className={`h-[48px] w-[62px] select-none drop-shadow-[0_6px_12px_rgba(56,189,248,0.34)] sm:h-[56px] sm:w-[72px] ${
          walking ? "ragdoll-hop" : "ragdoll-breathe"
        }`}
        aria-hidden="true"
      >
      <defs>
        {/* Ragdoll misty blue-grey point gradient (蓝双布偶重点色) */}
        <linearGradient id="ragdollPoint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8fa8cc" />
          <stop offset="100%" stopColor="#5e7ba6" />
        </linearGradient>
        {/* Snow-white fluffy coat gradient */}
        <linearGradient id="ragdollCoat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="75%" stopColor="#f3f9ff" />
          <stop offset="100%" stopColor="#e2effd" />
        </linearGradient>
        {/* Signature sapphire blue Ragdoll iris */}
        <radialGradient id="ragdollEye" cx="42%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0369a1" />
        </radialGradient>
        {/* Tail plume gradient */}
        <linearGradient id="ragdollTail" x1="0" y1="1" x2="0.4" y2="0">
          <stop offset="0%" stopColor="#eef6ff" />
          <stop offset="52%" stopColor="#94aed1" />
          <stop offset="100%" stopColor="#5b78a4" />
        </linearGradient>
      </defs>

      {/* Big Fluffy Ragdoll Plume Tail (waving softly behind body) */}
      <g className="ragdoll-tail-sway" style={{ transformOrigin: "26px 54px" }}>
        <path
          d="M27 54 C14 55, 6 44, 9 32 C11 24, 19 20, 22 25 C25 30, 18 35, 20 42 C21 47, 26 49, 31 50 Z"
          fill="url(#ragdollTail)"
          stroke="#6b84ad"
          strokeOpacity="0.35"
          strokeWidth="1.1"
        />
        {/* Fluffy tail highlight */}
        <path
          d="M14 43 C11 37, 13 30, 17 26"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Plump Snow-White Ragdoll Body */}
      <ellipse
        cx="46"
        cy="51"
        rx="20"
        ry="13"
        fill="url(#ragdollCoat)"
        stroke="#7da2c8"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      {/* Subtle misty blue saddle patch on back */}
      <path
        d="M30 47 C34 40, 44 39, 51 42 C46 47, 36 49, 30 47 Z"
        fill="url(#ragdollPoint)"
        fillOpacity="0.45"
      />

      {/* Fluffy White Ragdoll Chest Mane */}
      <path
        d="M44 45 C47 51, 52 54, 57 52 C61 50, 62 45, 59 42 Z"
        fill="#ffffff"
      />

      {/* Ice-Blue Ribbon Collar + Sparkling Crystal Bell */}
      <path
        d="M41 42 Q52 47 63 42"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle
        cx="54"
        cy="46.5"
        r="3.2"
        fill="#fde047"
        stroke="#f59e0b"
        strokeWidth="0.9"
      />
      <circle cx="53.1" cy="45.6" r="0.9" fill="#ffffff" />

      {/* Cute Snow-White Paws resting / trotting on top of the letters */}
      <g className={walking ? "ragdoll-paw-left" : ""}>
        <ellipse
          cx="39"
          cy="61.5"
          rx="5.5"
          ry="3.6"
          fill="#ffffff"
          stroke="#7da2c8"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <circle cx="38.5" cy="62" r="1.1" fill="#fbcfe8" />
      </g>
      <g className={walking ? "ragdoll-paw-right" : ""}>
        <ellipse
          cx="57"
          cy="61.5"
          rx="5.5"
          ry="3.6"
          fill="#ffffff"
          stroke="#7da2c8"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <circle cx="57.5" cy="62" r="1.1" fill="#fbcfe8" />
      </g>

      {/* Ragdoll Head Group */}
      <g>
        {/* Left Fluffy Ragdoll Ear (blue-grey outer + sakura pink inner) */}
        <g className="ragdoll-ear-left" style={{ transformOrigin: "41px 20px" }}>
          <path
            d="M36 22 L34 7 C34 5.2, 36.2 4.6, 37.8 5.6 L47 13 Z"
            fill="url(#ragdollPoint)"
            stroke="#5a759e"
            strokeOpacity="0.4"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M37.4 19 L36.6 10.2 L43.6 14.5 Z"
            fill="#fbcfe8"
          />
        </g>

        {/* Right Fluffy Ragdoll Ear */}
        <g className="ragdoll-ear-right" style={{ transformOrigin: "64px 20px" }}>
          <path
            d="M68 22 L70 7 C70 5.2, 67.8 4.6, 66.2 5.6 L57 13 Z"
            fill="url(#ragdollPoint)"
            stroke="#5a759e"
            strokeOpacity="0.4"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M66.6 19 L67.4 10.2 L60.4 14.5 Z"
            fill="#fbcfe8"
          />
        </g>

        {/* Round Fluffy Snow-White Head Base */}
        <ellipse
          cx="52"
          cy="27"
          rx="18.5"
          ry="15.5"
          fill="url(#ragdollCoat)"
          stroke="#7da2c8"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />

        {/* Classic Blue-Bicolor Ragdoll Inverted-V Mask (蓝双八字开脸!) */}
        <path
          d="M34.2 25.5 C34.8 16.5, 42.5 11.8, 50.8 12.2 C47.2 16.4, 44.6 22.8, 43.2 29.5 C38.5 30.2, 34.4 28.4, 34.2 25.5 Z"
          fill="url(#ragdollPoint)"
          fillOpacity="0.88"
        />
        <path
          d="M69.8 25.5 C69.2 16.5, 61.5 11.8, 53.2 12.2 C56.8 16.4, 59.4 22.8, 60.8 29.5 C65.5 30.2, 69.6 28.4, 69.8 25.5 Z"
          fill="url(#ragdollPoint)"
          fillOpacity="0.88"
        />

        {/* Fluffy Cheek Fur Tufts */}
        <path
          d="M33.5 29 Q31.5 31 35 33"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M70.5 29 Q72.5 31 69 33"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Signature Large Sapphire Ice-Blue Eyes (or Happy ^ ^ Eyes when petted) */}
        {happy ? (
          <g stroke="#0369a1" strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M40.5 27.5 Q44 23.2 47.5 27.5" />
            <path d="M56.5 27.5 Q60 23.2 63.5 27.5" />
          </g>
        ) : (
          <g className="ragdoll-blink" style={{ transformOrigin: "52px 27px" }}>
            {/* Left Sapphire Eye */}
            <ellipse cx="44" cy="27" rx="3.9" ry="4.3" fill="url(#ragdollEye)" />
            <ellipse cx="44" cy="27.3" rx="2.0" ry="2.5" fill="#0c4a6e" />
            <circle cx="42.7" cy="25.3" r="1.45" fill="#ffffff" />
            <circle cx="45.4" cy="28.7" r="0.7" fill="#e0f2fe" />
            {/* Right Sapphire Eye */}
            <ellipse cx="60" cy="27" rx="3.9" ry="4.3" fill="url(#ragdollEye)" />
            <ellipse cx="60" cy="27.3" rx="2.0" ry="2.5" fill="#0c4a6e" />
            <circle cx="58.7" cy="25.3" r="1.45" fill="#ffffff" />
            <circle cx="61.4" cy="28.7" r="0.7" fill="#e0f2fe" />
          </g>
        )}

        {/* Sakura-Pink Blush Cheeks */}
        <ellipse
          cx="39"
          cy="31.8"
          rx="3.4"
          ry="1.8"
          fill="#f9a8d4"
          fillOpacity={happy ? "0.78" : "0.48"}
        />
        <ellipse
          cx="65"
          cy="31.8"
          rx="3.4"
          ry="1.8"
          fill="#f9a8d4"
          fillOpacity={happy ? "0.78" : "0.48"}
        />

        {/* Cute Pink Nose + ω Kitty Smile */}
        <polygon points="52,31.2 50.3,29.5 53.7,29.5" fill="#f472b6" />
        <path
          d="M48.5 33.2 Q50.2 35.2 52 33.1 Q53.8 35.2 55.5 33.2"
          fill="none"
          stroke="#475569"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Delicate Whiskers */}
        <g stroke="#94a3b8" strokeOpacity="0.65" strokeWidth="0.9" strokeLinecap="round">
          <line x1="36" y1="30.5" x2="29" y2="29.5" />
          <line x1="36" y1="33" x2="29.5" y2="33.8" />
          <line x1="68" y1="30.5" x2="75" y2="29.5" />
          <line x1="68" y1="33" x2="74.5" y2="33.8" />
        </g>
      </g>
    </svg>
    </span>
  );
}

export function HeroKittyTitle() {
  const brandRowRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const nextIdRef = useRef(1);
  const walkTimerRef = useRef<number | null>(null);
  const happyTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const hoverPauseRef = useRef(false);

  const [catIndex, setCatIndex] = useState(6); // Starts perched adorably on "a" in "Cat"
  const [catX, setCatX] = useState<number | null>(null);
  const [facingRight, setFacingRight] = useState(true);
  const [walking, setWalking] = useState(false);
  const [happy, setHappy] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [bouncedIdx, setBouncedIdx] = useState<number | null>(null);
  const [bouncedWelcomeIdx, setBouncedWelcomeIdx] = useState<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [petCount, setPetCount] = useState(0);
  const [pawPrints, setPawPrints] = useState<PawPrint[]>([]);
  const [bursts, setBursts] = useState<BurstParticle[]>([]);

  const measureCharCenter = useCallback((idx: number): number | null => {
    const el = charRefs.current[idx];
    const row = brandRowRef.current;
    if (!el || !row) return null;
    return el.offsetLeft + el.offsetWidth / 2;
  }, []);

  // Measure initial perch position & update on resize
  useEffect(() => {
    const updatePos = () => {
      const x = measureCharCenter(catIndex);
      if (x !== null) setCatX(x);
    };
    updatePos();
    const raf = window.requestAnimationFrame(updatePos);
    window.addEventListener("resize", updatePos);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePos);
    };
  }, [catIndex, measureCharCenter]);

  const spawnPawPrint = useCallback((x: number) => {
    const id = nextIdRef.current++;
    const rotate = (Math.random() - 0.5) * 28;
    setPawPrints((prev) => [...prev.slice(-5), { id, x, rotate }]);
    window.setTimeout(() => {
      setPawPrints((prev) => prev.filter((p) => p.id !== id));
    }, 1150);
  }, []);

  const spawnBurst = useCallback((x: number, y: number, count = 4) => {
    const glyphs = ["🐾", "❄️", "✨", "💙", "🌸"];
    const created: BurstParticle[] = Array.from({ length: count }, (_, i) => {
      const id = nextIdRef.current++;
      const spread = (i - (count - 1) / 2) * 26 + (Math.random() - 0.5) * 18;
      return {
        id,
        x,
        y,
        dx: spread,
        dy: -(36 + Math.random() * 44),
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
      };
    });
    setBursts((prev) => [...prev.slice(-14), ...created]);
    const ids = new Set(created.map((c) => c.id));
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => !ids.has(b.id)));
    }, 950);
  }, []);

  const moveCatToIndex = useCallback(
    (targetIdx: number, withPaw = true) => {
      if (BRAND_CHARS[targetIdx] === " ") return;
      const targetX = measureCharCenter(targetIdx);
      if (targetX === null) return;

      setCatIndex((prevIdx) => {
        if (targetIdx !== prevIdx) {
          setFacingRight(targetIdx > prevIdx);
          setWalking(true);
          if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
          walkTimerRef.current = window.setTimeout(() => setWalking(false), 460);
          if (withPaw) {
            const prevX = measureCharCenter(prevIdx);
            if (prevX !== null) spawnPawPrint(prevX);
          }
        }
        return targetIdx;
      });
      setCatX(targetX);
      setBouncedIdx(targetIdx);
      window.setTimeout(() => {
        setBouncedIdx((curr) => (curr === targetIdx ? null : curr));
      }, 520);
    },
    [measureCharCenter, spawnPawPrint]
  );

  // Gentle autonomous Ragdoll stroll across the letters when idle
  useEffect(() => {
    const stops = [0, 2, 5, 6, 7, 9, 11];
    const timer = window.setInterval(() => {
      if (hoverPauseRef.current || document.hidden) return;
      const pick = stops[Math.floor(Math.random() * stops.length)];
      moveCatToIndex(pick, true);
    }, 5600);
    return () => window.clearInterval(timer);
  }, [moveCatToIndex]);

  const triggerPetting = useCallback(
    (anchorX: number, targetIdx?: number) => {
      if (typeof targetIdx === "number") {
        moveCatToIndex(targetIdx, true);
      }
      setHappy(true);
      if (happyTimerRef.current) window.clearTimeout(happyTimerRef.current);
      happyTimerRef.current = window.setTimeout(() => setHappy(false), 1800);

      setPetCount((prev) => {
        const next = prev + 1;
        const isCombo = next % 5 === 0;
        const text = isCombo
          ? "布偶猫超喜欢你！！💖🐾"
          : MEOW_LINES[(next - 1) % MEOW_LINES.length];
        setBubble(text);
        spawnBurst(anchorX, -14, isCombo ? 10 : 4);
        return next;
      });

      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => setBubble(null), 2200);
    },
    [moveCatToIndex, spawnBurst]
  );

  return (
    <h1 className="mt-5 select-none text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.2]">
      {/* Row 1: Interactive Jelly "欢迎来到" + subtle Ragdoll hint */}
      <span className="flex flex-wrap items-center gap-x-2">
        <span className="inline-flex items-baseline text-[var(--fg-primary)]">
          {WELCOME_CHARS.map((ch, idx) => (
            <span
              key={idx}
              role="button"
              tabIndex={0}
              onMouseEnter={() => {
                setBouncedWelcomeIdx(idx);
                window.setTimeout(() => {
                  setBouncedWelcomeIdx((curr) => (curr === idx ? null : curr));
                }, 480);
              }}
              onClick={() => {
                setBouncedWelcomeIdx(idx);
                triggerPetting(catX ?? 120);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  triggerPetting(catX ?? 120);
                }
              }}
              className={`inline-block cursor-pointer transition-colors duration-200 hover:text-sky-600 dark:hover:text-sky-300 ${
                bouncedWelcomeIdx === idx ? "kitty-letter-jelly" : ""
              }`}
            >
              {ch}
            </span>
          ))}
        </span>

        <span
          className={`hidden items-center gap-1 rounded-full border border-pink-300/40 bg-white/55 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700/80 backdrop-blur-md transition-opacity duration-200 sm:inline-flex dark:border-pink-400/25 dark:bg-slate-900/45 dark:text-sky-200/85 ${
            bubble ? "opacity-0" : "opacity-100"
          }`}
        >
          <span>🐾</span>
          <span>摸摸字顶布偶猫</span>
        </span>
      </span>

      {/* Row 2: Interactive Kinetic Shimmer "Maki Catの小破站" + Walking Ragdoll Cat perched on top! */}
      <span
        ref={brandRowRef}
        onMouseEnter={() => {
          hoverPauseRef.current = true;
        }}
        onMouseLeave={() => {
          hoverPauseRef.current = false;
          setHoveredIdx(null);
        }}
        className="relative mt-11 inline-flex flex-wrap items-baseline sm:mt-12 sm:flex-nowrap sm:whitespace-nowrap"
      >
        {/* Perched & Walking Ragdoll Cat (布偶猫) */}
        <button
          type="button"
          onClick={() => triggerPetting(catX ?? 120)}
          aria-label="摸摸标题上的布偶猫"
          style={{
            left: catX !== null ? `${catX}px` : "42%",
            opacity: catX !== null ? 1 : 0.95,
          }}
          className="group absolute bottom-[calc(100%-6px)] z-20 -translate-x-1/2 cursor-pointer transition-[left] duration-[440ms] ease-[cubic-bezier(0.34,1.38,0.64,1)] focus:outline-none"
        >
          {/* Floating Speech Bubble on Click / Pet */}
          {bubble && (
            <span className="kitty-bubble-pop pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-pink-300/60 bg-white/95 px-3 py-1 text-xs font-bold text-sky-700 shadow-lg shadow-sky-400/25 backdrop-blur-md dark:border-pink-400/45 dark:bg-slate-900/95 dark:text-sky-100">
              {bubble}
            </span>
          )}

          <RagdollKittySvg
            happy={happy}
            walking={walking}
            facingRight={facingRight}
          />
        </button>

        {/* Fading Sakura Paw Prints left behind as the Ragdoll walks across letters */}
        {pawPrints.map((paw) => (
          <span
            key={paw.id}
            aria-hidden="true"
            style={{
              left: `${paw.x}px`,
              transform: `translateX(-50%) rotate(${paw.rotate}deg)`,
            }}
            className="kitty-paw-fade pointer-events-none absolute -top-3 z-10 text-xs"
          >
            🐾
          </span>
        ))}

        {/* Click / Combo Floating Celebration Particles */}
        {bursts.map((pt) => (
          <span
            key={pt.id}
            aria-hidden="true"
            style={{
              left: `${pt.x}px`,
              top: `${pt.y}px`,
              ["--burst-dx" as string]: `${pt.dx}px`,
              ["--burst-dy" as string]: `${pt.dy}px`,
            }}
            className="kitty-burst-particle pointer-events-none absolute z-30 text-sm"
          >
            {pt.glyph}
          </span>
        ))}

        {/* Individual Interactive Kinetic Shimmer Letters */}
        {BRAND_CHARS.map((ch, idx) => {
          if (ch === " ") {
            return (
              <span key={idx} className="inline-block w-[0.26em]">
                &nbsp;
              </span>
            );
          }

          const isBounced = bouncedIdx === idx;
          const isCatHere = catIndex === idx;
          const isNeighbor =
            hoveredIdx !== null && Math.abs(hoveredIdx - idx) === 1;
          const neighborTilt =
            hoveredIdx !== null && idx < hoveredIdx ? "-rotate-3" : "rotate-3";

          return (
            <span
              key={idx}
              ref={(el) => {
                charRefs.current[idx] = el;
              }}
              role="button"
              tabIndex={0}
              onMouseEnter={() => {
                setHoveredIdx(idx);
                moveCatToIndex(idx, true);
              }}
              onClick={() => {
                const x = measureCharCenter(idx) ?? catX ?? 120;
                triggerPetting(x, idx);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  const x = measureCharCenter(idx) ?? catX ?? 120;
                  triggerPetting(x, idx);
                }
              }}
              style={{
                animationDelay: `${idx * 0.14}s`,
              }}
              className={`hero-kitty-shimmer relative inline-block cursor-pointer transition-transform duration-300 ${
                isBounced
                  ? "kitty-letter-jelly"
                  : isNeighbor
                    ? `${neighborTilt} -translate-y-0.5`
                    : isCatHere
                      ? "translate-y-[1px]"
                      : ""
              }`}
            >
              {ch}
            </span>
          );
        })}
      </span>

      {/* Hidden accessible pet counter for screen readers / subtle delight */}
      {petCount >= 5 && (
        <span className="sr-only">已和布偶猫互动 {petCount} 次</span>
      )}
    </h1>
  );
}
