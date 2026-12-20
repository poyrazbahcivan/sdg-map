import Link from "next/link";
import type { GoalCell } from "@/lib/types";
import { RATING_LABEL, RATING_VAR, TREND_SHORT } from "@/lib/format";
import TrendGlyph from "./TrendGlyph";

const darkText = new Set(["challenges", "significant", "na"]);

/** 17 squares, one per goal: rating ink, goal number, trend arrow underneath. */
export default function GoalStrip({
  cells,
  size = "md",
  linkBase,
  showTrend = true,
}: {
  cells: GoalCell[];
  size?: "sm" | "md" | "lg";
  linkBase?: string;
  showTrend?: boolean;
}) {
  const box = size === "lg" ? "h-11 w-full min-w-0" : size === "md" ? "h-8 w-full min-w-0" : "h-3.5 w-3.5";
  return (
    <ol className={size === "sm" ? "flex gap-[2px]" : "grid grid-cols-[repeat(17,minmax(0,1fr))] gap-[3px]"} aria-label="Ratings for the 17 goals">
      {cells.map(([score, dash, trend], i) => {
        const label = `Goal ${i + 1}: ${RATING_LABEL[dash]}${score != null ? `, score ${score.toFixed(1)}` : ""}, ${TREND_SHORT[trend].toLowerCase()}`;
        const sq = (
          <span
            className={`${box} flex items-center justify-center ${size === "sm" ? "" : "num text-micro font-semibold"}`}
            style={{ background: RATING_VAR[dash], color: darkText.has(dash) ? "var(--color-ink)" : "#fff" }}
          >
            {size !== "sm" && i + 1}
          </span>
        );
        return (
          <li key={i} className="flex min-w-0 flex-col items-center gap-1" title={label}>
            {linkBase ? (
              <Link href={`${linkBase}${i + 1}`} aria-label={label} className="block w-full">
                {sq}
              </Link>
            ) : (
              <>
                {sq}
                <span className="sr-only">{label}</span>
              </>
            )}
            {showTrend && size !== "sm" && (
              <span className="text-ink-muted">
                <TrendGlyph trend={trend} size={size === "lg" ? 14 : 12} title={false} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
