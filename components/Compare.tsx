"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { CountrySummary } from "@/lib/types";
import { RATING_LABEL, RATING_VAR, TREND_SHORT, fmtScore, ordinal, onColor } from "@/lib/format";
import LineChart from "./charts/LineChart";
import { useSearchString } from "@/lib/use-search";
import TrendGlyph from "./TrendGlyph";

const INKS = ["#2340A0", "#15171A", "#8C6D46", "#4C7A85"];
const MAX = 4;
const DEFAULT = ["FIN", "USA", "CHN", "BRA"];

export default function Compare({ goals, firstYear, edition }: { goals: { id: number; title: string; color: string }[]; firstYear: number; edition: number }) {
  const [all, setAll] = useState<CountrySummary[] | null>(null);
  const qs = useSearchString();
  const urlPicked = useMemo(() => {
    const c = new URLSearchParams(qs).get("c");
    const list = (c ? c.split(",") : DEFAULT).map((x) => x.trim().toUpperCase()).filter(Boolean);
    return [...new Set(list)].slice(0, MAX);
  }, [qs]);
  const [chosenPicked, setChosen] = useState<string[] | null>(null);
  const picked = chosenPicked ?? urlPicked;
  const setPicked = (f: (p: string[]) => string[]) => setChosen((cur) => f(cur ?? urlPicked));
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/data/summary.json")
      .then((r) => r.json())
      .then(setAll)
      .catch(() => setAll([]));
  }, []);

  useEffect(() => {
    if (!chosenPicked) return;
    const next = `${window.location.pathname}?c=${picked.join(",")}`;
    if (next !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", next);
  }, [picked, chosenPicked]);

  const byIso = useMemo(() => new Map((all ?? []).map((c) => [c.iso3, c])), [all]);
  const chosen = picked.map((p) => byIso.get(p)).filter(Boolean) as CountrySummary[];
  const matches = useMemo(() => {
    const f = q.trim().toLowerCase();
    if (!f || !all) return [];
    return all.filter((c) => c.name.toLowerCase().includes(f) && !picked.includes(c.iso3)).slice(0, 6);
  }, [q, all, picked]);

  const add = (iso3: string) => {
    setPicked((p) => (p.length >= MAX ? p : [...p, iso3]));
    setQ("");
  };
  const remove = (iso3: string) => setPicked((p) => p.filter((x) => x !== iso3));

  if (!all) return <div className="mt-8 h-96 animate-pulse bg-panel" aria-label="Loading data" />;

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-2">
        {chosen.map((c, i) => (
          <span key={c.iso3} className="inline-flex h-10 items-center gap-2 rounded-full border border-rule pl-2 pr-1 text-label">
            <span aria-hidden="true" className="h-3 w-3" style={{ background: INKS[i] }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/flags/${c.iso2}.svg`} alt="" width={20} height={15} className="h-[15px] w-5 object-cover ring-1 ring-rule" />
            {c.name}
            <button type="button" onClick={() => remove(c.iso3)} aria-label={`Remove ${c.name}`} className="ml-1 rounded-full p-1.5 text-ink-muted hover:bg-panel hover:text-ink">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </span>
        ))}
        {chosen.length < MAX && (
          <div className="relative">
            <label>
              <span className="sr-only">Add a country</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matches[0]) add(matches[0].iso3);
                }}
                placeholder="Add a country"
                className="h-10 w-56 rounded-full border border-dashed border-ink/40 bg-paper px-4 text-label outline-none placeholder:text-ink-muted focus:border-primary"
                aria-autocomplete="list"
                aria-controls="compare-matches"
              />
            </label>
            {matches.length > 0 && (
              <ul id="compare-matches" role="listbox" className="absolute left-0 top-12 z-20 w-64 border border-rule bg-paper py-1 shadow-[0_10px_28px_-10px_rgba(21,23,26,0.3)]">
                {matches.map((m) => (
                  <li key={m.iso3} role="option" aria-selected={false}>
                    <button type="button" onClick={() => add(m.iso3)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-body-sm hover:bg-primary-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/flags/${m.iso2}.svg`} alt="" width={20} height={15} className="h-[15px] w-5 object-cover ring-1 ring-rule" />
                      {m.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {chosen.length === 0 ? (
        <p className="mt-10 text-body text-ink-muted">Add up to four countries to compare them goal by goal.</p>
      ) : (
        <>
          <section className="mt-10" aria-labelledby="cmp-index">
            <h2 id="cmp-index" className="text-h3 font-semibold">SDG Index over time</h2>
            <div className="mt-3 max-w-[760px]">
              <LineChart
                height={260}
                ariaLabel={`SDG Index by year for ${chosen.map((c) => c.name).join(", ")}`}
                series={chosen.map((c, i) => ({ label: c.name, color: INKS[i], points: c.hist.map((v, k) => [firstYear + k, v] as [number, number | null]) }))}
              />
            </div>
            <p className="mt-1 text-caption text-ink-muted">Each year is scored with the {edition} edition&rsquo;s method. The {firstYear + chosen[0].hist.length - 1} point is the {edition} edition score.</p>
          </section>

          <section className="mt-12" aria-labelledby="cmp-goals">
            <h2 id="cmp-goals" className="text-h3 font-semibold">Goal by goal</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-body-sm">
                <thead>
                  <tr className="border-b border-rule text-left text-caption text-ink-muted">
                    <th scope="col" className="py-2 pr-4 font-normal">Goal</th>
                    {chosen.map((c, i) => (
                      <th key={c.iso3} scope="col" className="py-2 pr-4 font-normal">
                        <span className="inline-flex items-center gap-1.5 text-ink">
                          <span aria-hidden="true" className="h-2.5 w-2.5" style={{ background: INKS[i] }} />
                          <Link href={`/country/${c.iso3.toLowerCase()}/`} className="hover:underline">{c.name}</Link>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-rule bg-panel">
                    <th scope="row" className="py-2.5 pr-4 text-left font-medium">SDG Index</th>
                    {chosen.map((c) => (
                      <td key={c.iso3} className="py-2.5 pr-4">
                        <span className="num text-data">{fmtScore(c.score)}</span>
                        <span className="ml-2 text-caption text-ink-muted">{c.rank ? ordinal(c.rank) : "Not ranked"}</span>
                      </td>
                    ))}
                  </tr>
                  {goals.map((g) => {
                    const best = Math.max(...chosen.map((c) => c.g[g.id - 1][0] ?? -1));
                    return (
                      <tr key={g.id} className="border-b border-rule/70">
                        <th scope="row" className="py-2 pr-4 text-left font-normal">
                          <Link href={`/goals/${g.id}/`} className="inline-flex items-center gap-2.5 hover:underline">
                            <span className="num flex h-6 w-6 shrink-0 items-center justify-center text-micro font-semibold" style={{ background: g.color, color: onColor(g.color) }}>
                              {g.id}
                            </span>
                            <span className="truncate">{g.title}</span>
                          </Link>
                        </th>
                        {chosen.map((c) => {
                          const [score, dash, trend] = c.g[g.id - 1];
                          return (
                            <td key={c.iso3} className="py-2 pr-4" title={`${RATING_LABEL[dash]}, ${TREND_SHORT[trend].toLowerCase()}`}>
                              <span className="inline-flex items-center gap-2">
                                <span aria-hidden="true" className="h-3.5 w-3.5" style={{ background: RATING_VAR[dash] }} />
                                <span className={`num text-data ${score === best && chosen.length > 1 ? "font-semibold text-ink" : ""}`}>{fmtScore(score)}</span>
                                <span className="text-ink-muted">
                                  <TrendGlyph trend={trend} size={12} />
                                </span>
                                <span className="sr-only">{RATING_LABEL[dash]}</span>
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-caption text-ink-muted">Squares show the goal rating; the highest score in each row is in bold. This view has its own link, so you can share it.</p>
          </section>
        </>
      )}
    </div>
  );
}
