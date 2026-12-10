"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Music2, X } from "lucide-react";

const CREDIT_BLOCKS = [
  { role: "DIRECTED & CREATED BY", names: ["Maki Cat"] },
  {
    role: "VISUAL ARCHITECTURE",
    names: ["Concept PV.02 · 3D Icosahedron", "Ice-Crystal Glassmorphism System"],
  },
  {
    role: "ENGINEERING STACK",
    names: [
      "Next.js 15 App Router · React 19",
      "Tailwind CSS 4 · TypeScript",
      "Netlify Blobs · HTTP 206 Streaming",
    ],
  },
  {
    role: "ACOUSTIC & INTERACTIVE",
    names: [
      "Crystal Vinyl Lounge · Web Audio DSP EQ",
      "Bilingual LRC Sync Engine",
      "Interactive Snowdrift & Frost Window",
    ],
  },
  {
    role: "SPECIAL THANKS",
    names: ["正在阅读这段片尾的你 ❄️", "Thank you for visiting Maki Cat の小破站"],
  },
];

export function AnimeEdCredits() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("yukilog:open-ed-credits", onOpen);
    return () => window.removeEventListener("yukilog:open-ed-credits", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col justify-between overflow-hidden bg-[#050914]/95 text-white backdrop-blur-2xl">
      {/* Top 2.35:1 Cinema Bar */}
      <div className="relative z-20 flex h-12 items-center justify-between border-b border-sky-200/15 bg-black/80 px-6 font-mono text-[10px] tracking-[0.24em] text-sky-200/75">
        <span>ED // MAKI CAT SNOWFIELD · END CREDITS</span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("yukilog:bgm-toggle"))}
            className="inline-flex items-center gap-1 rounded-full border border-sky-300/30 bg-white/10 px-3 py-1 text-[10px] font-semibold text-sky-100 transition hover:bg-white/20"
          >
            <Music2 className="h-3 w-3 text-pink-300" />
            <span>配乐开关</span>
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="关闭剧场版片尾"
            className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-semibold text-white transition hover:bg-white/20"
          >
            <X className="h-3 w-3" />
            <span>ESC</span>
          </button>
        </div>
      </div>

      {/* Scrolling Theatrical End Credits Stage */}
      <div
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
        }}
        className="relative flex-1 overflow-hidden"
      >
        <div className="ed-credits-roll mx-auto flex max-w-xl flex-col items-center gap-12 px-6 py-24 text-center">
          <div>
            <p className="font-mono text-[11px] tracking-[0.34em] text-sky-300/80">
              FIN // 2026 WINTER EDITION
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-[0.06em] text-white sm:text-4xl">
              Maki Cat の小破站
            </h2>
            <p className="mt-2 text-xs tracking-[0.28em] text-sky-200/70">
              雪の降る、青い時間。
            </p>
          </div>

          {CREDIT_BLOCKS.map((block) => (
            <div key={block.role} className="space-y-2.5">
              <p className="font-mono text-[10px] font-bold tracking-[0.28em] text-sky-400/90">
                {block.role}
              </p>
              {block.names.map((n) => (
                <p
                  key={n}
                  className="text-sm font-medium tracking-wider text-slate-100 sm:text-base"
                >
                  {n}
                </p>
              ))}
            </div>
          ))}

          <div className="pt-8 font-mono text-xs tracking-[0.24em] text-pink-300/85">
            SEE YOU NEXT SNOWFALL · (=^･ω･^=)
          </div>
        </div>
      </div>

      {/* Bottom 2.35:1 Cinema Bar */}
      <div className="relative z-20 flex h-12 items-center justify-between border-t border-sky-200/15 bg-black/80 px-6 font-mono text-[10px] tracking-[0.22em] text-slate-400">
        <span>35°41&apos;N · SNOWFIELD ARCHIVE</span>
        <span>PRESS ESC TO RETURN</span>
      </div>
    </div>,
    document.body
  );
}
