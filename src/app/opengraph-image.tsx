import { ImageResponse } from "next/og";

export const alt = "GEROMBALL Picks: barang 'worth it' pilihan talent & warganet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// ImageResponse renders outside the CSS pipeline, so the locked §0A palette is inlined here.
const C = { canvas: "#09090B", deep: "#064E3B", accent: "#22C55E", bright: "#30D158", ink: "#F5F5F7", ink2: "#A1A1AA", accentInk: "#052E16" };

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
          padding: "72px 80px",
          color: C.ink,
          backgroundColor: C.canvas,
          backgroundImage: `radial-gradient(900px 600px at 10% 0%, ${C.deep} 0%, ${C.canvas} 70%), radial-gradient(700px 500px at 100% 100%, rgba(34,197,94,0.25) 0%, ${C.canvas} 70%)`,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 700 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: C.ink, color: C.canvas, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>G</div>
          GEROMBALL Picks
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 92, fontWeight: 800, letterSpacing: -4, lineHeight: 1.02 }}>
          <span>&apos;Worth it&apos; products,</span>
          <span>curated by us.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 30, color: C.ink2, maxWidth: 720 }}>Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia.</span>
          <span style={{ background: C.bright, color: C.accentInk, fontSize: 28, fontWeight: 800, padding: "16px 32px", borderRadius: 999 }}>Lihat Ranking</span>
        </div>
      </div>
    ),
    size,
  );
}
