import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "SDG Map, by Poyraz Bahcivan: started in high school, rebuilt on the Sustainable Development Report 2026.",
  alternates: { canonical: "/about/" },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
      <div className="prose-col">
        <h1 className="text-title font-medium sm:text-h1">About SDG Map</h1>
        <p className="mt-6 text-lead">
          A fast way to see how any country is doing on the 17 Global Goals, and which way it is moving, with every number traceable to its source.
        </p>

        <h2 className="mt-14 text-h2 font-medium">Where it started</h2>
        <p className="mt-4 text-body">
          Poyraz Bahcivan started SDG Map in high school as Sustainable Development Map: a hand-built static site with a world map and a page of indicators for each country.
        </p>

        <h2 className="mt-14 text-h2 font-medium">The rebuild</h2>
        <p className="mt-4 text-body">
          Rebuilt from scratch by Poyraz Bahcivan in December 2026 on the full Sustainable Development Report 2026 database. What changed:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-body">
          <li>All 193 UN member states, 17 goals and 123 indicators, each with its year and history, replacing hand-copied figures.</li>
          <li>A map you can colour by any goal and replay from 2000, with every country counted underneath it.</li>
          <li>A reproducible data pipeline with a checksum and validation, so a bad file stops the build instead of reaching the page.</li>
          <li>Static pages with no server and no tracking, an open JSON API, and an accessible table behind every chart.</li>
        </ul>
        <p className="mt-6 text-body">
          Read the <Link href="/methodology/" className="text-primary underline">methodology</Link> or use the{" "}
          <Link href="/data/" className="text-primary underline">open data</Link>.
        </p>

        <h2 className="mt-14 text-h2 font-medium">Design</h2>
        <p className="mt-4 text-body">
          The look follows Isotype, the picture-statistics method Otto Neurath and Gerd Arntz developed in 1920s Vienna to explain social and economic data to everyone: flat colour,
          quantities shown as rows of units you can count, and a geometric sans (Jost, from the same family tree as the Futura that Isotype charts were set in).
        </p>
      </div>
    </article>
  );
}
