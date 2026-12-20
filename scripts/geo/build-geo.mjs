// Precompute the world map as SVG path strings, so the browser ships no
// geometry library: only ~190 strings and a fill per country.
//
// Shapes: Natural Earth 1:50m via world-atlas (public domain).
// Projection: Equal Earth (Savric, Patterson, Jenny 2018), which keeps areas
// honest, so large countries do not look more important than they are.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { presimplify, simplify, quantile } from "topojson-simplify";
import { geoEqualEarth, geoPath, geoArea, geoCentroid } from "d3-geo";

const require = createRequire(import.meta.url);
const topo = structuredClone(require("world-atlas/countries-50m.json"));
const m49 = JSON.parse(readFileSync(new URL("../../data/generated/m49.json", import.meta.url)));
const summary = JSON.parse(readFileSync(new URL("../../data/generated/summary.json", import.meta.url)));
const known = new Set(summary.map((c) => c.iso3));

// Territories drawn with a neighbour's value: the UN counts them as part of that state.
const MERGE = { Somaliland: "SOM", "N. Cyprus": "CYP" };
const DROP = new Set(["Antarctica", "Indian Ocean Ter.", "Siachen Glacier"]);

const simplified = simplify(presimplify(topo), quantile(presimplify(topo), 0.1));
const fc = feature(simplified, simplified.objects.countries);

const W = 1000;
const H = 486;
const projection = geoEqualEarth().fitExtent([[4, 4], [W - 4, H - 4]], {
  type: "FeatureCollection",
  features: fc.features.filter((f) => !DROP.has(f.properties.name)),
});
const path = geoPath(projection).digits(1);

const shapes = {};
const others = [];
for (const f of fc.features) {
  const name = f.properties.name;
  if (DROP.has(name)) continue;
  const iso3 = MERGE[name] ?? m49[f.id];
  const d = path(f);
  if (!d) continue;
  if (iso3 && known.has(iso3)) {
    if (!shapes[iso3]) {
      const [cx, cy] = projection(geoCentroid(f));
      shapes[iso3] = { d, cx: +cx.toFixed(1), cy: +cy.toFixed(1), area: geoArea(f) };
    } else {
      shapes[iso3].d += d;
    }
  } else {
    others.push(d); // land with no SDR row (Kosovo, Western Sahara, territories): drawn as plain land
  }
}

// Countries too small to click get a dot at their centroid.
const SMALL = 0.00006; // steradians, about 2,400 km2
const out = {
  width: W,
  height: H,
  countries: Object.fromEntries(
    Object.entries(shapes).map(([k, v]) => [k, { d: v.d, c: [v.cx, v.cy], dot: v.area < SMALL }]),
  ),
  other: others.join(""),
};

writeFileSync(new URL("../../data/generated/world.json", import.meta.url), JSON.stringify(out));
const missing = summary.filter((c) => !shapes[c.iso3]).map((c) => c.iso3);
const bytes = JSON.stringify(out).length;
console.log(`map: ${Object.keys(shapes).length} countries, ${Object.values(out.countries).filter((c) => c.dot).length} dots, ${(bytes / 1024).toFixed(0)} KB; no shape: ${missing.join(", ") || "none"}`);

// Flags: copy the 4:3 SVGs for every SDR country from flag-icons (MIT).
import { mkdirSync, copyFileSync, existsSync } from "node:fs";
const flagDir = new URL("../../public/flags/", import.meta.url);
mkdirSync(flagDir, { recursive: true });
const flagSrc = new URL("../../node_modules/flag-icons/flags/4x3/", import.meta.url);
let copied = 0;
for (const c of summary) {
  const src = new URL(`${c.iso2}.svg`, flagSrc);
  if (existsSync(src)) {
    copyFileSync(src, new URL(`${c.iso2}.svg`, flagDir));
    copied++;
  } else console.warn(`no flag for ${c.iso3}`);
}
console.log(`flags: ${copied}`);

// The browser fetches the map as a static file so page HTML stays small.
mkdirSync(new URL("../../public/data/", import.meta.url), { recursive: true });
copyFileSync(new URL("../../data/generated/world.json", import.meta.url), new URL("../../public/data/world.json", import.meta.url));
