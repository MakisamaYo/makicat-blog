import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";

export const runtime = "nodejs";
export const alt = siteConfig.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #0b234d 0%, #1d4ed8 45%, #38bdf8 82%, #e0f7ff 100%)",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            borderRadius: "40px",
            border: "2px solid rgba(255, 255, 255, 0.5)",
            background: "rgba(15, 29, 64, 0.58)",
            padding: "54px 64px",
            color: "#ffffff",
            boxShadow: "0 24px 80px rgba(2, 132, 199, 0.45)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              fontSize: "24px",
              color: "#bae6fd",
              letterSpacing: "0.12em",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <line x1="16" y1="3" x2="16" y2="29" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="4.7" y1="9.5" x2="27.3" y2="22.5" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="4.7" y1="22.5" x2="27.3" y2="9.5" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="16" cy="16" r="4" fill="#e0f7ff" />
            </svg>
            <span>MAKI CAT WINTER SANCTUARY</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: "72px",
                fontWeight: 800,
                lineHeight: 1.15,
                color: "#f0f9ff",
              }}
            >
              Maki Cat
            </div>
            <div
              style={{
                fontSize: "28px",
                color: "#bae6fd",
                lineHeight: 1.45,
              }}
            >
              Next.js 15 · React 19 · Tailwind CSS 4 · Ice-Crystal Glassmorphism
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "22px",
              color: "#7dd3fc",
            }}
          >
            <span>@maki_cat</span>
            <span>Snowflakes · Life · Code · ACG</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
