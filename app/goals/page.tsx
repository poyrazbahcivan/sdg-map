import type { Metadata } from "next";
import Link from "next/link";
import RatingBar, { countRatings } from "@/components/RatingBar";
import { getGoals, getMeta, getSummary, worldAggregate } from "@/lib/data";
import { fmtScore, onColor } from "@/lib/format";

export const metadata: Metadata = {
  title: "The 17 Global Goals",
  description: "All 17 UN Sustainable Development Goals, with how many countries have achieved each one and the world average score.",
  alternates: { canonical: "/goals/" },
};

export default function GoalsPage() {
  const goals = getGoals();
  const meta = getMeta();
  const ranked = getSummary().filter((c) => c.rank != null);
  const world = worldAggregate();
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
      <h1 className="text-title font-medium sm:text-h1">The 17 Global Goals</h1>
      <p className="prose-col mt-4 text-body text-ink-muted">
        Adopted by all UN member states in 2015, with a 2030 deadline. Each row counts the {ranked.length} ranked countries by their {meta.edition} rating on that goal.
      </p>
      <ol className="mt-10 grid gap-[3px] sm:grid-cols-2 lg:grid-cols-3">
        {goals.map((g) => {
          const counts = countRatings(ranked.map((c) => c.g[g.id - 1][1]));
          return (
            <li key={g.id}>
              <Link href={`/goals/${g.id}/`} className="group flex h-full flex-col bg-panel p-5 transition-colors duration-150 hover:bg-rule/60">
                <div className="flex items-start gap-4">
                  <span className="num flex h-12 w-12 shrink-0 items-center justify-center text-h3 font-semibold" style={{ background: g.color, color: onColor(g.color) }}>
                    {g.id}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-h3 font-semibold leading-snug group-hover:underline">{g.title}</h2>
                    <p className="mt-1 text-caption text-ink-muted">
                      World score <span className="num text-ink">{fmtScore(world?.goals[g.id - 1])}</span> · <span className="num text-ink">{counts.achieved}</span> achieved
                    </p>
                  </div>
                </div>
                <div className="mt-auto pt-5">
                  <RatingBar counts={counts} />
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
