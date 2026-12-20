// Invariants on the generated data. If the source file changes shape, these fail before a page ships.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const GEN = path.join(__dirname, "..", "data", "generated");
const read = (f: string) => JSON.parse(readFileSync(path.join(GEN, f), "utf8"));
const summary = read("summary.json") as any[];
const meta = read("meta.json");
const goals = read("goals.json") as any[];
const indicators = read("indicators.json");
const world = read("world.json");

describe("summary", () => {
  it("covers all 193 UN member states once", () => {
    expect(summary).toHaveLength(193);
    expect(new Set(summary.map((c) => c.iso3)).size).toBe(193);
  });

  it("ranks 1..N without gaps and in score order", () => {
    const ranked = summary.filter((c) => c.rank != null).sort((a, b) => a.rank - b.rank);
    expect(ranked.length).toBe(meta.ranked);
    ranked.forEach((c, i) => expect(c.rank).toBe(i + 1));
    for (let i = 1; i < ranked.length; i++) expect(ranked[i - 1].score).toBeGreaterThanOrEqual(ranked[i].score);
  });

  it("keeps every score inside 0..100", () => {
    for (const c of summary) {
      if (c.score != null) expect(c.score).toBeGreaterThanOrEqual(0), expect(c.score).toBeLessThanOrEqual(100);
      for (const [s] of c.g) if (s != null) expect(s).toBeGreaterThanOrEqual(0), expect(s).toBeLessThanOrEqual(100);
    }
  });

  it("has 17 goal cells with known ratings and trends", () => {
    const R = new Set(["achieved", "challenges", "significant", "major", "na"]);
    const T = new Set(["onTrack", "improving", "stagnating", "decreasing", "na"]);
    for (const c of summary) {
      expect(c.g).toHaveLength(17);
      for (const [, r, t] of c.g) expect(R.has(r) && T.has(t)).toBe(true);
    }
  });

  it("backdated index ends on the edition score", () => {
    for (const c of summary.filter((x) => x.score != null)) {
      expect(c.hist).toHaveLength(meta.years[1] - meta.years[0] + 1);
      expect(c.hist.at(-1)).toBeCloseTo(c.score, 1);
    }
  });

  it("matches published anchors from the SDR 2026", () => {
    const fin = summary.find((c) => c.iso3 === "FIN");
    expect(fin.rank).toBe(1);
    expect(fin.score).toBeCloseTo(87.4, 1);
    expect(summary.find((c) => c.iso3 === "SSD").rank).toBe(meta.ranked);
  });
});

describe("goals and indicators", () => {
  it("lists 17 goals, each with indicators that exist", () => {
    expect(goals.map((g) => g.id)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    for (const g of goals) {
      expect(g.indicators.length).toBeGreaterThan(0);
      for (const k of g.indicators) expect(indicators[k].goal).toBe(g.id);
    }
  });
});

describe("country files", () => {
  it("exist for every country and agree with the summary", () => {
    const files = readdirSync(path.join(GEN, "countries"));
    expect(files).toHaveLength(193);
    for (const s of summary) {
      const c = read(`countries/${s.iso3}.json`);
      expect(c.score).toBe(s.score);
      for (const ind of c.indicators) expect(indicators[ind.code]).toBeDefined();
    }
  });
});

describe("map", () => {
  it("has a shape for every country except the ones too small for Natural Earth 1:50m", () => {
    const missing = summary.filter((c) => !world.countries[c.iso3]).map((c) => c.iso3);
    expect(missing).toEqual(["TUV"]);
  });
});
