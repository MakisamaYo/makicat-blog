import { ImageResponse } from "next/og";

export const alt = "Maki Cat Snowfield Archive — makicat.cn";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 76px",
          background: "#e7f5ff",
          color: "#0c2340",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Subtle top ice-to-sakura registration hairline */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "8px",
            background: "#38bdf8",
          }}
        />

        {/* Top telemetry row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "#0ea5e9",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              *
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 600,
                letterSpacing: "0.14em",
                color: "#0284c7",
              }}
            >
              SNOWFIELD ARCHIVE // 2026
            </div>
          </div>

          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              border: "1px solid rgba(14, 165, 233, 0.35)",
              background: "rgba(255, 255, 255, 0.85)",
              fontSize: "20px",
              fontWeight: 600,
              color: "#0369a1",
            }}
          >
            makicat.cn
          </div>
        </div>

        {/* Center editorial card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            padding: "48px 54px",
            borderRadius: "28px",
            border: "1px solid rgba(255, 255, 255, 0.95)",
            background: "rgba(255, 255, 255, 0.78)",
          }}
        >
          <div
            style={{
              fontSize: "68px",
              fontWeight: 700,
              letterSpacing: "-0.03em",
              color: "#0c2340",
              display: "flex",
              alignItems: "center",
              gap: "18px",
            }}
          >
            <span>Maki</span>
            <span style={{ color: "#0284c7" }}>Cat</span>
            <span
              style={{
                fontSize: "34px",
                fontWeight: 600,
                color: "#35587c",
                marginLeft: "8px",
              }}
            >
              Snowfield Blog
            </span>
          </div>

          <div
            style={{
              fontSize: "28px",
              fontWeight: 500,
              color: "#35587c",
              lineHeight: 1.4,
            }}
          >
            Blue Hour Journal, Engineering Notes, Anime Archive & Winter Vinyl Lounge
          </div>
        </div>

        {/* Bottom metadata bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#5a7fa3",
            letterSpacing: "0.08em",
          }}
        >
          <div>POSTS · MOMENTS · GALLERY · MUSIC · ACG</div>
          <div style={{ color: "#0284c7", fontWeight: 600 }}>
            https://makicat.cn
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
