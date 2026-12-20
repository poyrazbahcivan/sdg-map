"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearch } from "@/lib/use-search";
import type { CountrySummary } from "@/lib/types";
import { fmtScore, signed } from "@/lib/format";
import GoalStrip from "./GoalStrip";
import SortHeader, { type Sort } from "./SortHeader";

type Row = Pick<CountrySummary, "iso3" | "iso2" | "name" | "region" | "score" | "rank" | "g" | "spillover"> & { change: number | null };

export default function RankingsTable({ rows, regions }: { rows: Row[]; regions: string[] }) {
  const [q, setQ] = useState("");
  const search = useSearch();
  const urlRegion = search.get("region") ?? "";
  const [chosenRegion, setRegion] = useState<string | null>(null);
  const region = chosenRegion ?? (regions.includes(urlRegion) ? urlRegion : "");
  const [sort, setSort] = useState<Sort>({ key: "rank", dir: "asc" });

  const shown = useMemo(() => {
    const f = q.trim().toLowerCase();
    const list = rows.filter((x) => (!region || x.region === region) && (!f || x.name.toLowerCase().includes(f)));
    const v = (x: Row): number | string => {
      switch (sort.key) {
        case "name":
          return x.name;
        case "score":
          return x.score ?? -1;
        case "change":
          return x.change ?? -999;
        case "spillover":
          return x.spillover ?? -1;
        default:
          return x.rank ?? 999;
      }
    };
    return [...list].sort((a, b) => {
      const va = v(a);
      const vb = v(b);
      const c = typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number);
      return sort.dir === "asc" ? c : -c;
    });
  }, [rows, q, region, sort]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Filter by country</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by country"
            className="h-10 w-full rounded-md border border-rule bg-paper px-3 text-body-sm outline-none placeholder:text-ink-muted focus:border-primary"
          />
        </label>
        <label className="sm:w-80">
          <span className="sr-only">Region</span>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-10 w-full rounded-md border border-rule bg-paper px-3 text-body-sm outline-none focus:border-primary"
          >
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-caption text-ink-muted" aria-live="polite">
        {shown.length} {shown.length === 1 ? "country" : "countries"}
      </p>

      <div className="mt-2 overflow-x-auto border-y border-rule">
        <table className="w-full min-w-[360px] border-collapse text-body-sm">
          <caption className="sr-only">SDG Index rankings. Column headers sort the table.</caption>
          <thead className="bg-panel text-left text-caption text-ink-muted">
            <tr>
              <SortHeader k="rank" label="Rank" sort={sort} setSort={setSort} align="right" defaultDir="asc" />
              <SortHeader k="name" label="Country" sort={sort} setSort={setSort} />
              <SortHeader k="score" label="Score" sort={sort} setSort={setSort} align="right" />
              <SortHeader k="change" label="Since 2015" sort={sort} setSort={setSort} align="right" className="hidden sm:table-cell" />
              <th scope="col" className="hidden py-0 pl-3 pr-3 font-normal lg:table-cell">
                17 goals
              </th>
              <SortHeader k="spillover" label="Spillovers" sort={sort} setSort={setSort} align="right" className="hidden xl:table-cell" />
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.iso3} className="border-t border-rule/70 hover:bg-panel">
                <td className="num w-14 py-2.5 pr-3 text-right text-data text-ink-muted">{r.rank ?? "–"}</td>
                <th scope="row" className="py-2.5 pl-3 pr-3 text-left font-normal">
                  <Link href={`/country/${r.iso3.toLowerCase()}/`} className="flex items-center gap-2.5 hover:underline">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/flags/${r.iso2}.svg`} alt="" width={20} height={15} loading="lazy" className="h-[15px] w-5 object-cover ring-1 ring-rule" />
                    <span>{r.name}</span>
                  </Link>
                  <span className="mt-0.5 block pl-[30px] text-caption text-ink-muted">{r.region}</span>
                </th>
                <td className="num py-2.5 pr-3 text-right text-data">{fmtScore(r.score)}</td>
                <td className={`num hidden py-2.5 pr-3 text-right text-data sm:table-cell ${r.change != null && r.change < 0 ? "text-rating-major" : "text-ink-muted"}`}>
                  {r.change == null ? "–" : signed(r.change)}
                </td>
                <td className="hidden py-2.5 pl-3 pr-3 lg:table-cell">
                  <GoalStrip cells={r.g} size="sm" />
                </td>
                <td className="num hidden py-2.5 pr-3 text-right text-data text-ink-muted xl:table-cell">{fmtScore(r.spillover)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
