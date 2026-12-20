import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Flag from "@/components/Flag";
import GoalStrip from "@/components/GoalStrip";
import LineChart from "@/components/charts/LineChart";
import MiniSeries from "@/components/charts/MiniSeries";
import { RatingTag, TrendTag } from "@/components/RatingTag";
import { getCountry, getGoals, getIndicators, getMeta, getSummary } from "@/lib/data";
import { RATING_LABEL, RATING_ORDER, RATING_VAR, fmtNumber, fmtPopulation, fmtScore, ordinal, signed, onColor } from "@/lib/format";
import type { GoalCell } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return getSummary().map((c) => ({ iso3: c.iso3.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<{ iso3: string }> }): Promise<Metadata> {
  const { iso3 } = await params;
  const c = getSummary().find((x) => x.iso3 === iso3.toUpperCase());
  if (!c) return {};
  const meta = getMeta();
  const desc = c.rank
    ? `${c.name} ranks ${ordinal(c.rank)} of ${meta.ranked} on the SDG Index ${meta.edition} with a score of ${fmtScore(c.score)}. Ratings and trends for all 17 goals and every indicator.`
    : `${c.name} is not ranked in the SDG Index ${meta.edition} because of missing data. Ratings and indicators for the 17 goals.`;
  return {
    title: `${c.name}: SDG progress`,
    description: desc,
    alternates: { canonical: `/country/${iso3}/` },
    openGraph: { title: `${c.name} on the 17 Global Goals`, description: desc },
  };
}

export default async function CountryPage({ params }: { params: Promise<{ iso3: string }> }) {
  const { iso3 } = await params;
  const summary = getSummary();
  const s = summary.find((x) => x.iso3 === iso3.toUpperCase());
  if (!s) notFound();
  const c = getCountry(s.iso3);
  const meta = getMeta();
  const goals = getGoals();
  const indicators = getIndicators();
  const cells: GoalCell[] = c.goals.map((g) => [g.score, g.dash, g.trend]);

  const y0 = meta.years[0];
  const h2015 = c.history.index[2015 - y0];
  const delta = c.score != null && h2015 != null ? c.score - h2015 : null;
  const ranked = summary.filter((x) => x.rank != null);
  const idx = ranked.findIndex((x) => x.iso3 === c.iso3);
  const near = idx >= 0 ? ranked.slice(Math.max(0, idx - 2), idx + 3) : [];
  const regionPeers = ranked.filter((x) => x.region === c.region && x.iso3 !== c.iso3);
  const compareWith = [c.iso3, ...(idx > 0 ? [ranked[idx - 1].iso3] : []), ...(idx >= 0 && idx < ranked.length - 1 ? [ranked[idx + 1].iso3] : [])];
  const ratingCounts = RATING_ORDER.map((r) => ({ r, n: c.goals.filter((g) => g.dash === r).length })).filter((x) => x.n);
  const historyPoints = c.history.index.map((v, i) => [y0 + i, v] as [number, number | null]);
  const rankPoints = (c.ranks ?? []).map((v, i) => [meta.rankYears[i], v] as [number, number | null]);

  return (
    <article className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-caption text-ink-muted">
        <Link href="/" className="hover:text-ink hover:underline">World map</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/rankings/" className="hover:text-ink hover:underline">Rankings</Link>
        <span aria-hidden="true"> / </span>
        <span className="text-ink">{c.name}</span>
      </nav>

      <header className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <div className="flex items-center gap-4">
            <Flag iso2={c.iso2} size={56} />
            <div>
              <h1 className="text-title font-medium sm:text-h1">{c.name}</h1>
              <p className="mt-1 text-body-sm text-ink-muted">
                {c.region} · Population {fmtPopulation(c.population)}
              </p>
            </div>
          </div>

          <p className="mt-8 max-w-[34rem] text-lead">
            {c.rank ? (
              <>
                Ranks <span className="font-medium tabular-nums">{ordinal(c.rank)}</span> of {meta.ranked} countries on the SDG Index {meta.edition}, with a score of{" "}
                <span className="font-medium tabular-nums">{fmtScore(c.score)}</span> out of 100.
              </>
            ) : (
              <>
                Not ranked in {meta.edition}: SDSN had data for too few indicators ({fmtScore(c.missing, 0)}% missing). Goal ratings below use what exists.
              </>
            )}
          </p>
          {delta != null && (
            <p className="mt-3 text-body-sm text-ink-muted">
              <span className="font-medium tabular-nums text-ink">{signed(delta)}</span> points since 2015, when the goals were adopted.
              {c.ranks?.[0] != null && c.rank != null && (
                <>
                  {" "}
                  Rank in 2015: <span className="font-medium tabular-nums text-ink">{ordinal(c.ranks[0])}</span>.
                </>
              )}
            </p>
          )}
        </div>

        <div className="lg:pt-2">
          <h2 className="text-label text-ink-muted">SDG Index by year, {meta.years[0]} to {meta.years[1]}</h2>
          <div className="mt-2">
            <LineChart
              ariaLabel={`${c.name} SDG Index score by year, ${meta.years[0]} to ${meta.years[1]}`}
              series={[{ label: c.name, color: "var(--color-primary)", points: historyPoints, width: 2.4 }]}
            />
          </div>
          <p className="mt-1 text-caption text-ink-muted">Each year is scored with the {meta.edition} edition&rsquo;s method. The {meta.years[1]} point is the {meta.edition} edition score.</p>
        </div>
      </header>

      <section className="mt-14" aria-labelledby="goals-at-a-glance">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="goals-at-a-glance" className="text-h2 font-medium">The 17 goals at a glance</h2>
          <p className="text-caption text-ink-muted">
            {ratingCounts.map((x, i) => (
              <span key={x.r}>
                {i > 0 && ", "}
                <span className="tabular-nums text-ink">{x.n}</span> {RATING_LABEL[x.r].toLowerCase()}
              </span>
            ))}
          </p>
        </div>
        <div className="mt-5">
          <GoalStrip cells={cells} size="lg" linkBase="#goal-" />
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-caption text-ink-muted">
          {RATING_ORDER.map((r) => (
            <li key={r} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2.5 w-2.5" style={{ background: RATING_VAR[r] }} />
              {RATING_LABEL[r]}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="goal-by-goal">
        <h2 id="goal-by-goal" className="text-h2 font-medium">Goal by goal</h2>
        <p className="mt-2 text-body-sm text-ink-muted">Open a goal to see every indicator behind its rating, with the year of the data and its history.</p>
        <div className="mt-5 border-t border-rule">
          {goals.map((g) => {
            const gd = c.goals[g.id - 1];
            const rows = c.indicators.filter((i) => i.goal === g.id);
            return (
              <details key={g.id} id={`goal-${g.id}`} className="group scroll-mt-20 border-b border-rule">
                <summary className="grid cursor-pointer grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-4 py-3.5 hover:bg-panel sm:grid-cols-[2.25rem_minmax(0,1fr)_13rem_9rem_3.5rem_1rem]">
                  <span className="num flex h-9 w-9 items-center justify-center text-label font-semibold" style={{ background: g.color, color: onColor(g.color) }}>
                    {g.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-body">{g.title}</span>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 text-caption sm:hidden">
                      <RatingTag rating={gd.dash} />
                      <TrendTag trend={gd.trend} />
                    </span>
                  </span>
                  <span className="hidden text-body-sm sm:block">
                    <RatingTag rating={gd.dash} />
                  </span>
                  <span className="hidden text-body-sm sm:block">
                    <TrendTag trend={gd.trend} />
                  </span>
                  <span className="num text-right text-data">{fmtScore(gd.score)}</span>
                  <svg className="hidden transition-transform duration-150 group-open:rotate-180 sm:block" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
                  </svg>
                </summary>
                <div className="pb-6 pl-0 sm:pl-[3.25rem]">
                  {rows.length === 0 ? (
                    <p className="py-3 text-body-sm text-ink-muted">No indicator data for this goal.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] border-collapse text-body-sm">
                        <caption className="sr-only">Indicators for Goal {g.id}, {g.title}</caption>
                        <thead>
                          <tr className="border-b border-rule text-left text-caption text-ink-muted">
                            <th scope="col" className="py-2 pr-4 font-normal">Indicator</th>
                            <th scope="col" className="py-2 pr-4 text-right font-normal">Value</th>
                            <th scope="col" className="py-2 pr-4 text-right font-normal">Year</th>
                            <th scope="col" className="py-2 pr-4 font-normal">Rating</th>
                            <th scope="col" className="py-2 pr-4 font-normal">Trend</th>
                            <th scope="col" className="py-2 font-normal">History</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => {
                            const meta_ = indicators[r.code];
                            return (
                              <tr key={r.code} className="border-b border-rule/70 align-top">
                                <th scope="row" className="py-2.5 pr-4 text-left font-normal">
                                  {meta_.label}
                                  {r.imputed && <span className="ml-1.5 text-caption text-ink-muted">(imputed)</span>}
                                </th>
                                <td className="num py-2.5 pr-4 text-right text-data">{fmtNumber(r.value)}</td>
                                <td className="num py-2.5 pr-4 text-right text-data text-ink-muted">{r.year ?? "n/a"}</td>
                                <td className="py-2.5 pr-4"><RatingTag rating={r.dash} short /></td>
                                <td className="py-2.5 pr-4"><TrendTag trend={r.trend} /></td>
                                <td className="py-2.5"><MiniSeries points={c.series[r.code] ?? []} label={meta_.label} /></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <Link href={`/goals/${g.id}/`} className="mt-3 inline-block text-label text-primary hover:underline">
                    How every country does on {g.title}
                  </Link>
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2" aria-label="Context">
        <div>
          <h2 className="text-h3 font-semibold">Nearby in the ranking</h2>
          {near.length ? (
            <ol className="mt-3 divide-y divide-rule border-y border-rule">
              {near.map((n) => (
                <li key={n.iso3}>
                  <Link
                    href={`/country/${n.iso3.toLowerCase()}/`}
                    aria-current={n.iso3 === c.iso3 ? "page" : undefined}
                    className={`grid grid-cols-[2.5rem_1.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 py-2.5 text-body-sm hover:bg-panel ${n.iso3 === c.iso3 ? "bg-primary-soft" : ""}`}
                  >
                    <span className="num text-right text-caption text-ink-muted">{n.rank}</span>
                    <Flag iso2={n.iso2} size={20} />
                    <span className="truncate">{n.name}</span>
                    <span className="num text-right text-data">{fmtScore(n.score)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-body-sm text-ink-muted">Not ranked this edition.</p>
          )}
          {rankPoints.some((p) => p[1] != null) && (
            <div className="mt-8">
              <h3 className="text-label text-ink-muted">Rank by year (1 is best)</h3>
              <LineChart
                ariaLabel={`${c.name} SDG Index rank by year`}
                series={[{ label: "Rank", color: "var(--color-ink)", points: rankPoints }]}
                height={160}
                integer
                invert
              />
            </div>
          )}
        </div>
        <div>
          <h2 className="text-h3 font-semibold">Beyond its borders</h2>
          <p className="mt-3 text-body-sm text-ink-muted prose-col">
            The International Spillovers Score measures effects a country has on others, through trade, pollution embodied in imports, finance and security. Higher is better.
          </p>
          <p className="mt-4 text-body">
            <span className="num text-stat">{fmtScore(c.spillover)}</span>
            <span className="text-body-sm text-ink-muted"> / 100{c.spilloverRank ? `, rank ${c.spilloverRank}` : ""}</span>
          </p>
          {regionPeers.length > 0 && (
            <p className="mt-6 text-body-sm text-ink-muted">
              In {c.region}, {regionPeers.filter((p) => (p.score ?? 0) > (c.score ?? 0)).length} of {regionPeers.length} other ranked countries score higher.
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-2" data-noprint>
            <Link href={`/compare/?c=${compareWith.join(",")}`} className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-label text-on-primary hover:bg-ink">
              Compare with neighbours
            </Link>
            <a href={`/api/v1/countries/${c.iso3.toLowerCase()}.json`} className="inline-flex h-10 items-center rounded-full border border-rule px-5 text-label hover:border-ink/40">
              Download JSON
            </a>
          </div>
        </div>
      </section>

      <p className="mt-14 border-t border-rule pt-4 text-caption text-ink-muted">
        Source: {meta.title} ({meta.publisher}), {meta.license}. Official name in the source: {c.officialName}.
      </p>
    </article>
  );
}
