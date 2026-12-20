import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getWorld, getSummary } from "./data";
import { INDEX_BREAKS } from "./format";
import type { Rating } from "./types";

export const OG_SIZE = { width: 1200, height: 630 };

const font = (w: number) => readFileSync(path.join(process.cwd(), "assets", "og", `jost-${w}.ttf`));
const fonts = () => [
  { name: "Jost", data: font(400), weight: 400 as const, style: "normal" as const },
  { name: "Jost", data: font(500), weight: 500 as const, style: "normal" as const },
  { name: "Jost", data: font(600), weight: 600 as const, style: "normal" as const },
];

export const C = {
  paper: "#FBFBF9",
  ink: "#15171A",
  muted: "#4A4F57",
  primary: "#2340A0",
  rule: "#D9DBD6",
  land: "#E4E5E1",
  index: ["#DCE3F5", "#A9B9E6", "#6F88CF", "#3A57AE", "#1C2F78"],
  rating: { achieved: "#1A7F64", challenges: "#F0C232", significant: "#E8833A", major: "#C8402F", na: "#BFC2C7" } as Record<Rating, string>,
};

function cls(v: number | null) {
  if (v == null) return C.land;
  let k = 0;
  while (k < INDEX_BREAKS.length && v >= INDEX_BREAKS[k]) k++;
  return C.index[k];
}

/** The world map as an SVG data URI, coloured by SDG Index, optionally highlighting one country. */
export function worldSvg(highlight?: string) {
  const w = getWorld();
  const scores = new Map(getSummary().map((c) => [c.iso3, c.score]));
  const paths = Object.entries(w.countries)
    .map(([iso, s]) => {
      const fill = highlight ? (iso === highlight ? C.primary : "#D3D6DE") : cls(scores.get(iso) ?? null);
      return `<path d="${s.d}" fill="${fill}" stroke="${C.paper}" stroke-width="0.6"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.width} ${w.height}"><path d="${w.other}" fill="${C.land}"/>${paths}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function og(node: React.ReactElement) {
  return new ImageResponse(node, { ...OG_SIZE, fonts: fonts() });
}

export function Mark() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: 30, height: 30, gap: 2 }}>
      <div style={{ width: 14, height: 14, background: C.ink }} />
      <div style={{ width: 14, height: 14, background: C.ink }} />
      <div style={{ width: 14, height: 14, background: C.ink }} />
      <div style={{ width: 14, height: 14, background: C.primary }} />
    </div>
  );
}
