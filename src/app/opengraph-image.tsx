// Imagem que aparece ao compartilhar o link (WhatsApp, redes sociais)
import { ImageResponse } from "next/og";
import { SITE } from "@/config/site";

export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Cadeira de concha: a mesma forma usada na página
function Seat({ color }: { color: string }) {
  return (
    <svg width="150" height="281" viewBox="0 0 202 378">
      <path d="M52 236 40 372M150 236 162 372" stroke="#10302a" strokeWidth="7" strokeLinecap="round" />
      <path d="M34 34Q36 8 62 6Q101 0 140 6Q166 8 168 34L176 150Q178 176 150 178L52 178Q24 176 26 150Z" fill={color} />
      <path d="M20 182Q22 166 40 166L162 166Q180 166 182 182L188 218Q190 242 164 242L38 242Q12 242 14 218Z" fill={color} />
      <path d="M20 182Q22 166 40 166L162 166Q180 166 182 182L183 190Q101 176 19 190Z" fill="#10302a" opacity="0.22" />
    </svg>
  );
}

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#f4f8f5", color: "#10302a" }}>
        <div style={{ position: "absolute", left: 0, top: 350, width: 1200, height: 230, background: "#0c6a50" }} />
        <div style={{ position: "absolute", left: 0, top: 580, width: 1200, height: 50, background: "#d3ddd6" }} />
        <div style={{ position: "absolute", left: 60, top: 48, display: "flex", fontSize: 36 }}>{SITE.name}</div>
        <div style={{ position: "absolute", left: 60, top: 116, width: 1080, display: "flex", fontSize: 74, lineHeight: 1.05, letterSpacing: -2 }}>
          {SITE.headline}
        </div>
        <div style={{ position: "absolute", left: 60, top: 310, width: 1080, display: "flex", justifyContent: "space-between" }}>
          {["#f6a3bb", "#f2552c", "#f6a3bb", "#f6a3bb", "#f2552c"].map((color, i) => (
            <Seat key={i} color={color} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
