import type { Metadata } from "next";
import { getMeta } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Open data and API",
  description: "Every number on SDG Map as static JSON and CSV. No key, no rate limit, CORS friendly.",
  alternates: { canonical: "/data/" },
};

const ENDPOINTS = [
  { path: "/api/v1/index.json", what: "Edition, citation, license and the list of endpoints." },
  { path: "/api/v1/countries.json", what: "All 193 countries: score, rank, 17 goal ratings and trends, backdated index by year." },
  { path: "/api/v1/countries/{iso3}.json", what: "One country with every indicator, its year, rating, trend and full time series." },
  { path: "/api/v1/goals.json", what: "The 17 goals with official titles, statements and their indicators." },
  { path: "/api/v1/indicators.json", what: "Indicator definitions: description, source, target value and thresholds." },
  { path: "/api/v1/regions.json", what: "Regional and income group averages published by SDSN." },
  { path: "/api/v1/sdg-index-2026.csv", what: "Headline results as one spreadsheet: score, rank, goal scores, ratings, trends." },
];

export default function DataPage() {
  const meta = getMeta();
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
      <h1 className="text-title font-medium sm:text-h1">Open data and API</h1>
      <p className="prose-col mt-4 text-body text-ink-muted">
        Everything on this site is also a plain file you can fetch. Static JSON, no key, no rate limit. Same {meta.title} data, same license.
      </p>

      <div className="mt-10 overflow-x-auto border-y border-rule">
        <table className="w-full min-w-[560px] border-collapse text-body-sm">
          <thead className="bg-panel text-left text-caption text-ink-muted">
            <tr>
              <th scope="col" className="py-2.5 pl-3 pr-4 font-normal">Endpoint</th>
              <th scope="col" className="py-2.5 pr-3 font-normal">Contents</th>
            </tr>
          </thead>
          <tbody>
            {ENDPOINTS.map((e) => (
              <tr key={e.path} className="border-t border-rule/70 align-top">
                <td className="py-3 pl-3 pr-4">
                  {e.path.includes("{") ? (
                    <code className="num text-data">{e.path}</code>
                  ) : (
                    <a href={e.path} className="num text-data text-primary underline">
                      {e.path}
                    </a>
                  )}
                </td>
                <td className="py-3 pr-3 text-ink-muted">{e.what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-h2 font-medium">Example</h2>
          <p className="mt-2 text-body-sm text-ink-muted">Türkiye&apos;s score and its Goal 13 rating, from a terminal:</p>
          <pre className="mt-4 overflow-x-auto bg-ink p-4 text-caption leading-relaxed text-paper">
            <code className="num">{`curl -s ${SITE_URL}/api/v1/countries/tur.json \\
  | jq '{name: .country.name,
         score: .country.score,
         goal13: .country.goals[12]}'`}</code>
          </pre>
          <p className="mt-6 text-body-sm text-ink-muted">Or in a browser:</p>
          <pre className="mt-3 overflow-x-auto bg-ink p-4 text-caption leading-relaxed text-paper">
            <code className="num">{`const res = await fetch("${SITE_URL}/api/v1/countries.json");
const { countries } = await res.json();
const top = countries.filter(c => c.rank <= 10);`}</code>
          </pre>
        </div>
        <div>
          <h2 className="text-h2 font-medium">Field notes</h2>
          <ul className="mt-4 space-y-3 text-body-sm text-ink-muted">
            <li>
              <span className="text-ink">Ratings</span> are <code className="num">achieved</code>, <code className="num">challenges</code>, <code className="num">significant</code>,{" "}
              <code className="num">major</code> or <code className="num">na</code>.
            </li>
            <li>
              <span className="text-ink">Trends</span> are <code className="num">onTrack</code>, <code className="num">improving</code>, <code className="num">stagnating</code>,{" "}
              <code className="num">decreasing</code> or <code className="num">na</code>.
            </li>
            <li>
              <span className="text-ink">g</span> in the summary is a list of 17 triples: <code className="num">[score, rating, trend]</code>, Goal 1 first.
            </li>
            <li>
              <span className="text-ink">hist</span> is the backdated SDG Index for each year from {meta.years[0]} to {meta.years[1]}; missing years are <code className="num">null</code>.
            </li>
            <li>
              <span className="text-ink">Codes</span> are ISO 3166 alpha-3, lower case in URLs.
            </li>
          </ul>
          <h2 className="mt-10 text-h2 font-medium">License</h2>
          <p className="mt-3 text-body-sm text-ink-muted">
            Data © SDSN, {meta.license}. Credit “{meta.title}, SDSN” when you use it, use it non-commercially, and do not alter the figures. Original workbook:{" "}
            <a href={meta.downloadUrl} className="text-primary underline">
              database_{meta.edition}.xlsx
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
