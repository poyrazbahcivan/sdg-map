// Server-only data access. Reads the JSON written by scripts/data/build.py.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Aggregate, CountryDetail, CountrySummary, Goal, Indicator, Meta, WorldShapes } from "./types";

const GEN = path.join(process.cwd(), "data", "generated");
const cache = new Map<string, unknown>();

function load<T>(file: string): T {
  if (!cache.has(file)) cache.set(file, JSON.parse(readFileSync(path.join(GEN, file), "utf8")));
  return cache.get(file) as T;
}

export const getMeta = () => load<Meta>("meta.json");
export const getGoals = () => load<Goal[]>("goals.json");
export const getIndicators = () => load<Record<string, Indicator>>("indicators.json");
export const getSummary = () => load<CountrySummary[]>("summary.json");
export const getAggregates = () => load<Aggregate[]>("aggregates.json");
export const getWorld = () => load<WorldShapes>("world.json");
export const getCountry = (iso3: string) => load<CountryDetail>(`countries/${iso3.toUpperCase()}.json`);

export function getGoal(id: number): Goal | undefined {
  return getGoals().find((g) => g.id === id);
}

export function findCountry(slug: string): CountrySummary | undefined {
  const s = slug.toUpperCase();
  return getSummary().find((c) => c.iso3 === s);
}

export function worldAggregate(): Aggregate | undefined {
  return getAggregates().find((a) => a.id === "World");
}

/** Light list for the search dialog. */
export function searchIndex() {
  return getSummary().map((c) => ({ iso3: c.iso3, iso2: c.iso2, name: c.name, rank: c.rank, region: c.region }));
}
