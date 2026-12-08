import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/lib/content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PostOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  const date = post?.date || "2026-12-08";
  const displaySlug = slug.replace(/-/g, " ").toUpperCase();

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
            "linear-gradient(125deg, #071633 0%, #1e40af 50%, #38bdf8 100%)",
          padding: "52px",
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
            borderRadius: "36px",
            border: "2px solid rgba(186, 230, 253, 0.55)",
            background: "rgba(10, 25, 56, 0.62)",
            padding: "52px 60px",
            color: "#ffffff",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "24px",
              color: "#7dd3fc",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
                <line x1="16" y1="3" x2="16" y2="29" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="4.7" y1="9.5" x2="27.3" y2="22.5" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="4.7" y1="22.5" x2="27.3" y2="9.5" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <span>MAKI CAT ARTICLE</span>
            </div>
            <span>{date}</span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                fontSize: "48px",
                fontWeight: 800,
                lineHeight: 1.25,
                color: "#f0f9ff",
              }}
            >
              {displaySlug.slice(0, 52)}
            </div>
            <div style={{ fontSize: "24px", color: "#bae6fd" }}>
              Maki Cat Winter Crystal Journal
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "24px",
              color: "#bae6fd",
            }}
          >
            <span>Maki Cat (@maki_cat)</span>
            <span>/posts/{slug}</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
