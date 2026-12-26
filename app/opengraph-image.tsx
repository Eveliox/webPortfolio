import { ImageResponse } from "next/og";
import { personal, hero } from "@/lib/data";

export const runtime = "edge";
export const alt = `${personal.name} — Software Engineer`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 88px",
          background: "#000000",
          color: "#edecf4",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {[[70, 9, "#ee3b28"], [82, 24, "#fdb813"], [90, 12, "#35b558"], [76, 40, "#2f80ed"], [93, 52, "#ee3b28"], [84, 78, "#35b558"], [94, 86, "#fdb813"], [58, 16, "#2f80ed"]].map(([x, y, c]) => (
          <div key={`${x}`} style={{ position: "absolute", left: Number(x) * 12, top: Number(y) * 6.3, width: 30, height: 30, background: String(c), display: "flex" }} />
        ))}

        <div
          style={{
            display: "flex",
            fontSize: 20,
            letterSpacing: "0",
            color: "#a8a8a8",
          }}
        >
          {personal.location}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              fontSize: 104,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            {personal.name}
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, maxWidth: 860 }}>
            {hero.tagline}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 21,
              color: "#ffffff",
              letterSpacing: "0.05em",
            }}
          >
            {hero.status}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
