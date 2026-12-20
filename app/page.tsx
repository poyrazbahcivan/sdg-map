import Link from "next/link";
import Explorer from "@/components/explorer/Explorer";
import RatingBar, { countRatings } from "@/components/RatingBar";
import Flag from "@/components/Flag";
import { getGoals, getMeta, getSummary, worldAggregate } from "@/lib/data";
import { explorerCountries, explorerGoals } from "@/lib/explorer-data";
import { RATING_LABEL, RATING_VAR, fmtScore, signed, onColor } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export default function Home() {
  const meta = getMeta();
  const goals = getGoals();
  const summary = getSummary();
  const ranked = summary.filter((c) => c.rank != null);
  const world = worldAggregate();

  const perGoal = goals.map((g) => {
    const counts = countRatings(ranked.map((c) => c.g[g.id - 1][1]));
    return { g, counts };
  });
  const mostOff = [...perGoal].sort((a, b) => b.counts.major - a.counts.major)[0];
  const mostAchieved = [...perGoal].sort((a, b) => b.counts.achieved - a.counts.achieved)[0];

  // Change in the backdated SDG Index from 2015 (the year the goals were adopted) to the latest edition.
  const i2015 = 2015 - meta.years[0];
  const changes = ranked
    .filter((c) => c.hist[i2015] != null && c.score != null)
    .map((c) => ({ c, d: (c.score as number) - (c.hist[i2015] as number) }))
    .sort((a, b) => b.d - a.d);
  const risers = changes.slice(0, 6);
  const fallers = changes.filter((x) => x.d < 0).slice(-6).reverse();
  const improved = changes.filter((x) => x.d > 0).length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "SDG Index and Dashboards 2026 (as presented by SDG Map)",
    description: "SDG Index scores, goal ratings, trends and indicators for 193 UN member states.",
    url: SITE_URL,
    license: meta.licenseUrl,
    isBasedOn: meta.sourceUrl,
    creator: { "@type": "Organization", name: meta.publisher },
    temporalCoverage: `${meta.years[0]}/${meta.edition}`,
    distribution: [
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${SITE_URL}/api/v1/countries.json` },
      { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE_URL}/api/v1/sdg-index-2026.csv` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Explorer countries={explorerCountries()} goals={explorerGoals()} edition={meta.edition} />

      <section className="mx-auto mt-20 max-w-[1440px] px-4 sm:px-6" aria-labelledby="goals-worldwide">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            <h2 id="goals-worldwide" className="text-h2 font-medium">
              The 17 goals, worldwide
            </h2>
            <p className="prose-col mt-3 text-body text-ink-muted">
              {mostOff.g.title} has the most countries facing major challenges ({mostOff.counts.major} of {ranked.length}).{" "}
              {mostAchieved.g.title} has the most countries that have achieved it ({mostAchieved.counts.achieved}).
            </p>
            <p className="mt-3 text-caption text-ink-muted">Counts of the {ranked.length} ranked countries, computed from the {meta.edition} goal ratings.</p>
            <ul className="mt-6 space-y-2 text-caption text-ink-muted">
              {(["achieved", "challenges", "significant", "major"] as const).map((r) => (
                <li key={r} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-3 w-3" style={{ background: RATING_VAR[r] }} />
                  {RATING_LABEL[r]}
                </li>
              ))}
            </ul>
          </div>
          <ol className="divide-y divide-rule border-y border-rule">
            {perGoal.map(({ g, counts }) => (
              <li key={g.id}>
                <Link href={`/goals/${g.id}/`} className="group grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[2.25rem_15rem_minmax(0,1fr)]">
                  <span className="num flex h-8 w-8 items-center justify-center text-label font-semibold" style={{ background: g.color, color: onColor(g.color) }}>
                    {g.id}
                  </span>
                  <span className="truncate text-body-sm group-hover:underline">{g.title}</span>
                  <span className="col-span-2 sm:col-span-1">
                    <RatingBar counts={counts} />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-[1440px] px-4 sm:px-6" aria-labelledby="since-2015">
        <h2 id="since-2015" className="text-h2 font-medium">
          Since the goals were adopted in 2015
        </h2>
        <p className="prose-col mt-3 text-body text-ink-muted">
          {improved} of {changes.length} ranked countries score higher today than in 2015. The world average stands at{" "}
          <span className="font-medium tabular-nums text-ink">{fmtScore(world?.score)}</span>.
        </p>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <ChangeList title="Largest gains" rows={risers} />
          <ChangeList title={fallers.length < 6 ? `The ${fallers.length} declines` : "Largest declines"} rows={fallers} />
        </div>
        <p className="mt-4 text-caption text-ink-muted">
          Change in SDG Index points, 2015 to the {meta.edition} edition, using the SDSN backdated index (same method applied to every year).
        </p>
      </section>
    </>
  );
}

function ChangeList({ title, rows }: { title: string; rows: { c: ReturnType<typeof getSummary>[number]; d: number }[] }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.d)), 1);
  return (
    <div>
      <h3 className="text-h3 font-semibold">{title}</h3>
      <ol className="mt-3 divide-y divide-rule border-y border-rule">
        {rows.map(({ c, d }) => (
          <li key={c.iso3}>
            <Link href={`/country/${c.iso3.toLowerCase()}/`} className="grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,6rem)_3.5rem] items-center gap-3 py-2.5 text-body-sm hover:bg-panel">
              <Flag iso2={c.iso2} size={20} />
              <span className="truncate">{c.name}</span>
              <span className="flex h-2.5 items-center" aria-hidden="true">
                <span className="h-full" style={{ width: `${(Math.abs(d) / max) * 100}%`, background: d >= 0 ? "var(--color-primary)" : "var(--color-rating-major)" }} />
              </span>
              <span className="num text-right text-data">{signed(d)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
