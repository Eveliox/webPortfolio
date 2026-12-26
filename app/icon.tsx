import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#000000",
        }}
      >
        <div style={{ position: "relative", display: "flex", width: 15, height: 25 }}>
          {[[0,0,"#7b7b7b"],[0,1,"#7b7b7b"],[0,2,"#35b558"],[0,3,"#7b7b7b"],[0,4,"#7b7b7b"],[1,0,"#7b7b7b"],[2,0,"#7b7b7b"],[1,2,"#7b7b7b"],[1,4,"#7b7b7b"],[2,4,"#ee3b28"],[2,2,"#fdb813"]].map(([x, y, c]) => (
            <div key={`${x}${y}`} style={{ position: "absolute", left: Number(x) * 5, top: Number(y) * 5, width: 5, height: 5, background: String(c) }} />
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
