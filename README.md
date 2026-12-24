# SDG Map

How every country is doing on the 17 UN Sustainable Development Goals: an interactive map and reference built on the full **Sustainable Development Report 2026** database (SDSN).

- **193 countries, 17 goals, 123 indicators.** Every value comes with its data year, rating, trend and history back to 2000.
- **One map, every view.** Colour it by the SDG Index or by any goal, replay it from 2000 to today, and see every country counted underneath it.
- **A page for each country**: rank, score, the 17 goal ratings, an index history, every indicator, and its neighbours in the ranking.
- **Compare** up to four countries, with a shareable link.
- **Open data**: static JSON and CSV for everything at `/api/v1/`.
- **Static and fast**: over 400 prerendered pages and social cards, no server, no tracking.

## Architecture

```
database_2026.xlsx (SDSN, checksum-pinned)
        │  scripts/data/build.py      validate, reshape, rename for readability
        ▼
data/generated/*.json ──► Next.js (App Router, output: "export") ──► out/ (static HTML)
public/api/v1/*.json        ▲
                            │  scripts/geo/build-geo.mjs
Natural Earth 1:50m ────────┘  Equal Earth projection precomputed to SVG paths
```

- **Data pipeline** (`scripts/data/build.py`). Downloads the official workbook, refuses to run if its SHA-256 differs from the reviewed copy, and checks it before using it: 193 member states, scores within 0 to 100, ranks agreeing with scores, every country mapped to ISO codes. It writes one JSON file per country plus summaries, an open API, and a CSV.
- **Map** (`scripts/geo/build-geo.mjs`). Projects Natural Earth shapes with Equal Earth at build time and simplifies them, so the browser downloads about 50 KB of gzipped paths and no geometry library. Microstates too small to click get a dot.
- **Explorer** (`components/explorer`). A client component that recolours the map with a west-to-east "ink sweep" transition, loads history only when you leave the latest edition, keeps its state in the URL, and works by keyboard (roving tab index on the goal rail, a table equivalent for the map).
- **Pages** are React Server Components rendered at build time. Charts are plain SVG rendered on the server.
- **Social cards** are generated per country at build time with `next/og`.

## Design

The visual system follows Isotype (Neurath and Arntz, Vienna, 1920s): flat print colour, quantities drawn as rows of countable units, one geometric sans (Jost).

## Develop

```bash
npm ci
pip install -r scripts/data/requirements.txt
npm run data        # rebuild data/generated and public/api from the SDR workbook
npm run dev         # http://localhost:3000
npm test            # data invariants and formatting
npm run build:static  # static export to out/, then checks every internal link
npm run build && npm start   # or serve the same pages with Next.js (adds security headers)
```

Requires Node 20.9+ and Python 3.10+.

## Data and license

Code and design: source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE); commercial use needs a licence from the author.

Data: Fuller, G., Iablonovski, G., Lafortune, G. and Sachs, J. D. (2026). The SDG Index and Dashboards. Sustainable Development Report 2026. SDSN / Dublin University Press. DOI 10.82163/225. Licensed **CC BY-NC-ND 4.0**: figures are shown as published, for non-commercial use, with credit.

Country shapes: Natural Earth (public domain). Flags: flag-icons (MIT).

## History

SDG Map started in high school as Sustainable Development Map, a hand-built static site by Poyraz Bahcivan. This version is a full rebuild (December 2026).
