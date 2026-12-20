import type { Metadata } from "next";
import RankingsTable from "@/components/RankingsTable";
import { getMeta, getSummary } from "@/lib/data";

export const metadata: Metadata = {
  title: "SDG Index rankings",
  description: "All 193 UN member states ranked on the SDG Index 2026, with change since 2015 and ratings for each of the 17 goals.",
  alternates: { canonical: "/rankings/" },
};

export default function RankingsPage() {
  const meta = getMeta();
  const i2015 = 2015 - meta.years[0];
  const rows = getSummary().map((c) => ({
    iso3: c.iso3,
    iso2: c.iso2,
    name: c.name,
    region: c.region,
    score: c.score,
    rank: c.rank,
    g: c.g,
    spillover: c.spillover,
    change: c.score != null && c.hist[i2015] != null ? +(c.score - (c.hist[i2015] as number)).toFixed(2) : null,
  }));
  const regions = [...new Set(rows.map((r) => r.region))].sort();
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
      <h1 className="text-title font-medium sm:text-h1">SDG Index rankings, {meta.edition}</h1>
      <p className="prose-col mt-4 text-body text-ink-muted">
        {meta.ranked} countries are ranked. {meta.countries - meta.ranked} more are listed without a rank because too much of their data is missing.
      </p>
      <div className="mt-8">
        <RankingsTable rows={rows} regions={regions} />
      </div>
      <p className="mt-6 text-caption text-ink-muted">
        “Since 2015” is the change in SDG Index points against the SDSN backdated index for 2015. Spillovers is the International Spillovers Score (higher is better).
      </p>
    </div>
  );
}
