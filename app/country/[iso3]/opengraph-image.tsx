import { C, Mark, OG_SIZE, og, worldSvg } from "@/lib/og";
import { getMeta, getSummary } from "@/lib/data";
import { fmtScore, ordinal } from "@/lib/format";

export const dynamic = "force-static";
export const dynamicParams = false;
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Country profile on SDG Map";

export function generateStaticParams() {
  return getSummary().map((c) => ({ iso3: c.iso3.toLowerCase() }));
}

export default async function Image({ params }: { params: Promise<{ iso3: string }> }) {
  const { iso3 } = await params;
  const c = getSummary().find((x) => x.iso3 === iso3.toUpperCase())!;
  const meta = getMeta();
  return og(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.paper, padding: "52px 64px", fontFamily: "Jost" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 500, color: C.ink }}>
        <Mark />
        SDG Map
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 40 }}>
        <div style={{ display: "flex", fontSize: c.name.length > 22 ? 56 : 72, fontWeight: 500, letterSpacing: -2, color: C.ink, lineHeight: 1 }}>{c.name}</div>
      </div>
      <div style={{ display: "flex", marginTop: 30, fontSize: 34, color: C.ink }}>
        {c.rank ? `Ranks ${ordinal(c.rank)} of ${meta.ranked} · SDG Index ${fmtScore(c.score)}` : `Not ranked in ${meta.edition} (insufficient data)`}
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 5 }}>
            {c.g.map(([, dash], i) => (
              <div
                key={i}
                style={{
                  width: 38,
                  height: 38,
                  background: C.rating[dash],
                  color: dash === "achieved" || dash === "major" ? "#fff" : C.ink,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 17,
                  fontWeight: 600,
                }}
              >
                {i + 1}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 20, color: C.muted }}>Ratings for the 17 goals · {meta.title}</div>
        </div>
        <img src={worldSvg(c.iso3)} width={300} height={146} alt="" />
      </div>
    </div>,
  );
}
