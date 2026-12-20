import type { Metadata } from "next";
import Link from "next/link";
import { getCountry, getMeta, getSummary } from "@/lib/data";
import { INDEX_CLASS_LABEL, INDEX_VAR, RATING_LABEL, RATING_ORDER, RATING_VAR, TREND_LABEL } from "@/lib/format";
import TrendGlyph from "@/components/TrendGlyph";
import type { Trend } from "@/lib/types";

export const metadata: Metadata = {
  title: "Methodology",
  description: "Where the numbers come from, what the SDG Index, goal ratings and trends mean, and how this site turns the official database into pages.",
  alternates: { canonical: "/methodology/" },
};

const TRENDS: Trend[] = ["onTrack", "improving", "stagnating", "decreasing", "na"];

export default function MethodologyPage() {
  const meta = getMeta();
  const all = getSummary();
  const missing = all.map((c) => ({ ranked: c.rank != null, m: getCountry(c.iso3).missing ?? 0 }));
  const maxRanked = Math.max(...missing.filter((x) => x.ranked).map((x) => x.m));
  const minUnranked = Math.min(...missing.filter((x) => !x.ranked).map((x) => x.m));

  return (
    <article className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
      <div className="grid gap-x-16 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-24 space-y-2 text-body-sm text-ink-muted">
            {[
              ["source", "The source"],
              ["index", "The SDG Index"],
              ["ratings", "Goal ratings"],
              ["trends", "Trends"],
              ["history", "History since 2000"],
              ["ranking", "Who is ranked"],
              ["site", "How this site is built"],
              ["cite", "Citation and license"],
            ].map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="hover:text-ink hover:underline">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="prose-col">
          <h1 className="text-title font-medium sm:text-h1">Methodology</h1>
          <p className="mt-4 text-body text-ink-muted">
            Every number on SDG Map comes from one source and is shown as published. This page explains what the numbers mean and what this site does to them, which is very little.
          </p>

          <Section id="source" title="The source">
            <p>
              The data is the {meta.title}, published by the {meta.publisher}. It is the {meta.edition - 2015}th edition of the report that tracks every UN member state on the 17 goals. The
              database covers {meta.countries} countries and {meta.indicators} indicators, with time series back to {meta.years[0]}.
            </p>
            <p>
              Indicators come from official statistics (UN agencies, the World Bank, the OECD) and from research and civil society sources where official data is missing. Each indicator on a
              goal page names its source.
            </p>
          </Section>

          <Section id="index" title="The SDG Index">
            <p>
              Each indicator is rescaled from 0 to 100. A score of 100 means the country has reached the target value set for that indicator; 0 means it sits at the lower bound, roughly the
              worst performance observed. SDSN combines indicator scores into a score for each goal, and the goal scores into the SDG Index, so the index reads as the share of the way
              to the 2030 targets a country has travelled.
            </p>
            <p>The map uses five steps for the index so that colours have names:</p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-body-sm">
              {INDEX_CLASS_LABEL.map((l, i) => (
                <li key={l} className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-3.5 w-3.5" style={{ background: INDEX_VAR[i] }} />
                  {l}
                </li>
              ))}
            </ul>
            <p>These steps are a display choice of this site, not part of the SDR.</p>
          </Section>

          <Section id="ratings" title="Goal ratings">
            <p>
              Every indicator has two thresholds: one at which it counts as achieved, and one below which it counts as a major challenge. SDSN rates each goal from the ratings of its
              indicators, weighted toward the worst ones, so a goal is only rated achieved when nothing in it lags badly.
            </p>
            <ul className="mt-3 space-y-2 text-body-sm">
              {RATING_ORDER.map((r) => (
                <li key={r} className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="h-3.5 w-3.5" style={{ background: RATING_VAR[r] }} />
                  {RATING_LABEL[r]}
                </li>
              ))}
            </ul>
          </Section>

          <Section id="trends" title="Trends">
            <p>Trends compare a country&apos;s recent pace with the pace it would need to reach the target by 2030.</p>
            <ul className="mt-3 space-y-2 text-body-sm">
              {TRENDS.map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <TrendGlyph trend={t} size={14} title={false} />
                  {TREND_LABEL[t]}
                </li>
              ))}
            </ul>
          </Section>

          <Section id="history" title="History since 2000">
            <p>
              The replay on the map and the charts on country pages use the SDSN backdated SDG Index: the {meta.edition} method applied to every year from {meta.years[0]}, with time series
              data carried forward in years with missing data. That makes years comparable with each other, but it also means the backdated figures will not match older editions of the
              report, which used different indicators. The last backdated year ({meta.years[1]}) equals the {meta.edition} edition score, so the last stop of the map&rsquo;s year slider is labelled {meta.edition} and the same value appears as {meta.years[1]} on&nbsp;charts.
            </p>
          </Section>

          <Section id="ranking" title="Who is ranked">
            <p>
              {meta.ranked} of {meta.countries} countries are ranked. The others have too many missing values: in the {meta.edition} data, every ranked country is missing at most{" "}
              {maxRanked}% of indicators and every unranked one at least {minUnranked}%. Unranked countries still have pages, with whatever ratings the data supports.
            </p>
          </Section>

          <Section id="site" title="How this site is built">
            <ol className="list-decimal space-y-2 pl-5">
              <li>
                A Python script downloads the official workbook and refuses to run if its SHA-256 checksum (<span className="num break-all text-caption">{meta.sha256.slice(0, 16)}…</span>)
                does not match the reviewed copy.
              </li>
              <li>
                It checks the data before using it: {meta.countries} member states, scores within 0 to 100, ranks in the same order as scores, no country without a code. Any surprise stops
                the build.
              </li>
              <li>
                It reshapes the workbook into JSON: one file per country, plus summaries. Values are rounded for display only. Country names are changed to common English names (Türkiye
                rather than Turkiye, South Korea rather than Korea, Rep.); each country page also shows the official&nbsp;name.
              </li>
              <li>
                The map is drawn at build time from Natural Earth shapes in the Equal Earth projection, which keeps areas true, so a large country does not look more important than a
                small one.
              </li>
              <li>
                Next.js renders every page to static HTML ahead of time. Nothing runs on a server and nothing tracks you. Everything is also published as{" "}
                <Link href="/data/" className="text-primary underline">
                  open JSON and CSV
                </Link>
                .
              </li>
            </ol>
            <p>
              Summaries such as “the 5 declines since 2015” or counts of countries per rating are computed from the SDR data on this site and are labelled where they appear.
            </p>
          </Section>

          <Section id="cite" title="Citation and license">
            <p className="bg-panel p-4 text-body-sm">{meta.citation}</p>
            <p>
              The data is licensed{" "}
              <a href={meta.licenseUrl} className="text-primary underline" rel="license noopener" target="_blank">
                {meta.license}
              </a>
              : free to share for non-commercial use with credit, without changes to the figures. SDG Map is non-commercial. Full data and the official dashboards:{" "}
              <a href={meta.sourceUrl} className="text-primary underline" target="_blank" rel="noopener">
                dashboards.sdgindex.org
              </a>
              .
            </p>
          </Section>
        </div>
      </div>
    </article>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-24 space-y-4 text-body" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-h2 font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}
