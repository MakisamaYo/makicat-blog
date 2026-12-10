"use client";

import { useMemo, useState } from "react";
import { Download, Sparkles, Ticket } from "lucide-react";

const DESTINATIONS = [
  { id: "snowfield", label: "初雪观测站", code: "SNW-01", jp: "初雪の観測所" },
  { id: "vinyl", label: "冬夜黑胶屋", code: "VNL-05", jp: "冬夜のレコード室" },
  { id: "frieren", label: "苍月草雪原", code: "FRN-09", jp: "蒼月草の雪原" },
  { id: "jarilo", label: "雅利洛-VI 站台", code: "JRL-06", jp: "ヤリーロVI" },
] as const;

function hashCodeStr(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return String(Math.abs(h) % 9000 + 1000);
}

export function SnowfieldTicketCard() {
  const [nickname, setNickname] = useState("雪境旅人");
  const [destIdx, setDestIdx] = useState(0);
  const [downloaded, setDownloaded] = useState(false);

  const dest = DESTINATIONS[destIdx];
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const serial = useMemo(
    () => `${today.replace(/-/g, "").slice(2, 6)}-${hashCodeStr(`${nickname}-${dest.code}`)}`,
    [today, nickname, dest.code]
  );

  const handleDownloadTicket = () => {
    const w = 1200;
    const h = 460;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1) Crisp Porcelain-Ice Ticket Base with Scalloped Tear Notches
    const drawTicketShape = () => {
      const r = 34;
      const notchX = 860;
      const nr = 22;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(notchX - nr, 0);
      ctx.arc(notchX, 0, nr, Math.PI, 0, true);
      ctx.lineTo(w - r, 0);
      ctx.quadraticCurveTo(w, 0, w, r);
      ctx.lineTo(w, h - r);
      ctx.quadraticCurveTo(w, h, w - r, h);
      ctx.lineTo(notchX + nr, h);
      ctx.arc(notchX, h, nr, 0, Math.PI, true);
      ctx.lineTo(r, h);
      ctx.quadraticCurveTo(0, h, 0, h - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
    };

    ctx.save();
    drawTicketShape();
    ctx.clip();

    // Porcelain snow-white gradient + glacial cyan/sakura accents
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#f8fbff");
    bg.addColorStop(0.55, "#eef7ff");
    bg.addColorStop(1, "#fdf2f8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle left obsidian spine stripe
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 22, h);

    // Subtle right stub ice wash
    ctx.fillStyle = "rgba(14, 165, 233, 0.08)";
    ctx.fillRect(860, 0, w - 860, h);

    // Architectural drafting hairlines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(54, 96);
    ctx.lineTo(824, 96);
    ctx.moveTo(54, 344);
    ctx.lineTo(824, 344);
    ctx.stroke();

    // Dashed perforation line at x = 860
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(860, 28);
    ctx.lineTo(860, h - 28);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top Header
    ctx.fillStyle = "#0284c7";
    ctx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("● SNOWFIELD EXPRESS // COMMEMORATIVE BOARDING PASS", 56, 62);

    ctx.fillStyle = "#64748b";
    ctx.textAlign = "right";
    ctx.fillText(`PASS NO.${serial}`, 824, 62);
    ctx.textAlign = "left";

    // Main Route Title
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 54px system-ui, -apple-system, sans-serif";
    ctx.fillText("MAKI CAT", 56, 178);

    ctx.fillStyle = "#0ea5e9";
    ctx.font = "300 44px system-ui, -apple-system, sans-serif";
    ctx.fillText(`→ ${dest.label}`, 332, 176);

    ctx.fillStyle = "#64748b";
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${dest.jp}  ·  雪の降る、青い時間。`, 56, 224);

    // Passenger & Metadata Grid
    const fields = [
      { x: 56, label: "PASSENGER / 持票人", val: nickname.trim() || "雪境旅人" },
      { x: 340, label: "DATE / 发车日期", val: today },
      { x: 590, label: "PLATFORM / 站台", val: dest.code },
    ];
    for (const f of fields) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(f.label, f.x, 284);
      ctx.fillStyle = "#0f172a";
      ctx.font = "800 24px system-ui, -apple-system, sans-serif";
      ctx.fillText(f.val.slice(0, 14), f.x, 318);
    }

    // Bottom poetic quote
    ctx.fillStyle = "#475569";
    ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(
      "MAKI CAT SNOWFIELD ARCHIVE  //  ADMIT ONE  ·  KEEP THIS WINTER MEMORY ❄️",
      56,
      398
    );

    // Right Ticket Stub (x = 894..1160)
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 26px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(dest.code, 896, 84);

    ctx.fillStyle = "#0284c7";
    ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("SEAT · ICE-07A", 896, 114);
    ctx.fillText("CLASS · FIRST SNOW", 896, 138);

    // Crisp Decorative Barcode
    let bx = 896;
    for (let i = 0; i < 38; i++) {
      const bw = ((i * 7 + serial.charCodeAt(i % serial.length)) % 3) * 2 + 2;
      if (i % 2 === 0) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(bx, 180, bw, 150);
      }
      bx += bw + 3;
      if (bx > 1152) break;
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "700 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`NO.${serial}`, 896, 360);
    ctx.fillStyle = "#ec4899";
    ctx.fillText("(=^･ω･^=) VALID FOREVER", 896, 396);

    ctx.restore();

    // Subtle outer border stroke
    drawTicketShape();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `snowfield-ticket-${serial}.png`;
    a.click();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <section className="ice-glass relative overflow-hidden rounded-[2rem] p-6 sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-sky-500" />
          <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
            雪境站台 · 访客纪念车票生成器
          </h2>
        </div>
        <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-sky-600 dark:text-sky-300">
          SNOWFIELD EXPRESS // PNG EXPORT
        </span>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* Controls (5 cols) */}
        <div className="space-y-3.5 lg:col-span-5">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--fg-secondary)]">
              你的旅人昵称
            </label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={16}
              placeholder="输入昵称印在车票上..."
              className="w-full rounded-xl border border-sky-300/45 bg-white/75 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]">
              选择前往的雪境站台
            </span>
            <div className="grid grid-cols-2 gap-2">
              {DESTINATIONS.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDestIdx(idx)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                    idx === destIdx
                      ? "border-slate-900 bg-slate-900 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950"
                      : "border-slate-900/12 bg-white/55 text-[var(--fg-secondary)] hover:border-sky-400 dark:border-sky-200/15 dark:bg-slate-900/45"
                  }`}
                >
                  <span className="block">{d.label}</span>
                  <span className="font-mono text-[9px] opacity-70">{d.code}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadTicket}
            className="ice-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold"
          >
            <Download className="h-4 w-4" />
            <span>
              {downloaded ? "车票已生成并开始下载 ✨" : "生成高清纪念车票 PNG"}
            </span>
          </button>
        </div>

        {/* Live Ticket Preview (7 cols) */}
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-3xl border border-slate-900/15 bg-gradient-to-br from-[#f8fbff] via-[#eef7ff] to-[#fdf2f8] text-slate-900 shadow-xl shadow-sky-900/10 dark:border-sky-200/25">
            {/* Obsidian Spine */}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-2.5 bg-slate-900"
            />

            <div className="grid grid-cols-12 pl-3">
              {/* Main Ticket Body */}
              <div className="col-span-12 p-5 sm:col-span-8 sm:border-r sm:border-dashed sm:border-slate-900/20">
                <div className="flex items-center justify-between border-b border-slate-900/10 pb-2.5 font-mono text-[9px] font-bold tracking-[0.18em]">
                  <span className="text-sky-600">● SNOWFIELD EXPRESS</span>
                  <span className="text-slate-500">NO.{serial}</span>
                </div>

                <div className="mt-3.5">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-2xl font-black tracking-tight text-slate-900">
                      MAKI CAT
                    </span>
                    <span className="text-base font-light text-sky-600">
                      → {dest.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {dest.jp} · 雪の降る、青い時間。
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-900/10 pt-3">
                  <div>
                    <div className="font-mono text-[8px] font-bold tracking-[0.16em] text-slate-400">
                      PASSENGER
                    </div>
                    <div className="truncate text-xs font-extrabold text-slate-900">
                      {nickname.trim() || "雪境旅人"}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[8px] font-bold tracking-[0.16em] text-slate-400">
                      DATE
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-800">
                      {today}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[8px] font-bold tracking-[0.16em] text-slate-400">
                      GATE
                    </div>
                    <div className="font-mono text-xs font-bold text-sky-600">
                      {dest.code}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Stub */}
              <div className="col-span-12 flex flex-row items-center justify-between bg-sky-500/[0.06] px-5 py-3.5 sm:col-span-4 sm:flex-col sm:items-start sm:justify-between sm:p-5">
                <div>
                  <div className="font-mono text-lg font-black text-slate-900">
                    {dest.code}
                  </div>
                  <div className="font-mono text-[9px] font-bold tracking-[0.15em] text-sky-600">
                    SEAT · ICE-07A
                  </div>
                </div>

                <div className="flex items-center gap-1 font-mono text-[10px] font-bold text-pink-500">
                  <Sparkles className="h-3 w-3" />
                  <span>(=^･ω･^=)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
