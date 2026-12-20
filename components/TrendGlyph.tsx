import type { Trend } from "@/lib/types";
import { TREND_LABEL } from "@/lib/format";

/** Arrow shapes from the SDR trend legend, drawn as SVG so they render the same everywhere. */
export default function TrendGlyph({ trend, size = 14, title = true }: { trend: Trend; size?: number; title?: boolean }) {
  const s = size;
  const label = TREND_LABEL[trend];
  const common = { stroke: "currentColor", strokeWidth: 1.7, fill: "none", strokeLinecap: "square" as const };
  let body: React.ReactNode;
  switch (trend) {
    case "onTrack":
      body = <path d="M7 12V2.5M3 6.5l4-4 4 4" {...common} />;
      break;
    case "improving":
      body = <path d="M3 11l8-8M5 3h6v6" {...common} />;
      break;
    case "stagnating":
      body = <path d="M2 7h9.5M7.5 3l4 4-4 4" {...common} />;
      break;
    case "decreasing":
      body = <path d="M7 2v9.5M3 7.5l4 4 4-4" {...common} />;
      break;
    default:
      body = <circle cx="7" cy="7" r="1.6" fill="currentColor" />;
  }
  return (
    <svg width={s} height={s} viewBox="0 0 14 14" role={title ? "img" : undefined} aria-label={title ? label : undefined} aria-hidden={title ? undefined : true} className="inline-block shrink-0">
      {title && <title>{label}</title>}
      {body}
    </svg>
  );
}
