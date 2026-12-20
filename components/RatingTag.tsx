import type { Rating, Trend } from "@/lib/types";
import { RATING_LABEL, RATING_SHORT, RATING_VAR, TREND_SHORT } from "@/lib/format";
import TrendGlyph from "./TrendGlyph";

export function RatingTag({ rating, short = false }: { rating: Rating; short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0" style={{ background: RATING_VAR[rating] }} />
      {short ? RATING_SHORT[rating] : RATING_LABEL[rating]}
    </span>
  );
}

export function TrendTag({ trend }: { trend: Trend }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-ink-muted">
      <TrendGlyph trend={trend} size={13} title={false} />
      {TREND_SHORT[trend]}
    </span>
  );
}
