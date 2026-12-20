import type { Rating } from "@/lib/types";
import { RATING_LABEL, RATING_ORDER } from "@/lib/format";

const CLS: Record<Rating, string> = { achieved: "u u-a", challenges: "u u-c", significant: "u u-s", major: "u u-m", na: "u u-n" };

/** Counted row: one square per country, grouped by rating. Isotype rule: more is more units, never a longer bar. */
export default function RatingBar({ counts }: { counts: Record<Rating, number> }) {
  const total = RATING_ORDER.reduce((s, r) => s + counts[r], 0);
  const label = RATING_ORDER.filter((r) => counts[r]).map((r) => `${counts[r]} ${RATING_LABEL[r].toLowerCase()}`).join(", ");
  return (
    <div role="img" aria-label={`${total} countries: ${label}`} className="units">
      {RATING_ORDER.flatMap((r) => Array.from({ length: counts[r] }, (_, i) => <i key={`${r}${i}`} className={CLS[r]} />))}
    </div>
  );
}

export function countRatings(ratings: Rating[]): Record<Rating, number> {
  const c: Record<Rating, number> = { achieved: 0, challenges: 0, significant: 0, major: 0, na: 0 };
  for (const r of ratings) c[r]++;
  return c;
}
