import { C, Mark, OG_SIZE, og, worldSvg } from "@/lib/og";
import { getMeta } from "@/lib/data";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "SDG Map: a world map of the SDG Index 2026";

export default function Image() {
  const meta = getMeta();
  return og(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.paper, padding: "56px 64px", fontFamily: "Jost" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 500, color: C.ink }}>
        <Mark />
        SDG Map
      </div>
      <div style={{ display: "flex", marginTop: 26, fontSize: 60, fontWeight: 500, color: C.ink, letterSpacing: -1.6, lineHeight: 1.05, maxWidth: 900 }}>
        How every country is doing on the 17 Global Goals
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontSize: 22, color: C.muted }}>
          {meta.title} · {meta.countries} countries
        </div>
        <img src={worldSvg()} width={600} height={292} alt="" />
      </div>
    </div>,
  );
}
