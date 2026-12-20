import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Explorer from "@/components/explorer/Explorer";
import GoalTable from "@/components/GoalTable";
import { getGoal, getGoals, getIndicators, getMeta, getSummary, worldAggregate } from "@/lib/data";
import { explorerCountries, explorerGoals } from "@/lib/explorer-data";
import { fmtNumber, fmtScore, onColor } from "@/lib/format";

export const dynamicParams = false;

export function generateStaticParams() {
  return getGoals().map((g) => ({ id: String(g.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const g = getGoal(Number(id));
  if (!g) return {};
  return {
    title: `Goal ${g.id}: ${g.title}`,
    description: `${g.statement}. How all 193 countries are doing on Goal ${g.id}, with ratings, trends and the indicators behind them.`,
    alternates: { canonical: `/goals/${g.id}/` },
  };
}

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = getGoal(Number(id));
  if (!g) notFound();
  const meta = getMeta();
  const goals = getGoals();
  const indicators = getIndicators();
  const world = worldAggregate();
  const rows = getSummary().map((c) => ({
    iso3: c.iso3,
    iso2: c.iso2,
    name: c.name,
    region: c.region,
    score: c.g[g.id - 1][0],
    rating: c.g[g.id - 1][1],
    trend: c.g[g.id - 1][2],
  }));
  const prev = goals[(g.id + 15) % 17];
  const next = goals[g.id % 17];
  const list = g.indicators.map((k) => indicators[k]);

  return (
    <>
      <Explorer
        countries={explorerCountries()}
        goals={explorerGoals()}
        edition={meta.edition}
        initialMode={g.id}
        lockMode
        heading={
          <div className="flex items-start gap-4">
            <span className="num flex h-14 w-14 shrink-0 items-center justify-center text-h2 font-semibold" style={{ background: g.color, color: onColor(g.color) }}>
              {g.id}
            </span>
            <div>
              <h1 className="text-title font-medium sm:text-h1">{g.title}</h1>
              <p className="prose-col mt-2 text-body text-ink-muted">{g.statement}.</p>
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <section className="mt-16 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]" aria-labelledby="indicators">
          <div>
            <h2 id="indicators" className="text-h2 font-medium">What is measured</h2>
            <p className="mt-2 text-body-sm text-ink-muted">
              {list.length} indicators feed this goal. The world scores <span className="num text-ink">{fmtScore(world?.goals[g.id - 1])}</span> out of 100.
            </p>
            <ul className="mt-5 divide-y divide-rule border-y border-rule">
              {list.map((ind) => (
                <li key={ind.code} className="py-4">
                  <details className="group">
                    <summary className="flex cursor-pointer items-start justify-between gap-4">
                      <span className="text-body-sm">
                        {ind.label}
                        {!ind.global && <span className="ml-1.5 text-caption text-ink-muted">(OECD countries only)</span>}
                      </span>
                      <svg className="mt-1.5 shrink-0 transition-transform duration-150 group-open:rotate-180" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
                      </svg>
                    </summary>
                    <div className="mt-3 space-y-2 text-caption text-ink-muted">
                      {ind.description && <p className="prose-col">{ind.description}</p>}
                      <p>
                        Target value <span className="num text-ink">{fmtNumber(ind.optimum)}</span>. Rated achieved at{" "}
                        <span className="num text-ink">{fmtNumber(ind.green)}</span>, major challenges at <span className="num text-ink">{fmtNumber(ind.red)}</span>.
                      </p>
                      {ind.source && (
                        <p>
                          Source:{" "}
                          {ind.link && /^https?:\/\//.test(ind.link) ? (
                            <a href={ind.link} className="underline hover:text-ink" target="_blank" rel="noopener nofollow">
                              {ind.source}
                            </a>
                          ) : (
                            ind.source
                          )}
                        </p>
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-h2 font-medium">Every country on Goal {g.id}</h2>
            <GoalTable rows={rows} />
          </div>
        </section>

        <nav aria-label="Other goals" className="mt-16 flex justify-between gap-4 border-t border-rule pt-6 text-body-sm">
          <Link href={`/goals/${prev.id}/`} className="hover:underline">
            <span className="text-ink-muted">Previous </span>Goal {prev.id}: {prev.title}
          </Link>
          <Link href={`/goals/${next.id}/`} className="text-right hover:underline">
            <span className="text-ink-muted">Next </span>Goal {next.id}: {next.title}
          </Link>
        </nav>
        <p className="mt-10 text-caption text-ink-muted">Source: {meta.title} ({meta.publisher}), {meta.license}. Goal statement: United Nations.</p>
      </div>
    </>
  );
}
