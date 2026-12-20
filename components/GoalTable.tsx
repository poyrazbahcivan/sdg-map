"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Rating, Trend } from "@/lib/types";
import { RATING_ORDER, fmtScore } from "@/lib/format";
import { RatingTag, TrendTag } from "./RatingTag";
import SortHeader, { type Sort } from "./SortHeader";

interface Row {
  iso3: string;
  iso2: string;
  name: string;
  region: string;
  score: number | null;
  rating: Rating;
  trend: Trend;
}

const TREND_ORDER: Trend[] = ["onTrack", "improving", "stagnating", "decreasing", "na"];

export default function GoalTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "score", dir: "desc" });
  const shown = useMemo(() => {
    const f = q.trim().toLowerCase();
    const r = rows.filter((x) => !f || x.name.toLowerCase().includes(f) || x.region.toLowerCase().includes(f));
    const val = (x: Row): number | string => {
      if (sort.key === "name") return x.name;
      if (sort.key === "rating") return RATING_ORDER.indexOf(x.rating);
      if (sort.key === "trend") return TREND_ORDER.indexOf(x.trend);
      return x.score ?? -1;
    };
    return [...r].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      const c = typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number);
      return sort.dir === "asc" ? c : -c;
    });
  }, [rows, q, sort]);

  return (
    <div className="mt-4">
      <label className="block">
        <span className="sr-only">Filter countries</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by country or region"
          className="h-10 w-full rounded-md border border-rule bg-paper px-3 text-body-sm outline-none placeholder:text-ink-muted focus:border-primary"
        />
      </label>
      <div className="mt-3 max-h-[640px] overflow-auto border-y border-rule">
        <table className="w-full border-collapse text-body-sm">
          <thead className="sticky top-0 z-[1] bg-panel text-left text-caption text-ink-muted">
            <tr>
              <SortHeader k="name" label="Country" sort={sort} setSort={setSort} />
              <SortHeader k="score" label="Score" sort={sort} setSort={setSort} align="right" />
              <SortHeader k="rating" label="Rating" sort={sort} setSort={setSort} className="hidden sm:table-cell" />
              <SortHeader k="trend" label="Trend" sort={sort} setSort={setSort} className="hidden md:table-cell" />
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.iso3} className="border-t border-rule/70 hover:bg-panel">
                <th scope="row" className="py-2 pl-3 pr-3 text-left font-normal">
                  <Link href={`/country/${r.iso3.toLowerCase()}/`} className="flex items-center gap-2.5 hover:underline">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/flags/${r.iso2}.svg`} alt="" width={20} height={15} loading="lazy" className="h-[15px] w-5 object-cover ring-1 ring-rule" />
                    <span className="truncate">{r.name}</span>
                  </Link>
                </th>
                <td className="num py-2 pr-3 text-right text-data">{fmtScore(r.score)}</td>
                <td className="hidden py-2 pr-3 sm:table-cell"><RatingTag rating={r.rating} short /></td>
                <td className="hidden py-2 pr-3 md:table-cell"><TrendTag trend={r.trend} /></td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-ink-muted">No country matches “{q}”.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
