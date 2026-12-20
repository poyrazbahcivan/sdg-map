// After `next build`: every internal href and src in the exported HTML must resolve to a file in out/.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("out");
const pages = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".html")) pages.push(p);
  }
})(OUT);

const broken = new Map();
let checked = 0;
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const url = decodeURI(m[1]);
    if (url.startsWith("//")) continue;
    checked++;
    const target = path.join(OUT, url);
    const ok = existsSync(target) && (statSync(target).isFile() || existsSync(path.join(target, "index.html")));
    if (!ok) broken.set(url, path.relative(OUT, page));
  }
}
if (broken.size) {
  for (const [u, p] of broken) console.error(`broken: ${u}  (first seen in ${p})`);
  process.exit(1);
}
console.log(`links: ${checked} internal links across ${pages.length} pages, none broken`);
